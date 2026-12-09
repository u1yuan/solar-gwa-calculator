const DEFAULT_SETTINGS = {
    excludePrefixes: ['PE', 'NSTP', 'NSTPCWTS'],
    excludeCodes: ['GED0004', 'GED0015', 'GED0023'],
    includeOverrides: [],
};

const FAIL_MARKS = new Set([0, 0.5]);
const SPECIAL_MARKS = new Map([[6, 'Passed'], [7, 'Dropped'], [8, 'Credited'], [9, 'Incomplete'], [9.5, 'On hold']]);

function normalizeCode(code) {
    return code.toUpperCase().replace(/[\s.-]/g, '');
}

function isExcludedCourse(code, settings) {
    const normalized = normalizeCode(code);
    if (settings.includeOverrides.some(entry => normalizeCode(entry) === normalized)) return false;
    if (settings.excludeCodes.some(entry => normalizeCode(entry) === normalized)) return true;
    return settings.excludePrefixes.some(entry => {
        const prefix = normalizeCode(entry);
        return prefix && normalized.startsWith(prefix) && /^\d*[A-Z]?$/.test(normalized.slice(prefix.length));
    });
}

function classifyGrade(mark) {
    const text = mark.trim().toUpperCase();
    if (['', '-', '\u2014', '\u2013'].includes(text)) return { kind: 'blank', label: 'Not posted' };
    if (text === 'INC') return { kind: 'special', label: 'Incomplete' };

    if (/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) {
        const value = Number(text);
        if (FAIL_MARKS.has(value)) return { kind: 'failed', points: 0, label: 'Failed (0 points)' };
        if (value <= 4) return { kind: 'graded', points: value, label: 'Counted', unusual: value < 1 };
        if (SPECIAL_MARKS.has(value)) return { kind: 'special', label: SPECIAL_MARKS.get(value) };
    }
    return { kind: 'unknown', label: 'Unrecognized mark' };
}

function evaluateCourse(course, settings) {
    if (isExcludedCourse(course.code, settings)) return { kind: 'pe_nstp', label: 'PE / NSTP' };
    if (!(course.units > 0)) return { kind: 'no_units', label: 'No units' };

    const final = classifyGrade(course.final);
    if (final.kind !== 'blank') return final;

    const midterm = classifyGrade(course.midterm);
    if (midterm.points !== undefined) {
        const label = midterm.kind === 'failed' ? 'Provisional (failed, 0 points)' : 'Provisional (midterm)';
        return { ...midterm, label, provisional: true };
    }
    return midterm;
}

function calculateGrades(savedTerms, settings = DEFAULT_SETTINGS) {
    const ordered = [...savedTerms].sort((a, b) => a.key.localeCompare(b.key));
    const exclusions = {};
    let totalPoints = 0;
    let totalUnits = 0;
    let provisional = false;
    let coverage = null;
    let contributingChangedAt = null;

    const terms = ordered.map(term => {
        let points = 0;
        let units = 0;
        let usesMidterms = false;
        const courses = term.courses.map(course => {
            const result = evaluateCourse(course, settings);
            if (result.points === undefined) {
                exclusions[result.kind] = (exclusions[result.kind] ?? 0) + 1;
            } else {
                points += course.units * result.points;
                units += course.units;
                usesMidterms ||= Boolean(result.provisional);
            }
            return { ...course, result };
        });

        if (units > 0) {
            coverage = term;
            if (!contributingChangedAt || Date.parse(term.capturedAt) > Date.parse(contributingChangedAt)) {
                contributingChangedAt = term.capturedAt;
            }
        }
        totalPoints += points;
        totalUnits += units;
        provisional ||= usesMidterms;

        return {
            ...term,
            courses,
            points,
            units,
            gpa: units ? points / units : null,
            provisional: usesMidterms,
            runningCgpa: totalUnits ? totalPoints / totalUnits : null,
            runningUnits: totalUnits,
            runningProvisional: provisional,
        };
    });

    return {
        terms,
        cgpa: totalUnits ? totalPoints / totalUnits : null,
        totalUnits,
        totalPoints,
        provisional,
        coverage,
        contributingChangedAt,
        exclusions,
    };
}

if (typeof module !== 'undefined') module.exports = { DEFAULT_SETTINGS, classifyGrade, calculateGrades, evaluateCourse };
