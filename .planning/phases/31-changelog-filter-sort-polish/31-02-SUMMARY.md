---
phase: 31-changelog-filter-sort-polish
plan: 02
subsystem: i18n
tags: [i18n, changelog, QUAL-01]
requires: []
provides: [11 changelog filter/sort/by-date keys in 8 language packs]
affects: [changelog/index.html (Plan 03)]
key-files:
  created: [tests/test_i18n_changelog_filter.py]
  modified: [i18n/ko.json, i18n/en.json, i18n/vi.json, i18n/zh.json, i18n/ja.json, i18n/th.json, i18n/tl.json, i18n/km.json]
metrics:
  tasks: 2
  completed: 2026-12-13
---

# Phase 31 Plan 02: Changelog filter/sort i18n Summary

11 new filter/basis/sort/by-date keys added to all 8 packs via byte-level insert (CRLF kept, no BOM), plus parity/copy/Hangul/English-leftover audit tests.

## Tasks
1. Keys + parity tests: commit 235dfa3 (Task 1 and Task 2 tests landed in one commit).
2. Audit: Hangul and English-leftover tests pass with no value fixes needed in vi/zh/ja/th/tl/km.

## Debt
vi/zh/ja/th/tl/km copy is best-effort machine-translation quality, not native-reviewed. Native review stays as debt (per CONTEXT decision).

## Deviations from Plan
None. Tasks 1 and 2 share one commit because both live in the same new test file.

## Verification
python -m pytest -q: 542 passed. All tests/*_check.js pass.

## Self-Check: PASSED
