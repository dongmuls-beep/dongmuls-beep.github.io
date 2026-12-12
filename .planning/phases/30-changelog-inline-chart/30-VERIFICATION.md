---
phase: 30-changelog-inline-chart
verified: 2026-12-13T00:00:00Z
status: passed
score: 4/4 must-haves verified
---

# Phase 30: 행 아래 변동 그래프 펼침 Verification Report

**Goal:** 종목을 누르면 행 아래로 총보수·기타비용 변동 그래프가 펼쳐진다
**Status:** passed

## Observable Truths

| # | Truth (ROADMAP SC) | Status | Evidence |
|---|---|---|---|
| 1 | 클릭 시 행 아래 fee-history 차트 열림, 재클릭 시 닫힘 (CHRT-01) | VERIFIED | script.js `toggleChangelogDetail` + `syncChangelogDetail` insert `tr.changelog-detail-row` after row and call shared `renderFeeHistoryBody` (svg chart). Browser: click opens one detail row with svg, aria-expanded=true; re-click closes. |
| 2 | 총보수/기타비용 전환 + 변동 내역 (CHRT-02) | VERIFIED | `button[data-detail-field]` handler switches field and re-syncs; `renderFeeHistoryBody` appends `renderFeeHistoryList` (date/value/delta). i18n keys changelog_detail_label/field present in 8 languages. |
| 3 | 한 번에 하나만 펼침 (CHRT-03) | VERIFIED | `syncChangelogDetail` removes all `.changelog-detail-row` first; single `changelogExpanded` state. Browser: opening another replaces. |
| 4 | `#code` 해시 공유 | VERIFIED | `setChangelogHash` (replaceState) on toggle; `changelogCodeFromHash` applied on first load. Browser: hash set on open; load `/changelog/#code` and refresh opens the row. |

## Tests
- pytest: 520 passed
- node tests/*_check.js: all 17 pass (incl. changelog_list_check, fee_chart_check)
- Browser (orchestrator, headless Chrome, 59 rows): no JS errors; 360px layout renders with horizontal table scroll.

## Requirements
CHRT-01, CHRT-02, CHRT-03: SATISFIED.

## Anti-patterns
No TBD/FIXME/XXX in script.js. No stubs found; chart data flows from real history JSON.

## Notes (non-blocking)
- ROADMAP/REQUIREMENTS checkboxes for Phase 30 / CHRT still unchecked; orchestrator should tick them.
- Keyboard/320px/a11y final hardening is Phase 31 scope (QUAL-02).
- Visual appearance not independently reviewed by verifier; relies on orchestrator browser run.
