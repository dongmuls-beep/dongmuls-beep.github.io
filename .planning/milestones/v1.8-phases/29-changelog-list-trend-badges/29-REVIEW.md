---
phase: 29-changelog-list-trend-badges
reviewed: 2026-12-12T00:00:00Z
depth: standard
files_reviewed: 7
files_reviewed_list:
  - changelog-trend.js
  - script.js
  - changelog/index.html
  - style.css
  - i18n/ko.json
  - i18n/en.json
  - tests/changelog_list_check.js
findings:
  critical: 0
  warning: 4
  info: 2
  total: 6
status: issues_found
---

# Phase 29: Code Review Report

**Depth:** standard
**Status:** issues_found

## Summary

XSS: all dynamic values in `changelogRowHtml`, `changelogTrendCellHtml`, tabs, and error/empty states go through `escapeHtml` (which escapes quotes). No injection found. No blockers. Issues are behavioral and a11y.

## Warnings

### WR-01: Trend shows "No change" when history is missing for a code

**File:** `changelog-trend.js:36-38`
**Issue:** With no valid history points, `first = cur`, so the state becomes `flat` and the UI shows "No change" (`script.js:1228-1231`). The "no data" state is never used for missing history. This is the false "no change" claim that the `renderChangelogList` comment says it avoids. Applies to new ETFs and to codes absent from `history.series`.
**Fix:** If `pts.length === 0` return `{state:"none", ...}` (or a separate `new` state); keep `flat` only when history exists.

### WR-02: By-date changelog list is permanently hidden but still fetched and rendered

**File:** `changelog/index.html:95`, `script.js:1368-1445`
**Issue:** `#changelogByDate` has `hidden` and no code removes it. `renderChangelog()` still fetches `CHANGELOG_URL` and builds cards, and `initStateActions` still wires retry for it, but users cannot see them. Its error state and retry button are unreachable. If hidden is intentional (toggle planned for a later phase), this is dead work. If not, the by-date history is lost to users.
**Fix:** Add the toggle that unhides it, or drop the fetch until it is needed.

### WR-03: Flat trend badge has no field label for screen readers

**File:** `script.js:1228-1231`
**Issue:** Up/down/none badges carry an sr-only `label + word`, but the flat badge only has a visible word. A screen reader in the table cell hears "No change" with no field name, which is inconsistent. The cell is also the only content, so context relies on column headers.
**Fix:** Add `<span class="sr-only">${label} </span>` before the flat word, matching the other states.

### WR-04: Stale content after a failed refresh and concurrent renders

**File:** `script.js:1244-1269, 347-355`
**Issue:** `renderChangelogList` is invoked on init and on retry with no in-flight guard. Two overlapping calls, such as a double retry click, can resolve out of order and overwrite `changelogListData`. After an error following a previous success, `changelogListData` keeps the old rows. The next language change or search then repaints the old table over the error state.
**Fix:** Set `changelogListData = null` at the start of `renderChangelogList` and ignore stale responses with a request counter.

## Info

### IN-01: HTML fallback text differs from i18n

**File:** `changelog/index.html:76-90`
**Issue:** Fallback "총보수 추이"/"기타비용 추이" differs from ko.json "추세", and the aria-label differs from `aria_table_scroll`. Text flashes or changes on language init.
**Fix:** Make the HTML fallback text match ko.json.

### IN-02: Trend column ordering and magic strings

**File:** `script.js:1215-1232`
**Issue:** Unicode glyphs and "%p" are hardcoded rather than being i18n or CSS constants. The "%p" suffix is not translated.
**Fix:** Move to a constant or an i18n key if localization matters.

---

_Reviewed: 2026-12-12_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
