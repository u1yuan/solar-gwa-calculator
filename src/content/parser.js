const REPORT_URL = 'https://solar.feutech.edu.ph/student/grades';
const TERM_SELECTOR = 'select#school_year, select[name="school_year"]';
const TABLE_SELECTOR = 'table#gradesTable';
const COLUMNS = {
    'COURSE CODE': 'code',
    'COURSE TITLE': 'title',
    SECTION: 'section',
    UNITS: 'units',
    MIDTERM: 'midterm',
    FINAL: 'final',
};

function normalizeCell(value) {
    return value.replace(/\s+/g, ' ').trim();
}

function parseReport(root, termValue) {
    const table = root.querySelector(TABLE_SELECTOR);
    if (!table) return { reason: 'no_table' };

    const select = root.querySelector(TERM_SELECTOR);
    termValue ??= select?.querySelector('option[selected]')?.value ?? select?.value;
    const match = termValue?.match(/^\s*([1-3])\s*-\s*(\d{4})(\d{4})\s*$/);
    if (!match || Number(match[3]) !== Number(match[2]) + 1) return { reason: 'no_term' };

    const headers = Array.from(table.querySelectorAll('thead th'), cell => normalizeCell(cell.textContent).toUpperCase());
    const positions = Object.entries(COLUMNS).map(([header, field]) => [field, headers.indexOf(header)]);
    if (positions.some(([, index]) => index === -1)) return { reason: 'parse_error' };

    const courses = [];
    for (const row of table.querySelectorAll('tbody tr')) {
        if (!Array.from(row.cells).some(cell => normalizeCell(cell.textContent))) continue;
        if (row.cells.length === 1 && row.cells[0].colSpan === headers.length) continue;
        if (row.cells.length !== headers.length || Array.from(row.cells).some(cell => cell.colSpan > 1 || cell.rowSpan !== 1)) {
            return { reason: 'parse_error' };
        }

        const course = Object.fromEntries(positions.map(([field, index]) => [field, normalizeCell(row.cells[index].textContent)]));
        if (!course.code || !course.title) return { reason: 'parse_error' };
        if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(course.units)) return { reason: 'invalid_units' };
        course.units = Number(course.units);
        if (!Number.isFinite(course.units)) return { reason: 'invalid_units' };
        courses.push(course);
    }
    if (!courses.length) return { reason: 'empty_table' };

    const [, trimester, start, end] = match;
    const academicYear = start + end;
    return {
        term: {
            key: academicYear + '-' + trimester,
            termValue: normalizeCell(termValue),
            trimester: Number(trimester),
            academicYear,
            label: 'AY ' + start + '\u2013' + end + ' \u00b7 Term ' + trimester,
            courses,
            sourceUrl: REPORT_URL,
        },
    };
}

if (typeof module !== 'undefined') module.exports = { parseReport };
