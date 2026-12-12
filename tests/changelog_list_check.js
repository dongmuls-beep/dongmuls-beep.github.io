"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

function read(f) {
    let s = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
    return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

const noop = () => {};
const sandbox = {
    document: { addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    window: { addEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }) },
    navigator: { language: "ko" },
    localStorage: { getItem: () => null, setItem: noop },
    console,
    Intl,
    URL,
    setTimeout,
    clearTimeout,
};
const context = vm.createContext(sandbox);
vm.runInContext(read("changelog-trend.js"), context, { filename: "changelog-trend.js" });
vm.runInContext(read("script.js"), context, { filename: "script.js" });

const cell = context.changelogTrendCellHtml;

let h = cell({ state: "down", first: 0.05, last: 0.03, delta: -0.02 }, "fee");
assert.ok(h.includes("0.0500%") && h.includes("0.0300%"), h);
assert.ok(h.includes("trend-badge trend-down"), h);
assert.ok(h.includes('aria-hidden="true">▼'), h);
assert.ok(h.includes("-0.02%p"), h);
assert.ok(h.includes("sr-only") && h.includes("changelog_trend_down"), h);

h = cell({ state: "up", first: 0.05, last: 0.0707, delta: 0.0207 }, "other");
assert.ok(h.includes("trend-up") && h.includes("▲") && h.includes("+0.0207%p"), h);

h = cell({ state: "flat", first: 0.06, last: 0.0613, delta: 0 }, "fee");
assert.ok(h.includes("0.0613%") && h.includes("trend-flat") && h.includes("─") && h.includes("changelog_trend_flat"), h);
assert.ok(!h.includes("%p"), h);

h = cell({ state: "none", first: null, last: null, delta: null }, "fee");
assert.ok(h.includes("trend-none") && h.includes("changelog_trend_none"), h);
assert.ok(h.includes('aria-hidden="true">-'), h);
assert.ok(!h.includes("%"), h);

h = context.changelogRowHtml({ 종목코드: "A<1>", 종목명: "<b>x</b>", 총보수: 0.05, 기타비용: 0.01 }, { series: {} });
assert.ok(h.includes("&lt;b&gt;") && !h.includes("<b>"), h);
assert.ok(h.includes("&lt;1&gt;") && !h.includes("A<1>"), h);

// Phase 30 toggle markup
h = context.changelogRowHtml({ 종목코드: "069500", 종목명: "KODEX 200", 총보수: 0.05, 기타비용: 0.01 }, { series: {} });
assert.ok(h.includes('<button type="button" class="changelog-toggle" aria-expanded="false" aria-controls="changelog-detail-069500">KODEX 200</button>'), h);
assert.ok(h.includes('data-field="fee"') && h.includes('data-field="other"'), h);
h = context.changelogRowHtml({ 종목코드: "A<1>", 종목명: "<b>x</b>", 총보수: 0.05, 기타비용: 0.01 }, { series: {} });
assert.ok(h.includes('aria-controls="changelog-detail-A_1_"'), h);
h = context.changelogRowHtml({ 종목코드: "-", 종목명: "N", 총보수: 0.05, 기타비용: 0.01 }, { series: {} });
assert.ok(!h.includes("changelog-toggle"), h);

const next = context.nextChangelogExpanded;
const j = (v) => JSON.stringify(v);
assert.strictEqual(j(next(null, "1", undefined)), j({ code: "1", field: "fee" }));
assert.strictEqual(j(next(null, "1", "other")), j({ code: "1", field: "other" }));
assert.strictEqual(next({ code: "1", field: "fee" }, "1", "other"), null);
assert.strictEqual(j(next({ code: "1", field: "fee" }, "2", "fee")), j({ code: "2", field: "fee" }));
assert.strictEqual(j(next(null, "1", "trade")), j({ code: "1", field: "fee" }));

const rowsFx = [{ 종목코드: "069500" }, { 종목코드: "0" }];
const fromHash = context.changelogCodeFromHash;
assert.strictEqual(fromHash("#069500", rowsFx), "069500");
assert.strictEqual(fromHash("#%30", rowsFx), "0");
for (const bad of ["#nope", "", "#", "#%E0%A4%A"]) assert.strictEqual(fromHash(bad, rowsFx), null, bad);

const item = { 종목코드: "069500", 종목명: "<i>K</i>", 총보수: 0.03, 기타비용: 0.01 };
const hist = { series: { "069500": { 총보수: [{ date: "2024-01-01", value: 0.05 }, { date: "2025-01-01", value: 0.03 }] } } };
h = context.changelogDetailHeadHtml(item, hist, "fee");
assert.ok(h.includes('class="changelog-detail-summary"') && h.includes("trend-badge"), h);
assert.ok(h.includes('role="group"'), h);
assert.ok(/data-detail-field="fee"[^>]*aria-pressed="true"/.test(h) || /aria-pressed="true"[^>]*data-detail-field="fee"/.test(h), h);
assert.ok(/data-detail-field="other"[^>]*aria-pressed="false"/.test(h) || /aria-pressed="false"[^>]*data-detail-field="other"/.test(h), h);
assert.ok(/class="tab-button active"[^>]*data-detail-field="fee"/.test(h), h);
assert.ok(!/class="tab-button active"[^>]*data-detail-field="other"/.test(h), h);
assert.ok(!h.includes("<i>"), h);

// wiring: filter that hides the open row closes it; toggle sets/clears state
{
    const tb = { innerHTML: "", querySelectorAll: () => [], addEventListener: noop };
    sandbox.document.getElementById = (id) => (id === "changelogTableBody" ? tb : null);
    sandbox.window.innerWidth = 1200;
    sandbox.window.location = { pathname: "/changelog/" };
    sandbox.document.body = { dataset: {}, getAttribute: () => null };
    const run = (c) => vm.runInContext(c, context);
    run('changelogListData = { rows: [{ 종목코드: "1", 종목명: "A", 구분: "x", 총보수: 0.1, 기타비용: 0.1 }, { 종목코드: "2", 종목명: "B", 구분: "x", 총보수: 0.1, 기타비용: 0.1 }], history: { series: {} } }');
    run("toggleChangelogDetail('1', 'other')");
    assert.strictEqual(run("changelogExpanded.field"), "other");
    run("toggleChangelogDetail('1')");
    assert.strictEqual(run("changelogExpanded"), null);
    run("changelogExpanded = { code: '1', field: 'fee' }; changelogQuery = 'B'; applyChangelogFilter()");
    assert.strictEqual(run("changelogExpanded"), null);
    sandbox.document.getElementById = () => null;
}

console.log("changelog_list_check: ok");
