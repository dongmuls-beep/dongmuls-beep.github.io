/* pure, DOM-free trend + filter engine for /changelog/. Works in node and browser (global ChangelogTrend). */
(function () {
    "use strict";

    // Early history was stored at 2 decimals, so gaps under 0.005 %p are rounding, not fee changes (CONTEXT.md decision).
    var FLAT_TOLERANCE = 0.005;

    // DATA-10 rule: whole string numeric after removing "," and "%"; blank/negative -> NaN; 0 valid.
    function toFee(value) {
        var n;
        if (typeof value === "number") {
            n = value;
        } else if (typeof value === "string") {
            var s = value.replace(/[,%]/g, "").trim();
            if (s === "") return NaN;
            n = Number(s);
        } else {
            return NaN;
        }
        return isFinite(n) && n >= 0 ? n : NaN;
    }

    function validPoints(raw) {
        if (!Array.isArray(raw)) return [];
        return raw
            .filter(function (p) {
                return Array.isArray(p) &&
                    typeof p[0] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p[0]) &&
                    typeof p[1] === "number" && isFinite(p[1]) && p[1] >= 0;
            })
            .sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    }

    function computeTrend(raw, current) {
        var cur = toFee(current);
        if (isNaN(cur)) return { state: "none", first: null, last: null, delta: null };
        var pts = validPoints(raw);
        var first = pts.length ? pts[0][1] : cur;
        var diff = Number((cur - first).toFixed(4));
        if (Math.abs(diff) < FLAT_TOLERANCE) return { state: "flat", first: first, last: cur, delta: 0 };
        return { state: diff > 0 ? "up" : "down", first: first, last: cur, delta: diff };
    }

    function formatDelta(delta) {
        if (typeof delta !== "number" || !isFinite(delta)) return "";
        var s = Math.abs(delta).toFixed(4).replace(/0+$/, "");
        var dot = s.indexOf(".");
        if (dot === -1) s += ".00";
        else if (s.length - dot - 1 < 2) s += "00".slice(s.length - dot - 1);
        return (delta > 0 ? "+" : delta < 0 ? "-" : "") + s;
    }

    function matchesFilter(item, query, category) {
        item = item || {};
        var q = String(query == null ? "" : query).trim().toLowerCase();
        if (q) {
            var hay = (String(item.code == null ? "" : item.code) + "\n" + String(item.name == null ? "" : item.name)).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }
        var c = String(category == null ? "" : category).trim();
        return c === "" || String(item.category == null ? "" : item.category).trim() === c;
    }

    function matchesTrend(trend, filter) {
        if (filter !== "up" && filter !== "down") return true;
        return !!trend && trend.state === filter;
    }

    // rank: 0 = up/down with numeric delta, 1 = flat, 2 = none/missing
    function rank(t) {
        if (!t) return 2;
        if ((t.state === "up" || t.state === "down") && typeof t.delta === "number" && isFinite(t.delta)) return 0;
        return t.state === "flat" ? 1 : 2;
    }

    // mode "change": biggest |delta| first; any other mode keeps input order (copy only).
    function sortEntries(entries, mode) {
        if (!Array.isArray(entries)) return [];
        var out = entries.slice();
        if (mode !== "change") return out;
        return out.sort(function (a, b) {
            var ra = rank(a.trend), rb = rank(b.trend);
            if (ra !== rb) return ra - rb;
            if (ra === 0) {
                var da = Math.abs(a.trend.delta), db = Math.abs(b.trend.delta);
                if (da !== db) return db - da;
            }
            var ca = String(a.code), cb = String(b.code);
            return ca < cb ? -1 : ca > cb ? 1 : 0;
        });
    }

    var ChangelogTrend = {
        FLAT_TOLERANCE: FLAT_TOLERANCE,
        computeTrend: computeTrend,
        formatDelta: formatDelta,
        matchesFilter: matchesFilter,
        matchesTrend: matchesTrend,
        sortEntries: sortEntries
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = ChangelogTrend;
    } else {
        (typeof globalThis !== "undefined" ? globalThis : window).ChangelogTrend = ChangelogTrend;
    }
})();
