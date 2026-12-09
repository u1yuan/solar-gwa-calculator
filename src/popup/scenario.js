let currentDraft = structuredClone(EMPTY_DRAFT);
let scenarioGrades;
let scenarioSettings;
let scenarioSource;
let pendingDraftWrites = 0;
let latestDraftWrite = 0;

function draftFields(stored) {
    return { overrides: stored?.overrides ?? {}, hypotheticalTerms: stored?.hypotheticalTerms ?? [] };
}

function renderScenario(grades, settings, storedDraft) {
    scenarioGrades = grades;
    scenarioSettings = settings;
    const incoming = draftFields(storedDraft);
    const draftChanged = !pendingDraftWrites && JSON.stringify(incoming) !== JSON.stringify(currentDraft);
    const source = JSON.stringify([settings, grades.terms.map(term => [term.key, term.capturedAt])]);
    if (draftChanged) currentDraft = structuredClone(incoming);
    if (scenarioSource !== source || draftChanged) renderSavedCourses();
    if (scenarioSource === undefined || draftChanged) renderFutureTerms();
    scenarioSource = source;
    renderProjection();
}

function renderProjection() {
    const projection = projectGrades(scenarioGrades, currentDraft, scenarioSettings);
    text('projected-cgpa', formatGrade(projection.cgpa));
    text('projected-units', formatUnits(projection.totalUnits));
    byId('projected-provisional').hidden = !projection.provisional;
    const delta = projection.delta;
    const amount = delta === null ? '' : Math.abs(delta).toFixed(2);
    const sign = delta < 0 && amount !== '0.00' ? '\u2212' : '+';
    text('projected-delta', delta === null ? '' : sign + amount + ' vs. ' + formatGrade(scenarioGrades.cgpa) + ' current');
    byId('reset-draft').disabled = !Object.keys(currentDraft.overrides).length && !currentDraft.hypotheticalTerms.length;
}

async function saveDraft(reset = false) {
    renderProjection();
    byId('draft-error').hidden = true;
    const write = ++latestDraftWrite;
    pendingDraftWrites += 1;
    try {
        const draft = reset ? null : structuredClone(currentDraft);
        const response = await chrome.runtime.sendMessage({ type: 'saveDraft', draft });
        if (!response?.ok) throw new Error();
    } catch {
        if (write === latestDraftWrite) {
            text('draft-error', 'The draft could not be saved. Edit a field to retry.');
            byId('draft-error').hidden = false;
        }
    } finally {
        pendingDraftWrites -= 1;
    }
}

function gradeInput(value, label, onChange) {
    return draftInput({ value, label, placeholder: '0 to 4', kind: 'grade', onChange });
}

function draftInput({ value, label, placeholder, kind, onChange }) {
    const input = element('input');
    input.type = 'text';
    input.value = value;
    input.placeholder = placeholder;
    input.setAttribute('aria-label', label);
    input.autocomplete = 'off';
    if (kind === 'grade') input.setAttribute('list', 'grade-suggestions');
    if (kind) input.inputMode = 'decimal';

    function validate() {
        if (!kind) return;
        const value = scenarioNumber(input.value, kind === 'grade' ? 4 : Infinity);
        const invalid = input.value.trim() !== '' && (value === null || (kind === 'units' && value <= 0));
        input.setAttribute('aria-invalid', String(invalid));
        const message = kind === 'grade' ? 'Enter a grade from 0 to 4.' : 'Enter units greater than zero.';
        input.setCustomValidity(invalid ? message : '');
        input.title = invalid ? message : '';
    }

    validate();
    input.addEventListener('input', () => {
        validate();
        onChange(input.value);
        void saveDraft();
    });
    input.addEventListener('blur', () => input.reportValidity());
    return input;
}

function renderSavedCourses() {
    const container = byId('saved-courses');
    const open = new Set(Array.from(container.querySelectorAll('details[open]'), details => details.dataset.key));
    container.replaceChildren(...[...scenarioGrades.terms].reverse().map(term => {
        const details = element('details', '', 'term-card');
        details.dataset.key = term.key;
        details.open = open.has(term.key);
        details.append(element('summary', term.label));
        const keys = scenarioCourseKeys(term);
        for (const [index, course] of term.courses.entries()) {
            const row = element('div', '', 'override-row');
            const name = element('div');
            name.append(element('strong', course.code), element('span', course.title, 'course-title'));
            row.append(name, element('span', formatUnits(course.units) + ' units', 'hint'));
            if (canOverride(course.result)) {
                const key = keys[index];
                const input = gradeInput(currentDraft.overrides[key] ?? '', 'Override ' + course.code + ' ' + course.section + ' in ' + term.label, value => {
                    if (value) currentDraft.overrides[key] = value;
                    else delete currentDraft.overrides[key];
                });
                if (course.result.points !== undefined) input.placeholder = String(course.result.points);
                row.append(input);
            } else {
                row.append(element('span', course.result.label, 'hint'));
            }
            details.append(row);
        }
        return details;
    }));
    if (!scenarioGrades.terms.length) container.append(element('p', 'Visit the SOLAR Grade Report to use saved courses.', 'hint'));
}

function editFutureTerms(edit, focus) {
    edit();
    renderFutureTerms();
    focus?.()?.focus();
    void saveDraft();
}

function renderFutureTerms() {
    const container = byId('future-terms');
    container.replaceChildren(...currentDraft.hypotheticalTerms.map((term, termIndex) => {
        const panel = element('section', '', 'future-term');
        const header = element('div', '', 'section-heading');
        const removeTerm = element('button', 'Remove term', 'secondary');
        removeTerm.type = 'button';
        removeTerm.setAttribute('aria-label', 'Remove ' + term.label);
        removeTerm.addEventListener('click', () => editFutureTerms(() => {
            currentDraft.hypotheticalTerms.splice(termIndex, 1);
        }, () => byId('add-future-term')));
        header.append(element('h3', term.label), removeTerm);
        panel.append(header);

        const rows = element('div', '', 'future-grid');
        if (term.courses.length) rows.append(element('span', 'Course code'), element('span', 'Units'), element('span', 'Grade'), element('span'));
        for (const [index, course] of term.courses.entries()) {
            const label = term.label + ', course ' + (index + 1);
            const remove = element('button', 'Remove', 'secondary');
            remove.type = 'button';
            remove.setAttribute('aria-label', 'Remove ' + label);
            remove.addEventListener('click', () => editFutureTerms(() => {
                term.courses.splice(index, 1);
            }, () => container.querySelectorAll('.add-course')[termIndex]));
            rows.append(
                draftInput({ value: course.code, label: 'Course code, ' + label, placeholder: 'Optional', onChange: value => { course.code = value; } }),
                draftInput({ value: course.units, label: 'Units, ' + label, placeholder: '3', kind: 'units', onChange: value => { course.units = value; } }),
                gradeInput(course.grade, 'Grade, ' + label, value => { course.grade = value; }),
                remove,
            );
        }
        panel.append(rows);

        const add = element('button', 'Add hypothetical course', 'secondary add-course');
        add.type = 'button';
        add.addEventListener('click', () => editFutureTerms(() => {
            term.courses.push({ code: '', units: '', grade: '' });
        }, () => container.children[termIndex].querySelectorAll('input')[3 * (term.courses.length - 1)]));
        panel.append(add);
        return panel;
    }));
    if (!currentDraft.hypotheticalTerms.length) {
        container.append(element('p', 'Add a future term to estimate how new courses would affect your CGPA.', 'hint'));
    }
}

function initScenario() {
    const suggestions = byId('grade-suggestions');
    for (let step = 0; step <= 8; step += 1) suggestions.append(new Option('', (step / 2).toFixed(1)));
    byId('reset-draft').addEventListener('click', () => {
        currentDraft = structuredClone(EMPTY_DRAFT);
        renderSavedCourses();
        renderFutureTerms();
        byId('what-if-button').focus();
        void saveDraft(true);
    });
    byId('add-future-term').addEventListener('click', () => editFutureTerms(() => {
        const used = new Set(currentDraft.hypotheticalTerms.map(term => term.label));
        let number = currentDraft.hypotheticalTerms.length + 1;
        while (used.has('Future term ' + number)) number += 1;
        currentDraft.hypotheticalTerms.push({
            label: 'Future term ' + number,
            courses: [{ code: '', units: '', grade: '' }],
        });
    }, () => byId('future-terms').lastElementChild.querySelector('input')));
}
