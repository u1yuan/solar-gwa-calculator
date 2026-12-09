# Phase 1 · Live Grade Report verification

Checked all seven available terms in a signed-in SOLAR report on December 9, 2026. The companion HTML fixtures reproduce the form and table structure with fictional course results. They omit the student profile and portal scripts.

| Item | Verified on SOLAR |
| --- | --- |
| Report URL | `https://solar.feutech.edu.ph/student/grades` on the initial visit and after term submissions. The verified path has no numeric suffix. |
| Term control | `select#school_year`, also `select[name="school_year"]`. The placeholder has an empty value. |
| Term identity | The option label and raw `value` use `1 - 20262027` format. The response marks its term with `option[selected]`. |
| Submit | `button#submit[type="submit"]` in `form.standard-form[method="post"]`. The form has no `action` attribute. |
| Table | `table#gradesTable` with `thead tr th` and `tbody tr td`. |
| Headers | `COURSE CODE`, `COURSE TITLE`, `SECTION`, `UNITS`, `MIDTERM`, `FINAL`, in that order. |
| Course rows | Six cells. Units appeared as integers. Marks appeared as one-decimal text with surrounding whitespace in the markup. |

Selecting an older term changed the dropdown immediately while the original rows stayed visible. Pressing Submit replaced the document at the same URL and displayed the submitted term's rows. The loaded option's `selected` attribute identifies the report during that interval. Capture on document load and avoid committing a snapshot from a dropdown change alone. Any future in-page fallback needs evidence that the rows correspond to the new term.

## Observed course codes and marks

| Course | Code |
| --- | --- |
| Physical Education 1 | `GED0004` |
| Physical Education 2 | `GED0015` |
| Physical Education 3 | `GED0023` |
| Civic Welfare Training Service 1 | `NSTP1` |
| Civic Welfare Training Service 2 | `NSTP2` |

Use exact-code defaults for the three verified PE codes and keep the `NSTP` rule for the two verified NSTP codes. A blanket `GED` prefix would cover courses beyond the verified PE list. The reports displayed `1.0`, `1.5`, `2.0`, `2.5`, `3.0`, `3.5`, `4.0`, and `9.0`. The observed `9.0` appeared in midterm cells.

## Assumptions still open

- The available reports did not establish the markup for an empty report or an unposted mark. Blank finals, all-blank terms, and disappearing posted grades still need synthetic test cases.
- The reports did not confirm `0.0`, `0.5`, `5.0`, `6.0`, `7.0`, `8.0`, `9.5`, letter marks, or decimal increments beyond half steps. The approved calculation rules govern those cases.
- Other PE and NSTP codes, institutional GWA rules, and numeric grades for non-graded courses remain unverified.
- The PRD's numeric URL suffix, generic table fallback, and student-name selector remain unverified. Capture can use the observed table ID, named headers, and server-selected term without reading the student name.

Fixtures are under `tests/fixtures/`. To reproduce the pre-submit state, open either fixture and select the other term without submitting. The dropdown value changes while `option[selected]` and the course rows still identify the fixture's loaded report. Open the other fixture directly to emulate the next document.
