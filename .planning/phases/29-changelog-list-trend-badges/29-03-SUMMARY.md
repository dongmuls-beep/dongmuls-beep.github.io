---
phase: 29-changelog-list-trend-badges
plan: 03
subsystem: changelog-ui
tags: [changelog, trend-badge, a11y, i18n]
requires: [29-01, 29-02]
provides: [changelog ETF table with trend badges, search, category tabs]
affects: [changelog/index.html, style.css, script.js]
key-files:
  modified: [changelog/index.html, style.css, script.js, tests/test_html_a11y.py, tests/a11y_states_check.js]
  created: [tests/changelog_list_check.js]
requirements-completed: [LIST-01, LIST-02, TRND-01, TRND-04]
completed: 2026-12-12
---

# Phase 29 Plan 03: Changelog list with trend badges Summary

/changelog/ now renders a main-table-style ETF list (code, name, 총보수 trend, 기타비용 trend) with ▲/▼/─ badges, 150ms-debounced search, category tabs, and the old date list kept in hidden #changelogByDate.

## Commits
- d72097f feat(29-03): markup, trend styles, a11y test
- 7b8578d test(29-03): failing changelog list check (RED)
- 9d2b0e6 feat(29-03): render list, trend cells, search, tabs (GREEN)

## Deviations from Plan

1. **Skeleton rows instead of skeleton cards (planned deviation).** UI-SPEC asked for 3 `.skeleton-card` placeholders; cards are invalid inside a `<tbody>`, so `renderChangelogList` uses 3 `tr.skeleton-row` (colspan 4) following the main-table pattern.
2. **Test fixture keys.** `changelog_list_check.js` calls `changelogRowHtml` with the default Korean data keys, since `dataKeys` is a script-scope `let` and cannot be overridden from the vm context.

## Other notes
- `renderChangelog()` no longer calls `setStatus("changelogStatus")`; `a11y_states_check.js` section e now asserts the status is left untouched.
- Fee-history load failure puts the whole list into the error+retry state (no false "변동 없음").
- All new strings and code/name values pass through `escapeHtml`; search query is only used for substring matching (T-29-04/05/06).

## Known Stubs
None.

## Tests
pytest: 502 passed. node tests/*_check.js: all 17 pass.

## Self-Check: PASSED
