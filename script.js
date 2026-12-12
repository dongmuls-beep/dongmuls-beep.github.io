const GAS_API_URL = "/data.json";
const CHANGELOG_URL = "/changelog.json";
const UPDATE_META_URL = "/update-meta.json";
const FEE_HISTORY_URL = "/fee-history.json";
const FEE_HISTORY_FIELDS = {
    fee: { historyKey: "총보수", labelKey: "table_fee" },
    other: { historyKey: "기타비용", labelKey: "table_other" },
    trade: { historyKey: "매매중개수수료", labelKey: "table_trade" },
    real: { historyKey: "실부담비용", labelKey: "table_real" },
};
const I18N_DIR = "/i18n";

const SUPPORTED_LANGS = ["ko", "vi", "zh", "en", "ja", "th", "tl", "km"];
const DEFAULT_LANG = "ko";
const SITE_URL = "https://etfsave.life";

const LEGACY_HASH_ROUTES = {
    "#home": "/",
    "#isa": "/isa/",
    "#pension": "/pension/",
    "#guide": "/guide/",
    "#fomo": "/fomo/",
};

const LANGUAGE_META = {
    ko: { htmlLang: "ko-KR", ogLocale: "ko_KR", hreflang: "ko" },
    vi: { htmlLang: "vi-VN", ogLocale: "vi_VN", hreflang: "vi" },
    zh: { htmlLang: "zh-CN", ogLocale: "zh_CN", hreflang: "zh-CN" },
    en: { htmlLang: "en-US", ogLocale: "en_US", hreflang: "en" },
    ja: { htmlLang: "ja-JP", ogLocale: "ja_JP", hreflang: "ja" },
    th: { htmlLang: "th-TH", ogLocale: "th_TH", hreflang: "th" },
    tl: { htmlLang: "fil-PH", ogLocale: "tl_PH", hreflang: "fil-PH" },
    km: { htmlLang: "km-KH", ogLocale: "km_KH", hreflang: "km" },
};

const HREFLANG_TO_LANG = {
    "x-default": DEFAULT_LANG,
    "ko": "ko",
    "en": "en",
    "vi": "vi",
    "zh-CN": "zh",
    "ja": "ja",
    "th": "th",
    "fil-PH": "tl",
    "km": "km",
};

const i18nCache = new Map();

let allData = [];
let currentCategory = "";
let currentLanguage = DEFAULT_LANG;
let currentTranslations = {};
let lastFocusedBeforeModal = null;
let feeHistoryPromise = null;
let feeHistoryTarget = null;
let latestDataUpdatedAt = "";
let changelogLatestByCode = {};
let changelogListData = null;
let changelogExpanded = null;
let changelogHashApplied = false;
let changelogQuery = "";
let changelogCategory = "";
let changelogTrendFilter = "all";
let changelogBasis = "fee";
let changelogSort = "code";
let changelogByDateRequested = false;
let changelogSearchTimer = null;

let dataKeys = {
    category: "구분",
    code: "종목코드",
    name: "종목명",
    fee: "총보수",
    other: "기타비용",
    trade: "매매중개수수료",
    real: "실부담비용",
    aum: "AUM",
    volume: "거래량",
};

document.addEventListener("DOMContentLoaded", () => {
    void initApp();
});

async function initApp() {
    initLegacyHashRedirect();
    initNavigation();
    initSmartHeader();
    initModal();
    initFeeHistoryModal();
    initTrackedCtas();
    initShareButton();
    initStateActions();
    initChangelogListControls();

    await initLanguage();
    highlightCurrentNav();

    if (hasDataTable()) {
        await fetchData();
    }

    if (isChangelogPage()) {
        await renderChangelogList();
    }

    trackEvent("page_view_custom", {
        category: currentCategory || getCategoryPreset() || "all",
    });
}

function initLegacyHashRedirect() {
    const path = normalizePath(window.location.pathname);
    if (path !== "/") return;

    const hash = (window.location.hash || "").toLowerCase();
    const targetPath = LEGACY_HASH_ROUTES[hash];
    if (!targetPath) return;

    const url = new URL(window.location.href);
    url.pathname = targetPath;
    url.hash = "";

    window.location.replace(`${url.pathname}${url.search}`);
}

function initNavigation() {
    const nav = document.getElementById("primaryNav");
    const hamburger = document.querySelector(".hamburger-menu");
    const navLinks = document.querySelectorAll(".nav-link");

    if (!nav || !hamburger) return;

    const closeNav = () => {
        nav.classList.remove("active");
        hamburger.classList.remove("active");
        hamburger.setAttribute("aria-expanded", "false");
        hamburger.setAttribute("aria-label", getTranslation("aria_menu_open"));
        document.body.classList.remove("nav-open");
    };

    const openNav = () => {
        nav.classList.add("active");
        hamburger.classList.add("active");
        hamburger.setAttribute("aria-expanded", "true");
        hamburger.setAttribute("aria-label", getTranslation("aria_menu_close"));
        document.body.classList.add("nav-open");
    };

    hamburger.addEventListener("click", () => {
        if (nav.classList.contains("active")) {
            closeNav();
        } else {
            openNav();
        }
    });

    navLinks.forEach((link) => {
        link.addEventListener("click", () => {
            closeNav();
        });
    });

    document.addEventListener("click", (event) => {
        if (!nav.classList.contains("active")) return;
        if (nav.contains(event.target) || hamburger.contains(event.target)) return;
        closeNav();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;

        const openModalEl = document.querySelector(".modal-overlay:not([hidden])");
        if (openModalEl) {
            if (!event.defaultPrevented) {
                if (openModalEl.id === "feeHistoryModal") {
                    closeFeeHistoryModal();
                } else {
                    closeModal(openModalEl);
                }
            }
            return;
        }

        if (nav.classList.contains("active")) {
            closeNav();
            hamburger.focus();
        }
    });
}

function initSmartHeader() {
    const header = document.querySelector(".site-header");
    if (!header) return;

    let lastScroll = window.scrollY || document.documentElement.scrollTop;
    let rafPending = false;

    window.addEventListener("scroll", () => {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
            // BUG-01: skip scroll handling while mobile nav is open (D-04)
            if (document.body.classList.contains("nav-open")) {
                header.classList.remove("header-hidden");
                rafPending = false;
                return;
            }
            const currentScroll = window.scrollY || document.documentElement.scrollTop;
            // A11Y-02: never hide the header while keyboard focus is inside it
            if (header.contains(document.activeElement)) {
                header.classList.remove("header-hidden");
                lastScroll = currentScroll <= 0 ? 0 : currentScroll;
                rafPending = false;
                return;
            }
            // Hysteresis: ignore tiny scroll deltas
            if (Math.abs(currentScroll - lastScroll) < 4 && currentScroll > 60) {
                rafPending = false;
                return;
            }
            if (currentScroll > lastScroll && currentScroll > 60) {
                header.classList.add("header-hidden");
            } else {
                header.classList.remove("header-hidden");
            }
            lastScroll = currentScroll <= 0 ? 0 : currentScroll;
            rafPending = false;
        });
    }, { passive: true });

    header.addEventListener("focusin", () => header.classList.remove("header-hidden"));
}

function highlightCurrentNav() {
    const navLinks = document.querySelectorAll(".nav-link");
    if (navLinks.length === 0) return;

    const currentPath = normalizePath(window.location.pathname);

    navLinks.forEach((link) => {
        const href = link.getAttribute("href") || "/";
        const hrefPath = normalizePath(new URL(href, window.location.origin).pathname);
        const isHomeLink = hrefPath === "/";
        const isActive = isHomeLink
            ? currentPath === "/"
            : currentPath === hrefPath || currentPath.startsWith(hrefPath);

        link.classList.toggle("active", isActive);
    });
}

async function initLanguage() {
    const selector = document.getElementById("languageSelect");
    const urlLang = getLanguageFromUrl();
    const savedLang = localStorage.getItem("site_language");
    const browserLang = (navigator.language || DEFAULT_LANG).slice(0, 2).toLowerCase();

    const initialLang = SUPPORTED_LANGS.includes(urlLang)
        ? urlLang
        : (SUPPORTED_LANGS.includes(savedLang)
            ? savedLang
            : (SUPPORTED_LANGS.includes(browserLang) ? browserLang : DEFAULT_LANG));

    if (selector) {
        selector.value = initialLang;
        selector.addEventListener("change", async (event) => {
            const value = event.target.value;
            await updateLanguage(value, { rerender: true, syncUrl: true, historyMode: "replace" });
        });
    }

    // Keep English pack available as a fallback when a locale misses specific keys.
    if (!i18nCache.has("en")) {
        await loadLanguagePack("en");
    }

    await updateLanguage(initialLang, { rerender: false, syncUrl: true, historyMode: "replace" });
}

async function loadLanguagePack(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) {
        return loadLanguagePack(DEFAULT_LANG);
    }

    if (i18nCache.has(lang)) {
        return i18nCache.get(lang);
    }

    try {
        const response = await fetch(`${I18N_DIR}/${lang}.json`, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`Failed to load language pack: ${lang}`);
        }

        const pack = await response.json();
        i18nCache.set(lang, pack);
        return pack;
    } catch (error) {
        if (lang !== DEFAULT_LANG) {
            return loadLanguagePack(DEFAULT_LANG);
        }

        console.error("Language pack loading failed:", error);
        return {};
    }
}

async function updateLanguage(lang, options = {}) {
    const { rerender = true, syncUrl = false, historyMode = "replace" } = options;
    const normalized = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;

    if (!i18nCache.has(DEFAULT_LANG)) {
        await loadLanguagePack(DEFAULT_LANG);
    }

    const pack = await loadLanguagePack(normalized);
    const langMeta = getLanguageMeta(normalized);

    currentLanguage = normalized;
    currentTranslations = pack;

    localStorage.setItem("site_language", currentLanguage);
    document.documentElement.lang = langMeta.htmlLang;

    if (syncUrl) {
        syncLanguageParam(currentLanguage, historyMode);
    }

    applyTranslations();
    applySeoTranslations();
    updateHomeCoverageMetric();
    emitEtfEvent("etf:lang-changed");

    const selector = document.getElementById("languageSelect");
    if (selector && selector.value !== currentLanguage) {
        selector.value = currentLanguage;
    }

    if (rerender && hasDataTable() && allData.length > 0) {
        renderTabs(allData);
        filterAndRenderTable();
        updateLastUpdated(false);
    }

    if (rerender && feeHistoryTarget) {
        const feeModal = document.getElementById("feeHistoryModal");
        if (feeModal && !feeModal.hasAttribute("hidden")) {
            void renderFeeHistoryModal();
        }
    }

    if (rerender && isChangelogPage()) {
        if (changelogListData) {
            updateChangelogSearchPlaceholder();
            renderChangelogTabs();
            applyChangelogFilter();
        }
        if (changelogByDateRequested) await renderChangelog();
    }
}

function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        const translated = getTranslation(key);
        if (translated && translated !== key) {
            // SECURITY: innerHTML is intentional — i18n JSON contains deliberate HTML
            // (e.g., <br>, <strong>) that must render as markup. Source is
            // system-controlled (local i18n/*.json files), not user input. (D-01)
            el.innerHTML = translated;
        }
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
        const key = el.getAttribute("data-i18n-aria");
        const translated = getTranslation(key);
        if (translated && translated !== key) {
            el.setAttribute("aria-label", translated);
        }
    });

    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
        const key = el.getAttribute("data-i18n-title");
        const translated = getTranslation(key);
        if (translated && translated !== key) {
            el.setAttribute("title", translated);
        }
    });

    const menuBtn = document.querySelector(".hamburger-menu");
    const menuNav = document.getElementById("primaryNav");
    if (menuBtn && menuNav) {
        const menuKey = menuNav.classList.contains("active") ? "aria_menu_close" : "aria_menu_open";
        const menuLabel = getTranslation(menuKey);
        if (menuLabel && menuLabel !== menuKey) {
            menuBtn.setAttribute("aria-label", menuLabel);
        }
    }
}
function applySeoTranslations() {
    const pageKey = normalizeSeoKey(getPageType());
    const seoTitle = pickTranslation([`seo_${pageKey}_title`, "seo_title"]);
    const seoDescription = pickTranslation([`seo_${pageKey}_description`, "seo_description"]);
    const seoKeywords = pickTranslation([`seo_${pageKey}_keywords`, "seo_keywords"]);
    const seoJsonldName = pickTranslation([`seo_${pageKey}_jsonld_name`, "seo_jsonld_name"]);
    const seoJsonldDescription = pickTranslation([`seo_${pageKey}_jsonld_description`, "seo_jsonld_description", `seo_${pageKey}_description`, "seo_description"]);

    const langMeta = getLanguageMeta(currentLanguage);
    const canonicalUrl = buildCanonicalUrlForLanguage(currentLanguage);

    if (seoTitle) {
        document.title = seoTitle;

        const ogTitle = document.querySelector('meta[property="og:title"]');
        const twitterTitle = document.querySelector('meta[name="twitter:title"]');
        if (ogTitle) ogTitle.setAttribute("content", seoTitle);
        if (twitterTitle) twitterTitle.setAttribute("content", seoTitle);
    }

    if (seoDescription) {
        const desc = document.querySelector('meta[name="description"]');
        const ogDesc = document.querySelector('meta[property="og:description"]');
        const twDesc = document.querySelector('meta[name="twitter:description"]');

        if (desc) desc.setAttribute("content", seoDescription);
        if (ogDesc) ogDesc.setAttribute("content", seoDescription);
        if (twDesc) twDesc.setAttribute("content", seoDescription);
    }

    if (seoKeywords) {
        const keywords = document.querySelector('meta[name="keywords"]');
        if (keywords) keywords.setAttribute("content", seoKeywords);
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    const ogUrl = document.querySelector('meta[property="og:url"]');
    const twUrl = document.querySelector('meta[name="twitter:url"]');
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    const contentLanguage = document.querySelector('meta[name="content-language"]');

    if (canonical) canonical.setAttribute("href", canonicalUrl);
    if (ogUrl) ogUrl.setAttribute("content", canonicalUrl);
    if (twUrl) twUrl.setAttribute("content", canonicalUrl);
    if (ogLocale) ogLocale.setAttribute("content", langMeta.ogLocale);
    if (contentLanguage) contentLanguage.setAttribute("content", langMeta.htmlLang);

    updateAlternateLinks();

    updateStructuredData({
        language: langMeta.htmlLang,
        url: canonicalUrl,
        pageName: seoJsonldName || seoTitle || document.title,
        description: seoJsonldDescription || seoDescription || "",
    });
}

function pickTranslation(keys) {
    for (const key of keys) {
        const translated = getTranslation(key);
        if (translated && translated !== key) {
            return translated;
        }
    }
    return "";
}

function getLanguageFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const lang = params.get("lang");

    if (!lang) return null;
    return SUPPORTED_LANGS.includes(lang) ? lang : null;
}

function getLanguageMeta(lang) {
    return LANGUAGE_META[lang] || LANGUAGE_META[DEFAULT_LANG];
}

function buildCanonicalUrlForLanguage(lang) {
    const path = normalizePath(window.location.pathname);
    const url = new URL(path, `${SITE_URL}/`);

    if (lang && lang !== DEFAULT_LANG) {
        url.searchParams.set("lang", lang);
    }

    return url.toString();
}

function updateAlternateLinks() {
    const links = document.querySelectorAll('link[rel="alternate"][hreflang]');
    if (links.length === 0) return;

    links.forEach((link) => {
        const hreflang = link.getAttribute("hreflang");
        const lang = HREFLANG_TO_LANG[hreflang];
        if (!lang) return;

        const href = buildCanonicalUrlForLanguage(lang);
        link.setAttribute("href", href);
    });
}

function syncLanguageParam(lang, historyMode = "replace") {
    const url = new URL(window.location.href);

    if (lang && lang !== DEFAULT_LANG) {
        url.searchParams.set("lang", lang);
    } else {
        url.searchParams.delete("lang");
    }

    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    if (historyMode === "push") {
        window.history.pushState({}, "", nextUrl);
    } else {
        window.history.replaceState({}, "", nextUrl);
    }
}

function updateStructuredData({ language, url, pageName, description }) {
    const structuredDataScript = document.getElementById("structuredData");
    if (!structuredDataScript) return;

    const structuredData = [
        {
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "ETFSAVE",
            "url": `${SITE_URL}/`,
            "inLanguage": language,
            "description": description,
        },
        {
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": pageName,
            "url": url,
            "inLanguage": language,
            "description": description,
        },
    ];

    const breadcrumbData = buildBreadcrumbStructuredData();
    if (breadcrumbData) {
        structuredData.push(breadcrumbData);
    }

    const faqData = buildHomeFaqStructuredData(language);
    if (faqData) {
        structuredData.push(faqData);
    }

    const howToData = buildHomeHowToStructuredData(language, url);
    if (howToData) {
        structuredData.push(howToData);
    }

    structuredDataScript.textContent = JSON.stringify(structuredData);
}

function buildHomeFaqStructuredData(language) {
    if (getPageType() !== "home") return null;

    const faqPairs = [
        { question: getTranslation("home_faq_q1"), answer: getTranslation("home_faq_a1") },
        { question: getTranslation("home_faq_q2"), answer: getTranslation("home_faq_a2") },
        { question: getTranslation("home_faq_q3"), answer: getTranslation("home_faq_a3") },
    ];

    const mainEntity = faqPairs
        .map(({ question, answer }) => ({
            question: stripHtmlTags(question),
            answer: stripHtmlTags(answer),
        }))
        .filter(({ question, answer }) => question && answer)
        .map(({ question, answer }) => ({
            "@type": "Question",
            "name": question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": answer,
            },
        }));

    if (mainEntity.length === 0) return null;

    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "inLanguage": language,
        "mainEntity": mainEntity,
    };
}

function buildHomeHowToStructuredData(language, url) {
    if (getPageType() !== "home") return null;

    const steps = [
        {
            name: getTranslation("home_howto_schema_step1_name"),
            text: getTranslation("home_howto_schema_step1_text"),
        },
        {
            name: getTranslation("home_howto_schema_step2_name"),
            text: getTranslation("home_howto_schema_step2_text"),
        },
        {
            name: getTranslation("home_howto_schema_step3_name"),
            text: getTranslation("home_howto_schema_step3_text"),
        },
        {
            name: getTranslation("home_howto_schema_step4_name"),
            text: getTranslation("home_howto_schema_step4_text"),
        },
    ]
        .map((step) => ({
            name: stripHtmlTags(step.name),
            text: stripHtmlTags(step.text),
        }))
        .filter((step) => step.name && step.text)
        .map((step, index) => ({
            "@type": "HowToStep",
            "position": index + 1,
            "name": step.name,
            "text": step.text,
            "url": `${url}#etf-fees-howto`,
        }));

    if (steps.length === 0) return null;

    return {
        "@context": "https://schema.org",
        "@type": "HowTo",
        "inLanguage": language,
        "name": stripHtmlTags(getTranslation("home_howto_schema_name")),
        "description": stripHtmlTags(getTranslation("home_howto_schema_description")),
        "step": steps,
    };
}

function buildBreadcrumbStructuredData() {
    const nodes = document.querySelectorAll(".breadcrumbs a, .breadcrumbs span[aria-current='page']");
    if (nodes.length < 2) return null;

    const items = [];
    nodes.forEach((node, index) => {
        const label = (node.textContent || "").trim();
        if (!label) return;

        let itemUrl = buildCanonicalUrlForLanguage(DEFAULT_LANG);
        if (node.tagName === "A") {
            const href = node.getAttribute("href") || "/";
            itemUrl = new URL(href, `${SITE_URL}/`).toString();
        }

        items.push({
            "@type": "ListItem",
            "position": index + 1,
            "name": label,
            "item": itemUrl,
        });
    });

    if (items.length < 2) return null;

    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": items,
    };
}

function getTranslation(key) {
    if (!key) return "";

    if (currentTranslations && key in currentTranslations) {
        return currentTranslations[key];
    }

    const enPack = i18nCache.get("en");
    if (enPack && key in enPack) {
        return enPack[key];
    }

    const koPack = i18nCache.get(DEFAULT_LANG);
    if (koPack && key in koPack) {
        return koPack[key];
    }

    return key;
}

// Seam events. "etf:table-rendered" fires whenever tbody is replaced (loading, error, empty or data rows);
// on success it fires before "etf:data-ready", on failure "etf:data-error" follows it.
// "etf:lang-changed" fires after every language pack is applied (pages without a table rely on it).
function emitEtfEvent(name) {
    if (typeof document.dispatchEvent === "function" && typeof CustomEvent === "function") document.dispatchEvent(new CustomEvent(name));
}

function setStatus(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function setTableStatus(text) {
    setStatus("tableStatus", text);
}

function setBusy(id, busy) {
    const el = document.getElementById(id);
    if (el && typeof el.setAttribute === "function") el.setAttribute("aria-busy", busy ? "true" : "false");
}

function tableSkeletonHtml() {
    const row = '<tr class="skeleton-row" aria-hidden="true"><td colspan="8" class="state-cell"><span class="skeleton-bar"></span><span class="skeleton-bar"></span><span class="skeleton-bar"></span></td></tr>';
    return row.repeat(5);
}

function tableStateHtml(kind) {
    let inner;
    if (kind === "error") {
        inner = `<div class="state-box state-box--error" role="alert"><p class="error-text">${escapeHtml(stripHtmlTags(getTranslation("table_error")))}</p><button type="button" class="btn-link" data-action="retry-fetch">${escapeHtml(getTranslation("table_retry"))}</button></div>`;
    } else if (kind === "empty-filter") {
        inner = `<div class="state-box state-box--empty"><p>${escapeHtml(stripHtmlTags(getTranslation("table_empty")))}</p><button type="button" class="btn-link" data-action="reset-filter">${escapeHtml(getTranslation("table_reset_filter"))}</button></div>`;
    } else {
        inner = `<div class="state-box state-box--empty"><p>${escapeHtml(stripHtmlTags(getTranslation("table_empty")))}</p><p class="state-hint">${escapeHtml(getTranslation("table_empty_hint"))}</p></div>`;
    }
    return `<tr><td colspan="8" class="state-cell">${inner}</td></tr>`;
}

function focusEl(el) {
    if (el && typeof el.focus === "function") el.focus();
}

function initStateActions() {
    const tbody = document.getElementById("tableBody");
    if (tbody && typeof tbody.addEventListener === "function") {
        tbody.addEventListener("click", async (event) => {
            const target = event && event.target;
            const btn = target && typeof target.closest === "function" ? target.closest("[data-action]") : null;
            if (!btn) return;
            const action = btn.getAttribute("data-action");
            if (action === "retry-fetch") {
                await fetchData();
                const again = typeof tbody.querySelector === "function" ? tbody.querySelector('button[data-action="retry-fetch"]') : null;
                focusEl(again || document.getElementById("etfTableContainer"));
            } else if (action === "reset-filter") {
                // WR-02: select the first tab (same state a tab click produces).
                const firstTab = document.querySelector("#categoryTabs .tab-button");
                currentCategory = (firstTab && firstTab.dataset && firstTab.dataset.category) || "";
                syncCategoryParam(currentCategory);
                document.querySelectorAll("#categoryTabs .tab-button").forEach((tab) => tab.classList.toggle("active", tab === firstTab));
                filterAndRenderTable();
                focusEl(firstTab || document.getElementById("etfTableContainer"));
            }
        });
    }

    const list = document.getElementById("changelogList");
    if (list && typeof list.addEventListener === "function") {
        list.addEventListener("click", async (event) => {
            const target = event && event.target;
            const btn = target && typeof target.closest === "function" ? target.closest("[data-action]") : null;
            if (!btn || btn.getAttribute("data-action") !== "retry-changelog") return;
            await renderChangelog();
            const again = typeof list.querySelector === "function" ? list.querySelector('button[data-action="retry-changelog"]') : null;
            focusEl(again || document.querySelector("#changelogList .table-container") || list);
        });
    }
}

async function fetchData() {
    const tbody = document.getElementById("tableBody");
    if (!tbody) return;

    tbody.innerHTML = tableSkeletonHtml();
    emitEtfEvent("etf:table-rendered");
    setBusy("etfTableContainer", true);
    setTableStatus(stripHtmlTags(getTranslation("table_loading")));
    updateLastUpdated(true);

    try {
        const [response, changelogResponse] = await Promise.all([
            fetch(GAS_API_URL, { cache: "no-store" }),
            fetch(CHANGELOG_URL, { cache: "no-store" }).catch(() => null),
            loadUpdateMeta(),
        ]);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        // changelog 파싱: 가장 최신 월의 실부담비용 변동을 종목코드별로 매핑
        changelogLatestByCode = {};
        if (changelogResponse && changelogResponse.ok) {
            try {
                const changelogData = await changelogResponse.json();
                if (Array.isArray(changelogData) && changelogData.length > 0) {
                    const latest = [...changelogData].sort((a, b) => b.month.localeCompare(a.month))[0];
                    if (latest && Array.isArray(latest.changes)) {
                        latest.changes.forEach((change) => {
                            if (change.field === "실부담비용") {
                                const entry = changelogEntryFromChange(change);
                                if (entry) changelogLatestByCode[change.code] = entry;
                            }
                        });
                    }
                }
            } catch (e) {
                console.warn("Changelog parse error:", e);
            }
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
            throw new Error("Invalid data format");
        }

        allData = data;
        if (allData[0]) {
            resolveDataKeys(allData[0]);
        }

        updateHomeCoverageMetric();

        renderTabs(allData);
        filterAndRenderTable();
        updateLastUpdated(false);
        emitEtfEvent("etf:data-ready");
    } catch (error) {
        console.error("Error fetching data:", error);
        tbody.innerHTML = tableStateHtml("error");
        setTableStatus(stripHtmlTags(getTranslation("table_error")));
        emitEtfEvent("etf:table-rendered");
        emitEtfEvent("etf:data-error");
        setBusy("etfTableContainer", false);
        updateLastUpdated(true);
    }
}

async function loadUpdateMeta() {
    try {
        const response = await fetch(UPDATE_META_URL, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const metadata = await response.json();
        const formattedDate = normalizeUpdatedDate(metadata ? metadata.updatedAt : "");
        if (formattedDate) {
            latestDataUpdatedAt = formattedDate;
        }
    } catch (error) {
        console.warn("Failed to load update metadata:", error);
    }
}

function resolveDataKeys(sample) {
    const keys = Object.keys(sample || {});
    if (keys.length === 0) return;

    const pick = (preferred, candidates, index) => {
        const exact = keys.find((key) => key === preferred);
        if (exact) return exact;

        const partial = keys.find((key) => candidates.some((candidate) => String(key).includes(candidate)));
        if (partial) return partial;

        return keys[index] || preferred;
    };

    dataKeys = {
        category: pick("구분", ["구분", "category"], 0),
        code: pick("종목코드", ["종목코드", "코드", "code"], 1),
        name: pick("종목명", ["종목명", "name"], 2),
        fee: pick("총보수", ["총보수", "fee"], 3),
        other: pick("기타비용", ["기타비용", "other"], 4),
        trade: pick("매매중개수수료", ["매매", "중개", "trade"], 5),
        real: pick("실부담비용", ["실부담", "real"], 6),
        aum: pick("AUM", ["AUM", "순자산", "aum"], 7),
        volume: pick("거래량", ["거래량", "volume"], 8),
    };
}

function updateHomeCoverageMetric() {
    if (getPageType() !== "home") return;

    const metric = document.getElementById("homeCoverageMetric");
    if (!metric || allData.length === 0) return;

    const template = getTranslation("home_kpi_coverage_dynamic");
    const year = String(new Date().getFullYear());
    const count = String(allData.length);

    if (template && template !== "home_kpi_coverage_dynamic") {
        metric.textContent = template
            .replace("{year}", year)
            .replace("{count}", count);
        return;
    }

    metric.textContent = `${year}년 기준 ${count}개 ETF 실부담비용 데이터를 분석합니다.`;
}

function renderTabs(data) {
    const tabsContainer = document.getElementById("categoryTabs");
    if (!tabsContainer) return;

    const categories = getDistinctCategories(data);
    const presetCategory = getCategoryPreset();

    if (presetCategory) {
        currentCategory = presetCategory;
        tabsContainer.innerHTML = "";
        tabsContainer.hidden = true;
        return;
    }

    tabsContainer.hidden = false;
    tabsContainer.innerHTML = "";

    const categoryFromUrl = getCategoryFromUrl();

    if (categoryFromUrl && categories.includes(categoryFromUrl)) {
        currentCategory = categoryFromUrl;
    }

    if (!currentCategory || !categories.includes(currentCategory)) {
        currentCategory = categories[0] || "";
    }

    const options = categories;

    options.forEach((category) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `tab-button ${category === currentCategory ? "active" : ""}`;
        button.dataset.category = category;
        button.textContent = category;

        button.addEventListener("click", () => {
            currentCategory = category;

            document.querySelectorAll(".tab-button").forEach((el) => {
                el.classList.toggle("active", el === button);
            });

            syncCategoryParam(currentCategory);
            filterAndRenderTable();

            trackEvent("table_filter_change", {
                category: currentCategory,
            });

            button.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        });

        tabsContainer.appendChild(button);
    });
}

function filterAndRenderTable() {
    const presetCategory = getCategoryPreset();
    if (presetCategory) {
        currentCategory = presetCategory;
    }

    const normalizedCurrent = String(currentCategory || "").trim();
    const filtered = (normalizedCurrent === "")
        ? allData
        : allData.filter((item) => String(item[dataKeys.category] || "").trim() === normalizedCurrent);

    renderTable(filtered);
}

function formatAUM(value) {
    if (value == null || value === "" || isNaN(Number(value))) return "-";
    const aum = Number(value);
    if (aum <= 0) return "-";
    if (aum >= 10000) return (aum / 10000).toFixed(1) + "조";
    return aum.toLocaleString("ko-KR") + "억";
}

function formatVolume(value) {
    if (value == null || value === "" || isNaN(Number(value))) return "-";
    const vol = Number(value);
    if (vol <= 0) return "-";
    if (vol >= 100000000) return (vol / 100000000).toFixed(1) + "억";
    if (vol >= 10000) return Math.round(vol / 10000) + "만";
    return vol.toLocaleString("ko-KR");
}

function withMissingAlt(html) {
    if (html === escapeHtml(missingValueText()) || html === "-") {
        return `<span aria-hidden="true">${html}</span><span class="sr-only">${escapeHtml(getTranslation("aria_value_missing"))}</span>`;
    }
    return html;
}

function renderTable(rows) {
    const tbody = document.getElementById("tableBody");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!rows || rows.length === 0) {
        tbody.innerHTML = tableStateHtml(allData.length > 0 && !getCategoryPreset() ? "empty-filter" : "empty-nodata");
        emitEtfEvent("etf:table-rendered");
        setBusy("etfTableContainer", false);
        setTableStatus(stripHtmlTags(getTranslation("table_empty")));
        return;
    }

    const sorted = [...rows].sort((a, b) => compareFeeNullLast(a[dataKeys.real], b[dataKeys.real], "asc"));

    trackEvent("table_sort", {
        sort_field: "real_cost",
        sort_direction: "asc",
        result_count: sorted.length,
    });

    const cl = ["table_code", "table_name", "table_fee", "table_other", "table_trade", "table_real", "table_aum", "table_volume"]
        .map((k) => escapeHtml(getTranslation(k)));

    sorted.forEach((item) => {
        const row = document.createElement("tr");
        row.setAttribute("role", "row");

        const code = valueOrDash(item[dataKeys.code]);
        if (code !== "-") row.dataset.code = String(code);
        const name = valueOrDash(item[dataKeys.name]);
        const naverCode = code === "-" ? "" : String(code);
        const naverUrl = naverCode
            ? `https://finance.naver.com/item/main.naver?code=${encodeURIComponent(naverCode)}`
            : "#";

        const changeData = changelogLatestByCode[String(code)] || null;
        const changeHtml = buildChangeBadgeHtml(changeData, item[dataKeys.real]);

        row.innerHTML = `
            <td class="clickable code-cell" role="cell" data-label="${cl[0]}" title="${escapeHtml(getTranslation("aria_copy_code"))}"><span class="cell-label" aria-hidden="true">${cl[0]}</span>${escapeHtml(code)}</td>
            <td role="cell" data-label="${cl[1]}" class="name-cell">
                <span class="cell-label" aria-hidden="true">${cl[1]}</span>
                <a href="${naverUrl}" target="_blank" rel="noopener noreferrer" class="stock-link">${escapeHtml(name)}</a>
            </td>
            <td class="text-right" role="cell" data-label="${cl[2]}"><span class="cell-label" aria-hidden="true">${cl[2]}</span>${withMissingAlt(feeCellHtml(item[dataKeys.fee], code, name, "fee"))}</td>
            <td class="text-right" role="cell" data-label="${cl[3]}"><span class="cell-label" aria-hidden="true">${cl[3]}</span>${withMissingAlt(feeCellHtml(item[dataKeys.other], code, name, "other"))}</td>
            <td class="text-right" role="cell" data-label="${cl[4]}"><span class="cell-label" aria-hidden="true">${cl[4]}</span>${withMissingAlt(feeCellHtml(item[dataKeys.trade], code, name, "trade"))}</td>
            <td class="text-right highlight" role="cell" data-label="${cl[5]}"><span class="cell-label" aria-hidden="true">${cl[5]}</span>${withMissingAlt(feeCellHtml(item[dataKeys.real], code, name, "real"))}${changeHtml}</td>
            <td class="text-right" role="cell" data-label="${cl[6]}"><span class="cell-label" aria-hidden="true">${cl[6]}</span>${withMissingAlt(formatAUM(item[dataKeys.aum]))}</td>
            <td class="text-right" role="cell" data-label="${cl[7]}"><span class="cell-label" aria-hidden="true">${cl[7]}</span>${withMissingAlt(formatVolume(item[dataKeys.volume]))}</td>
        `;

        const codeCell = row.querySelector(".code-cell");
        if (codeCell && code !== "-") {
            codeCell.addEventListener("click", () => {
                void copyCodeValue(String(code));
            });

            codeCell.setAttribute("role", "button");
            codeCell.setAttribute("tabindex", "0");
            codeCell.setAttribute("aria-label", `${getTranslation("aria_copy_code")}: ${code}`);

            codeCell.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    void copyCodeValue(String(code));
                }
            });
        }

        tbody.appendChild(row);
    });

    emitEtfEvent("etf:table-rendered");
    setBusy("etfTableContainer", false);
    setTableStatus(formatFeeTemplate(getTranslation("aria_table_rows"), { count: sorted.length }));
}

function initShareButton() {
    const button = document.getElementById("shareLinkBtn");
    if (!button) return;

    button.addEventListener("click", async () => {
        const shareUrl = buildShareUrl();

        try {
            await copyText(shareUrl);
            showToast(getTranslation("share_link_copied"));

            trackEvent("share_link_copy", {
                category: currentCategory || getCategoryPreset() || "all",
            });
        } catch (error) {
            console.error("Share link copy failed:", error);
            showToast(getTranslation("share_link_copy_failed"));
        }
    });
}

function buildShareUrl() {
    const url = new URL(window.location.href);

    if (hasDataTable() && !getCategoryPreset()) {
        if (currentCategory) {
            url.searchParams.set("category", currentCategory);
        } else {
            url.searchParams.delete("category");
        }
    }

    if (currentLanguage && currentLanguage !== DEFAULT_LANG) {
        url.searchParams.set("lang", currentLanguage);
    } else {
        url.searchParams.delete("lang");
    }

    url.hash = "";

    const path = normalizePath(url.pathname);
    return `${url.origin}${path}${url.search}`;
}

async function copyCodeValue(code) {
    try {
        await copyText(code);
        const message = getTranslation("copy_success_code").replace("{code}", code);
        showToast(message);

        trackEvent("code_copy", {
            copied_code: code,
        });
    } catch (error) {
        console.error("Copy failed:", error);
    }
}

async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "readonly");
    textarea.style.position = "absolute";
    textarea.style.left = "-9999px";

    document.body.appendChild(textarea);
    textarea.select();

    const successful = document.execCommand("copy");
    document.body.removeChild(textarea);

    if (!successful) {
        throw new Error("Fallback copy command failed");
    }
}

function showToast(message) {
    let toast = document.getElementById("toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    window.setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

function updateLastUpdated(isPending = false) {
    const lastUpdated = document.getElementById("lastUpdated");
    if (!lastUpdated) return;

    if (isPending) {
        lastUpdated.textContent = `${getTranslation("last_updated")}...`;
        return;
    }

    if (latestDataUpdatedAt) {
        lastUpdated.textContent = `${getTranslation("last_updated")}${latestDataUpdatedAt}`;
        return;
    }

    lastUpdated.textContent = `${getTranslation("last_updated")}-`;
}

function normalizeUpdatedDate(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";

    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (dateMatch) {
        return `${dateMatch[1]}/${dateMatch[2]}/${dateMatch[3]}`;
    }

    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
        return "";
    }

    return `${parsed.getFullYear()}/${String(parsed.getMonth() + 1).padStart(2, "0")}/${String(parsed.getDate()).padStart(2, "0")}`;
}

function updateChangelogSearchPlaceholder() {
    const input = document.getElementById("changelogSearch");
    if (input) input.placeholder = stripHtmlTags(getTranslation("changelog_search_placeholder"));
}

function changelogTrendCellHtml(trend, field) {
    const t = trend || { state: "none" };
    const label = escapeHtml(getFeeFieldLabel(field));
    const word = (key) => escapeHtml(stripHtmlTags(getTranslation(key)));
    if (t.state === "up" || t.state === "down") {
        const up = t.state === "up";
        const glyph = up ? "\u25B2" : "\u25BC";
        return `<span class="trend-value">${escapeHtml(formatPercent(t.first))} <span aria-hidden="true">\u2192</span> ${escapeHtml(formatPercent(t.last))}</span>` +
            `<span class="trend-badge trend-${t.state}"><span aria-hidden="true">${glyph}</span><span class="sr-only">${label} ${word(up ? "changelog_trend_up" : "changelog_trend_down")}</span>${escapeHtml(ChangelogTrend.formatDelta(t.delta))}%p</span>`;
    }
    if (t.state === "flat") {
        return `<span class="trend-value">${escapeHtml(formatPercent(t.last))}</span>` +
            `<span class="trend-badge trend-flat"><span aria-hidden="true">\u2500</span> <span class="sr-only">${label} </span>${word("changelog_trend_flat")}</span>`;
    }
    return `<span class="trend-badge trend-none"><span aria-hidden="true">-</span><span class="sr-only">${label} ${word("changelog_trend_none")}</span></span>`;
}

function changelogDetailId(code) {
    return "changelog-detail-" + String(code).replace(/[^A-Za-z0-9_-]/g, "_");
}

function changelogRowHtml(item, history) {
    const code = valueOrDash(item[dataKeys.code]);
    const name = valueOrDash(item[dataKeys.name]);
    const series = (history && history.series && history.series[code]) || {};
    const feeTrend = ChangelogTrend.computeTrend(series[FEE_HISTORY_FIELDS.fee.historyKey], item[dataKeys.fee]);
    const otherTrend = ChangelogTrend.computeTrend(series[FEE_HISTORY_FIELDS.other.historyKey], item[dataKeys.other]);
    const attr = code === "-" ? "" : ` data-code="${escapeHtml(String(code))}"`;
    const nameHtml = escapeHtml(String(name));
    const nameCell = code === "-" ? nameHtml : `<button type="button" class="changelog-toggle" aria-expanded="false" aria-controls="${changelogDetailId(code)}">${nameHtml}</button>`;
    return `<tr${attr}><td>${escapeHtml(String(code))}</td><td>${nameCell}</td><td class="trend-cell" data-field="fee">${changelogTrendCellHtml(feeTrend, "fee")}</td><td class="trend-cell" data-field="other">${changelogTrendCellHtml(otherTrend, "other")}</td></tr>`;
}

// One open row at a time; same code closes; field defaults to fee.
function nextChangelogExpanded(current, code, field) {
    if (current && current.code === code) return null;
    return { code, field: field === "other" ? "other" : "fee" };
}

// Hash is untrusted: only matched against known row codes, never injected.
function changelogCodeFromHash(hash, rows) {
    let code;
    try {
        code = decodeURIComponent(String(hash || "").replace(/^#/, "")).trim();
    } catch (e) {
        return null;
    }
    if (!code || !Array.isArray(rows)) return null;
    return rows.some((row) => String(row[dataKeys.code]) === code) ? code : null;
}

function changelogDetailHeadHtml(item, history, field) {
    const code = valueOrDash(item[dataKeys.code]);
    const series = (history && history.series && history.series[code]) || {};
    const trend = ChangelogTrend.computeTrend(series[FEE_HISTORY_FIELDS[field].historyKey], item[dataKeys[field]]);
    const switchLabel = escapeHtml(stripHtmlTags(getTranslation("changelog_field_switch_label")));
    const buttons = ["fee", "other"].map((f) => {
        const on = f === field;
        return `<button type="button" class="tab-button${on ? " active" : ""}" data-detail-field="${f}" aria-pressed="${on ? "true" : "false"}">${escapeHtml(getFeeFieldLabel(f))}</button>`;
    }).join("");
    return `<p class="changelog-detail-summary">${escapeHtml(getFeeFieldLabel(field))} ${changelogTrendCellHtml(trend, field)}</p>` +
        `<div class="changelog-field-switch" role="group" aria-label="${switchLabel}">${buttons}</div>`;
}

function findChangelogRow(code) {
    const tbody = document.getElementById("changelogTableBody");
    if (!tbody || code == null) return null;
    return Array.from(tbody.querySelectorAll("tr[data-code]")).find((tr) => tr.dataset.code === String(code)) || null;
}

function syncChangelogDetail() {
    const tbody = document.getElementById("changelogTableBody");
    if (!tbody) return;
    tbody.querySelectorAll("tr.changelog-detail-row").forEach((tr) => tr.remove());
    tbody.querySelectorAll(".changelog-toggle").forEach((b) => b.setAttribute("aria-expanded", "false"));
    if (!changelogExpanded || !changelogListData) return;
    const { code, field } = changelogExpanded;
    const row = findChangelogRow(code);
    const item = changelogListData.rows.find((r) => String(r[dataKeys.code]) === String(code));
    if (!row || !item) return;
    const name = stripHtmlTags(String(valueOrDash(item[dataKeys.name])));
    const label = escapeHtml(formatFeeTemplate(getTranslation("changelog_detail_label"), { name }));
    const detail = document.createElement("tr");
    detail.className = "changelog-detail-row";
    detail.id = changelogDetailId(code);
    detail.innerHTML = `<td colspan="4"><div class="changelog-detail" role="region" aria-label="${label}">${changelogDetailHeadHtml(item, changelogListData.history, field)}<div class="changelog-detail-body"></div></div></td>`;
    row.after(detail);
    const toggle = row.querySelector(".changelog-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", "true");
    const bodyEl = detail.querySelector(".changelog-detail-body");
    try {
        renderFeeHistoryBody(bodyEl, changelogListData.history, code, field, toNumber(item[dataKeys[field]]), getFeeFieldLabel(field));
    } catch (error) {
        console.error("Failed to render changelog detail:", error);
        setFeeHistoryState(bodyEl, getTranslation("fee_history_error"), true);
    }
}

function setChangelogHash(code) {
    if (typeof history === "undefined" || typeof location === "undefined" || typeof history.replaceState !== "function") return;
    history.replaceState(null, "", location.pathname + location.search + (code ? "#" + encodeURIComponent(code) : ""));
}

function toggleChangelogDetail(code, field) {
    changelogExpanded = nextChangelogExpanded(changelogExpanded, code, field);
    setChangelogHash(changelogExpanded ? changelogExpanded.code : null);
    syncChangelogDetail();
    const row = findChangelogRow(code);
    focusEl(row && row.querySelector(".changelog-toggle"));
    trackEvent("changelog_chart_toggle", { open: !!changelogExpanded });
}

let changelogListRequestId = 0;

async function renderChangelogList() {
    const tbody = document.getElementById("changelogTableBody");
    if (!tbody) return;
    const requestId = ++changelogListRequestId;
    changelogListData = null; // drop stale rows so a failed refresh is not repainted by search/language change

    const skeleton = '<tr class="skeleton-row" aria-hidden="true"><td colspan="4" class="state-cell"><span class="skeleton-bar"></span><span class="skeleton-bar"></span><span class="skeleton-bar"></span></td></tr>';
    tbody.innerHTML = skeleton.repeat(3);
    setBusy("changelogTableContainer", true);
    setStatus("changelogStatus", stripHtmlTags(getTranslation("changelog_loading")));

    try {
        if (typeof ChangelogTrend === "undefined") throw new Error("ChangelogTrend missing");
        // History failure fails the whole list: rendering without it would show false "no change".
        const [response, history] = await Promise.all([fetch(GAS_API_URL, { cache: "no-store" }), loadFeeHistory()]);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const rows = await response.json();
        if (requestId !== changelogListRequestId) return; // superseded by a newer call
        if (!Array.isArray(rows)) throw new Error("Invalid data.json");
        if (rows.length > 0) resolveDataKeys(rows[0]);
        changelogListData = { rows, history };
        updateChangelogSearchPlaceholder();
        renderChangelogTabs();
        let hashCode = null;
        if (!changelogHashApplied) {
            changelogHashApplied = true;
            hashCode = changelogCodeFromHash(typeof location !== "undefined" ? location.hash : "", rows);
            if (hashCode) changelogExpanded = { code: hashCode, field: "fee" };
        }
        applyChangelogFilter();
        if (hashCode) {
            const row = findChangelogRow(hashCode);
            if (row && typeof row.scrollIntoView === "function") row.scrollIntoView({ block: "start" });
        }
    } catch (error) {
        if (requestId !== changelogListRequestId) return;
        console.error("Failed to render changelog list:", error);
        const text = stripHtmlTags(getTranslation("changelog_error"));
        tbody.innerHTML = `<tr><td colspan="4" class="state-cell"><div class="state-box state-box--error" role="alert"><p class="error-text">${escapeHtml(text)}</p><button type="button" class="btn-link" data-action="retry-changelog">${escapeHtml(getTranslation("table_retry"))}</button></div></td></tr>`;
        setBusy("changelogTableContainer", false);
        setStatus("changelogStatus", text);
    }
}

function renderChangelogTabs() {
    const container = document.getElementById("changelogTabs");
    if (!container || !changelogListData) return;
    const categories = ["", ...getDistinctCategories(changelogListData.rows)];
    if (!categories.includes(changelogCategory)) changelogCategory = "";
    container.innerHTML = categories.map((cat) => {
        const active = cat === changelogCategory;
        const text = cat === "" ? stripHtmlTags(getTranslation("tab_all")) : cat;
        return `<button type="button" class="tab-button${active ? " active" : ""}" data-category="${escapeHtml(cat)}" aria-pressed="${active ? "true" : "false"}">${escapeHtml(text)}</button>`;
    }).join("");
    container.querySelectorAll(".tab-button").forEach((btn) => {
        btn.addEventListener("click", () => {
            changelogCategory = btn.dataset.category || "";
            container.querySelectorAll(".tab-button").forEach((b) => {
                const on = b === btn;
                b.classList.toggle("active", on);
                b.setAttribute("aria-pressed", on ? "true" : "false");
            });
            applyChangelogFilter();
            trackEvent("changelog_filter_change", { category: changelogCategory || "all" });
        });
    });
}

function applyChangelogFilter() {
    const tbody = document.getElementById("changelogTableBody");
    if (!tbody || !changelogListData) return;
    const { rows, history } = changelogListData;
    const basisField = FEE_HISTORY_FIELDS[changelogBasis];
    const entries = rows.filter((item) => ChangelogTrend.matchesFilter({
        code: item[dataKeys.code],
        name: item[dataKeys.name],
        category: item[dataKeys.category],
    }, changelogQuery, changelogCategory)).map((item) => {
        const code = String(valueOrDash(item[dataKeys.code]));
        const series = (history && history.series && history.series[code]) || {};
        return { code, item, trend: ChangelogTrend.computeTrend(series[basisField.historyKey], item[dataKeys[changelogBasis]]) };
    }).filter((entry) => ChangelogTrend.matchesTrend(entry.trend, changelogTrendFilter));
    const filtered = ChangelogTrend.sortEntries(entries, changelogSort).map((entry) => entry.item);

    let status;
    if (filtered.length === 0) {
        status = stripHtmlTags(getTranslation(changelogTrendFilter === "all" ? "changelog_list_empty" : "changelog_list_empty_trend"));
        tbody.innerHTML = `<tr><td colspan="4" class="state-cell"><div class="state-box state-box--empty"><p>${escapeHtml(status)}</p></div></td></tr>`;
    } else {
        status = formatFeeTemplate(getTranslation("changelog_count"), { n: filtered.length });
        tbody.innerHTML = filtered.map((item) => changelogRowHtml(item, history)).join("");
    }
    const count = document.getElementById("changelogCount");
    if (count) count.textContent = filtered.length === 0 ? "" : status;
    setStatus("changelogStatus", status);
    setBusy("changelogTableContainer", false);
    if (changelogExpanded && !filtered.some((item) => String(item[dataKeys.code]) === changelogExpanded.code)) {
        changelogExpanded = null;
        setChangelogHash(null);
    }
    syncChangelogDetail();
}

function initChangelogListControls() {
    const input = document.getElementById("changelogSearch");
    if (input && typeof input.addEventListener === "function") {
        input.addEventListener("input", () => {
            clearTimeout(changelogSearchTimer);
            changelogSearchTimer = setTimeout(() => {
                changelogQuery = input.value;
                if (changelogListData) applyChangelogFilter();
            }, 150);
        });
        input.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || !input.value) return;
            clearTimeout(changelogSearchTimer);
            input.value = "";
            changelogQuery = "";
            if (changelogListData) applyChangelogFilter();
        });
    }

    const trendControls = document.getElementById("changelogTrendControls");
    if (trendControls && typeof trendControls.addEventListener === "function") {
        trendControls.addEventListener("click", (event) => {
            const target = event && event.target;
            if (!target || typeof target.closest !== "function") return;
            const btn = target.closest("button[data-cl-filter], button[data-cl-field], button[data-cl-sort]");
            if (!btn) return;
            const { clFilter, clField, clSort } = btn.dataset;
            if (clFilter !== undefined) {
                if (!["all", "up", "down"].includes(clFilter)) return;
                changelogTrendFilter = clFilter;
            } else if (clField !== undefined) {
                if (!["fee", "other"].includes(clField)) return;
                changelogBasis = clField;
            } else {
                if (!["code", "change"].includes(clSort)) return;
                changelogSort = clSort;
            }
            const group = btn.parentElement;
            if (group && typeof group.querySelectorAll === "function") {
                group.querySelectorAll(".tab-button").forEach((el) => {
                    const on = el === btn;
                    el.classList.toggle("active", on);
                    el.setAttribute("aria-pressed", on ? "true" : "false");
                });
            }
            if (changelogListData) applyChangelogFilter();
            trackEvent("changelog_trend_filter_change", { filter: changelogTrendFilter, field: changelogBasis, sort: changelogSort });
        });
    }

    const byDate = document.getElementById("changelogByDate");
    if (byDate && typeof byDate.addEventListener === "function") {
        byDate.addEventListener("toggle", () => {
            if (!byDate.open || changelogByDateRequested) return;
            changelogByDateRequested = true;
            void renderChangelog();
        });
        // Retry button lives inside #changelogList (within <details>), not in the table body.
        byDate.addEventListener("click", (event) => {
            const target = event && event.target;
            if (!target || typeof target.closest !== "function" || !target.closest('[data-action="retry-changelog"]')) return;
            changelogByDateRequested = true;
            void renderChangelog();
        });
    }

    const tbody = document.getElementById("changelogTableBody");
    if (tbody && typeof tbody.addEventListener === "function") {
        tbody.addEventListener("click", async (event) => {
            const target = event && event.target;
            if (!target || typeof target.closest !== "function") return;
            const fieldBtn = target.closest("button[data-detail-field]");
            if (fieldBtn && changelogExpanded) {
                changelogExpanded.field = fieldBtn.dataset.detailField === "other" ? "other" : "fee";
                syncChangelogDetail();
                focusEl(tbody.querySelector(`button[data-detail-field="${changelogExpanded.field}"]`));
                return;
            }
            if (target.closest(".changelog-detail-row")) return;
            const dataRow = target.closest("tr[data-code]");
            if (dataRow) {
                const cell = target.closest(".trend-cell");
                toggleChangelogDetail(dataRow.dataset.code, cell ? cell.dataset.field : undefined);
                return;
            }
            const btn = target.closest('[data-action="retry-changelog"]');
            if (!btn) return;
            await renderChangelogList();
            focusEl(tbody.querySelector('button[data-action="retry-changelog"]') || document.getElementById("changelogTableContainer"));
        });
    }
}

let changelogRequestId = 0;

async function renderChangelog() {
    const container = document.getElementById("changelogList");
    if (!container) return;
    const requestId = ++changelogRequestId;

    container.innerHTML = '<article class="changelog-card skeleton-card" aria-hidden="true"><span class="skeleton-bar"></span><span class="skeleton-bar"></span><span class="skeleton-bar"></span></article>'.repeat(3);
    setBusy("changelogList", true);

    try {
        const response = await fetch(CHANGELOG_URL, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        if (requestId !== changelogRequestId) return; // superseded by a newer call
        if (!Array.isArray(data) || data.length === 0) {
            container.innerHTML = `<div class="state-box state-box--empty"><p>${escapeHtml(stripHtmlTags(getTranslation("changelog_empty")))}</p></div>`;
            setBusy("changelogList", false);
            return;
        }

        const sorted = [...data].sort((a, b) => {
            const aMonth = String(a.month || "");
            const bMonth = String(b.month || "");
            if (bMonth !== aMonth) return bMonth.localeCompare(aMonth);
            return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
        });

        container.innerHTML = "";

        sorted.forEach((entry) => {
            const card = document.createElement("article");
            card.className = "changelog-card";

            const month = escapeHtml(String(entry.month || ""));
            const updatedAt = escapeHtml(String(entry.updatedAt || ""));
            const changes = Array.isArray(entry.changes) ? entry.changes : [];

            if (changes.length === 0) {
                // BUG-02: skip table entirely when no changes — avoids orphaned thead (D-06, D-07)
                card.innerHTML = `
                    <header class="changelog-head">
                        <h3>${month}</h3>
                        <p>${getTranslation("changelog_updated_at")} ${updatedAt}</p>
                    </header>
                    <p class="changelog-no-changes">${escapeHtml(getTranslation("changelog_no_changes"))}</p>
                `;
            } else {
                const rowsHtml = changes.map((change) => {
                    const beforeValue = formatChangeValue(change.before);
                    const afterValue = formatChangeValue(change.after);

                    return `
                        <tr>
                            <td>${escapeHtml(String(change.code || "-"))}</td>
                            <td>${escapeHtml(String(change.name || "-"))}</td>
                            <td>${escapeHtml(String(change.field || "-"))}</td>
                            <td class="text-right">${beforeValue}</td>
                            <td class="text-right">${afterValue}</td>
                        </tr>
                    `;
                }).join("");

                card.innerHTML = `
                    <header class="changelog-head">
                        <h3>${month}</h3>
                        <p>${getTranslation("changelog_updated_at")} ${updatedAt}</p>
                    </header>
                    <div class="table-container" tabindex="0" role="region" aria-label="${escapeHtml(`${entry.month || ""} ${getTranslation("aria_table_scroll")}`.trim())}">
                        <table class="data-table changelog-table">
                            <thead>
                                <tr>
                                    <th scope="col">${getTranslation("table_code")}</th>
                                    <th scope="col">${getTranslation("table_name")}</th>
                                    <th scope="col">${getTranslation("changelog_field")}</th>
                                    <th scope="col">${getTranslation("changelog_before")}</th>
                                    <th scope="col">${getTranslation("changelog_after")}</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>
                `;
            }

            container.appendChild(card);
        });
        setBusy("changelogList", false);
    } catch (error) {
        if (requestId !== changelogRequestId) return;
        changelogByDateRequested = false; // let reopening the details retry
        console.error("Failed to render changelog:", error);
        container.innerHTML = `<div class="state-box state-box--error" role="alert"><p class="error-text">${escapeHtml(stripHtmlTags(getTranslation("changelog_error")))}</p><button type="button" class="btn-link" data-action="retry-changelog">${escapeHtml(getTranslation("table_retry"))}</button></div>`;
        setBusy("changelogList", false);
    }
}

function formatChangeValue(value) {
    const number = toNumber(value);
    return Number.isFinite(number) ? `${number.toFixed(4)}%` : "-";
}

function initTrackedCtas() {
    document.addEventListener("click", (event) => {
        const target = event.target.closest("[data-track-cta]");
        if (!target) return;

        const ctaId = target.getAttribute("data-track-cta") || "unknown";
        const ctaText = (target.textContent || "").trim().slice(0, 80);

        trackEvent("cta_click", {
            cta_id: ctaId,
            cta_text: ctaText,
        });
    });
}

function trackEvent(eventName, params = {}) {
    const payload = {
        page_type: getPageType(),
        lang: currentLanguage || DEFAULT_LANG,
        category: currentCategory || getCategoryPreset() || "all",
        route: normalizePath(window.location.pathname),
        device_type: getDeviceType(),
        ...params,
    };

    if (typeof window.gtag === "function") {
        window.gtag("event", eventName, payload);
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
        event: eventName,
        ...payload,
    });
}

function initModal() {
    const openLink = document.getElementById("privacyPolicyLink");
    const modal = document.getElementById("privacyModal");
    const closeBtn = document.getElementById("privacyModalClose");

    if (!openLink || !modal || !closeBtn) return;

    openLink.addEventListener("click", (event) => {
        event.preventDefault();
        openModal(modal);
    });

    closeBtn.addEventListener("click", () => {
        closeModal(modal);
    });

    bindModalOverlayClose(modal, () => closeModal(modal));

    modal.addEventListener("keydown", handleModalFocusTrap);
}

// Close on overlay click only when the press also started on the overlay and
// it is a single click, so a double-click on the opener does not close it.
function bindModalOverlayClose(modal, onClose) {
    let downOnOverlay = false;
    modal.addEventListener("pointerdown", (event) => {
        downOnOverlay = event.target === modal;
    });
    modal.addEventListener("click", (event) => {
        if (event.target === modal && downOnOverlay && event.detail <= 1) {
            onClose();
        }
        downOnOverlay = false;
    });
}

function openModal(modal) {
    const content = modal ? modal.querySelector(".modal-content") : null;
    if (!modal || !content) return;

    // Safari does not focus clicked buttons, so ignore <body> and use the caller's fallback.
    const active = document.activeElement;
    lastFocusedBeforeModal = active instanceof HTMLElement && active !== document.body ? active : null;

    modal.removeAttribute("hidden");
    document.body.classList.add("modal-open");

    window.setTimeout(() => {
        content.focus();
    }, 0);
}

function closeModal(modal, fallbackFocus) {
    if (!modal) return;

    modal.setAttribute("hidden", "hidden");
    if (!document.querySelector(".modal-overlay:not([hidden])")) {
        document.body.classList.remove("modal-open");
    }

    if (lastFocusedBeforeModal && lastFocusedBeforeModal.isConnected) {
        lastFocusedBeforeModal.focus();
    } else if (fallbackFocus && fallbackFocus.isConnected) {
        fallbackFocus.focus();
    }
}

function handleModalFocusTrap(event) {
    const modal = event.currentTarget;
    if (!modal) return;

    if (event.key === "Escape") {
        event.preventDefault();
        if (modal.id === "feeHistoryModal") {
            closeFeeHistoryModal();
        } else {
            closeModal(modal);
        }
        return;
    }

    if (event.key !== "Tab") return;

    if (modal.hasAttribute("hidden")) return;

    const focusable = modal.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
    );

    if (focusable.length === 0) {
        event.preventDefault();
        return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    const content = modal.querySelector(".modal-content");

    if (event.shiftKey && (active === first || active === content)) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
    }
}

function getFeeFieldLabel(field) {
    const def = FEE_HISTORY_FIELDS[field];
    if (!def) return "";
    return stripHtmlTags(getTranslation(def.labelKey)).replace(/\s*\(%\)\s*$/, "");
}

function feeCellHtml(value, code, name, field) {
    if (!isValidFee(value)) return escapeHtml(missingValueText());
    const text = formatPercent(value);
    if (code === "-") return text;

    const label = formatFeeTemplate(getTranslation("fee_history_open_label"), {
        name,
        field: getFeeFieldLabel(field),
    });
    // Accessible name starts with the visible value (WCAG 2.5.3 Label in Name).
    return `<button type="button" class="fee-history-btn" data-code="${escapeHtml(code)}" data-field="${field}" aria-label="${escapeHtml(`${text} ${label}`)}">${text}</button>`;
}

function loadFeeHistory() {
    if (feeHistoryPromise) return feeHistoryPromise;

    feeHistoryPromise = (async () => {
        const response = await fetch(FEE_HISTORY_URL, { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`fee-history fetch failed: ${response.status}`);
        }
        const data = await response.json();
        if (!data || typeof data.series !== "object" || data.series === null || Array.isArray(data.series)) {
            throw new Error("fee-history invalid schema");
        }
        return data;
    })().catch((error) => {
        feeHistoryPromise = null;
        throw error;
    });

    return feeHistoryPromise;
}

function initFeeHistoryModal() {
    const modal = document.getElementById("feeHistoryModal");
    const tbody = document.getElementById("tableBody");
    if (!modal || !tbody) return;

    const closeBtn = document.getElementById("feeHistoryClose");

    tbody.addEventListener("click", (event) => {
        const target = event.target;
        const btn = target instanceof Element ? target.closest(".fee-history-btn") : null;
        if (!btn) return;
        openFeeHistoryModal(btn.dataset.code, btn.dataset.field);
    });

    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            closeFeeHistoryModal();
        });
    }

    bindModalOverlayClose(modal, closeFeeHistoryModal);

    modal.addEventListener("keydown", handleModalFocusTrap);
}

function openFeeHistoryModal(code, field) {
    const modal = document.getElementById("feeHistoryModal");
    if (!modal || !code || !FEE_HISTORY_FIELDS[field]) return;

    feeHistoryTarget = { code: String(code), field };
    openModal(modal);
    void renderFeeHistoryModal();
}

function closeFeeHistoryModal() {
    const modal = document.getElementById("feeHistoryModal");
    if (!modal) return;

    let fallback = null;
    if (feeHistoryTarget) {
        const selector = `#tableBody .fee-history-btn[data-code="${CSS.escape(feeHistoryTarget.code)}"][data-field="${feeHistoryTarget.field}"]`;
        fallback = document.querySelector(selector);
    }
    if (!fallback) {
        fallback = document.getElementById("feeHistoryHint");
    }

    closeModal(modal, fallback);
    feeHistoryTarget = null;
}

function setFeeHistoryState(body, text, isError) {
    const p = document.createElement("p");
    p.className = isError ? "fee-history-state is-error" : "fee-history-state";
    p.setAttribute("role", isError ? "alert" : "status");
    if (!isError) p.setAttribute("aria-live", "polite");
    p.textContent = text;
    body.replaceChildren(p);
}

async function renderFeeHistoryModal() {
    const modal = document.getElementById("feeHistoryModal");
    const title = document.getElementById("feeHistoryTitle");
    const body = document.getElementById("feeHistoryBody");
    const target = feeHistoryTarget;
    if (!modal || !title || !body || !target) return;

    const { code, field } = target;
    const fieldLabel = getFeeFieldLabel(field);
    const row = allData.find((item) => String(item[dataKeys.code]) === code);
    const rowName = row ? valueOrDash(row[dataKeys.name]) : "-";

    title.textContent = `${rowName !== "-" ? rowName : code} (${code}) · ${fieldLabel}`;
    setFeeHistoryState(body, getTranslation("fee_history_loading"), false);

    let history;
    try {
        history = await loadFeeHistory();
    } catch (error) {
        if (feeHistoryTarget !== target || modal.hasAttribute("hidden")) return;
        setFeeHistoryState(body, getTranslation("fee_history_error"), true);
        return;
    }

    if (feeHistoryTarget !== target || modal.hasAttribute("hidden")) return;

    try {
        renderFeeHistoryContent(history, target, title, body, row, rowName, fieldLabel);
    } catch (error) {
        if (feeHistoryTarget === target && !modal.hasAttribute("hidden")) {
            setFeeHistoryState(body, getTranslation("fee_history_error"), true);
        }
    }
}

function renderFeeHistoryContent(history, target, title, body, row, rowName, fieldLabel) {
    const { code, field } = target;

    if (rowName === "-") {
        const historyName = history.names && typeof history.names[code] === "string" ? history.names[code] : "";
        if (historyName) {
            title.textContent = `${historyName} (${code}) · ${fieldLabel}`;
        }
    }

    renderFeeHistoryBody(body, history, code, field, row ? toNumber(row[dataKeys[field]]) : NaN, fieldLabel);
}

function renderFeeHistoryBody(body, history, code, field, currentValue, fieldLabel) {
    const series = history.series && history.series[code];
    const raw = series ? series[FEE_HISTORY_FIELDS[field].historyKey] : null;
    const today = getKstToday();
    const points = buildFeeHistoryPoints(raw, currentValue, today);

    if (points.length === 0) {
        setFeeHistoryState(body, getTranslation("fee_history_empty"), false);
        return;
    }

    const lastDate = points[points.length - 1].date;
    const chartEnd = lastDate > today ? lastDate : today;
    const nodes = [renderFeeHistoryChart(points, fieldLabel, chartEnd, body.clientWidth)];
    if (points.length === 1) {
        const caption = document.createElement("p");
        caption.className = "fee-history-caption";
        caption.textContent = formatFeeTemplate(getTranslation("fee_history_no_change"), { date: points[0].date });
        nodes.push(caption);
    }
    nodes.push(renderFeeHistoryList(points));
    body.replaceChildren(...nodes);
}

function renderFeeHistoryChart(points, fieldLabel, today, containerWidth, startDate) {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const make = (name, attrs) => {
        const el = document.createElementNS(SVG_NS, name);
        Object.keys(attrs).forEach((key) => el.setAttribute(key, String(attrs[key])));
        return el;
    };
    // ponytail: drawn at the modal's width on open (1 SVG unit = 1px, text stays 11px); no resize redraw, reopen redraws.
    const width = Math.max(260, Math.round(containerWidth || FEE_CHART_DEFAULT_WIDTH));
    FEE_CHART.width = width;
    FEE_CHART.right = width - FEE_CHART_PAD;
    const last = points[points.length - 1];
    const scale = computeFeeChartScale(points.map((p) => p.value));
    const start = resolveFeeChartStart(startDate, points[0].date);
    const toX = (date) => feeChartRound(feeChartX(date, start, today));
    const toY = (value) => feeChartRound(feeChartY(value, scale));

    const figure = document.createElement("figure");
    figure.className = "fee-history-chart";

    const svg = make("svg", {
        viewBox: `0 0 ${FEE_CHART.width} ${FEE_CHART.height}`,
        preserveAspectRatio: "xMidYMid meet",
        role: "img",
        dir: "ltr",
        "aria-label": formatFeeTemplate(getTranslation("fee_history_chart_aria"), {
            field: fieldLabel,
            start,
            end: today,
            count: points.length - 1,
            value: formatPercent(last.value),
        }),
    });

    const defs = make("defs", {});
    const gradient = make("linearGradient", { id: "feeChartFill", x1: 0, y1: 0, x2: 0, y2: 1 });
    gradient.appendChild(make("stop", { offset: "0%", class: "fee-chart-fill-top" }));
    gradient.appendChild(make("stop", { offset: "100%", class: "fee-chart-fill-bottom" }));
    defs.appendChild(gradient);
    svg.appendChild(defs);

    scale.ticks.forEach((tick) => {
        const y = toY(tick);
        svg.appendChild(make("line", { class: "fee-chart-grid", x1: FEE_CHART.left, x2: FEE_CHART.right, y1: y, y2: y }));
        const label = make("text", { class: "fee-chart-label", x: FEE_CHART.left, y: y - 5, "text-anchor": "start" });
        label.textContent = formatFeeAxisValue(tick);
        svg.appendChild(label);
    });

    const xLabelY = FEE_CHART.height - 6;
    const startLabel = make("text", { class: "fee-chart-label", x: FEE_CHART.left, y: xLabelY, "text-anchor": "start" });
    startLabel.textContent = formatFeeAxisDate(start);
    svg.appendChild(startLabel);
    const endLabel = make("text", { class: "fee-chart-label", x: FEE_CHART.right, y: xLabelY, "text-anchor": "end" });
    endLabel.textContent = formatFeeAxisDate(today);
    svg.appendChild(endLabel);

    const linePath = buildFeeLinePath(points, scale, today, start);
    svg.appendChild(make("path", { class: "fee-chart-area", d: `${linePath}V${FEE_CHART.bottom}H${FEE_CHART.left}Z` }));
    svg.appendChild(make("path", { class: "fee-chart-line", d: linePath, fill: "none" }));

    (start === points[0].date ? points.slice(1) : points).forEach((point) => {
        svg.appendChild(make("circle", { class: "fee-chart-dot", cx: toX(point.date), cy: toY(point.value), r: 3 }));
    });

    const endY = toY(last.value);
    svg.appendChild(make("circle", { class: "fee-chart-halo", cx: FEE_CHART.right, cy: endY, r: 8 }));
    svg.appendChild(make("circle", { class: "fee-chart-end", cx: FEE_CHART.right, cy: endY, r: 4 }));
    const valueLabel = make("text", {
        class: "fee-chart-value",
        x: FEE_CHART.right,
        y: endY - 12 < 14 ? endY + 22 : endY - 12,
        "text-anchor": "end",
    });
    valueLabel.textContent = formatPercent(last.value);
    svg.appendChild(valueLabel);

    figure.appendChild(svg);
    return figure;
}

function renderFeeHistoryList(points) {
    const section = document.createElement("section");

    const heading = document.createElement("h4");
    heading.className = "fee-history-list-title";
    heading.textContent = getTranslation("fee_history_list_title");
    section.appendChild(heading);

    const list = document.createElement("ol");
    list.className = "fee-history-list";

    for (let i = points.length - 1; i >= 0; i -= 1) {
        const point = points[i];
        const li = document.createElement("li");

        const date = document.createElement("span");
        date.className = "fee-history-date";
        date.textContent = point.date;
        li.appendChild(date);

        const value = document.createElement("span");
        value.className = "fee-history-value";
        value.textContent = formatPercent(point.value);
        li.appendChild(value);

        if (i > 0) {
            const diff = Math.round((point.value - points[i - 1].value) * 10000) / 10000;
            const delta = document.createElement("span");
            delta.className = diff > 0 ? "fee-history-delta up" : diff < 0 ? "fee-history-delta down" : "fee-history-delta";
            delta.textContent = `${diff > 0 ? "▲ " : diff < 0 ? "▼ " : ""}${formatPercent(Math.abs(diff))}p`;
            li.appendChild(delta);
        } else {
            const start = document.createElement("span");
            start.className = "fee-history-start";
            start.textContent = getTranslation("fee_history_start");
            li.appendChild(start);
        }

        list.appendChild(li);
    }

    section.appendChild(list);
    return section;
}

function getDistinctCategories(data) {
    return [...new Set(
        data
            .map((item) => String(item[dataKeys.category] || "").trim())
            .filter(Boolean)
    )];
}

function getCategoryPreset() {
    const preset = document.body.getAttribute("data-category-preset");
    return preset ? preset.trim() : "";
}

function getCategoryFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const category = params.get("category");
    return category ? category.trim() : "";
}

function syncCategoryParam(category) {
    if (getCategoryPreset()) return;

    const url = new URL(window.location.href);

    if (category) {
        url.searchParams.set("category", category);
    } else {
        url.searchParams.delete("category");
    }

    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState({}, "", nextUrl);
}

function hasDataTable() {
    return Boolean(document.getElementById("tableBody"));
}

function isChangelogPage() {
    return getPageType() === "changelog";
}

function getPageType() {
    return document.body.dataset.page || "home";
}

function normalizeSeoKey(pageType) {
    return String(pageType || "home").replaceAll("-", "_");
}

function getDeviceType() {
    const width = window.innerWidth || document.documentElement.clientWidth || 1200;

    if (width <= 767) return "mobile";
    if (width <= 1023) return "tablet";
    return "desktop";
}

function normalizePath(path) {
    let normalized = String(path || "/");

    normalized = normalized.replace(/\\/g, "/");
    normalized = normalized.replace(/index\.html$/i, "");

    if (!normalized.startsWith("/")) {
        normalized = `/${normalized}`;
    }

    if (!normalized.endsWith("/")) {
        normalized = `${normalized}/`;
    }

    normalized = normalized.replace(/\/+/g, "/");

    return normalized === "//" ? "/" : normalized;
}

function toNumber(value) {
    if (value === null || value === undefined) return NaN;

    const parsed = Number.parseFloat(String(value).replaceAll(",", "").replace("%", ""));
    return Number.isFinite(parsed) ? parsed : NaN;
}

function formatPercent(value) {
    const number = toNumber(value);
    if (!Number.isFinite(number)) return "-";
    return `${number.toFixed(4)}%`;
}

// DATA-10: strict fee parse. Whole string must be numeric (no parseFloat prefix), negatives are missing; 0 is valid.
function toFeeNumber(value) {
    if (value === null || value === undefined) return NaN;
    const text = String(value).replaceAll(",", "").replace("%", "").trim();
    if (text === "") return NaN;
    const n = Number(text);
    return Number.isFinite(n) && n >= 0 ? n : NaN;
}

function isValidFee(value) {
    return Number.isFinite(toFeeNumber(value));
}

// Missing values always sort last, in both directions.
function compareFeeNullLast(aRaw, bRaw, direction = "asc") {
    const a = toFeeNumber(aRaw);
    const b = toFeeNumber(bRaw);
    const aOk = Number.isFinite(a);
    const bOk = Number.isFinite(b);
    if (!aOk && !bOk) return 0;
    if (!aOk) return 1;
    if (!bOk) return -1;
    return direction === "desc" ? b - a : a - b;
}

function missingValueText() {
    const t = getTranslation("table_value_missing");
    return typeof t === "string" && t && t !== "table_value_missing" ? t : "-";
}

function changelogEntryFromChange(entry) {
    if (!entry || typeof entry !== "object") return null;
    const before = toNumber(entry.before);
    const after = toNumber(entry.after);
    if (!Number.isFinite(before) || !Number.isFinite(after)) return null;
    return { before: entry.before, after: entry.after, diff: Number((after - before).toFixed(4)) };
}

function buildChangeBadgeHtml(changeData, realValue) {
    if (!changeData || !isValidFee(realValue)) return "";
    const diff = changeData.diff;
    if (!Number.isFinite(diff) || diff === 0) return "";
    const sign = diff > 0 ? "+" : "";
    const cls = diff > 0 ? "fee-change up" : "fee-change down";
    const arrow = diff > 0 ? "▲" : "▼";
    return `<span class="${cls}"><span aria-hidden="true">${arrow}</span><span class="sr-only">${escapeHtml(getTranslation(diff > 0 ? "aria_fee_up" : "aria_fee_down"))} </span>${sign}${Math.abs(diff).toFixed(4)}%p</span>`;
}

function getKstToday() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

function formatFeeTemplate(template, vars) {
    return String(template).replace(/\{([a-z]+)\}/g, (match, key) =>
        Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match
    );
}

function buildFeeHistoryPoints(raw, currentValue, today) {
    if (!Array.isArray(raw)) return [];

    const points = [];
    raw.forEach((entry) => {
        if (!Array.isArray(entry)) return;
        const date = entry[0];
        const value = typeof entry[1] === "number" ? entry[1] : NaN;
        if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
        if (!Number.isFinite(value)) return;
        points.push({ date, value });
    });

    if (points.length === 0) return [];

    points.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

    // Skip the "today" point when the device clock is behind the history (WR-03).
    if (Number.isFinite(currentValue) && points[points.length - 1].date <= today) {
        const last = points[points.length - 1];
        if (currentValue.toFixed(4) !== last.value.toFixed(4)) {
            if (last.date === today) {
                last.value = currentValue;
            } else {
                points.push({ date: today, value: currentValue });
            }
        }
    }

    // Drop adjacent points with the same 4-decimal value (no real change).
    return points.filter((p, i) => i === 0 || p.value.toFixed(4) !== points[i - 1].value.toFixed(4));
}

const FEE_CHART_DEFAULT_WIDTH = 320;
const FEE_CHART_PAD = 12;
const FEE_CHART = { width: 320, height: 200, left: 12, right: 308, top: 36, bottom: 172 };

function formatFeeAxisValue(value) {
    const number = toNumber(value);
    if (!Number.isFinite(number)) return "-";
    const [whole, frac = ""] = number.toFixed(4).replace(/0+$/, "").split(".");
    return `${whole}.${frac.padEnd(2, "0")}%`;
}

function formatFeeAxisDate(date) {
    return String(date).slice(0, 7).replace("-", ".");
}

function computeFeeChartScale(values) {
    const finite = values.filter((v) => Number.isFinite(v));
    const min = finite.length ? Math.min(...finite) : 0;
    const max = finite.length ? Math.max(...finite) : 0;
    let lo;
    let hi;
    if (max > min) {
        const pad = (max - min) * 0.1;
        lo = Math.max(0, min - pad);
        hi = max + pad;
    } else if (max > 0) {
        lo = max * 0.5;
        hi = max * 1.5;
    } else {
        lo = 0;
        hi = 0.01;
    }
    return { min: lo, max: hi, ticks: [lo, (lo + hi) / 2, hi] };
}

function feeChartDayNumber(date) {
    const parts = String(date).split("-");
    return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) / 86400000;
}

// Optional chart start: only a real YYYY-MM-DD date not later than the first point; anything else falls back to it.
function resolveFeeChartStart(startDate, firstDate) {
    if (typeof startDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(startDate) || startDate > firstDate) return firstDate;
    const day = feeChartDayNumber(startDate);
    if (!Number.isFinite(day) || new Date(day * 86400000).toISOString().slice(0, 10) !== startDate) return firstDate;
    return startDate;
}

function feeChartX(date, startDate, today) {
    const span = Math.max(1, feeChartDayNumber(today) - feeChartDayNumber(startDate));
    const elapsed = Math.min(span, Math.max(0, feeChartDayNumber(date) - feeChartDayNumber(startDate)));
    return FEE_CHART.left + (elapsed / span) * (FEE_CHART.right - FEE_CHART.left);
}

function feeChartY(value, scale) {
    const range = scale.max - scale.min;
    const ratio = range > 0 ? (value - scale.min) / range : 0.5;
    return FEE_CHART.bottom - ratio * (FEE_CHART.bottom - FEE_CHART.top);
}

function feeChartRound(n) {
    return Math.round(n * 100) / 100;
}

// Monotone cubic (Fritsch-Carlson): smooth, but never overshoots between points, so no fake fee levels appear.
function buildFeeLinePath(points, scale, today, startDate) {
    const start = resolveFeeChartStart(startDate, points[0].date);
    const pts = points.map((p) => [feeChartX(p.date, start, today), feeChartY(p.value, scale)]);
    const r = feeChartRound;
    let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
    if (pts.length === 1) return `${d}H${FEE_CHART.right}`;

    const lastPt = pts[pts.length - 1];
    if (lastPt[0] < FEE_CHART.right) pts.push([FEE_CHART.right, lastPt[1]]);

    const n = pts.length;
    const slopes = [];
    for (let i = 0; i < n - 1; i += 1) {
        const h = pts[i + 1][0] - pts[i][0];
        slopes.push(h > 0 ? (pts[i + 1][1] - pts[i][1]) / h : 0);
    }
    const tangents = [slopes[0]];
    for (let i = 1; i < n - 1; i += 1) {
        const a = slopes[i - 1];
        const b = slopes[i];
        tangents.push(a * b <= 0 ? 0 : (2 * a * b) / (a + b));
    }
    tangents.push(slopes[n - 2]);

    for (let i = 0; i < n - 1; i += 1) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const third = (x1 - x0) / 3;
        d += `C${r(x0 + third)} ${r(y0 + tangents[i] * third)} ${r(x1 - third)} ${r(y1 - tangents[i + 1] * third)} ${r(x1)} ${r(y1)}`;
    }
    return d;
}

function valueOrDash(value) {
    if (value === null || value === undefined || String(value).trim() === "") {
        return "-";
    }

    return String(value);
}

function escapeHtml(raw) {
    return String(raw)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function stripHtmlTags(raw) {
    if (raw === null || raw === undefined) return "";

    return String(raw)
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
