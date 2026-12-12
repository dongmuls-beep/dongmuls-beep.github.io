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

context.dataKeys = { code: "code", name: "name", fee: "fee", other: "other", category: "category" };
h = context.changelogRowHtml({ code: "A<1>", name: "<b>x</b>", fee: 0.05, other: 0.01 }, { series: {} });
assert.ok(h.includes("&lt;b&gt;") && !h.includes("<b>"), h);
assert.ok(h.includes("&lt;1&gt;") && !h.includes("A<1>"), h);

console.log("changelog_list_check: ok");
