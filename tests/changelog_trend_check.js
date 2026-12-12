"use strict";
const path = require("path");
const assert = require("assert");

const T = require(path.join(__dirname, "..", "changelog-trend.js"));

const plain = (o) => JSON.parse(JSON.stringify(o));
const eq = (actual, expected, label) => assert.deepStrictEqual(plain(actual), expected, label);

["computeTrend", "formatDelta", "matchesFilter", "matchesTrend", "sortEntries"].forEach((fn) => {
    assert.strictEqual(typeof T[fn], "function", `missing function ${fn}`);
});
assert.strictEqual(T.FLAT_TOLERANCE, 0.005);

// computeTrend: basic directions
eq(T.computeTrend([["2026-02-12", 0.05], ["2026-06-01", 0.03]], 0.03), { state: "down", first: 0.05, last: 0.03, delta: -0.02 });
{
    const r = T.computeTrend([["2026-02-12", 0.11], ["2026-11-10", 0.1307]], 0.1307);
    assert.strictEqual(r.state, "up");
    assert.strictEqual(r.delta, 0.0207);
}
assert.strictEqual(T.computeTrend([["2026-06-01", 0.03], ["2026-02-12", 0.05]], 0.03).state, "down", "unsorted input");
{
    const r = T.computeTrend([["2026-02-12", null], ["2026-03-01", 0.04]], 0.05);
    assert.strictEqual(r.first, 0.04);
    assert.strictEqual(r.state, "up");
}
eq(T.computeTrend([["2026-02-12", 0.0055]], 0.0055), { state: "flat", first: 0.0055, last: 0.0055, delta: 0 });
assert.strictEqual(T.computeTrend([["2026-02-12", 0.0055]], 0.00550001).state, "flat");

// no history -> flat
eq(T.computeTrend(undefined, 0.15), { state: "flat", first: 0.15, last: 0.15, delta: 0 });
{
    const r = T.computeTrend([], "0.15");
    assert.strictEqual(r.state, "flat");
    assert.strictEqual(r.first, 0.15);
}

// invalid current -> none
[null, "", "abc", -1, undefined].forEach((cur) => {
    eq(T.computeTrend([["2026-02-12", 0.05]], cur), { state: "none", first: null, last: null, delta: null }, `current=${cur}`);
});

// all history entries invalid -> flat
assert.strictEqual(T.computeTrend([["bad-date", 0.09], ["2026-02-12", "0.05"], ["2026-03-01", -1]], 0.05).state, "flat");

// zero is valid
{
    const r = T.computeTrend([["2026-02-12", 0]], 0.01);
    assert.strictEqual(r.state, "up");
    assert.strictEqual(r.first, 0);
}

// tolerance
eq(T.computeTrend([["2026-02-12", 0.06], ["2026-11-10", 0.0613]], 0.0613), { state: "flat", first: 0.06, last: 0.0613, delta: 0 });
eq(T.computeTrend([["2026-02-12", 0.06]], 0.07), { state: "up", first: 0.06, last: 0.07, delta: 0.01 });
assert.strictEqual(T.computeTrend([["2026-02-12", 0.01]], 0.0149).state, "flat");
{
    const r = T.computeTrend([["2026-02-12", 0.01]], 0.015);
    assert.strictEqual(r.state, "up");
    assert.strictEqual(r.delta, 0.005);
}
assert.strictEqual(T.computeTrend([["2026-02-12", 0.07]], 0.0651).state, "flat");

// formatDelta
assert.strictEqual(T.formatDelta(0.05), "+0.05");
assert.strictEqual(T.formatDelta(-0.02), "-0.02");
assert.strictEqual(T.formatDelta(0.0207), "+0.0207");
assert.strictEqual(T.formatDelta(-0.0013), "-0.0013");
assert.strictEqual(T.formatDelta(0.1), "+0.10");
assert.strictEqual(T.formatDelta(0), "0.00");
assert.strictEqual(T.formatDelta(NaN), "");
assert.strictEqual(T.formatDelta(Infinity), "");

// matchesFilter
const item = { code: "360200", name: "ACE 미국S&P500", category: "S&P500" };
assert.strictEqual(T.matchesFilter(item, "s&p", ""), true);
assert.strictEqual(T.matchesFilter(item, "3602", "S&P500"), true);
assert.strictEqual(T.matchesFilter(item, "ace", "나스닥100"), false);
assert.strictEqual(T.matchesFilter(item, "  ", ""), true);
assert.strictEqual(T.matchesFilter(item, "kodex", ""), false);
assert.strictEqual(T.matchesFilter({}, "", ""), true);

// matchesTrend
const up = { state: "up", delta: 0.02 }, down = { state: "down", delta: -0.05 };
const flat = { state: "flat", delta: 0 }, none = { state: "none", delta: null };
assert.strictEqual(T.matchesTrend(up, "up"), true);
assert.strictEqual(T.matchesTrend(down, "up"), false);
assert.strictEqual(T.matchesTrend(down, "down"), true);
[flat, none, null].forEach((t) => {
    assert.strictEqual(T.matchesTrend(t, "up"), false);
    assert.strictEqual(T.matchesTrend(t, "down"), false);
});
[up, flat, none, null].forEach((t) => {
    ["all", "", null, undefined, "bogus"].forEach((f) => assert.strictEqual(T.matchesTrend(t, f), true));
});

// sortEntries
{
    const E = [
        { code: "C", trend: flat }, { code: "B", trend: down }, { code: "A", trend: up },
        { code: "D", trend: none }, { code: "E", trend: { state: "up", delta: 0.05 } }
    ];
    const orig = E.map((e) => e.code);
    eq(T.sortEntries(E, "change").map((e) => e.code), ["B", "E", "A", "C", "D"]);
    eq(E.map((e) => e.code), orig, "input untouched (change)");
    const d = T.sortEntries(E, "default");
    eq(d.map((e) => e.code), orig, "default keeps input order");
    assert.notStrictEqual(d, E, "returns new array");
    eq(T.sortEntries(E).map((e) => e.code), orig, "no mode keeps input order");
    eq(E.map((e) => e.code), orig, "input untouched (default)");
    eq(T.sortEntries([{ code: "Z" }, { code: "Y", trend: up }], "change").map((e) => e.code), ["Y", "Z"], "missing trend last");
    eq(T.sortEntries([{ code: "b", trend: up }, { code: "a", trend: up }], "change").map((e) => e.code), ["a", "b"], "ties by code");
}
eq(T.sortEntries(null, "change"), []);

console.log("changelog_trend_check: ok");
