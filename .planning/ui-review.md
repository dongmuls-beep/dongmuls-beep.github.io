# Mobile Accessibility & UI/UX Audit — etfsave.life

**Audited:** 2026-04-30
**Baseline:** Abstract WCAG 2.1 AA + iOS HIG (44pt) + Material touch (48dp) standards
**Scope:** index.html, changelog/index.html, isa/index.html, pension/index.html, guide/index.html, fomo/index.html, style.css, script.js
**Screenshots:** Not captured (code-only static audit; site is GitHub Pages static)
**Approach:** Exhaustive line-level review; no live browser instrumentation.

---

## Pillar Scores (1–10)

| Pillar | Score | Headline finding |
|--------|-------|------------------|
| 1. Mobile Accessibility (touch, ARIA, contrast) | 4/10 | Multiple touch targets below 44×44, hard-coded ARIA labels never re-translate, h1 gradient text fails AA contrast, no skip-link, mobile card-table strips column-header semantics |
| 2. Mobile UX (nav, scroll, tables) | 5/10 | Smart-header hide uses `top` on a sticky element — likely non-functional; changelog table is squeezed flat on mobile (no horizontal scroll fallback); hamburger goes offscreen with header |
| 3. Visual Hierarchy & Consistency | 6/10 | Glass-morphism rules duplicated in two "Additive UI Refinements" blocks; sky-blue `#38bdf8` accents contradict the declared `#0b57d0` primary token; orb divs referenced everywhere but have no CSS |
| 4. Loading / Error / Empty States | 4/10 | All three states are bare text-in-table-row; no skeleton, no retry button, no illustration |
| 5. Color & Contrast | 4/10 | h1 gradient `#38bdf8 → #818cf8` on `#e8edf5` ≈ **1.9:1** (fails AA badly); `.fee-change.up`, `.down` arrows fail AA; theme-color `#0f172a` mismatches actual light bg |
| 6. CTA Clarity & Copy | 8/10 | Korean CTAs are specific and action-oriented; FAQ/HowTo structured data is rich. Minor i18n leaks in `title=`, `aria-label=` |

**Overall: 31/60 → 5.2/10 (Needs Work)**

---

## Critical Issues (fix immediately)

### C1. h1 gradient text fails WCAG AA contrast
- **Files:** `style.css:1449-1456`, `style.css:1495-1502` (duplicated)
- **Severity:** Critical
- **Problem:** `h1 { background: linear-gradient(135deg, #38bdf8 0%, #818cf8 100%); -webkit-text-fill-color: transparent; }` overrides the original `color: var(--text)` (`#0f172a`). On `#e8edf5` background, the cyan endpoint `#38bdf8` measures ~**1.9:1** contrast — fails AA (4.5:1) and AAA (7:1). Korean glyphs are particularly thin/spindly, worsening readability for visually impaired and elderly users (a primary audience for this finance site). Also breaks completely if `background-clip: text` is unsupported.
- **Fix:**
  ```css
  h1 {
    color: var(--text);
    /* drop the gradient or apply only to a span around an accent word */
  }
  ```
  Or restrict gradient to a `<span class="accent">` inside h1 with a darker palette (`#0b57d0 → #1e40af`).

### C2. `header-hidden` does not actually hide a sticky header
- **Files:** `style.css:78-93`, `script.js:163-182`
- **Severity:** Critical
- **Problem:** `.site-header { position: sticky; top: 0 }` + `.site-header.header-hidden { top: -80px }`. With `position: sticky`, the `top` property defines the **stick threshold**, not the rendered offset — so toggling `top: -80px` is a no-op once stuck. The "smart header hide on scroll-down" feature is likely visually broken on most browsers, despite being declared (and explicitly mentioned in the audit prompt as "header hide/show logic").
- **Fix:** Swap to `transform: translateY(-100%)` for the hidden state, and re-test:
  ```css
  .site-header { transition: transform 0.25s ease; will-change: transform; }
  .site-header.header-hidden { transform: translateY(-100%); }
  ```

### C3. Mobile changelog table is squashed; no horizontal-scroll fallback
- **Files:** `style.css:1256-1297`, `changelog/index.html`, `script.js:1082-1100`
- **Severity:** Critical
- **Problem:** The mobile breakpoint explicitly opts the changelog table OUT of the card-stack pattern (`display: table` etc.) but does **not** assign a `min-width` to the table. With 5 columns (코드/종목명/항목/이전/이후) on a 320–375 px screen, columns become unreadably narrow (~60 px each). The wrapping `.table-container { overflow-x: auto }` wrapper has nothing to scroll because the table self-shrinks.
- **Fix:**
  ```css
  @media (max-width: 767px) {
    .changelog-table { min-width: 560px; }
  }
  ```
  Also ensure `.changelog-card .table-container` retains `overflow-x: auto`. Alternatively, retain the `data-label` card pattern and explicitly preserve it instead of overriding it back to a real table on mobile.

### C4. Touch targets below 44×44 px on multiple interactive controls
- **Severity:** Critical (iOS HIG 44 pt; WCAG 2.5.5 Target Size 24 px AA / 44 px AAA)
- **Inventory:**
  | Control | Current size | File:line | Fix |
  |---|---|---|---|
  | `.tab-button` | `min-height: 38–40px` | `style.css:365` | Raise to `min-height: 44px` |
  | `.share-button` | `min-height: 36px` | `style.css:813` | Raise to `min-height: 44px`; pad horizontally |
  | `.btn-link` | `min-height: 40px` | `style.css:779` | Raise to `min-height: 44px` |
  | `.language-selector select` (≤479px) | `min-height: 38px` | `style.css:1318` | Raise to 44px |
  | Mobile data-table `.code-cell` (clickable) | ~28–32px effective height | rendered via `script.js:876-891`, padded `0.52rem 0.2rem` from `style.css:1174` | Increase row padding on mobile, or add explicit `min-height: 44px` to `.code-cell` |
- **Fix bundle:**
  ```css
  .tab-button, .share-button, .btn-link { min-height: 44px; }
  @media (max-width: 479px) { .language-selector select { min-height: 44px; } }
  @media (max-width: 767px) {
    .data-table td.code-cell { min-height: 44px; padding-block: 0.85rem; }
  }
  ```

### C5. Mobile data-table loses column-header semantics for screen readers
- **Files:** `style.css:1137-1192`, `script.js:863-874`
- **Severity:** Critical (A11y)
- **Problem:** At ≤767 px every `<thead>`/`<th>` is hidden via `position: absolute; left: -9999px;` and `<tr>`/`<td>` switch to `display: block`. The visual labels are restored via `td::before { content: attr(data-label) }` — but **CSS-generated content is unreliably announced by screen readers** (NVDA reads it, JAWS sometimes, VoiceOver iOS frequently does NOT). Result: a Korean-speaking VoiceOver user hears nine bare numbers per row with no idea which is fee/AUM/volume.
- **Fix:** Either keep tabular semantics with horizontal scroll (preferred for finance data), or give each `<td>` an explicit `aria-label`:
  ```js
  // in renderTable:
  row.innerHTML = `
    <td class="text-right" data-label="${label}" aria-label="${label}: ${formattedValue}">…</td>
  `;
  ```
  Even better: use real `<th scope="row">` for the first cell and `headers="col-fee"` IDs for the rest.

### C6. `aria-label="메뉴 열기"` and `title="Copy Code"` never re-translate
- **Files:** `index.html:189`, `isa/index.html:81`, `changelog/index.html:63`, all sub-pages; `script.js:864`
- **Severity:** High (A11y + i18n)
- **Problem:** The site supports 8 languages but the hamburger button's `aria-label="메뉴 열기"` is hard-coded Korean. After `applyTranslations()`, this static attribute is never updated. English-only screen-reader users hear Korean. Likewise `title="Copy Code"` on code cells is hard-coded English regardless of UI language.
- **Fix:** add data-i18n-attr support. Example:
  ```html
  <button class="hamburger-menu" data-i18n-aria-label="aria_open_menu" aria-label="메뉴 열기">
  ```
  ```js
  document.querySelectorAll("[data-i18n-aria-label]").forEach(el => {
    const k = el.getAttribute("data-i18n-aria-label");
    const v = getTranslation(k);
    if (v && v !== k) el.setAttribute("aria-label", v);
  });
  ```
  Apply same pattern to `aria-label="Language"` on the `<select>` (currently English-only) and `title=` on code cells.

---

## High-Severity Issues

### H1. No skip-link for keyboard users
- **Files:** all HTML pages
- **Severity:** High (WCAG 2.4.1 Bypass Blocks)
- **Problem:** Keyboard / screen-reader users must Tab through 6 nav links + language selector + hamburger on every page reload before reaching content.
- **Fix:** add as the very first focusable element in `<body>`:
  ```html
  <a class="skip-link" href="#main">본문 바로가기</a>
  <main id="main" class="container">…
  ```
  ```css
  .skip-link { position: absolute; left: -9999px; }
  .skip-link:focus { left: 12px; top: 12px; z-index: 9999; padding: .6rem 1rem; background: var(--surface); border: 2px solid var(--primary); }
  ```

### H2. `role="button"` on code cells without descriptive `aria-label`
- **Files:** `script.js:882-884`
- **Severity:** High (A11y)
- **Problem:** `codeCell.setAttribute("role", "button")` makes the cell announce as "457480, 버튼" — user has no idea pressing Enter copies the ticker code.
- **Fix:**
  ```js
  codeCell.setAttribute("aria-label",
    `${getTranslation("aria_copy_code")} ${code}`); // e.g. "종목코드 복사 457480"
  ```
  Add `aria_copy_code` strings to all 8 i18n packs.

### H3. `.fee-change.up/.down` arrows fail WCAG AA
- **Files:** `style.css:467-473`
- **Severity:** High (Contrast)
- **Problem:** `#ef4444` (up) on `var(--surface-soft)` ≈ 3.7:1; `#22c55e` (down) on white ≈ 2.4:1. Both fail AA for normal text (need 4.5:1). Coupled with `font-size: 0.72em` makes them <12 px effective — also fails AA size requirements.
- **Fix:** darker tokens that pass AA on white:
  ```css
  .fee-change.up   { color: #b91c1c; } /* 7:1 */
  .fee-change.down { color: #15803d; } /* 5.4:1 */
  .fee-change      { font-size: 0.78em; font-weight: 600; }
  ```
  Also add a non-color cue (the `▲/▼` arrow is OK but consider adding text "+0.0034%p" prefix screen-reader friendly via `aria-label` on the span).

### H4. Empty / Loading / Error states are bare text-in-row
- **Files:** `script.js:609`, `script.js:663`, `script.js:827`
- **Severity:** High (UX)
- **Problem:** All three states render as `<tr><td colspan="8">…text…</td></tr>` with `class="loading-text"`. No skeleton row, no spinner icon, no retry button on error, no "전체 보기" CTA on empty. On a slow 3G connection users see ~1–3 s of "로딩중..." then either the table or "오류가 발생했습니다" with no recourse.
- **Fix:**
  - Loading: render 5 skeleton rows (gray boxes with shimmer animation) instead of plain text.
  - Error: include an inline button:
    ```html
    <button class="btn-link" data-action="retry-fetch">다시 시도</button>
    ```
  - Empty: include a "필터 초기화" CTA that resets `currentCategory = ""`.
  - Add `role="status" aria-live="polite"` to `#tableBody` so screen readers announce state changes.

### H5. Smart header hides hamburger button — focus disappears
- **Files:** `style.css:91-93`, `script.js:163-182`
- **Severity:** High (A11y + UX)
- **Problem:** When the user scrolls down, the entire header (including hamburger) translates offscreen. If the user then `Shift-Tab`s while focused inside `<main>`, focus lands on the hidden hamburger and the visible focus ring is invisible. Also, no `:focus-within` rule re-shows the header for keyboard users.
- **Fix:**
  ```css
  .site-header:focus-within { transform: none; top: 0; }
  ```
  Plus, in JS, do not hide the header when `document.body` contains `:focus-visible` inside `.site-header`.

### H6. `theme-color = #0f172a` (dark) on a light-themed site
- **Files:** all HTML `<meta name="theme-color" content="#0f172a">`
- **Severity:** High (Visual consistency)
- **Problem:** Mobile browser chrome (Safari/Chrome address bar) goes dark navy on a light page. Looks like a styling bug.
- **Fix:** match the actual top background (`#f4f7fc`) or use a media-aware pair:
  ```html
  <meta name="theme-color" content="#f4f7fc" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: dark)">
  ```

### H7. `.orb` divs referenced on every page have zero CSS
- **Files:** All HTML pages emit `<div class="orb orb-1"></div> … orb-4`. `style.css` has no `.orb` rule (verified with grep).
- **Severity:** High (Dead code / waste)
- **Problem:** Either intentional (design system planning never shipped) or the rules were dropped during a "darkfix" CSS revision. Right now they ship 4 empty divs on every page that do nothing — wasted DOM.
- **Fix:** Either remove the elements from HTML, or restore the orb glow CSS that was presumably part of the original glass-morphism design. Suggested:
  ```css
  .orb { position: fixed; border-radius: 50%; filter: blur(80px); opacity: .35; pointer-events: none; }
  .orb-1 { width: 320px; height: 320px; left: -8%; top: 6%; background: #38bdf8; }
  .orb-2 { width: 380px; height: 380px; right: -6%; top: 10%; background: #818cf8; }
  /* etc. — also wrap in `@media (prefers-reduced-motion: no-preference)` */
  ```
  Whatever the team's intent, the current state is a visible-tree dead branch.

### H8. Duplicated CSS rules in style.css
- **Files:** `style.css:1436-1480` and `style.css:1481-1525` are byte-identical "Additive UI Refinements" blocks.
- **Severity:** High (Maintainability)
- **Problem:** A maintainer changing one block will silently get overridden by the next. Also adds ~1 KB to every page load.
- **Fix:** delete one of the two blocks. Verify no new rule was meant to be in the second block and got missed.

### H9. Color-token inconsistency: sky-blue (`#38bdf8`) vs primary (`#0b57d0`)
- **Files:** `style.css:828-830` (first `.share-button:hover`), `style.css:1062` (mobile active nav background `rgba(56, 189, 248, 0.15)`), `style.css:1450` (`h1` gradient), `style.css:1500` (h1 gradient duplicate)
- **Severity:** High (Visual consistency)
- **Problem:** The design tokens declare `--primary: #0b57d0` and `--accent: #0ea5a4`. But hand-written rules use `#38bdf8` (Tailwind sky-400) in 4+ places — this color is **not in the token system**. Result: the active mobile nav background is teal-ish, h1 is sky/indigo, hover ring on share-button is sky, while the rest of the site uses corporate blue. Looks like two different products glued together.
- **Fix:** replace all `#38bdf8` and `rgba(56, 189, 248, …)` with `var(--primary)` or `var(--primary-soft)`. The first `.share-button:hover` block (827–831) is also dead because the second block (859–863) overrides it; remove the dead one.

### H10. Smart header scroll listener has no debounce/throttle
- **Files:** `script.js:169-181`
- **Severity:** High (Performance, low-end Android)
- **Problem:** `window.addEventListener("scroll", …, { passive: true })` runs on every scroll frame (60–120 Hz). Each iteration triggers `classList.add/remove` causing potential layout thrash, especially with the 4 background gradient orbs and `backdrop-filter: blur(16px)` on the header.
- **Fix:** wrap in `requestAnimationFrame`:
  ```js
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { /* existing logic */ ticking = false; });
  }, { passive: true });
  ```

---

## Medium-Severity Issues

### M1. `<a href="#" id="privacyPolicyLink">` (footer) is non-functional without JS
- **Files:** `index.html:313`, all sub-pages
- **Severity:** Medium
- **Problem:** Empty hash is intercepted by JS; if JS fails the link does nothing useful (just scrolls to top). Bad for SEO and screen-reader announcement.
- **Fix:** point to a real `/privacy/` URL or use `<button>` semantics (it triggers a modal, after all).

### M2. `<select id="languageSelect">` flag emojis fall back to boxes on older Android
- **Files:** all HTML `<option>` tags
- **Severity:** Medium
- **Problem:** Flag glyphs require regional indicator emoji support; many Samsung/LG firmware versions render them as `🇰🇷 → 🇰` or boxes. Looks broken.
- **Fix:** use ISO codes plus language name only: `한국어 (KO)`, `English (EN)`, `Tiếng Việt (VI)` etc. Drop flags or render them via inline SVG.

### M3. Modal close button hard to thumb-reach on tall phones
- **Files:** `style.css:678-690`, `style.css:1208-1230`
- **Severity:** Medium
- **Problem:** On the iPhone SE/Galaxy S20 etc., a bottom-sheet modal's `align-self: flex-end` close button sits at the upper-right of the sheet, requiring a long thumb stretch. Also no `X` icon at top-right.
- **Fix:** add a top-right close `X` button as well, plus make the bottom button full-width for easy thumb access on mobile.

### M4. `viewport` meta lacks `viewport-fit=cover`
- **Files:** all HTML
- **Severity:** Medium
- **Problem:** On iPhones with notch (X and later), content can be hidden under the notch / home-indicator without `viewport-fit=cover` + `env(safe-area-inset-*)` padding.
- **Fix:**
  ```html
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  ```
  ```css
  body { padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom); }
  ```

### M5. `.tabs-container` gap (0.55rem) plus `.tab-button` clamp (38–40 px) → overlapping tap zones
- **Files:** `style.css:351-388`, `style.css:976-979`
- **Severity:** Medium (WCAG 2.5.8 Target Size adjacency)
- **Problem:** Tabs at 38 px tall with 0.55 rem (~9 px) gap means adjacent tap centers are too close — fat-finger error rate climbs.
- **Fix:** raise gap to `0.75rem` on mobile and bump tabs to 44 px (see C4).

### M6. `font-variant-numeric: tabular-nums` applied to all `th, td` (style.css:1477) but not to `.fee-change`
- **Files:** `style.css:459-465`, `style.css:1477`
- **Severity:** Medium (Visual polish)
- **Problem:** The change indicator `+0.0034%p` will misalign vertically across rows because its ancestor `<span>` doesn't inherit tabular-nums (only `<td>` does, but the span is inline-block? — actually `display: block`, so child of td yes inherits). Worth verifying — likely OK but worth a visual check.
- **Fix:** explicit `font-variant-numeric: tabular-nums` on `.fee-change`.

### M7. `cta-row` wraps poorly on narrow screens
- **Files:** `style.css:799-804`, `style.css:1247-1254`
- **Severity:** Medium
- **Problem:** On <767 px, `flex-direction: column` stacks 3 CTAs full-width. With each at `min-height: 40px` + 0.65rem gap → ~150 px stack of identical-looking buttons. Visual hierarchy lost.
- **Fix:** keep the **primary** CTA full-width and primary-styled; demote the others to `.btn-link.btn-link--ghost` outline style so the "비교표 바로가기" stands out.

### M8. `localStorage.setItem("site_language", ...)` without try/catch
- **Files:** `script.js:272`
- **Severity:** Medium (graceful degradation)
- **Problem:** In Safari Private Mode, `localStorage` throws QuotaExceededError. Currently uncaught — breaks language switching for private-mode users.
- **Fix:** wrap in try/catch and silently degrade.

### M9. Footer `.footer-disclaimer p { font-size: 0.82rem; line-height: 1.65 }`
- **Files:** `style.css:558-564`
- **Severity:** Medium (Readability)
- **Problem:** 0.82 rem ≈ 13 px; with `var(--text-soft)` color (#64748b) on `#e8edf5` = ~4.6:1 — passes AA borderline but fails AAA. Korean glyphs at 13 px hurt readers >40 yo.
- **Fix:** raise to `0.86rem` and color `var(--text-muted)` (#475569) which gives 7.1:1 ratio.

### M10. `:focus-visible` declared twice with identical content
- **Files:** `style.css:853-856` and `style.css:918-921`
- **Severity:** Medium (Cleanup)
- **Fix:** delete one occurrence.

---

## Low-Severity Issues

### L1. `meta name="googlebot"` duplicates `meta name="robots"` content
- **File:** `index.html:11-12`
- **Severity:** Low (SEO redundancy, harmless)

### L2. `<meta name="naver-site-verification">` only on home, missing on sub-pages — fine for verification, just noting.

### L3. `<select>` lacks `<label>` association — only `aria-label` is used
- **Files:** all HTML
- **Severity:** Low (works, but a visible label is friendlier UX on small screens). Consider visually-hidden label for verbosity to assistive tech.

### L4. `transition: transform .28s` on `.quick-card:hover { transform: translateY(-2px) }` triggers on touch devices (no `:hover` distinction)
- **File:** `style.css:1376-1379`
- **Severity:** Low
- **Fix:** wrap in `@media (hover: hover)`.

### L5. `aria-label="Language"` on the language `<select>` is fixed English
- Same problem class as C6; lower severity because the select itself shows the user's language. Worth fixing in the same pass.

### L6. `.tabs-container { overflow-x: visible }` (style.css:358) — but on narrow screens with many tabs, they will wrap to multiple rows instead of horizontally scrolling
- **Severity:** Low (depends on category count). With 5+ categories on a 320 px screen, expect a 3-row pile that pushes content down.
- **Fix:** consider `overflow-x: auto; flex-wrap: nowrap` on mobile with `-webkit-overflow-scrolling: touch`.

### L7. `<p data-i18n="footer_copy">© 2026 etfsave.life</p>` hard-coded year
- **File:** `index.html:316`, all sub-pages
- **Severity:** Low (annual maintenance)
- **Fix:** inject year via JS: `document.querySelector("[data-i18n=footer_copy]").textContent = "© " + new Date().getFullYear() + " etfsave.life"`.

### L8. No `<noscript>` fallback on sub-pages (only home has one at index.html:227)
- **Severity:** Low (SEO loses some content for crawlers without JS)

### L9. Unused emoji-based language flags increase HTML payload by ~120 bytes per page
- Already noted in M2.

### L10. `.tabs-container` has `padding-bottom: 0` while the comment says `overflow-x: visible` — minor inconsistency.

---

## Top 3 Priority Fixes (act this sprint)

1. **Fix the broken smart-header hide (C2) + restore touch-target sizes (C4)** — these together restore the primary mobile interaction model. ~20 min of CSS work.
2. **Fix h1 gradient contrast (C1) + theme-color (H6) + remove duplicate "Additive UI Refinements" block (H8) + replace `#38bdf8` with primary token (H9)** — one CSS pass that fixes all the visual inconsistency complaints. ~30 min.
3. **Make ARIA labels translate (C6) + add skip-link (H1) + describe code-cell role (H2)** — closes the biggest A11y gaps for non-Korean screen-reader users. ~45 min including i18n key updates across 8 packs.

After these three, the site moves from "Needs Work" to "Good" (≈ 7/10 overall).

---

## Files Audited

- `/index.html` (337 lines)
- `/changelog/index.html` (97 lines)
- `/isa/index.html` (159 lines)
- `/pension/index.html` (referenced — same template)
- `/guide/index.html` (101 lines)
- `/fomo/index.html` (101 lines)
- `/style.css` (1525 lines, full pass)
- `/script.js` (1352 lines, full pass)

## Out of Scope / Not Audited

- Live runtime DOM mutations (no dev server captured)
- Actual rendered contrast under loaded fonts (Outfit + Pretendard fallback chain)
- Lighthouse / axe-core automated tests
- Real-device testing (iOS Safari, Samsung Internet, KakaoTalk in-app browser)
- Any data accuracy concerns — only UI/UX/A11y in scope
