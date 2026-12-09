# SOLAR Grades

Local Chrome extension for saving SOLAR Grade Report terms and tracking GPA, CGPA, and counted units.

## Download And Install
### Chrome / Edge

1. Download the release ZIP from the GitHub Releases page.
2. Extract the ZIP to a folder on your computer.
3. Open `chrome://extensions` or `edge://extensions`.
4. Enable Developer mode.
5. Choose Load unpacked and select the extracted extension folder.

## Usage

- Open the Grade Report in SOLAR. Submit each term you want to save.
- Open the extension to see the last viewed term's GPA, CGPA across saved terms, and total units counted toward CGPA.
- Use the GPA term selector to review a saved term. The next successful capture focuses the GPA on the term you visit.
- Open Terms to review which grades and units contribute to the totals.
- Open Trend to follow term GPA, running CGPA, and running units. Use What-if to save a draft with grade overrides or future courses.

### Updating
1. Download the new release ZIP.
2. Replace or overwrite the existing folder.
3. Reload the extension:
   - Chrome/Edge → Extensions page → Reload
     
## Project layout

- `src/core/` - calculation logic and validation
- `src/content/` - Grade Report parsing and automatic capture
- `src/background.js` - local grade history and popup selection writes
- `src/popup/` - extension popup UI
- `assets/icons/` - extension icons
- `docs/` - calculation rules and portal notes
- `tests/` - calculator and parser tests

## License / Usage

*This project is open-source and can be modified freely.*
