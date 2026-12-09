const STORAGE_KEY = 'solarGrades';

function applyCapture(state, result, at) {
    const { term, reason } = result;
    if (!term) {
        return { ...state, lastCapture: { at, ok: false, action: 'skipped', termKey: null, reason } };
    }

    const terms = state.terms ?? {};
    const previous = terms[term.key];
    const sameCourses = previous && courseSignature(previous.courses) === courseSignature(term.courses);
    return {
        ...state,
        terms: sameCourses ? terms : {
            ...terms,
            [term.key]: {
                ...term,
                firstCapturedAt: previous?.firstCapturedAt ?? at,
                capturedAt: at,
            },
        },
        lastViewedTermKey: term.key,
        lastCapture: {
            at,
            ok: true,
            termKey: term.key,
            action: previous ? (sameCourses ? 'unchanged' : 'updated') : 'created',
            courseCount: term.courses.length,
        },
        ui: { ...state.ui, selectedGpaTermKey: null },
    };
}

function courseSignature(courses) {
    return JSON.stringify(courses.map(course => JSON.stringify([
        course.code, course.title, course.section, course.units, course.midterm, course.final,
    ])).sort());
}

function applyDraft(state, draft) {
    const { whatIfDraft, ...rest } = state;
    return draft === null ? rest : { ...rest, whatIfDraft: draft };
}

if (typeof module !== 'undefined') module.exports = { STORAGE_KEY, applyCapture, applyDraft };
