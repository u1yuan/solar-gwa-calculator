const QUIET_MS = 500;
let loadedValue;
let lastTable;
let lastRows = [];
let lastSignature;
let loadedCourses;
let pendingCapture;

async function sendCapture(result) {
    try {
        const response = await chrome.runtime.sendMessage({ type: 'capture', result });
        if (!response?.ok) throw new Error(response?.error || 'The capture could not be saved.');
        return true;
    } catch (error) {
        console.error('SOLAR Grades:', error.message);
        return false;
    }
}

function capture(entered = false) {
    const select = document.querySelector(TERM_SELECTOR);
    const table = document.querySelector(TABLE_SELECTOR);
    const rows = Array.from(table?.querySelectorAll('tbody tr') ?? []);
    const responseValue = select?.querySelector('option[selected]')?.value;
    const replacedRows = rows.length > 0 && (table !== lastTable || lastRows.every(row => !rows.includes(row)));

    // The portal changes the dropdown before submitting the old document.
    // An in-page switch needs matching response markup or replacement course rows.
    if (loadedValue === undefined) {
        loadedValue = responseValue ?? select?.value;
    }

    let result = parseReport(document, loadedValue);
    let courses = result.term && JSON.stringify(result.term.courses);
    const requestedValue = select?.value;
    if (requestedValue && requestedValue !== loadedValue && result.term) {
        const changed = Boolean(loadedCourses && courses !== loadedCourses);
        const confirmedResponse = requestedValue === responseValue && (replacedRows || changed);
        if (confirmedResponse || (replacedRows && changed)) {
            result = parseReport(document, requestedValue);
            if (result.term) loadedValue = requestedValue;
        } else if (changed) {
            result = { reason: 'no_term' };
        }
    }

    const signature = JSON.stringify(result);
    if (entered || signature !== lastSignature) {
        lastSignature = signature;
        void sendCapture(result).then(saved => {
            if (!saved && lastSignature === signature) lastSignature = undefined;
        });
    }
    if (result.term) loadedCourses = courses;
    lastTable = table;
    lastRows = rows;
}

function reportChanged(records) {
    const table = document.querySelector(TABLE_SELECTOR);
    const select = document.querySelector(TERM_SELECTOR);
    if (table !== lastTable || records.some(record => table?.contains(record.target) || select?.contains(record.target))) {
        clearTimeout(pendingCapture);
        pendingCapture = setTimeout(capture, QUIET_MS);
    }
}

capture(true);
new MutationObserver(reportChanged).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['id', 'selected', 'value'],
});
window.addEventListener('pageshow', event => {
    if (event.persisted) capture(true);
});
