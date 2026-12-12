---
phase: 29-changelog-list-trend-badges
plan: 02
subsystem: i18n
tags: [i18n, changelog, pytest]
requires: []
provides: [10 changelog list i18n keys in 8 language packs]
affects: [29-03]
key-files:
  created: [tests/test_i18n_changelog_list.py]
  modified: [i18n/ko.json, i18n/en.json, i18n/vi.json, i18n/zh.json, i18n/ja.json, i18n/th.json, i18n/tl.json, i18n/km.json]
decisions:
  - "Edited i18n/*.json only; translations.js is deprecated"
metrics:
  completed: 2026-12-12
---

# Phase 29 Plan 02: Changelog list i18n keys Summary

10 new changelog list keys added to all 8 language packs (ko/en exact per UI-SPEC, others best-effort, review in Phase 31) with a pytest parity and exact-copy test.

## Commits
- f671c16 test(29-02): failing parity test (RED, 18 failed)
- 0250b1d feat(29-02): keys added (GREEN)

## Verification
pytest test_i18n_changelog_list + test_i18n_fee_history + test_i18n_a11y: 85 passed. Diff is 80 added lines only; CRLF preserved.

## Deviations from Plan
None.

## Self-Check: PASSED
