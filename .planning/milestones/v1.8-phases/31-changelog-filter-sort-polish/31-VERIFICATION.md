---
phase: 31-changelog-filter-sort-polish
verified: 2026-12-13T00:00:00Z
status: human_needed
score: 5/5 must-haves verified
human_verification:
  - test: "Native-speaker review of vi/zh/ja/th/tl/km copy for the 7 new changelog filter/sort/by-date keys"
    expected: "Natural wording"
    why_human: "Machine-quality translations (known debt); QUAL-01 requires presence, not fluency"
---

# Phase 31: changelog filter/sort polish - Verification

**Goal:** trend filter (up/down/all), change-size sort, by-date list kept as secondary area, 8-language copy, keyboard/aria/320px, tests green.

Note: ROADMAP.md has no formal success-criteria block for Phase 31 (only plan lines 5-7); truths derived from requirements.

## Truths

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | TRND-02 filter all/up/down | VERIFIED | `changelog/index.html` L81 buttons `data-cl-filter` with aria-pressed; `changelog-trend.js` matchesTrend; browser: up=0, down=4 disjoint; 'other' basis works (26 down) |
| 2 | TRND-03 sort by change size | VERIFIED | L83 `data-cl-sort`; browser: 'change' reorders 59 rows (same set), 'code' restores |
| 3 | LIST-03 by-date list in secondary area | VERIFIED | L101 collapsed `<details id="changelogByDate">`; browser: 7 cards on first open |
| 4 | QUAL-01 8 languages | VERIFIED (copy quality debt) | all 8 i18n JSONs contain 7 changelog filter/sort/by-date keys; tests/test_i18n_changelog_filter.py passes |
| 5 | QUAL-02 keyboard/aria/320px/tests | VERIFIED | role=group + aria-labelledby, aria-pressed; native buttons/details; browser: no overflow at 320px, tab reaches controls, no JS errors |

**Score:** 5/5

## Tests run (own process)
- `python -m pytest -q`: 542 passed
- `node tests/*_check.js`: all 17 files exit 0 (incl. changelog_trend_check, changelog_list_check)

## Anti-patterns
No TBD/FIXME/XXX in changelog-trend.js, script.js, style.css, changelog/index.html.

## Human verification
- Native review of vi/zh/ja/th/tl/km copy (machine-quality, known debt; non-blocking).

Browser results are orchestrator-supplied (headless Chrome), not re-run by the verifier.
