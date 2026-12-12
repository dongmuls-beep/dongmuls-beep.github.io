---
phase: 29
slug: changelog-list-trend-badges
status: approved
reviewed_at: 2026-12-12
shadcn_initialized: false
preset: none
created: 2026-12-12
---

# Phase 29 — UI Design Contract

> Visual and interaction contract for `/changelog/` ETF list with trend badges. Vanilla JS static site; reuse `style.css` tokens and existing classes. No new dependencies.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (vanilla JS, no framework; shadcn gate not applicable) |
| Preset | not applicable |
| Component library | none (reuse `.glass-panel`, `.tabs-container`/`.tab-button`, `.table-container`/`.data-table`, `.state-box`, `.btn-link`, `.table-note`) |
| Icon library | none; text glyphs only (▲ ▼ ─) |
| Font | Pretendard Variable (body), Outfit (latin display) — already loaded in `<head>` |

---

## Spacing Scale

Reuse existing `--space-*` tokens (multiples of 4px):

| Token | Value | Usage in this phase |
|-------|-------|-------|
| xs (`--space-1`) | 4px | Gap between glyph and delta text inside badge; badge vertical padding |
| sm (`--space-2`) | 8px | Gap between category tabs; badge horizontal padding |
| md (`--space-4`) | 16px | Controls-to-table gap; search input padding |
| lg (`--space-6`) | 24px | Panel padding / gap between controls and table |
| xl (`--space-8`) | 32px | Empty/error state padding |
| 2xl | 48px | not used |
| 3xl | 64px | not used |

Exceptions (declared): (1) tab buttons and search input keep `min-height: 44px` touch target (matches existing `.tab-button`). (2) Table cell padding `0.8rem 0.75rem` (12.8px/12px) is a legacy reuse exception, not on the 4px scale; left unchanged for consistency with the main table. (3) Badge padding is 4px vertical / 8px horizontal, on scale.

---

## Typography

Exactly 4 sizes, 2 weights (400, 700). One explicit value per role; no ranges.

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Body (td, search input, ticker, name) | 14.4px (0.9rem) | 400 | 1.5 |
| Label (th, trend badge, delta, tab) | 13px (0.8125rem) | 700 | 1.4 |
| Note (`.table-note`, count line) | 12px (0.75rem) | 400 | 1.6 |
| Heading (existing `.header h1`) | clamp(1.55rem, 3.5vw, 2.5rem) | 700 | 1.2 |

Overrides of existing CSS (scope with `#changelogTabs`, `.data-table--changelog`, `.trend-badge`):
- `.tab-button` currently `font-weight: 600` and `font-size: clamp(0.82rem..0.88rem)`; in changelog set `font-weight: 700; font-size: 0.8125rem`.
- `th` (0.8rem) and badge (0.85rem) both set to 0.8125rem / 700.
- `.table-note` (0.82rem) set to 0.75rem / 400 for the count line.
- Name column (td 2) is weight 400 (not 600); ticker code weight 400.
- Numbers use `font-variant-numeric: tabular-nums`. No 600 anywhere in this phase.

---

## Color

Reuse `:root` tokens; add no new palette.

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `--bg #e8edf5` / `--surface #ffffff` | Page and table background (`rgba(255,255,255,0.6)` container) |
| Secondary (30%) | `--surface-soft #f5f8fd`, `--glass-bg-desktop` | Table header row, glass panel, inactive tabs, search input |
| Accent (10%) | `--primary #0b57d0` / `--primary-soft #e8f0ff` | See reserved list |
| Destructive | n/a (no destructive actions) | — |

Accent reserved for: active category tab, search input focus ring, the `btn-link` retry button. Never for trend badges.

Trend badge semantics (fee going up is bad for investor, matches existing `.fee-change`):

| State | Glyph | Text color | Background | Meaning |
|-------|-------|-----------|-----------|---------|
| up (rose) | ▲ | `#b91c1c` (existing `.fee-change.up`) | `rgba(185,28,28,0.08)` | 비용 증가 |
| down (fell) | ▼ | `#166534` (existing `.fee-change.down`) | `rgba(22,101,52,0.08)` | 비용 감소 |
| flat / no history | ─ | `--text-soft #64748b` | `--surface-muted #edf2f8` | 변동 없음 |
| no data | `-` | `--text-soft` | none | 데이터 없음 |

Contrast: all badge text on its tint >= 4.5:1. Color is never the only signal: glyph plus numeric delta plus `aria-label` text always present.

---

## Layout and Interaction Contract

Primary focal point: the two trend badge columns (colored rose/fell badges are the only tinted elements in the table, so the eye lands there first). Entry point: the active category tab plus the search input above the table, which is where the user begins filtering.

Page structure inside `.content-panel` of `/changelog/index.html` (keep `#changelogStatus` sr-only live region):

1. Existing `<header class="header">` hero unchanged (h1, subtitle, cta-row).
2. Controls row (inside a `.glass-panel`): search input (left, flex 1, max-width 360px, full width below 640px) above/beside `#changelogTabs` category tabs reusing `.tabs-container` + `.tab-button` (tab "전체" first, then same categories and order as main `#categoryTabs`; `aria-pressed` or `role=tablist` pattern identical to main page).
3. Count line `.table-note`: "{n}개 종목" updated via `#changelogStatus` on filter change.
4. Table `#changelogTable` in `.table-container` + `.data-table` (new tbody `#changelogTableBody`). Columns, left to right:
   - 종목코드 (th/td 1, left)
   - 종목명 (td 2, left, min-width 170px, wraps)
   - 총보수 추세 (badge + total delta, e.g. `▼ -0.05%p`)
   - 기타비용 추세 (same badge pattern)
   - Right-aligned from column 3 onward (matches `.data-table td:nth-child(n+3)`).
   Optional 5th column "현재 총보수" is NOT included (keeps scope; current values live on main table).
5. Row is rendered as clickable-ready but inert in this phase: `tr` has no tabindex and no click handler (Phase 30 adds expand). Add `data-code` on each `tr` and `cursor: default` now. Do not add chevron or hover affordance that implies action.
6. Existing date-grouped `.changelog-card` list: keep render code, render into `#changelogByDate` hidden container (`hidden` attribute) below the table so Phase 31 can promote it. Not visible in this phase.

Badge markup (per cell):
`<span class="trend-badge trend-up" aria-label="총보수 증가 0.05%p">▲ +0.05%p</span>`
Classes: `.trend-badge` (inline-flex, gap 4px, padding 4px 8px, radius `--radius-sm`, font 0.8125rem/700, tabular-nums, white-space nowrap) with modifiers `.trend-up`, `.trend-down`, `.trend-flat`, `.trend-none`.

Delta format: signed, two-to-three decimals trimmed as in `formatChangeValue`, unit `%p`. Flat: `─ 변동 없음`. None: `-`.

Trend rule (from CONTEXT): compare first non-null history value to current value; skip nulls; no history => flat; no data => none.

Search: `<input type="search" id="changelogSearch">` with visible `<label class="sr-only">`; matches code or name, case-insensitive substring, debounce 150ms; Esc clears. Combined with category tab as AND filter. Border `1px solid var(--glass-border-strong)`, radius 999px (match tabs), focus ring `2px solid var(--primary)`.

States:
- Loading: reuse 3 `.skeleton-card` placeholders, `aria-busy="true"`.
- Empty (no match): `.state-box state-box--empty` inside table region.
- Error: existing `.state-box--error` + retry `.btn-link[data-action="retry-changelog"]`.

Responsive: below 640px table scrolls horizontally inside `.table-container` (`role="region" tabindex="0"` with `aria_table_scroll` label); tabs wrap; search is full width. Badge columns keep `nowrap`.

Accessibility: `th scope="col"`; focus ring on search and tabs; announce result count via `#changelogStatus`; respect `prefers-reduced-motion` (no new animations).

---

## Copywriting Contract

New i18n keys (add all to all 8 languages in `translations.js`; ko/en authored, others best-effort, review in Phase 31):

| Key | ko | en |
|-----|----|----|
| `changelog_search_label` | 종목명 또는 코드 검색 | Search by name or code |
| `changelog_search_placeholder` | 종목명·코드 검색 | Search name or code |
| `changelog_col_fee_trend` | 총보수 추세 | Total fee trend |
| `changelog_col_other_trend` | 기타비용 추세 | Other cost trend |
| `changelog_trend_up` | 증가 | Increased |
| `changelog_trend_down` | 감소 | Decreased |
| `changelog_trend_flat` | 변동 없음 | No change |
| `changelog_trend_none` | 데이터 없음 | No data |
| `changelog_count` | {n}개 종목 | {n} ETFs |
| `changelog_list_empty` | 조건에 맞는 종목이 없습니다. 검색어나 카테고리를 바꿔 보세요. | No ETFs match. Try a different search or category. |

Reused existing keys: `table_code`, `table_name`, `changelog_error`, `table_retry`, `changelog_loading`, `aria_table_scroll`.

| Element | Copy |
|---------|------|
| Primary CTA | none new (existing hero links; error retry uses `table_retry`) |
| Empty state heading | none (single-line body only) |
| Empty state body | 조건에 맞는 종목이 없습니다. 검색어나 카테고리를 바꿔 보세요. |
| Error state | `changelog_error` existing copy + "다시 시도" retry button |
| Destructive confirmation | none; no destructive actions in this phase |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none (not initialized, vanilla site) | not applicable |
| third-party | none | not applicable |

---

## Checker Sign-Off

- [ ] Dimension 1 Copywriting: PASS
- [ ] Dimension 2 Visuals: PASS
- [ ] Dimension 3 Color: PASS
- [ ] Dimension 4 Typography: PASS
- [ ] Dimension 5 Spacing: PASS
- [ ] Dimension 6 Registry Safety: PASS

**Approval:** pending
