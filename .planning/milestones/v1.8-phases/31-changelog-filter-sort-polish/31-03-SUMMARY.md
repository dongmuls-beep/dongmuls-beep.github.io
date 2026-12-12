---
phase: 31-changelog-filter-sort-polish
plan: 03
requirements-completed: [TRND-02, TRND-03, LIST-03, QUAL-02]
completed: 2026-12-13
---

# Phase 31 Plan 03: Changelog filter/sort/by-date wiring Summary

Three labelled pill groups (trend filter, basis, sort) on /changelog/ drive applyChangelogFilter via ChangelogTrend; by-date list is a collapsed details fetched on first open only.

## Commits
- 163f631: markup + CSS + test_html_a11y structure test (style.css BOM kept)
- see git log: script.js wiring + changelog_list_check.js wiring tests

## Deviations
None. Headless browser checks (320px scroll, Tab order) left to orchestrator.

## Verification
Full pytest (542 passed) and every tests/*_check.js pass.

## Self-Check: PASSED
