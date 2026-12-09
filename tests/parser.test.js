const assert = require('node:assert/strict');
const { test } = require('node:test');
const { parseReport } = require('../src/content/parser');

const headers = ['COURSE CODE', 'COURSE TITLE', 'SECTION', 'UNITS', 'MIDTERM', 'FINAL'];
const row = ['CCS0101', ' Design   Thinking ', 'TS21', '3', '4.0', ''];
const term = '1 - 20262027';

function report({ active = term, loaded = term, columns = headers, rows = [row], hasTable = true } = {}) {
    return {
        querySelector(selector) {
            if (selector.startsWith('select')) {
                return { value: active, querySelector: () => ({ value: loaded }) };
            }
            if (!hasTable) return null;
            return {
                querySelectorAll(selector) {
                    return selector === 'thead th'
                        ? columns.map(textContent => ({ textContent }))
                        : rows.map(cells => ({
                            cells: cells.map(textContent => ({ textContent, colSpan: 1, rowSpan: 1 })),
                        }));
                },
            };
        },
    };
}

test('extracts raw marks and identifies the loaded term before form submission', () => {
    const parsed = parseReport(report({ active: '3 - 20252026' })).term;
    assert.equal(parsed.key, '20262027-1');
    assert.deepEqual(parsed.courses, [{
        code: 'CCS0101', title: 'Design Thinking', section: 'TS21', units: 3, midterm: '4.0', final: '',
    }]);
});

test('maps named headers and supports an explicitly verified in-page term', () => {
    const parsed = parseReport(report({ columns: [...headers].reverse(), rows: [[...row].reverse()] }), '3 - 20252026').term;
    assert.equal(parsed.key, '20252026-3');
    assert.equal(parsed.courses[0].code, 'CCS0101');
    assert.equal(parsed.courses[0].units, 3);
});

test('rejects malformed or empty captures and accepts complete rows with blank marks', () => {
    assert.equal(parseReport(report({ hasTable: false })).reason, 'no_table');
    assert.equal(parseReport(report({ loaded: '1 - 20262028' })).reason, 'no_term');
    assert.equal(parseReport(report({ columns: headers.slice(0, -1) })).reason, 'parse_error');
    assert.equal(parseReport(report({ rows: [row.slice(0, -1)] })).reason, 'parse_error');
    assert.equal(parseReport(report({ rows: [['A1', 'Course', 'A', '3x', '', '']] })).reason, 'invalid_units');
    assert.equal(parseReport(report({ rows: [] })).reason, 'empty_table');
    assert.equal(parseReport(report({ rows: [['A1', 'Course', 'A', '3', '', '']] })).term.courses[0].final, '');
});

test('the capture script waits for replacement rows after an in-page term selection', () => {
    const fs = require('node:fs');
    const vm = require('node:vm');
    const cell = textContent => ({ textContent, colSpan: 1, rowSpan: 1 });
    const select = {
        value: term,
        querySelector: () => ({ value: term }),
        contains: target => target === select,
    };
    let courseRows = [{ cells: row.map(cell) }];
    const table = {
        querySelectorAll: selector => selector === 'thead th' ? headers.map(cell) : courseRows,
        contains: target => target === table,
    };
    let observe;
    let flush;
    const sent = [];
    const context = vm.createContext({
        document: { body: {}, querySelector: selector => selector.startsWith('select') ? select : table },
        window: { addEventListener() {} },
        chrome: { runtime: { sendMessage: async message => { sent.push(message.result); return { ok: true }; } } },
        MutationObserver: class {
            constructor(callback) { observe = callback; }
            observe() {}
        },
        clearTimeout() {},
        setTimeout(callback) { flush = callback; },
    });
    for (const file of ['parser.js', 'capture.js']) {
        vm.runInContext(fs.readFileSync(require.resolve('../src/content/' + file), 'utf8'), context);
    }
    assert.equal(sent.length, 1);
    assert.equal(sent[0].term.key, '20262027-1');

    select.value = '3 - 20252026';
    observe([{ target: select }]);
    flush();
    assert.equal(sent.length, 1);

    courseRows = [{ cells: ['DEMO101', 'Fictional course', 'A', '2', '3.5', '4.0'].map(cell) }];
    observe([{ target: table }]);
    flush();
    assert.equal(sent.length, 2);
    assert.equal(sent[1].term.key, '20252026-3');
    assert.equal(sent[1].term.courses[0].code, 'DEMO101');
});
