function renderTrend(terms) {
    const plot = byId('trend-chart');
    plot.replaceChildren();
    if (terms.some(term => term.runningCgpa !== null)) {
        plot.append(trendChart(terms));
    } else {
        plot.append(element('p', 'No grades contributing to the trend yet.', 'hint'));
    }
    const table = element('table', '', 'trend-table');
    table.setAttribute('aria-label', 'Term GPA and running CGPA');
    const header = table.createTHead().insertRow();
    for (const label of ['Term', 'GPA', 'Term units', 'CGPA', 'Running units']) {
        const cell = element('th', label);
        cell.scope = 'col';
        header.append(cell);
    }

    const body = table.createTBody();
    for (const term of terms) {
        const row = body.insertRow();
        const label = element('th', term.label);
        label.scope = 'row';
        row.append(label);
        const termGpa = row.insertCell();
        const termUnits = row.insertCell();
        const cumulativeGpa = row.insertCell();
        termGpa.textContent = formatGrade(term.gpa);
        termUnits.textContent = formatUnits(term.units);
        cumulativeGpa.textContent = formatGrade(term.runningCgpa);
        row.insertCell().textContent = formatUnits(term.runningUnits);
        if (term.provisional) termGpa.append(element('span', 'Provisional', 'flag'));
        if (term.runningProvisional) cumulativeGpa.append(element('span', 'Provisional', 'flag'));
    }
    byId('trend-table').replaceChildren(table);
}

function svgElement(tag, attributes, text = '') {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    if (text) node.textContent = text;
    return node;
}

function trendChart(terms) {
    const width = Math.max(420, 54 * terms.length + 32);
    const x = index => 50 + (terms.length === 1 ? (width - 92) / 2 : index * (width - 92) / (terms.length - 1));
    const y = grade => 130 - grade * 28;
    const chart = svgElement('svg', {
        width, height: 156, viewBox: '0 0 ' + width + ' 156', role: 'img',
        'aria-label': 'Term GPA and running CGPA on a zero to four scale. Exact values are in the following table.',
    });

    for (let mark = 0; mark <= 4; mark += 1) {
        chart.append(
            svgElement('line', { x1: 30, x2: width - 12, y1: y(mark), y2: y(mark), class: 'chart-grid' }),
            svgElement('text', { x: 20, y: y(mark) + 3, 'text-anchor': 'end' }, mark.toFixed(1)),
        );
    }
    terms.forEach((term, index) => {
        const year = term.academicYear;
        const label = year.slice(2, 4) + '\u2013' + year.slice(6, 8) + ' T' + term.trimester;
        chart.append(svgElement('text', { x: x(index), y: 148, 'text-anchor': 'middle' }, label));
    });

    const series = [
        { value: 'gpa', provisional: 'provisional', style: 'term-line', caption: 'Term GPA' },
        { value: 'runningCgpa', provisional: 'runningProvisional', style: 'cumulative-line', caption: 'Running CGPA' },
    ];
    for (const { value, provisional, style, caption } of series) {
        let previous = false;
        const segments = terms.map((term, index) => {
            const grade = term[value];
            if (grade === null) {
                previous = false;
                return '';
            }
            const command = previous ? 'L' : 'M';
            previous = true;
            return command + x(index) + ' ' + y(grade);
        });
        chart.append(svgElement('path', { d: segments.join(' '), class: 'chart-series ' + style }));
        terms.forEach((term, index) => {
            const grade = term[value];
            if (grade === null) return;
            const point = svgElement('circle', {
                cx: x(index), cy: y(grade), r: value === 'gpa' ? 5.5 : 3.5,
                class: 'chart-point ' + style + (term[provisional] ? ' provisional-point' : ''),
            });
            const label = term.label + ' \u00b7 ' + caption + ' ' + formatGrade(grade);
            point.append(svgElement('title', {}, label + (term[provisional] ? ' (provisional)' : '')));
            chart.append(point);
        });
    }
    return chart;
}
