const byId = id => document.getElementById(id);
const formatGrade = grade => grade === null || grade === undefined ? '\u2014' : grade.toFixed(2);
const formatUnits = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 4 }).format;
const formatDate = new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
}).format;

const captureErrors = {
    no_table: 'SOLAR did not show a grades table. Reopen the Grade Report and submit a term.',
    empty_table: 'SOLAR returned no course rows. Submit a term with courses to capture it.',
    no_term: 'The displayed term could not be verified. Select a term in SOLAR and press Submit.',
    parse_error: 'The Grade Report layout could not be read. Saved grades are still available.',
    invalid_units: 'A course has unreadable units. Saved grades are still available.',
};
const exclusionLabels = {
    course_code: 'Excluded by course code', special: 'special marks', blank: 'not posted',
    unknown: 'unrecognized marks', no_units: 'zero units',
};
const termSelect = byId('gpa-term');
const views = ['overview', 'terms', 'trend', 'what-if'];
let state = {};
let view = 'overview';
let loaded = false;

function text(id, value) {
    byId(id).textContent = value;
}

function showNotice(message) {
    text('capture-error', message);
    byId('capture-error').hidden = !message;
}

function switchView(next) {
    view = next;
    const hasTerms = Boolean(Object.keys(state.terms ?? {}).length);
    const ready = byId('loading').hidden;
    byId('empty').hidden = !ready || hasTerms || view === 'what-if';
    for (const panel of views) {
        const active = panel === view;
        byId(panel + '-button').setAttribute('aria-pressed', active);
        byId(panel).hidden = !active || !ready || (!hasTerms && panel !== 'what-if');
    }
}

function render() {
    const grades = calculateGrades(Object.values(state.terms ?? {}), state.settings);
    const newestFirst = [...grades.terms].reverse();
    const term = grades.terms.find(item => item.key === (state.ui?.selectedGpaTermKey ?? state.lastViewedTermKey))
        ?? newestFirst[0];

    byId('loading').hidden = true;
    text('term-count', term ? newestFirst.length + (newestFirst.length === 1 ? ' term saved' : ' terms saved') : '');
    switchView(view);

    const last = state.lastCapture;
    showNotice(last && !last.ok ? captureErrors[last.reason] ?? 'The Grade Report could not be captured.' : '');
    const lastViewed = state.terms?.[state.lastViewedTermKey];
    byId('last-viewed').hidden = !(last?.ok && lastViewed);
    if (last?.ok && lastViewed) {
        text('last-viewed', 'Last viewed ' + lastViewed.label + ' \u00b7 ' + dateLabel(last.at));
    }
    renderScenario(grades, state.settings, state.whatIfDraft);
    if (!term) return;

    termSelect.replaceChildren(...newestFirst.map(item => new Option(item.label, item.key)));
    termSelect.value = term.key;
    text('gpa', formatGrade(term.gpa));
    text('gpa-units', formatUnits(term.units) + ' counted units');
    text('cgpa', formatGrade(grades.cgpa));
    text('total-units', formatUnits(grades.totalUnits));
    byId('gpa-provisional').hidden = !term.provisional;
    byId('cgpa-provisional').hidden = !grades.provisional;
    byId('units-provisional').hidden = !grades.provisional;
    text('coverage', grades.coverage ? 'Includes grades through ' + grades.coverage.label : 'No grades contributing to CGPA yet.');
    text('changed-at', grades.contributingChangedAt ? 'Contributing terms last changed ' + dateLabel(grades.contributingChangedAt) : '');

    const exclusions = Object.entries(grades.exclusions).map(([kind, count]) => count + ' ' + exclusionLabels[kind]);
    byId('exclusions').hidden = !exclusions.length;
    text('exclusion-list', exclusions.join(' \u00b7 '));
    renderTerms(newestFirst);
    renderTrend(grades.terms);
}

function dateLabel(timestamp) {
    return formatDate(new Date(timestamp)) + ' PHT';
}

function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    if (className) node.className = className;
    return node;
}

function renderTerms(terms) {
    const panel = byId('terms');
    const open = new Set(Array.from(panel.querySelectorAll('details[open]'), card => card.dataset.key));
    panel.replaceChildren(...terms.map(term => {
        const card = element('details', '', 'term-card');
        card.dataset.key = term.key;
        card.open = open.has(term.key);
        const name = element('span', term.label, 'term-name');
        const summary = element('summary');
        summary.append(name);
        const gpa = 'GPA ' + formatGrade(term.gpa) + (term.provisional ? ' (provisional)' : '');
        const units = formatUnits(term.units) + ' term units \u00b7 ' + formatUnits(term.runningUnits) + ' running units';
        summary.append(element('span', gpa + ' \u00b7 ' + units, 'term-meta'));
        summary.append(element('span', term.courses.length + ' courses \u00b7 Changed ' + dateLabel(term.capturedAt), 'term-meta'));

        const wrapper = element('div', '', 'course-table');
        const table = element('table');
        table.setAttribute('aria-label', 'Courses for ' + term.label);
        const headers = table.createTHead().insertRow();
        for (const label of ['Course', 'Units', 'Midterm', 'Final', 'Points', 'Status']) {
            const header = element('th', label);
            header.scope = 'col';
            headers.append(header);
        }
        const body = table.createTBody();
        for (const course of term.courses) {
            const row = body.insertRow();
            if (course.result.points === undefined) row.className = 'excluded';
            row.insertCell().append(element('strong', course.code), element('span', course.title, 'course-title'));
            for (const value of [formatUnits(course.units), course.midterm, course.final, formatGrade(course.result.points), course.result.label + (course.result.unusual ? ' (unusual mark)' : '')]) {
                row.insertCell().textContent = value || '\u2014';
            }
        }
        wrapper.append(table);
        card.append(summary, wrapper);
        return card;
    }));
}

for (const panel of views) {
    byId(panel + '-button').addEventListener('click', () => switchView(panel));
}
initScenario();
termSelect.addEventListener('change', async () => {
    try {
        const response = await chrome.runtime.sendMessage({ type: 'selectTerm', key: termSelect.value });
        if (!response?.ok) throw new Error();
    } catch {
        render();
        showNotice('The term selection could not be saved. Try again.');
    }
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) {
        loaded = true;
        state = changes[STORAGE_KEY].newValue ?? {};
        render();
    }
});

chrome.storage.local.get(STORAGE_KEY).then(data => {
    if (loaded) return;
    state = data[STORAGE_KEY] ?? {};
    render();
}).catch(() => {
    if (loaded) return;
    byId('loading').hidden = true;
    showNotice('Saved grades could not be loaded. Reopen the popup to try again.');
});
