---
phase: 30-changelog-inline-chart
reviewed: 2026-12-13T00:00:00Z
depth: standard
files_reviewed: 7
files_reviewed_list:
  - script.js
  - style.css
  - changelog/index.html
  - i18n/ko.json
  - i18n/en.json
  - tests/changelog_list_check.js
  - tests/test_i18n_changelog_chart.py
findings:
  critical: 0
  warning: 2
  info: 2
  total: 4
status: issues_found
---

# Phase 30: Code Review Report

**Depth:** standard
**Files Reviewed:** 7 (other 6 i18n files checked for key parity only)
**Status:** issues_found

## Summary

No blockers. Main-page fee-history modal: `renderFeeHistoryBody` extraction keeps the same arguments, empty/single-point handling and title fallback; `renderFeeHistoryContent` still guards stale renders via `feeHistoryTarget`/`hidden`. No regression found.

XSS: hash is decoded and only matched against known row codes (never injected); `data-code`, `aria-label`, `aria-controls` id (sanitized), button labels all go through `escapeHtml`; row lookup uses `dataset` comparison, not a selector, so `CSS.escape` is not needed. Detail render is fully synchronous (history already loaded), so no stale async render.

## Warnings

### WR-01: Clicking the other trend cell on an open row closes it instead of switching field

**File:** `script.js:1323-1327, 1459-1464`
**Issue:** `nextChangelogExpanded` returns null whenever the code matches, ignoring `field`. With row open on "fee", clicking its "other" trend cell collapses the chart. Hint text ("종목명이나 추세를 누르면") implies the trend cell selects the field.
**Fix:** In `nextChangelogExpanded`, if `current.code === code` and a different explicit field was requested, return `{ code, field }`; close only when the field is the same or undefined.

### WR-02: Hash only read once; back/forward and manual hash edits ignored

**File:** `script.js:1351-1364`
**Issue:** `changelogHashApplied` makes hash handling one-shot, and `replaceState` writes the hash, so state and URL can diverge after a manual `#CODE` edit or hashchange (no listener). Also a hash for a code hidden by the active category/search is silently dropped and the hash wiped (line 1421-1424) with no feedback.
**Fix:** Add a `hashchange` listener that reuses `changelogCodeFromHash` and `syncChangelogDetail`; optionally reset category/query when the hash code is filtered out.

## Info

### IN-01: `changelogDetailId` can collide

**File:** `script.js:1234-1236`
**Issue:** Non `[A-Za-z0-9_-]` chars all map to `_`, so codes `A.B` and `A_B` yield the same id (duplicate id, wrong `aria-controls`). Unlikely with real ETF codes. `aria-controls` also points to a non-existent id while collapsed.
**Fix:** Use the row index or append a hash of the code; or drop `aria-controls` when collapsed.

### IN-02: Shared SVG gradient id and global `FEE_CHART` mutation

**File:** `script.js:1927-1930`
**Issue:** `renderFeeHistoryChart` uses fixed `id="feeChartFill"` and mutates global `FEE_CHART.width/right`. Harmless now (one chart at a time per page) but breaks if modal and inline chart ever coexist.
**Fix:** Generate a unique gradient id per render; compute width locally.

---

_Reviewed: 2026-12-13_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
