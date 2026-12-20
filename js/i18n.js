// js/i18n.js
(function () {
  const DEFAULT = "en";
  const MARKUP_LANG = "ja";
  const SUPPORTED = new Set(["ja", "en", "ko", "zh", "fr", "pt-br", "es", "id", "de", "it"]);
  // The old "lang" key mixed automatic detection with deliberate choices.
  const PREFERENCE_KEY = "sushihamster.preferredLanguage";
  const LEGACY_ALIASES = new Map(Object.entries({
    tc: "zh", tw: "zh", hk: "zh", sc: "zh", cn: "zh", sg: "zh",
    br: "pt-br", la: "es", mx: "es", ar: "es", cl: "es", ca: "fr"
  }));

  let dict = {};
  let currentLang = MARKUP_LANG;
  let requestId = 0;

  // 「辞書準備OK」を待てる Promise を公開
  let resolveReady;
  window.__i18nReady = new Promise(res => (resolveReady = res));

  function normalizeLang(input, useLegacyAliases = false) {
    const raw = String(input || "").trim().toLowerCase().replace(/_/g, "-");
    if (SUPPORTED.has(raw)) return raw;
    // Keep old URL shorthands, but never treat browser Arabic (ar) as Spanish.
    if (useLegacyAliases && LEGACY_ALIASES.has(raw)) return LEGACY_ALIASES.get(raw);
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/.test(raw)) return "";
    const base = raw.split("-")[0];
    if (base === "pt") return "pt-br";
    return SUPPORTED.has(base) ? base : "";
  }

  function detectLang() {
    const url = normalizeLang(new URLSearchParams(location.search).get("lang"), true);
    if (url) return url;
    try {
      const saved = normalizeLang(localStorage.getItem(PREFERENCE_KEY));
      if (saved) return saved;
    } catch (_) { /* Storage may be disabled. */ }
    const languages = Array.isArray(navigator.languages) ? navigator.languages : [];
    for (const language of [...languages, navigator.language]) {
      const match = normalizeLang(language);
      if (match) return match;
    }
    return DEFAULT;
  }

  function get(obj, path) {
    return path.split(".").reduce((o, k) => (o && o[k] != null ? o[k] : null), obj);
  }

  async function loadDict(lang) {
    const res = await fetch(`i18n/${lang}.json`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  // --- 翻訳文中の年の自動更新 ---
  // 1) © のうしろの年（"© 2025" / "© 2025–2026"）を現在年まで自動で伸ばす
  //    → JSONには実際の年を書いておくので、このJSが古いキャッシュでも表示は壊れない
  // 2) {year} / {years} プレースホルダも使える（任意）
  const START_YEAR = 2025;
  function yearRange() {
    const y = new Date().getFullYear();
    return y > START_YEAR ? `${START_YEAR}–${y}` : String(START_YEAR);
  }
  function interpolate(s) {
    if (typeof s !== "string") return s;
    let out = s;
    if (out.includes("{")) {
      out = out.replace(/\{years\}/g, yearRange())
               .replace(/\{year\}/g, String(new Date().getFullYear()));
    }
    // © 2025 / © 2025–2026 / © 2025-2026 などをまとめて置き換え
    out = out.replace(/©\s*\d{4}(?:\s*[–—-]\s*\d{4})?/g, `© ${yearRange()}`);
    return out;
  }

  function translateElement(el) {
    const key = el.getAttribute("data-i18n");
    if (!key) return;
    const val = get(dict, key);
    if (val == null) return;

    if (el.hasAttribute("data-i18n-html")) el.innerHTML = interpolate(val);
    else el.textContent = interpolate(val);

    const attrMap = el.getAttribute("data-i18n-attr");
    if (attrMap) {
      attrMap.split(",").forEach(pair => {
        const [attr, k = key] = pair.split("|").map(s => s.trim());
        const v = get(dict, k);
        if (v != null) el.setAttribute(attr, interpolate(v));
      });
    }
  }

  function applyI18n(root = document) {
    root.querySelectorAll("[data-i18n]").forEach(translateElement);
    // data-i18n なしで data-i18n-attr だけ持つ要素（input placeholder 等）も処理
    root.querySelectorAll("[data-i18n-attr]:not([data-i18n])").forEach(el => {
      const attrMap = el.getAttribute("data-i18n-attr");
      if (!attrMap) return;
      attrMap.split(",").forEach(pair => {
        const [attr, k] = pair.split("|").map(s => s.trim());
        if (!k) return;
        const v = get(dict, k);
        if (v != null) el.setAttribute(attr, interpolate(v));
      });
    });
  }
  window.applyI18n = applyI18n;
  window.i18nGet = key => interpolate(get(dict, key) ?? key);

  function markReady() {
    if (resolveReady) { resolveReady(); resolveReady = null; }
  }

  async function setLang(lang, id) {
    const nextDict = await loadDict(lang);
    if (id !== requestId) return false;
    dict = nextDict;
    currentLang = lang;
    document.documentElement.setAttribute("lang", lang);
    applyI18n(document);
    document.querySelectorAll(".lang-switch button[data-language]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-language") === lang));
    });
    markReady();
    window.dispatchEvent(new Event("sushihamster:language"));
    return true;
  }

  window.changeLang = async (lang) => {
    const useLang = normalizeLang(lang, true);
    if (!useLang) return;
    const id = ++requestId;
    try {
      if (!await setLang(useLang, id)) return;
    } catch (error) {
      console.error("[i18n] language switch failed:", error);
      if (id === requestId) markReady();
      return;
    }
    try {
      const url = new URL(location.href);
      url.searchParams.set("lang", useLang);
      history.replaceState(history.state, "", url);
    } catch (_) { /* The switch still works without history access. */ }
    try {
      localStorage.setItem(PREFERENCE_KEY, useLang);
    } catch (_) { /* The switch still works without storage access. */ }
  };

  window.getCurrentLang = () => currentLang;

  (async () => {
    const lang = detectLang();
    const id = ++requestId;
    for (const candidate of new Set([lang, DEFAULT, MARKUP_LANG])) {
      if (id !== requestId) return;
      try {
        await setLang(candidate, id);
        return;
      } catch (error) {
        console.error("[i18n] load failed:", error);
      }
    }
    if (id === requestId) markReady();
  })();
})();
