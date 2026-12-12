---
phase: 31-changelog-filter-sort-polish
reviewed: 2026-12-13T00:00:00Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - changelog-trend.js
  - script.js
  - changelog/index.html
  - style.css
  - i18n/ko.json
  - i18n/en.json
  - tests/changelog_list_check.js
  - tests/test_html_a11y.py
findings:
  critical: 0
  warning: 4
  info: 2
  total: 6
status: issues_found
---

# Phase 31: Code Review Report

**Depth:** standard. Range a5130e9^..0f75989. Other i18n locales and remaining tests were only skimmed.

## Summary

No XSS found: the new code writes only escaped or static strings. Filter pills have aria-pressed and labelled groups. Language-change rerender of the table works. The lazy by-date path has real defects.

## Warnings

### WR-01: By-date retry button is dead and failure is never retried

**File:** `script.js:1487-1494, 1511-1516, 1608-1611`
**Issue:** The renderChangelog error state puts `data-action="retry-changelog"` inside `#changelogList`, which is now inside `<details>`. The click handler is bound only to `#changelogTableBody`, so the button does nothing. `changelogByDateRequested` is set to true before the fetch. After a failure, closing and reopening never retries. Only a language change re-fetches. The user is stuck with the error.
**Fix:** Set `changelogByDateRequested = true` only after renderChangelog succeeds (have it return a boolean). Alternatively, listen for retry clicks on `#changelogByDate` and call `renderChangelog()`.

### WR-02: renderChangelog has no stale-request guard (language-change race)

**File:** `script.js:359-360, 1523`
**Issue:** The by-date list is now re-fetched on each language change. Switching language quickly, or toggling the details open while a language change is in flight, runs concurrent renderChangelog calls. The last response wins, not the last request, so the output can be in the wrong language. The list path uses `changelogListRequestId`; this path does not.
**Fix:** Add `let changelogRequestId`. Increment it at the start of renderChangelog and return after each await if the id has changed.

### WR-03: Empty state with filters gives no way to recover and the message ignores the trend filter

**File:** `script.js:1418-1421`, `i18n/*.json` `changelog_list_empty`
**Issue:** When the trend filter (up/down) yields zero rows, the empty text says "change your search or category". It never mentions the trend filter. There is no reset action. A common case is an "Increased only" filter on the "other costs" basis with no increases. The user also gets no hint that the basis choice drives the result.
**Fix:** Use a distinct message when `changelogTrendFilter !== "all"`, for example "No ETFs with this trend". Add a "reset filters" button in the empty state.

### WR-04: "By code" sort is input order, not code order

**File:** `changelog-trend.js:77-80`, `script.js:1417`
**Issue:** `sortEntries` returns the data.json order for every mode except "change". The button is labelled "코드 순" / "By code". If data.json is not sorted by code, the label is false. Rows with an equal delta are sorted by code, so the two modes behave inconsistently.
**Fix:** Sort by code in the "code" mode, or rename the label to "Default order".

## Info

### IN-01: Trend is computed twice per row

**File:** `script.js:1245-1246, 1414`
**Issue:** The filter step computes the basis trend, then `changelogRowHtml` recomputes both trends. The row still shows both fee and other trends while sorting and filtering use only one basis. This is a UX mismatch and duplicated logic.
**Fix:** Pass the precomputed trend into the row renderer, or mark the basis column visually.

### IN-02: Tests mock `details`, so toggle behaviour is not covered end to end

**File:** `tests/changelog_list_check.js`
**Issue:** The test calls `toggleHandler()` against a fake. It does not cover failure-then-reopen (WR-01) or a language change while open (WR-02).
**Fix:** Add cases for a failed fetch followed by a re-toggle, and for overlapping renders.

---

_Reviewed: 2026-12-13_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
