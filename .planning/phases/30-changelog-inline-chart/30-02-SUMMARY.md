---
phase: 30-changelog-inline-chart
plan: 02
requirements-completed: [CHRT-01, CHRT-02, CHRT-03]
key-files:
  modified: [script.js, style.css, changelog/index.html, tests/changelog_list_check.js, tests/test_html_a11y.py]
human_verification:
  status: deferred
  reason: no browser/playwright available to executor
  steps: "Serve repo (python -m http.server 8080), open /changelog/: expand/collapse by name and trend cell, hash open/scroll, #zzz ignored, filter closes row, keyboard Enter, 320px width, main-page fee modal."
---
# Phase 30 Plan 02: Changelog inline chart Summary

Changelog rows expand inline with shared fee chart, 총보수/기타비용 switch and trend summary; one open row, `#code` shareable via replaceState.

## Commits
- ba6123c: toggle markup + pure helpers (nextChangelogExpanded, changelogCodeFromHash, changelogDetailHeadHtml)
- see git log: wiring, CSS, hint, tests

## Deviations (plan-checker corrections applied)
- Active switch button also gets class `active` (asserted in test).
- Mobile (<=767px) `.changelog-detail-row td` wraps (white-space normal).
- `scroll-margin-top` on data rows for sticky header.
- Added vm wiring test (toggle, filter-close) with stubbed DOM.
- Full `python -m pytest -q` (520) and all `tests/*_check.js` pass; style.css BOM preserved.

## Human verification
Task 3 deferred: no browser available. Steps in frontmatter.
