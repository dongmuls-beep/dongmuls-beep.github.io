---
phase: 30-changelog-inline-chart
plan: 01
requirements: [CHRT-01, CHRT-02]
---
# Phase 30 Plan 01: Shared fee-history renderer + i18n Summary

Extracted `renderFeeHistoryBody(body, history, code, field, currentValue, fieldLabel)` from the modal path (modal delegates, behavior unchanged); added 3 keys (changelog_expand_hint, changelog_detail_label, changelog_field_switch_label) x 8 languages with parity pytest.

Commits: b4cd1be (renderer + node test), 004ca5a (i18n + pytest).

Deviations: i18n files have no BOM, CRLF preserved (per orchestrator correction). Task 2 test+impl committed together (no separate RED commit).

Verification: pytest 520 passed; all tests/*_check.js OK.

## Self-Check: PASSED
