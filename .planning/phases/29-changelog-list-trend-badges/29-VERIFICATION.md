---
phase: 29-changelog-list-trend-badges
verified: 2026-12-12T00:00:00Z
status: passed
score: 4/4 must-haves verified
---

# Phase 29: 종목 목록과 추세 배지 Verification Report

**Goal:** /changelog/ shows a main-style ETF list; each ETF's fee trend visible via badge.
**Re-verification:** No

## Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | List shows name, code, current fee, other cost | VERIFIED | `changelog/index.html` table (code, name, fee trend, other trend cols); `script.js` `changelogRowHtml` renders from data.json; trend cell shows current value (first->last, or current when flat) |
| 2 | Up/down/flat badge plus total delta (e.g. 0.05%->0.03%) | VERIFIED | `changelogTrendCellHtml` renders glyph, `first -> last`, `formatDelta`; `changelog-trend.js` `computeTrend` (0.005 flat tolerance) |
| 3 | No history = "변동 없음", no data = "-", no fake trend | VERIFIED | `computeTrend`: no points -> first=cur -> flat; invalid current -> state none -> "-" badge; history fetch failure fails whole list (no false "no change") |
| 4 | Search and category narrow list | VERIFIED | `applyChangelogFilter` + `ChangelogTrend.matchesFilter`; debounced input, Esc clear, category tabs with aria-pressed |

## Tests

- `python -m pytest -q`: 502 passed
- `node tests/*_check.js` (17 files, incl. changelog_trend_check, changelog_list_check): all exit 0

## Requirements

LIST-01, LIST-02, TRND-01, TRND-04: SATISFIED. No orphaned requirements (LIST-03, TRND-02/03 belong to Phase 31).

## Anti-patterns

None blocking found in changelog-trend.js / changelog list code.

## Notes

- Date-grouped list preserved in hidden `#changelogByDate` (LIST-03 is Phase 31).
- ROADMAP checkbox for 29-03 / Phase 29 still unchecked; orchestrator should tick.
- No browser visual check done; tests plus code reading only.
