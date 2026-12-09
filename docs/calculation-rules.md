# Calculation Rules

SOLAR Grades uses the same unit-weighted calculation for term GPA and cumulative GPA. Each saved row represents a course attempt, so every counted retake contributes its own points and units.

- Numeric finals from 0 to 4 take priority. Marks of 0 and 0.5 count as zero points with the course units.
- A blank final allows a numeric midterm to count. The result is provisional while any contributing attempt uses a midterm.
- Special marks (6, 7, 8, 9, INC, and 9.5), unknown marks, and courses with no usable grade contribute zero units.
- PE courses, including `GED0004`, `GED0015`, and `GED0023`, follow the same grading rules as other courses.
- Courses matching `NSTP` or `NSTPCWTS` are excluded by default. Explicit course-code settings still apply.
- Total units taken is the CGPA denominator. GPA and CGPA display to two decimal places.

The popup recalculates saved terms when it opens. The trend and What-if projections use the same inclusion rules and unit weighting. The CGPA coverage label names the newest contributing academic term. Its change timestamp comes from the most recently changed contributing term snapshot. Unchanged revisits update the GPA focus and last-viewed timestamp.

See [PRD section 7](../PRD.md#7-cgpa-calculation-spec) for the worked example and [live report verification](grade-report-verification.md) for the observed codes and grade formats.
