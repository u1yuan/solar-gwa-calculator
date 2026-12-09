const assert = require('node:assert/strict');
const { test } = require('node:test');
const { calculateGrades, evaluateCourse, DEFAULT_SETTINGS } = require('../src/core/gwa-calculator');
const { canOverride, projectGrades, scenarioCourseKeys } = require('../src/core/what-if');
const { applyCapture } = require('../src/core/state');

function term(key, courses) {
    return {
        key,
        courses: courses.map(([code, units, midterm, final]) => ({ code, units, midterm, final, title: code, section: 'A' })),
    };
}

const first = term('20252026-1', [
    ['MATH101', 3, '3.5', '4.0'],
    ['PE1', 2, '4.0', '4.0'],
    ['NSTP1', 3, '', '6.0'],
    ['ENG101', 3, '3.0', '3.5'],
]);
const second = term('20252026-2', [
    ['CS102', 3, '1.0', '0.0'],
    ['STAT101', 3, '3.5', '7.0'],
]);
const third = term('20262027-1', [
    ['CS102', 3, '2.0', '3.0'],
    ['DS201', 3, '3.5', ''],
    ['ALGO201', 3, '3.0', ''],
    ['THESIS1', 1, '', ''],
]);
const fourth = term('20262027-2', [['DEMO', 3, '', '']]);
const mornings = Array.from({ length: 7 }, (_, index) => new Date(Date.UTC(2026, 11, index + 1)).toISOString());

test('PRD GPA, CGPA, failed attempt, retake, and provisional totals', () => {
    const grades = calculateGrades([third, first, second]);
    assert.deepEqual(grades.terms.map(term => term.gpa.toFixed(2)), ['3.81', '0.00', '3.17']);
    assert.deepEqual(grades.terms.map(term => term.runningUnits), [8, 11, 20]);
    assert.deepEqual(grades.terms.map(term => term.runningCgpa.toFixed(2)), ['3.81', '2.77', '2.95']);
    assert.equal(grades.cgpa.toFixed(2), '2.95');
    assert.equal(grades.totalUnits, 20);
    assert.equal(grades.provisional, true);
});

test('recapture updates the GPA focus, deduplicates history, and preserves the change timestamp on identical rows', () => {
    let state = [first, second, third].reduce((state, term, index) => applyCapture(state, { term }, mornings[index]), {});
    state.ui.selectedGpaTermKey = second.key;
    state = applyCapture(state, { term: { ...first, courses: [...first.courses].reverse() } }, mornings[3]);
    assert.equal(state.lastViewedTermKey, first.key);
    assert.equal(state.ui.selectedGpaTermKey, null);
    assert.equal(state.lastCapture.action, 'unchanged');
    assert.equal(state.lastCapture.at, mornings[3]);
    assert.equal(state.terms[first.key].capturedAt, mornings[0]);
    state = applyCapture(state, { term: fourth }, mornings[4]);
    const grades = calculateGrades(Object.values(state.terms));
    assert.equal(state.lastViewedTermKey, fourth.key);
    assert.equal(grades.coverage.key, third.key);
    assert.equal(grades.contributingChangedAt, mornings[2]);
    assert.equal(grades.totalUnits, 20);
});

test('invalid capture preserves grades and manual selection, while blank marks replace posted grades', () => {
    let state = applyCapture({}, { term: first }, mornings[0]);
    state.ui.selectedGpaTermKey = first.key;
    const failed = applyCapture(state, { reason: 'empty_table' }, mornings[1]);
    assert.equal(failed.terms, state.terms);
    assert.equal(failed.ui.selectedGpaTermKey, first.key);
    assert.equal(failed.lastCapture.reason, 'empty_table');
    const cleared = { ...first, courses: first.courses.map(course => ({ ...course, midterm: '', final: '' })) };
    state = applyCapture(failed, { term: cleared }, mornings[2]);
    assert.equal(state.terms[first.key].capturedAt, mornings[2]);
    assert.equal(state.terms[first.key].firstCapturedAt, mornings[0]);
    assert.equal(calculateGrades(Object.values(state.terms)).totalUnits, 0);
});

test('PE counts by default and follows grade priority, failure, and special-mark rules', () => {
    const evaluate = (code, final, midterm = '3.5') => evaluateCourse({ code, units: 3, final, midterm }, DEFAULT_SETTINGS);
    for (const code of ['PE1', 'PE 2', 'P.E. 3', 'PE-4A', 'GED0004', 'GED0015', 'GED0023']) {
        const result = evaluate(code, '4.0');
        assert.equal(result.points, 4, code);
        assert.equal(result.provisional, undefined, code);
    }
    for (const mark of ['6', '7.0', '8', '9.0', 'INC', '9.5']) {
        assert.equal(evaluate('GED0004', mark).kind, 'special', mark);
    }
    for (const code of ['NSTP1', 'NSTP 2', 'NSTP-CWTS 1']) {
        assert.deepEqual(evaluate(code, '4.0'), { kind: 'course_code', label: 'Excluded by course code' }, code);
    }

    const peGrades = calculateGrades([term('20252026-1', [
        ['GED0004', 2, '4.0', '0.5'],
        ['GED0015', 2, '3.5', ''],
        ['GED0023', 2, '0.0', ''],
    ])]);
    assert.equal(peGrades.totalUnits, 6);
    assert.equal(peGrades.totalPoints, 7);
    assert.deepEqual(peGrades.terms[0].courses.map(course => course.result.kind), ['failed', 'graded', 'failed']);
    assert.deepEqual(peGrades.terms[0].courses.map(course => Boolean(course.result.provisional)), [false, true, true]);
    assert.equal(peGrades.provisional, true);
    assert.equal(evaluate('PED101', '3.25').points, 3.25);
    assert.equal(evaluate('CS1', '3.5abc').kind, 'unknown');
});

test('saved terms recalculate with the new defaults and honor explicit settings in What-if', () => {
    const saved = term('20252026-1', [
        ['PE1', 2, '', '4.0'],
        ['GED0004', 2, '', '3.0'],
        ['NSTP1', 3, '', '1.0'],
    ]);
    const state = JSON.parse(JSON.stringify(applyCapture({}, { term: saved }, mornings[0])));
    const terms = Object.values(state.terms);
    assert.equal(calculateGrades(terms, state.settings).totalUnits, 4);

    const settings = {
        excludePrefixes: ['PE', 'NSTP', 'NSTPCWTS'],
        excludeCodes: ['GED0004'],
        includeOverrides: ['nstp-1'],
    };
    const baseline = calculateGrades(terms, settings);
    assert.deepEqual(baseline.exclusions, { course_code: 2 });
    assert.deepEqual(baseline.terms[0].courses.map(course => canOverride(course.result)), [false, false, true]);
    const [pe, ged, nstp] = scenarioCourseKeys(saved);
    const draft = {
        overrides: { [pe]: '2.0', [ged]: '2.0', [nstp]: '3.0' },
        hypotheticalTerms: [{ courses: [{ code: 'P.E. 2', units: '2', grade: '4.0' }] }],
    };
    const projection = projectGrades(baseline, draft, settings);
    assert.equal(projection.totalUnits, 3);
    assert.equal(projection.cgpa, 3);
});

test('the PRD scenario projects 3.15 CGPA, +0.20, and 23 units without modifying saved courses', () => {
    const { applyDraft } = require('../src/core/state');
    const state = [first, second, third].reduce((state, term, index) => applyCapture(state, { term }, mornings[index]), {});
    const baseline = calculateGrades(Object.values(state.terms));
    const original = JSON.stringify(state.terms);
    const [, ds, algo] = scenarioCourseKeys(third);
    const draft = {
        overrides: { [ds]: '4.0', [algo]: '3.5' },
        hypotheticalTerms: [{ label: 'Future term 1', courses: [{ code: '', units: '3', grade: '3.5' }] }],
    };

    const reopened = JSON.parse(JSON.stringify(applyDraft(state, draft)));
    const projected = projectGrades(baseline, reopened.whatIfDraft);
    assert.equal(projected.cgpa.toFixed(2), '3.15');
    assert.equal(projected.delta.toFixed(2), '0.20');
    assert.equal(projected.totalUnits, 23);
    assert.equal(projected.provisional, false);
    assert.equal(JSON.stringify(reopened.terms), original);

    const revisited = applyCapture(reopened, { term: first }, mornings[4]);
    assert.deepEqual(revisited.whatIfDraft, draft);
    const reset = applyDraft(revisited, null);
    assert.equal(reset.whatIfDraft, undefined);
    assert.equal(JSON.stringify(reset.terms), original);
});

test('scenario accepts decimal inputs and counts failed projected units under the same exclusion rules', () => {
    const saved = term('20262027-1', [
        ['DEMO', 3, '', ''],
        ['DEMO', 2, '', '2.0'],
        ['GED0015', 3, '', '4.0'],
        ['SPECIAL', 3, '', 'INC'],
    ]);
    const keys = scenarioCourseKeys(saved);
    assert.notEqual(keys[0], keys[1]);
    const draft = {
        overrides: { [keys[0]]: '3.25', [keys[2]]: '3.0', [keys[3]]: '4.0' },
        hypotheticalTerms: [{
            label: 'Future term',
            courses: [
                { code: 'P.E. 3', units: '1.5', grade: '0' },
                { code: 'GED0023', units: '2', grade: '3.5' },
                { code: 'NSTP1', units: '3', grade: '4.0' },
                { code: 'INVALID', units: '3', grade: '4.1' },
                { code: 'DRAFT', units: '', grade: '3.75' },
            ],
        }],
    };
    const projection = projectGrades(calculateGrades([saved]), draft);
    assert.equal(projection.totalUnits, 11.5);
    assert.equal(projection.cgpa, 29.75 / 11.5);
});
