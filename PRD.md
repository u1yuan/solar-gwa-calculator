# PRD: SOLAR Grades Extension (personal Chrome extension, Manifest V3)

| | |
|---|---|
| **Owner / sole user** | Juan (BS Computer Science, Data Science, FEU Tech) |
| **Status** | Draft v0.2, for Juan's review |
| **Date** | Wed Dec 9, 2026 (PHT) |
| **Inputs** | `/workspace/solar-grade-report/NOTES.md`; third-party extension "FEU Tech GWA Tracker" v3.0.0 (`/workspace/solar-grade-report/gwa-ext/`); Juan's decisions D1–D10 (see §0) |

> **Changelog**
> - **v0.2, Dec 9, 2026 (PHT):** Juan's answers added as binding decisions D7–D10. Failed grades count as 0 grade points, and their units still count. Units are tallied across captured terms. Every retake attempt counts, both its grade and its units. The popup shows three headline numbers: **GPA**, **CGPA** and **Total units taken**. OQ-1 and OQ-5 are closed. New OQ-10 asks what "total units taken" should include.
> - v0.1, Dec 9, 2026 (PHT): first draft.

> **Selector caveat:** Every SOLAR selector and URL in this PRD comes from a third-party extension's code, not from SOLAR itself, because SOLAR redirects unsigned visitors to Microsoft login. **All of them must be checked against the live Grade Report page before building** (Milestone M1).

---

## 0. Decisions already made by Juan

| # | Decision |
|---|---|
| D1 | Personal use only. No Web Store release. Load it unpacked. |
| D2 | Save in the browser (`chrome.storage.local`), with JSON and CSV export. |
| D3 | Auto-save whichever term he opens on the Grade Report. |
| D4 | CGPA uses final grades, with midterms as provisional. Count eligible PE grades and exclude NSTP by default. |
| D5 | Everything shows in the extension popup only. |
| D6 | v1 extras: term-by-term GPA with a CGPA trend, and a what-if calculator. |
| D7 | **A failed grade = 0 grade points.** The failing marks are 0.0 (and 0.5 if SOLAR ever shows it, which is unconfirmed). **Their units still count** in the weighted denominator and in the unit tally. (Resolves OQ-1.) |
| D8 | **Tally units going forward.** Keep a running unit tally that covers every captured term. |
| D9 | **Retakes: every attempt counts.** Each attempt's grade goes into the GPA/CGPA, and its units are added to total units taken. |
| D10 | **The popup prominently shows three headline numbers:** GPA (the term GPA of the most recently captured term, with a term selector), CGPA (across all saved terms), and Total units taken. |

---

## 1. Overview and problem

SOLAR (`https://solar.feutech.edu.ph`) shows one trimester of grades at a time on its Grade Report page. It shows no CGPA, trend, or projection that we know of. To know his cumulative standing, Juan has to copy grades out of each term by hand and compute the average himself.

**The idea:** a Chrome extension that reads the grades from the Grade Report page Juan is already viewing, saves them in the browser, and keeps his GPA, CGPA, total units taken, trend, and what-if projections up to date in the popup.

**Reference: "Canvas Quiz Fetch".** Juan wants this to work "kinda like" Canvas Quiz Fetch, a Chrome Web Store extension by Wayne (Manifest V3). According to its store listing, it "automatically capture[s] and organize[s] Canvas LMS quiz questions while you take quizzes," tracks answers and scores, and exports to the clipboard or an HTML file. The part borrowed here is the **capture-as-you-browse idea**: data on the page you visit is picked up automatically and kept locally for later review. No other Canvas Quiz Fetch feature is assumed or copied.

**Key difference from the third-party "FEU Tech GWA Tracker":** that extension has a "Sync all terms" button that POSTs to SOLAR once per term. **This extension never sends requests to SOLAR.** It only reads the page Juan loads himself.

---

## 2. Goals and non-goals

### Goals
- G1. Automatically capture the term shown on the Grade Report, without Juan clicking anything.
- G2. Keep one saved copy per term. Re-opening a term updates that copy in place.
- G3. Show accurate unit-weighted GPA and CGPA using finals first and midterms as provisional. Count eligible PE grades, exclude NSTP by default, count failed grades as 0 with their units, and count every retake attempt.
- G3a. Tally and show **total units taken** across all captured terms, using the same set of courses as the CGPA (§7.5).
- G4. Show per-term GPA and a CGPA trend.
- G5. Let Juan try projected grades and see the resulting CGPA.
- G6. Let him export his data as JSON and CSV, and restore it from JSON.

### Non-goals (out of scope for v1)
- Dean's List or Latin honors tracking.
- Highlighting what changed between captures.
- Notifications.
- Cloud sync, or syncing between devices.
- Notion or Google Sheets integration.
- Publishing to the Chrome Web Store.
- Crawling or fetching all terms ("sync all"). No requests from the extension to SOLAR.
- Injected panels or UI on the SOLAR page.
- Supporting other browsers or other students.

---

## 3. Users

| User | Notes |
|---|---|
| Juan | The only user. A 3rd-year BSCS (Data Science) student at FEU Tech. Uses Chrome on his own computer and is comfortable loading an unpacked extension. |

---

## 4. User stories

| ID | Story |
|---|---|
| US1 | As Juan, I open the Grade Report for a term and the extension saves it automatically, so I don't have to remember to press anything. |
| US2 | As Juan, I switch the term dropdown and the newly shown term is saved or updated automatically. |
| US3 | As Juan, I re-open a term whose grades were updated (for example, finals got posted) and the saved copy is replaced, with a new `capturedAt`. |
| US4 | As Juan, I click the extension icon and see three headline numbers at a glance: my GPA for the latest term, my CGPA, and my total units taken, with a provisional marker where it applies. |
| US5 | As Juan, I see each saved term with its GPA, units, and when it was captured. |
| US6 | As Juan, I see a chart of how my CGPA changed term by term. |
| US7 | As Juan, I enter projected grades for my current courses or a hypothetical future term and see my projected CGPA. |
| US8 | As Juan, I export all my grades as JSON or CSV for my own records. |
| US9 | As Juan, I restore my data from a JSON export after reinstalling or moving to another computer. |
| US10 | As Juan, I change which course-code prefixes and exact codes to exclude if the defaults are wrong. |
| US11 | As Juan, I pick another saved term from a selector and see that term's GPA and units. |
| US12 | As Juan, I fail a course and retake it later, and both attempts count: both grades go into my CGPA and both sets of units go into my total units taken. |

---

## 5. Functional requirements (MoSCoW)

Priority: **M**ust / **S**hould / **C**ould / **W**on't (v1).

### 5.1 Capture and storage

| ID | Priority | Requirement |
|---|---|---|
| FR-01 | M | A content script runs on `https://solar.feutech.edu.ph/student/grades/*` at `document_idle`. It parses the Grade Report and saves the term that's currently displayed. |
| FR-02 | M | When Juan switches terms with the dropdown (a form POST that reloads the same URL), the new page load triggers capture again automatically. |
| FR-03 | M | If the page changes the displayed term without reloading (detected through a `MutationObserver` on the table or the dropdown), capture runs again. This is a fallback, in case the page isn't a full reload. |
| FR-04 | M | Re-capturing a term that was already saved **replaces** its course list and sets `capturedAt` to now. There are no duplicate terms. |
| FR-05 | M | The extension never sends its own HTTP requests to SOLAR. It has no fetch-all-terms, no POSTs, and no background polling. |
| FR-06 | M | Store data in `chrome.storage.local`. |
| FR-07 | M | Don't overwrite a saved term with an empty or invalid capture: grades table missing, zero course rows, or the term couldn't be determined. Record the failure in `lastCapture` so the popup can show it. |
| FR-08 | M | Don't capture when the page isn't the Grade Report, for example after a redirect to the Microsoft login or `/connect/azure` because the session expired. |
| FR-09 | S | Don't write to storage if the parsed course list is identical to the saved one (same codes, sections, units, midterms and finals). `capturedAt` then means "last time this data changed." **Open:** should it instead mean "last seen"? See OQ-7. |
| FR-10 | S | If a saved term had posted finals and the new capture has them blank (for example, a temporary 9.5 tuition hold), still replace it, as FR-04 says, but flag it in the popup: "Term X lost posted grades since last capture." |
| FR-11 | C | Allow deleting a single saved term from the popup, with a confirm step. |

### 5.2 CGPA and GPA

| ID | Priority | Requirement |
|---|---|---|
| FR-20 | M | Compute a unit-weighted CGPA across all saved terms, using each course's final grade. |
| FR-21 | M | If a course's final is blank and its midterm is a numeric 0.0–4.0 grade, use the midterm as **provisional**. Mark the CGPA and that term's GPA as provisional whenever at least one midterm was used. |
| FR-22 | M | Count PE under the usual grade rules and exclude courses by a configurable list of course-code prefixes (default `NSTP`, `NSTPCWTS`) plus an exact-code list. Saved terms recalculate with these rules when the popup opens. See §7.3. |
| FR-23 | M | Exclude the special values 6.0 (passed), 7.0 (dropped), 8.0 (credited), 9.0 / `INC` (incomplete) and 9.5 (hold), and blanks. |
| FR-24 | M | Count numeric grades from 0.0 to 4.0. A failing mark (**0.0**, and **0.5** if SOLAR ever shows it) is counted as **0 grade points**. The course's **units still count** in the denominator and in total units taken (D7, §7.1). |
| FR-25 | M | Compute a per-term GPA with the same rules. |
| FR-26 | M | Compute **total units taken**: the sum of units of every counted course attempt across all saved terms, which is the same set as the CGPA denominator (§7.5). Show it as a headline number, and per term as a running tally. Also count, per category, the courses left out and why. |
| FR-27 | M | **Retakes (D9):** if the same course code appears in more than one term, **every attempt counts**. Each attempt's grade goes into the GPA/CGPA, and each attempt's units go into total units taken. Nothing is merged or replaced. A small informational "retake" / "earlier attempt" marker (Could) may be shown, and it never changes the math. |
| FR-28 | M | **Headline numbers (D10):** the Overview shows **GPA**, **CGPA** and **Total units taken** prominently. GPA is the term GPA of the most recently captured term (by `capturedAt`). A term selector lets Juan view any other saved term's GPA and units. The selection is stored as `ui.selectedGpaTermKey` and resets to the latest captured term on the next capture. |
| FR-29 | M | **Units tally going forward (D8):** each newly captured term adds its counted units to total units taken. Re-capturing a term replaces that term's contribution, so units are never double-counted. |

### 5.3 Trend and what-if

| ID | Priority | Requirement |
|---|---|---|
| FR-30 | M | Term-by-term GPA list in chronological order (academic year, then trimester). |
| FR-31 | M | CGPA trend: a simple inline SVG line chart in the popup. Each point is the running CGPA after that term, plotted over term labels. Provisional points are drawn hollow or dashed. No chart library, and no remote code. |
| FR-40 | M | What-if calculator. **Mode A:** override the projected grade of any saved course, for example a current course whose final isn't posted, or a blank one. **Mode B:** add a hypothetical future term with courses (units plus projected grade). |
| FR-41 | M | The what-if shows the projected CGPA, the difference from the current CGPA, and **projected total units taken**. It uses the same inclusion rules (eligible PE counts, NSTP excluded by default, special values excluded, fails = 0 with units, all retakes counted). A projected failed grade is entered as 0. |
| FR-42 | M | What-if inputs are never written into saved grades. They persist only as `whatIfDraft`, so a half-finished scenario survives closing the popup. A "Reset" button clears it. |
| FR-43 | S | What-if grade input is limited to the valid FEU Tech grade steps (OQ-3). |

### 5.4 Export, import, settings

| ID | Priority | Requirement |
|---|---|---|
| FR-50 | M | Export JSON: the full stored data plus export metadata (§6.2). Downloaded with an `<a download>` link from the popup. |
| FR-51 | M | Export CSV: one row per course (§6.3). |
| FR-52 | S | Import/restore JSON. Validate the schema and `schemaVersion`. Show a summary first (for example, "3 terms will be added, 2 updated"), then apply. Merge mode: an imported term replaces the saved one only if its `capturedAt` is newer. Optionally replace all. |
| FR-53 | M | Settings for editing course-code exclusion prefixes and exact codes, with a reset-to-defaults button. |
| FR-54 | S | "Clear all data", with a typed or double confirm. |

---

## 6. Data model

### 6.1 Stored data (`chrome.storage.local`)

```ts
type TermValue = string;          // SOLAR value "T-YYYYYYYY", e.g. "1-20262027"
type TermKey   = string;          // our key "YYYYYYYY-T",      e.g. "20262027-1"

interface StoredData {
  schemaVersion: 1;
  student: {
    solarId: string | null;       // numeric id from the URL /student/grades/{id}
    name: string | null;          // from ".user-panel .info"
  };
  terms: Record<TermKey, SavedTerm>;
  settings: Settings;
  whatIfDraft: WhatIfDraft | null;
  lastCapture: CaptureStatus | null;   // result of the most recent capture attempt
  ui: UiState;
}

interface UiState {
  selectedGpaTermKey: TermKey | null;  // term shown in the headline GPA; null = most recently captured term
}

interface SavedTerm {
  key: TermKey;
  termValue: TermValue;           // as shown in select#school_year
  trimester: 1 | 2 | 3;
  academicYear: string;           // "20262027"
  label: string;                  // "AY 2026–2027 · Term 1"
  courses: Course[];
  capturedAt: string;             // ISO 8601 with offset, e.g. "2026-12-09T04:40:00+08:00"
  firstCapturedAt: string;
  sourceUrl: string;              // page URL at capture time
}

interface Course {
  code: string;                   // trimmed, whitespace-collapsed. The same code in another term = a separate attempt (retake), counted separately.
  title: string;
  section: string;
  units: number;                  // parseFloat; 0 if unparseable (flagged)
  midterm: string;                // raw text, e.g. "3.5", "INC", "9.5", ""
  final: string;                  // raw text
}

interface Settings {
  excludePrefixes: string[];      // default ["NSTP", "NSTPCWTS"]
  excludeCodes: string[];         // default []  exact codes, case-insensitive
  includeOverrides: string[];     // default []  exact codes forced back in
}

interface WhatIfDraft {
  overrides: Record<string /* termKey + "|" + code + "|" + section */, string /* grade */>;
  hypotheticalTerms: { label: string; courses: { code: string; units: number; grade: string }[] }[];
  updatedAt: string;
}

interface CaptureStatus {
  at: string;
  ok: boolean;
  termKey: TermKey | null;
  action: "created" | "updated" | "unchanged" | "skipped";
  reason?: "no_table" | "empty_table" | "no_term" | "not_grade_report" | "session_expired" | "parse_error";
  courseCount?: number;
}
```

### 6.2 JSON export

The export wraps the stored data with metadata. It contains grades only, with no cookies, tokens, or session data.

```json
{
  "app": "solar-grades-extension",
  "schemaVersion": 1,
  "exportedAt": "2026-12-09T04:40:00+08:00",
  "student": { "solarId": "…", "name": "…" },
  "terms": { "20262027-1": { "…": "SavedTerm" } },
  "settings": { "excludePrefixes": ["NSTP", "NSTPCWTS"], "excludeCodes": [], "includeOverrides": [] },
  "summary": {                    // derived at export time, for reference only (not read back on import)
    "cgpa": 0, "cgpaProvisional": false,
    "latestTermKey": "20262027-1", "latestTermGpa": 0,
    "totalUnitsTaken": 0
  }
}
```

### 6.3 CSV export (one row per course)

| Column | Example | Notes |
|---|---|---|
| `academic_year` | `2026-2027` | Formatted from `academicYear` |
| `trimester` | `1` | |
| `term_value` | `1-20262027` | SOLAR's raw value |
| `course_code` | `DS101` | As shown on SOLAR |
| `course_title` | `Data Structures` | |
| `section` | `TN21` | |
| `units` | `3` | |
| `midterm` | `3.5` | Raw text |
| `final` | `4.0` | Raw text |
| `grade_used` | `4.0` | The grade that goes into the CGPA, or blank if excluded |
| `grade_source` | `final` / `midterm` / `` | `midterm` means provisional |
| `status` | `counted` / `counted_failed` / `provisional` / `excluded_course_code` / `excluded_special` / `excluded_blank` / `excluded_unknown` | `counted_failed` = failing mark counted as 0 points, units counted |
| `attempt` | `1` / `2` | Informational. 1 = first saved attempt of this course code, 2+ = retake (by term order). Doesn't affect the math. |
| `captured_at` | `2026-12-09T04:40:00+08:00` | |

Encoding: UTF-8 with a BOM, so Excel shows it correctly. RFC 4180 quoting. Fields that start with `=`, `+`, `-` or `@` are prefixed with `'` to block spreadsheet formula injection.

---

## 7. CGPA calculation spec

### 7.1 Grading scale (verified status)

| Finding | Source | Status |
|---|---|---|
| FEU Tech uses a **4.0 scale where higher is better**: A = 4.0 (best), down to D = 1.0 (lowest passing). | gwacalculator.uk FEU Tech page, citing the FEU Tech Student Handbook 2018. Consistent with the GWA Tracker UI ("/ 4.0"). | Likely, from a secondary source |
| The failing grade is **E = 0.5**, not 0.0. | Same secondary source | Likely |
| **0.0** = "No Attendance / Excessive Absences," and the marks 0.0, 6.0, 7.0, 8.0 and 9.0 "carr[y] no grade point." | Same secondary source | Overridden by Juan: **a failed grade = 0**, and its units count (D7). |
| Special values: 6.0 passed (Internship/NSTP/Correlation), 7.0 officially dropped, 8.0 credited, 9.0/INC incomplete. | NOTES.md plus the secondary source | Consistent |
| 9.5 = hidden by tuition hold; blank = not posted. | GWA Tracker code / NOTES.md | Third-party only |

**Rule (D7, binding):** a failing mark counts as **0 grade points**, and its **units still count** in the denominator of the GPA/CGPA and in total units taken.
- Failing mark = **0.0**.
- **0.5:** if SOLAR ever shows 0.5, it is also treated as failed = 0 points. This is **unconfirmed**, since no 0.5 has been seen on SOLAR. It's kept as a note, and the set of failing marks is a single constant (`FAIL_MARKS = [0.0, 0.5]`) so it's easy to change.
- Grades from 1.0 to 4.0 count at face value.

### 7.2 Grade classification

Normalize the text by trimming, collapsing whitespace and comparing case-insensitively.

| Raw text | Kind | Counts? |
|---|---|---|
| `""` (blank), `-`, `—` | `blank` | No |
| numeric `1.0 ≤ g ≤ 4.0` (passing) | `graded` | Yes, at face value |
| `0`, `0.0`, `0.5` (failing marks) | `failed` | Yes: **0 points**, units counted (D7) |
| other numeric `0 < g < 1.0` (e.g. `0.25`, `0.75`) | `graded` | Yes, at face value. These aren't known FEU Tech marks; flagged in the popup. |
| `6`, `6.0` | `passed` | No |
| `7`, `7.0` | `dropped` | No |
| `8`, `8.0` | `credited` | No |
| `9`, `9.0`, `INC` | `inc` | No |
| `9.5` | `hold` | No |
| anything else | `unknown` | No (flagged in the popup) |

### 7.3 Which grade is used, per course

```
pick(course):
  if isExcludedCourse(course.code):            return course_code
  F = classify(course.final)
  M = classify(course.midterm)
  if F in (graded, failed):                    return (points(F), source = final)
  if F == blank and M in (graded, failed):     return (points(M), source = midterm, provisional)
  otherwise:                                   return excluded_<F.kind>   # final posted as special, or nothing usable

points(x) = 0 if x.kind == failed else x.value     # D7: failing marks are worth 0
```

If the final is posted as a special value (for example `INC` or `7.0`), **don't** fall back to the midterm. Only a blank final allows the midterm fallback.

**Course-code exclusions (`isExcludedCourse`).** The code is uppercased, then all spaces, dots and hyphens are removed.

1. If the code is in `settings.includeOverrides`, include it.
2. If it's in `settings.excludeCodes`, exclude it.
3. If it matches a prefix in `settings.excludePrefixes`, followed only by optional digits and an optional letter, exclude it. The default prefixes match codes such as `NSTP1`, `NSTP 2` and `NSTP-CWTS 1`.
4. Otherwise include it.

PE codes such as `PE1`, `PE 2`, `P.E. 3`, and the verified SOLAR codes `GED0004`, `GED0015`, and `GED0023` follow the standard grade rules by default. Explicitly configured exclusions and inclusion overrides still apply.

### 7.4 Formulas

A **counted course attempt** *i* is one row in one saved term that `pick` returns as counted. If the same course code appears in several terms (a retake), **each attempt is a separate *i*** (D9). For each attempt *i*: units *uᵢ*, grade points *gᵢ* (from `pick`, where a failing mark gives 0).

```
Term GPA(t)        = Σ_{i ∈ t} (uᵢ · gᵢ)  /  Σ_{i ∈ t} uᵢ

CGPA               = Σ_{all counted i} (uᵢ · gᵢ)  /  Σ_{all counted i} uᵢ

Running CGPA after term k = Σ_{i in terms 1..k} (uᵢ · gᵢ) / Σ_{i in terms 1..k} uᵢ

Total units taken  = Σ_{all counted i} uᵢ                  (D8)
Running units after term k = Σ_{i in terms 1..k} uᵢ
```

The total units taken is exactly the CGPA's denominator.

- **Provisional flag:** set it if any counted attempt used `source = midterm`. Total units taken gets a **provisional** marker if any counted attempt is provisional.
- **Failed attempts:** add 0 points but their full units. They lower the GPA/CGPA.
- **Retakes:** all attempts are summed. Nothing is replaced or dropped (D9).
- **Rounding:** compute with full precision and display 2 decimal places (round half up). Exports keep 4 decimal places.
- **Empty case:** if the counted units are 0, show "—" instead of a number.
- **CGPA is not the average of term GPAs.** It's recomputed from all course attempts.

### 7.5 Definition: Total units taken

> **Total units taken = Σ units of all counted course attempts across all saved terms.** This is the same set of attempts used in the CGPA.

| Included | Excluded |
|---|---|
| Attempts with a passing final (1.0–4.0), including PE | Course-code exclusions, including NSTP by default |
| **Failed attempts** (0.0, and 0.5 if shown): units counted, 0 points (D7) | Special values 6.0 (passed), 7.0 (dropped), 8.0 (credited), 9.0 / `INC`, 9.5 (hold) |
| **Every retake attempt**, each with its own units (D9) | Blank / not-posted grades (neither final nor midterm usable) |
| Provisional attempts (blank final, numeric midterm): units counted, marked provisional | Unknown grade text |

### 7.6 Worked example (**example data, made up, not Juan's grades**)

The example includes a **failed course** (CS102, final 0.0 in T2) and its **retake** (CS102 again, final 3.0 in T1 of the next AY).

| Term | Code | Units | Midterm | Final | Points used | Why |
|---|---|---|---|---|---|---|
| AY 2025–2026 T1 | MATH101 | 3 | 3.5 | 4.0 | 4.0 (final) | counted |
| AY 2025–2026 T1 | PE1 | 2 | 4.0 | 4.0 | 4.0 (final) | counted |
| AY 2025–2026 T1 | NSTP1 | 3 | — | 6.0 | — | Excluded by course code |
| AY 2025–2026 T1 | ENG101 | 3 | 3.0 | 3.5 | 3.5 (final) | counted |
| AY 2025–2026 T2 | CS102 | 3 | 1.0 | 0.0 | **0** (final, failed) | counted: **failed = 0 points, 3 units counted** |
| AY 2025–2026 T2 | STAT101 | 3 | 3.5 | 7.0 | — | excluded: dropped |
| AY 2026–2027 T1 | CS102 | 3 | 2.0 | 3.0 | 3.0 (final) | counted: **retake, 2nd attempt, counts in full** |
| AY 2026–2027 T1 | DS201 | 3 | 3.5 | *(blank)* | 3.5 (midterm) | **provisional** |
| AY 2026–2027 T1 | ALGO201 | 3 | 3.0 | *(blank)* | 3.0 (midterm) | **provisional** |
| AY 2026–2027 T1 | THESIS1 | 1 | *(blank)* | *(blank)* | — | excluded: blank |

**Term GPAs and term units**
```
T1 2025–26:  points = 3·4.0 + 2·4.0 + 3·3.5 = 12.0 + 8.0 + 10.5       = 30.5
             units  = 3 + 2 + 3                                        = 8
             GPA    = 30.5 / 8                                         = 3.8125 → 3.81

T2 2025–26:  points = 3·0 (CS102 failed)                               = 0.0
             units  = 3                                                = 3
             GPA    = 0.0 / 3                                          = 0.00

T1 2026–27:  points = 3·3.0 (CS102 retake) + 3·3.5 + 3·3.0 = 9.0 + 10.5 + 9.0 = 28.5
             units  = 3 + 3 + 3                                        = 9
             GPA    = 28.5 / 9                                         = 3.1666…  → 3.17  (provisional)
```

**CGPA and total units taken**
```
CGPA              = (30.5 + 0.0 + 28.5) / (8 + 3 + 9) = 59.0 / 20 = 2.95  [PROVISIONAL]
Total units taken = 8 + 3 + 9 = 20
                    (includes PE1's 2 units and 3 units for each CS102 attempt.
                     NSTP1, dropped STAT101, and blank THESIS1 contribute zero units.)
```

**Running tally (trend table)**
```
After T1 25-26:  running CGPA 30.5 / 8  ≈ 3.81     running units  8
After T2 25-26:  running CGPA 30.5 / 11 ≈ 2.77     running units 11
After T1 26-27:  running CGPA 59.0 / 20 = 2.95     running units 20   (provisional)
```

**Headline numbers (Overview), if T1 2026–27 was captured most recently**
```
GPA (AY 2026–2027 · Term 1) : 3.17  [PROVISIONAL]
CGPA                        : 2.95  [PROVISIONAL]
Total units taken           : 20    [PROVISIONAL]
```

**What-if (example):** Juan projects DS201 = 4.0 and ALGO201 = 3.5 and adds a hypothetical term with one 3-unit course at 3.5.

```
Projected points = 59.0 − 3·3.5 − 3·3.0 + 3·4.0 + 3·3.5 + 3·3.5
                 = 59.0 − 10.5 − 9.0 + 12.0 + 10.5 + 10.5 = 72.5
Projected total units taken = 20 + 3 = 23
Projected CGPA   = 72.5 / 23 = 3.1521…  → 3.15   (Δ +0.20 vs 2.95)
```

---

## 8. Scraping spec

### 8.1 Page and URL

| Item | Value | Source |
|---|---|---|
| Match pattern (content script) | `https://solar.feutech.edu.ph/student/grades/*` | GWA Tracker manifest |
| URL regex (student id) | `/\/student\/grades\/(\d+)/` | GWA Tracker `parse.js` |
| Rendering | Server-rendered HTML (Symfony/Twig likely) | NOTES.md |
| Term switch | `select#school_year` submits a form POST `school_year=T-YYYYYYYY&submit=submit` back to the same URL. Resulting page is re-parsed on load. | GWA Tracker `content.js` |
| Session | Microsoft Entra ID SSO, PHP session cookie `PHPSESSID`, 30-min lifetime. On expiry, the browser is redirected to `login.microsoftonline.com` or `/connect/azure`. | NOTES.md |

The extension only reads the DOM. It doesn't read cookies and doesn't submit the form.

### 8.2 Selectors (all need verification on the live page)

| Data | Selector | Fallback in GWA Tracker |
|---|---|---|
| Term dropdown | `select#school_year` | `select[name="school_year"]` |
| Selected term | option with `selected` attribute | `select.value` |
| Term value format | `^\s*(\d)\s*-\s*(\d{8})\s*$`: group 1 = trimester, group 2 = academic year (`20262027`) | — |
| Student name | `.user-panel .info` | `.user-panel` |
| Grades table | `table#gradesTable` | `table.table` |
| Column mapping | From `thead th` text, uppercased: COURSE CODE → code, COURSE TITLE → title, SECTION → section, UNITS → units, MIDTERM → midterm, FINAL → final | Positional 0–5 in that order |
| Rows | `tbody tr` with `td` cells (skip rows with fewer than 4 cells) | — |

### 8.3 Parsing rules

1. **Confirm it's the Grade Report:** the URL matches `/student/grades/\d+`, and `table#gradesTable` (or the fallback) exists. Otherwise record `not_grade_report` and stop.
2. **Student:** get the id from the URL and the name from `.user-panel .info`. If a saved `student.solarId` exists and differs, don't save. Show "Different student ID detected" in the popup.
3. **Term:** read the selected option's value. Validate it against the term-value regex, and require trimester ∈ {1, 2, 3}. If it's invalid or missing, record `no_term` and don't save.
4. **Columns:** map them by header text. If the headers can't be found, use positional order only if the table has exactly 6 columns. Otherwise record `parse_error`.
5. **Rows:** for each `tbody tr`, collapse whitespace in every cell. Skip rows with no course code. `units = parseFloat(unitsText)`, or 0 if that fails (flagged). Keep midterm and final as raw text.
6. **Empty table:** if there are zero rows, record `empty_table` and keep the saved term untouched (FR-07).
7. **Upsert:** compare with the saved term `key = "YYYYYYYY-T"`. Create it if missing, replace it if different, or skip the write if identical (FR-09). Update `lastCapture` either way.

### 8.4 Trigger points

| Trigger | Behavior |
|---|---|
| Page load (`document_idle`) | Capture the displayed term. |
| Term switch (form POST → reload, assumed; OQ-6) | New page load → capture. |
| DOM change without reload | `MutationObserver` on the table's container and the dropdown. Debounce 500 ms, then re-parse. |

### 8.5 Errors and edge cases

| Case | Detection | Behavior |
|---|---|---|
| Session expired | Browser redirected off `/student/grades/…`, so the content script never runs | Nothing captured. The popup shows the last capture time and saved data. |
| Content script injected on a login-looking page | No table and no dropdown | `not_grade_report`, no write |
| Term shown with no courses | Table present, 0 rows | `empty_table`, saved data kept |
| All grades blank (term not graded yet) | Rows present, all midterm/final blank | Save the term (the courses and units are useful for what-if), but it adds 0 counted units |
| Grades hidden by tuition hold (9.5) | `9.5` in a grade cell | Saved as raw `9.5`, excluded from the CGPA. The popup shows a "N grades hidden (9.5)" note. |
| Layout/selector change | Table or dropdown not found, or headers unknown | `parse_error`. No write. The popup shows "Couldn't read the Grade Report. SOLAR's layout may have changed." |
| Unknown grade text (for example a letter) | `unknown` kind | Saved raw, excluded, listed in the popup |
| Unparseable units | `units = 0` | Saved, excluded from the weighted sums (0 weight), flagged |
| Same course code twice in one term (different sections) | Duplicate code | Keep both rows, keyed with the section |
| Same course code in different terms (retake) | Code match across terms (normalized like §7.3) | Both attempts saved and counted, grade and units (D9). Optional informational "retake" marker. |
| Failing mark (0.0, or 0.5 if shown) | `failed` kind | Saved raw. 0 points, units counted (D7). |
| Storage quota | `chrome.storage.local` is about 10 MB | Grades are tiny (a few KB), so this isn't a concern. Catch write errors and report them in `lastCapture`. |

---

## 9. UI spec: popup only

Popup size: about 380 × 560 px, with internal scrolling. No injected UI on the SOLAR page. There's a tab bar at the top: **Overview · Terms · Trend · What-if · Data**.

### 9.1 Overview
- **Three headline numbers (D10)**, side by side at the top, in large type, 2 decimals for GPAs, on the /4.0 scale:

  | Tile | Value | Notes |
  |---|---|---|
  | **GPA** | Term GPA of the **selected term** (default: most recently captured term, by `capturedAt`) | Label under it shows the term, e.g. "AY 2026–2027 · Term 1". A **term selector** (dropdown) switches to any saved term. |
  | **CGPA** | Across all saved terms | PROVISIONAL badge if any midterm was used anywhere |
  | **Total units taken** | Σ units of counted attempts (§7.5) | PROVISIONAL marker if any counted attempt is provisional |

- Each GPA/CGPA tile gets a **PROVISIONAL** badge if it includes a midterm-based grade.
- Subline: "**M** terms saved."
- Exclusions summary (collapsed) groups rows by reason, such as “Excluded by course code”, “special marks”, and “not posted”.
- Last capture: "Last saved: AY 2026–2027 · Term 1, Dec 9, 2026 4:40 AM PHT." If the last attempt failed, show the reason instead.
- If nothing is saved: "Open SOLAR → Grade Report to start capturing."

### 9.2 Terms
- One card per saved term, newest first. Each shows the term label, term GPA (with a provisional tag), term units (counted), a running total units taken up to that term, course count, and "Captured <date/time PHT>."
- Failed attempts show a "failed = 0" tag. Retaken courses may show a small informational "retake" / "earlier attempt" tag that doesn't change the math.
- Expand a card to a table: Code · Title · Units · Midterm · Final · Points used · Status (counted / counted, failed / provisional / excluded: reason). Excluded rows are greyed out, with the reason as a tag.
- Should: a delete-term action (FR-11).

### 9.3 Trend
- Inline SVG line chart. The x-axis is terms in chronological order, and the y-axis is GPA from 0.0 to 4.0.
- Two series: **term GPA** (bars or light line) and **running CGPA** (solid line). Provisional points are hollow or dashed.
- A table under the chart lists term, term GPA, term units, running CGPA and **running units taken**.

### 9.4 What-if
- **Projected CGPA** at the top, with Δ vs the current CGPA and **projected total units taken**. A projected 0 (failed) grade adds its units and 0 points.
- **Mode A, saved courses** are grouped by term. Each course shows its units and an eligible course has a grade input with the current grade as its placeholder. For courses excluded by code, marked with a special value, or carrying zero units, the row shows the reason in place of the input.
- **Mode B, hypothetical term:** "+ Add hypothetical course" rows with code (optional), units and grade.
- **Reset** clears the draft. Saved grades are never modified.

### 9.5 Data (export / import / settings)
- Buttons: **Export JSON**, **Export CSV**, **Import JSON** (Should).
- Import flow: pick a file → validate → preview summary → **Merge** (default) or **Replace all** → done.
- Settings: exclusion prefixes (chips, editable), excluded exact codes, include overrides, and reset defaults.
- Clear all data (Should), with a confirm.

All timestamps are displayed in Asia/Manila (PHT).

---

## 10. Permissions and manifest

```json
{
  "manifest_version": 3,
  "name": "SOLAR Grades (personal)",
  "version": "0.1.0",
  "description": "Personal: capture FEU Tech SOLAR Grade Report terms and track CGPA.",
  "permissions": ["storage"],
  "host_permissions": ["https://solar.feutech.edu.ph/*"],
  "content_scripts": [
    {
      "matches": ["https://solar.feutech.edu.ph/student/grades/*"],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ],
  "action": { "default_popup": "popup.html", "default_title": "SOLAR Grades" }
}
```

- **Not requested:** `cookies`, `tabs`, `activeTab`, `webRequest`, `downloads`, `scripting`, `alarms`, `contextMenus`, and any other host. Export uses an `<a download>` with a Blob URL from the popup, so `downloads` isn't needed.
- The host permission is limited to `solar.feutech.edu.ph`. It's needed for the content script to run there, not for network calls.
- **No remote code:** no CDN scripts, fonts or analytics. MV3 forbids remote code anyway.
- Install: `chrome://extensions` → Developer mode → **Load unpacked**.

---

## 11. Privacy and security

| Principle | How |
|---|---|
| Data never leaves the browser | Only `chrome.storage.local`. No backend, no telemetry, no analytics, no external requests. Exports are files Juan saves himself. |
| No credentials touched | Sign-in happens on Microsoft's page, and the extension isn't injected there. It doesn't read cookies (no `cookies` permission), passwords or tokens. |
| Passive toward SOLAR | Read-only DOM parsing. No POSTs, no term crawling, no form submission. This also avoids adding load or tripping the Imperva firewall. |
| Minimal permissions | `storage` plus one host. |
| Safe rendering | Build the popup DOM with `textContent`/`createElement`, never `innerHTML` with scraped text. Scraped strings are treated as untrusted. |
| Safe CSV | Formula-injection guard (§6.3). |
| Import safety | Validate types and `schemaVersion`. Reject oversized files (for example > 5 MB). Never `eval`. |

---

## 12. Acceptance criteria

| Feature | Criteria |
|---|---|
| **Auto-capture (FR-01–03)** | Opening `…/student/grades/{id}` saves the displayed term with no click. Switching the dropdown to another term saves that term. A saved copy of the SOLAR HTML (fixture) produces the same result in a unit test. |
| **Update in place (FR-04, FR-09)** | Capturing the same term twice leaves one entry. If the grades changed, the courses are replaced and `capturedAt` is newer. If they're identical, storage isn't rewritten (Should). |
| **No SOLAR requests (FR-05)** | Code review and DevTools Network show no requests started by the extension. There's no "sync all" control. |
| **Guards (FR-07, FR-08)** | Fixtures for an empty table, a missing table and a login page leave saved data unchanged, and `lastCapture.reason` is set correctly. |
| **CGPA (FR-20–25)** | The §7.6 example data gives CGPA **2.95**, **provisional**. Term GPAs are 3.81, 0.00 and 3.17. Unit tests cover the verified PE codes, PE and NSTP prefix variants, failed and provisional PE grades, and special-value finals with numeric midterms. |
| **Failed grades (FR-24, D7)** | A 0.0 final gives 0 points and its units are in the denominator: the example's T2 GPA is 0.00 over 3 units. If a 0.5 appears, it's treated the same. |
| **Retakes (FR-27, D9)** | The example's CS102 appears in T2 2025–26 (0.0) and T1 2026–27 (2.5). Both attempts are in the CGPA and in total units (6 units total for CS102). No attempt is dropped. |
| **Total units taken (FR-26, FR-29, D8)** | The example gives **20**, including eligible PE units. Capturing a new term adds its counted units. Re-capturing a saved term replaces its contribution. Courses excluded by code, special values and blanks add zero units. |
| **Headline numbers (FR-28, D10)** | The Overview shows GPA, CGPA and Total units taken at the top. The GPA defaults to the most recently captured term. The term selector changes the GPA tile and its term label. The selection persists across popup opens until the next capture. |
| **Trend (FR-30–31)** | The chart and table show terms in chronological order. Running CGPA for the example is 3.81 → 2.77 → 2.95, and running units taken is 8 → 11 → 20. Provisional points are visually distinct. |
| **What-if (FR-40–42)** | The §7.6 what-if gives **3.15**, Δ **+0.20**, and **23** projected total units taken. Closing and reopening the popup keeps the draft. Saved grades are unchanged afterwards. |
| **Export (FR-50–51)** | The JSON export re-imports into identical data. The CSV has the §6.3 columns, one row per course, and opens correctly in Excel with UTF-8 characters. |
| **Import (FR-52)** | A valid export restores all terms. An invalid or wrong-version file is rejected with a message, and nothing changes. Merge keeps the newer `capturedAt` per term. |
| **Settings (FR-53)** | Adding or removing an exclusion prefix changes the CGPA immediately and persists. |
| **Permissions (§10)** | The installed manifest lists only `storage` and `https://solar.feutech.edu.ph/*`. |
| **Popup only** | No DOM nodes are added to the SOLAR page. |

---

## 13. Milestones

| # | Milestone | Deliverable | Exit criteria |
|---|---|---|---|
| M1 | **Verify SOLAR live** | Juan signs in to SOLAR on the dev machine. Record the real selectors, the term value format, whether term switching reloads the page, the PE/NSTP codes as SOLAR writes them, and the grade strings actually used. Save anonymized HTML fixtures. | Every §8.2 selector confirmed or corrected. OQ-2 answered. |
| M2 | **Parser + storage** | `parse` module (pure functions, tested on fixtures), upsert logic in `chrome.storage.local`, content script triggers | Auto-capture and update-in-place criteria pass |
| M3 | **CGPA engine** | Classification (including failed = 0), course-code exclusions, retakes, term GPA, CGPA, running CGPA, total units taken, provisional flag | §7.6 unit tests pass |
| M4 | **Popup: Overview + Terms** | Three headline tiles (GPA with term selector, CGPA, Total units taken), exclusions, term list and detail | UI criteria pass |
| M5 | **Trend + What-if** | SVG chart, what-if modes A and B | Trend and what-if criteria pass |
| M6 | **Data: export/import/settings** | JSON/CSV export, JSON import, settings | Export/import/settings criteria pass |
| M7 | **Hardening** | Error states, permission audit, network audit, unpacked install on Juan's Chrome | All acceptance criteria pass |

---

## 14. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Selectors came from a third-party extension and may be stale or wrong | Capture fails or reads wrong columns | M1 live verification. Map columns by header text. Clear `parse_error` instead of saving bad data. |
| SOLAR changes its layout | Silent capture failures | Detect a missing table or headers and surface it in the popup. Fixtures for regression tests. |
| Grading-rule uncertainty (whether 0.5 appears, which courses carry numeric grades) | Wrong CGPA or units tally | Failing marks are defined in one constant. D4 and D7–D9 define PE inclusion, failing grades, counted units and retakes. |
| Provisional midterms mistaken for final standing | Misleading CGPA | PROVISIONAL badge wherever the CGPA or a term GPA appears, including the trend |
| Term switch done without a reload (AJAX) | Missed captures | `MutationObserver` fallback (FR-03), confirmed in M1 |
| Tuition hold (9.5) overwrites posted grades on re-capture | Lost data | Flag "lost posted grades" (FR-10). JSON export as backup. |
| Browser data cleared or extension removed | Data loss | JSON export/import. Remind Juan to export periodically (no notifications). |
| Unpacked extension shows a Chrome developer-mode warning | Minor annoyance | Accept it, since it's personal use |

---

## 15. Open questions

| ID | Question | Why it matters | Current default |
|---|---|---|---|
| ~~OQ-1~~ | ~~Does a 0.0 count in the CGPA?~~ **Closed (D7):** a failed grade = 0 points, and its units count. | — | — |
| OQ-2 | Which PE and NSTP codes appear on SOLAR? | Prefix detection may miss or over-match | The [report verification](docs/grade-report-verification.md#observed-course-codes-and-marks) lists the observed codes. The default exclusion prefixes are `NSTP` and `NSTPCWTS`. |
| OQ-3 | Does FEU Tech use only **0.5 steps** (4.0, 3.5, …, 0.5), or can SOLAR show other decimals like 3.25? | What-if input choices and validation | Accept any number 0–4. The dropdown offers 0.5 steps. |
| OQ-4 | Does FEU Tech officially exclude PE from the GWA? | Matching official records | The extension counts eligible PE grades under D4. |
| ~~OQ-5~~ | ~~Retakes: both attempts or one?~~ **Closed (D9):** every attempt counts, both its grade and its units. | — | — |
| OQ-6 | Does the term dropdown cause a **full page reload**, or does the page update in place? | Whether the `MutationObserver` fallback is needed | Assume reload, keep the fallback |
| OQ-7 | Should `capturedAt` mean "last changed" or "last seen"? | How the popup labels freshness | Last changed (skip identical writes) |
| OQ-8 | Which other courses use special marks, such as internships or correlation courses marked 6.0? | Eligibility when a numeric grade appears | Apply the standard grade classification and configured course-code exclusions. |
| OQ-9 | Does SOLAR show the **term as selected via the `selected` attribute**, or only via JS state? | Term detection | Check the attribute, then `select.value` |
| OQ-10 | Which units count toward total units taken? | Consistency with the CGPA denominator | Use the same attempts as CGPA. Count eligible PE units and exclude courses by code and special marks such as 6.0 and 8.0 (§7.5). |
| OQ-11 | Does SOLAR ever show **0.5** as a failing mark? | Decides whether 0.5 must map to 0 points | Treat 0.5 as failed = 0 (note only, unconfirmed) |
