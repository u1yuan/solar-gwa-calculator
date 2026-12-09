const EMPTY_DRAFT = { overrides: {}, hypotheticalTerms: [] };
const calculateScenarioGrades = typeof module !== 'undefined'
    ? require('./gwa-calculator').calculateGrades
    : calculateGrades;

function scenarioNumber(text, max = Infinity) {
    if (typeof text !== 'string' || !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text.trim())) return null;
    const value = Number(text);
    return Number.isFinite(value) && value <= max ? value : null;
}

function scenarioCourseKeys(term) {
    const counts = new Map();
    return term.courses.map(course => {
        const identity = JSON.stringify([term.key, course.code, course.section]);
        const occurrence = counts.get(identity) ?? 0;
        counts.set(identity, occurrence + 1);
        return JSON.stringify([identity, occurrence]);
    });
}

function canOverride(result) {
    return !['course_code', 'special', 'no_units'].includes(result.kind);
}

function projectGrades(baseline, draft, settings) {
    const terms = baseline.terms.map(term => {
        const keys = scenarioCourseKeys(term);
        const courses = term.courses.map((course, index) => {
            const grade = scenarioNumber(draft.overrides[keys[index]], 4);
            if (grade === null || !canOverride(course.result)) return course;
            return { ...course, final: String(grade) };
        });
        return { ...term, courses };
    });

    for (const [index, future] of draft.hypotheticalTerms.entries()) {
        const courses = future.courses.flatMap(course => {
            const grade = scenarioNumber(course.grade, 4);
            const units = scenarioNumber(course.units);
            if (grade === null || !(units > 0)) return [];
            return [{ code: course.code, units, midterm: '', final: String(grade) }];
        });
        if (courses.length) terms.push({ key: 'future-' + index, courses });
    }

    const { cgpa, totalUnits, provisional } = calculateScenarioGrades(terms, settings);
    return {
        cgpa,
        totalUnits,
        provisional,
        delta: baseline.cgpa === null || cgpa === null ? null : cgpa - baseline.cgpa,
    };
}

if (typeof module !== 'undefined') module.exports = { EMPTY_DRAFT, canOverride, scenarioCourseKeys, scenarioNumber, projectGrades };
