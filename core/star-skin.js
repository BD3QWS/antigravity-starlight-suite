/* Antigravity Star Skin v4 (DSH line-by-line AI bubbles, exact opacities: input 14% / AI 17% / user 23% / right pane 30%) */
(function (WALLPAPERS, config) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!Array.isArray(WALLPAPERS) || WALLPAPERS.length === 0) return;
  if (location.protocol === 'plugin:') return;

  const { withZh = true, includeMotion = true, includePet = true, taskUiCss = '' } = config || {};
  const t = (zh, en) => withZh ? zh : en;

  const STATE_KEY = '__agyStarSkinRuntimeV15_8';
  const PREF_KEY = 'agyStarSkinPrefsV4';
  for (const oldKey of ['__agyStarSkinRuntimeV1', '__agyStarSkinRuntimeV2', '__agyStarSkinRuntimeV3', '__agyStarSkinRuntimeV4', '__agyStarSkinRuntimeV5', '__agyStarSkinRuntimeV6', '__agyStarSkinRuntimeV7', '__agyStarSkinRuntimeV8', '__agyStarSkinRuntimeV9', '__agyStarSkinRuntimeV10', '__agyStarSkinRuntimeV11', '__agyStarSkinRuntimeV12', '__agyStarSkinRuntimeV13', '__agyStarSkinRuntimeV14', '__agyStarSkinRuntimeV14_1', '__agyStarSkinRuntimeV14_2', '__agyStarSkinRuntimeV14_3', '__agyStarSkinRuntimeV14_4', '__agyStarSkinRuntimeV14_5', '__agyStarSkinRuntimeV14_6', '__agyStarSkinRuntimeV14_7', '__agyStarSkinRuntimeV14_8', '__agyStarSkinRuntimeV14_9', '__agyStarSkinRuntimeV15_0', '__agyStarSkinRuntimeV15_1', '__agyStarSkinRuntimeV15_2', '__agyStarSkinRuntimeV15_3', '__agyStarSkinRuntimeV15_4', '__agyStarSkinRuntimeV15_5', '__agyStarSkinRuntimeV15_6', '__agyStarSkinRuntimeV15_7']) {
    try { window[oldKey]?.destroy?.(); } catch (_) {}
  }
  if (window[STATE_KEY]?.installed && window[STATE_KEY]?.doc === document) return;
  try { window[STATE_KEY]?.destroy?.(); } catch (_) {}

  const DEFAULT_PREFS = {
    wallpaperId: 'auto',    // First-run only: adapts to current app tone; once user picks any wallpaper, strictly remembers last selection!
    outputMode: 'glass',    // 'glass' (DSH per-line/paragraph bubbles) | 'transparent' (full glassless)
    opacity: 90,            // wallpaper opacity 15..100
    glassScale: 100,        // multiplier 40..200
    sloganMode: 'auto'      // 'auto' (live quota) | 'photo'
  };

  // Starlight Celestial Almanac (v0.2 · 8-State Quota & Service Dictionary)
  const QUOTA_SLOGANS = [
    { key: 'unlimited', min: Infinity, label: t('无限', 'Unlimited'), text: t('星河蔽日，星芒耀彻九霄', 'Boundless starlight fills the entire sky.') },
    { key: 'high',      min: 80,       label: '80%+',                 text: t('星光就绪，今天想构建些什么？', 'The stars are ready. What will you build today?') },
    { key: 'mid',       min: 50,       label: '50-79%',               text: t('星轨正明，前路皆可驰骋', 'Clear skies ahead. Build something bold.') },
    { key: 'cruise',    min: 20,       label: '20-49%',               text: t('星河未央，灵感仍在巡航', 'The galaxy is still awake. Keep exploring.') },
    { key: 'low',       min: 1,        label: '1-19%',                text: t('星辉尚存，尚可逆流而上', 'A little starlight goes a long way.') },
    { key: 'short0',    min: 0,        label: t('短0%', '5h 0%'),     text: t('长夜无星，唯有静待天明', 'The stars will return at dawn.') },
    { key: 'weekly0',   min: -1,       label: t('周0%', 'Wk 0%'),     text: t('星落琼崖，或有再升之刻', 'Stars rest beyond the horizon until they rise again.') },
    { key: 'overload',  min: -2,       label: t('过载', 'Busy'),      text: t('繁云遮天，总有散去之时', 'Heavy clouds pass; clear starlight will return.') }
  ];
  const SLOGAN_BY_KEY = Object.fromEntries(QUOTA_SLOGANS.map((s) => [s.key, s]));
  const SLOGAN_PHOTO = t('星穹无界，逸想成真', 'Under an endless sky, imagine anything.');
  const ALL_SLOGAN_TEXTS = new Set([...QUOTA_SLOGANS.map((s) => s.text), SLOGAN_PHOTO]);
  const OVERLOAD_RE = /\b(503|service unavailable|model overloaded|server overloaded|temporarily unavailable|under maintenance)\b|(?:服务器过载|服务暂时不可用|系统维护中|算力拥堵)/i;
  const UPSTREAM_GREETING_RE = /^(?:你好(?:[，,]\s*[\s\S]+)?[，,]今天想(?:完成|构建)什么？|嗨[，,]\s*[\s\S]+[，,]今天想构建什么？|欢迎回来(?:[，,]\s*[\s\S]+)?[，。]我们从哪里继续？|很高兴见到你(?:[，,]\s*[\s\S]+)?[，。]接下来做什么？|Hi\s+[\s\S]+?,\s*what can we get done today\?|Hey\s+[\s\S]+?,\s*what should we build today\?|Welcome back[\s\S]*?Where should we pick up\?|Good to see you[\s\S]*?What's next\?)$/i;
  let previewTierIdx = -1; // -1 = live quota, 0..4 = manual preview of each quota tier
  let quotaPollTimer = null;

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    } catch (_) {
      return null;
    }
  }

  function writeCookie(name, val) {
    try {
      document.cookie = `${name}=${encodeURIComponent(val)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch (_) {}
  }

  function loadPrefs() {
    try {
      let best = null;
      for (const raw of [window.localStorage?.getItem(PREF_KEY), readCookie(PREF_KEY)]) {
        if (!raw) continue;
        try {
          const obj = JSON.parse(raw);
          if (!best || (Number(obj._ts) || 0) >= (Number(best._ts) || 0)) best = obj;
        } catch (_) {}
      }
      if (!best) return { ...DEFAULT_PREFS };
      return {
        wallpaperId: typeof best.wallpaperId === 'string' ? best.wallpaperId : DEFAULT_PREFS.wallpaperId,
        outputMode: best.outputMode === 'transparent' ? 'transparent' : 'glass',
        opacity: Number.isFinite(Number(best.opacity)) ? Math.min(100, Math.max(15, Number(best.opacity))) : DEFAULT_PREFS.opacity,
        glassScale: Number.isFinite(Number(best.glassScale)) ? Math.min(200, Math.max(40, Number(best.glassScale))) : DEFAULT_PREFS.glassScale,
        sloganMode: best.sloganMode === 'photo' ? 'photo' : 'auto'
      };
    } catch (_) {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs(p) {
    const payload = JSON.stringify({ ...p, _ts: Date.now() });
    try { window.localStorage?.setItem(PREF_KEY, payload); } catch (_) {}
    writeCookie(PREF_KEY, payload);
  }

  let prefs = loadPrefs();
  let root = null;
  let layer = null;
  let wallpaperImage = null;
  let styleEl = null;
  let uiWrap = null;
  let panelOpen = false;
  let active = true;
  let scanTimer = null;
  let observer = null;
  let saved = [];
  let seen = new WeakSet();
  let lastThemeDark = null;

  const PROTECT_SEL = '.xterm,.integrated-terminal,[role="dialog"],[role="menu"],[role="listbox"],[data-agy-star-ui],[data-testid="model-selector-panel"],.ces-ag-section,.ces-root,.ces-set';

  function mark(el, attr) {
    if (!el.hasAttribute(attr)) {
      saved.push([el, attr, null]);
      el.setAttribute(attr, '');
    }
  }

  function restoreEntry([el, attr, value]) {
    try {
      if (value === null) el.removeAttribute(attr);
      else el.setAttribute(attr, value);
    } catch (_) {}
  }

  function restoreAllTracked() {
    for (let i = saved.length - 1; i >= 0; i--) restoreEntry(saved[i]);
    saved = [];
    seen = new WeakSet();
  }

  function detectAppDark() {
    const html = document.documentElement;
    const cls = (html.className || '').toLowerCase();
    const dt = (html.getAttribute('data-theme') || '').toLowerCase();
    if (dt === 'dark' || /\bdark\b/.test(cls)) return true;
    if (dt === 'light' || /\blight\b/.test(cls)) return false;

    const sampleEl = document.body || root;
    if (sampleEl) {
      const col = getComputedStyle(sampleEl).color || '';
      const m = col.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
      if (m) {
        const lum = Number(m[1]) * 0.299 + Number(m[2]) * 0.587 + Number(m[3]) * 0.114;
        return lum > 140;
      }
    }
    return false;
  }

  function getActiveWallpaper() {
    if (prefs.wallpaperId === 'off') return null;
    if (!prefs.wallpaperId || prefs.wallpaperId === 'auto') {
      const preferDark = detectAppDark();
      return WALLPAPERS.find((w) => w.id === (preferDark ? 'a-dark' : 'a-light')) || WALLPAPERS[0];
    }
    return WALLPAPERS.find((w) => w.id === prefs.wallpaperId) || WALLPAPERS[0];
  }

  let colorProbeCtx = null;
  const colorParseCache = new Map();

  function parseRgba(bg) {
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return null;
    // Fast path 1: classic comma-separated rgb/rgba
    const m = bg.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (m) {
      return {
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        a: m[4] !== undefined ? Number(m[4]) : 1
      };
    }
    // Fast path 2: modern CSS Color 4 space-separated rgb(r g b / a)
    const m2 = bg.match(/^rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i);
    if (m2) {
      let a = 1;
      if (m2[4] !== undefined) {
        a = m2[4].endsWith('%') ? Number(m2[4].slice(0, -1)) / 100 : Number(m2[4]);
      }
      return { r: Number(m2[1]), g: Number(m2[2]), b: Number(m2[3]), a };
    }
    // Universal CSS Color 4 decoder (oklch, oklab, color(srgb ...), color(display-p3 ...), hsl, etc.)
    if (colorParseCache.has(bg)) return colorParseCache.get(bg);
    let parsed = null;
    try {
      if (!colorProbeCtx) {
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 1;
        colorProbeCtx = c.getContext('2d', { willReadFrequently: true });
      }
      if (colorProbeCtx) {
        colorProbeCtx.clearRect(0, 0, 1, 1);
        colorProbeCtx.fillStyle = 'rgba(0, 0, 0, 0)';
        colorProbeCtx.fillStyle = bg;
        colorProbeCtx.fillRect(0, 0, 1, 1);
        const d = colorProbeCtx.getImageData(0, 0, 1, 1).data;
        if (d[3] > 0) {
          parsed = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
        }
      }
    } catch (_) {}
    if (colorParseCache.size > 512) colorParseCache.clear();
    colorParseCache.set(bg, parsed);
    return parsed;
  }

  function isNeutralSurface(bg) {
    const c = parseRgba(bg);
    if (!c || c.a < 0.35) return false;
    const spread = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
    return spread <= 30;
  }

  function classifyDiffColor(bg) {
    const c = parseRgba(bg);
    if (!c || c.a < 0.4) return null;
    if (c.g > c.r + 14 && c.g > c.b + 10) return 'add';
    if (c.r > c.g + 14 && c.r > c.b + 10) return 'del';
    return null;
  }

  function ensureStyle() {
    if (styleEl && styleEl.isConnected) return;
    styleEl = document.createElement('style');
    styleEl.id = 'agy-star-skin-style-v4';
    styleEl.textContent = `
      /* Base full-window wallpaper canvas */
      html.agy-star-on, html.agy-star-on body {
        background: var(--agy-star-base) !important;
      }
      html.agy-star-on #root, html.agy-star-on #app {
        position: relative !important;
        z-index: 1 !important;
        background: transparent !important;
      }

      /* Transparent structural wrappers & dot-rail column cleanup */
      html.agy-star-on [data-agy-star-clear] {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        box-shadow: none !important;
        --tw-ring-shadow: 0 0 #0000 !important;
        --tw-shadow: 0 0 #0000 !important;
        border-color: transparent !important;
        border-width: 0 !important;
        outline: none !important;
      }

      /* Unified translucent MAIN sidebar ONLY (tagged via JS so narrow dot-rail <nav> NEVER gets tinted!) */
      html.agy-star-on [data-agy-star-sidebar] {
        background-color: var(--agy-star-sidebar-bg) !important;
        backdrop-filter: blur(18px) saturate(130%) !important;
        -webkit-backdrop-filter: blur(18px) saturate(130%) !important;
        border-color: var(--agy-star-border) !important;
      }
      html.agy-star-on [data-agy-star-sidebar] *:not([aria-selected="true"]):not([aria-current="true"]):not([data-state="active"]):not([data-agy-star-sb-actions]),
      html.agy-star-on [data-agy-star-sidebar] *::before,
      html.agy-star-on [data-agy-star-sidebar] *::after {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        box-shadow: none !important;
        border-color: transparent !important;
      }
      /* Sidebar conversation hover action strip (archive / pin / more): smooth feathered starlight backing so icons NEVER overlap long titles! */
      html.agy-star-on [data-agy-star-sidebar] [data-agy-star-sb-actions="1"] {
        background-color: transparent !important;
        background-image: linear-gradient(90deg, transparent 0%, var(--agy-star-sidebar-action-bg) 22px, var(--agy-star-sidebar-action-bg) 100%) !important;
        padding-left: 18px !important;
        padding-right: 4px !important;
        border-radius: 0 8px 8px 0 !important;
      }
      html.agy-star-on [data-agy-star-sidebar] :is(button, a):hover {
        background-color: var(--agy-star-hover-bg) !important;
        border-radius: 8px;
      }
      html.agy-star-on [data-agy-star-sidebar] :is([aria-selected="true"], [aria-current="true"], [data-state="active"]) {
        background-color: var(--agy-star-selected-bg) !important;
        box-shadow: inset 3px 0 0 var(--agy-star-accent);
        border-radius: 8px;
      }

      /* Unified translucent top bar (zero breadcrumb title bubble) */
      html.agy-star-on :is(header, .titlebar, [role="tablist"]) {
        background-color: var(--agy-star-header-bg) !important;
        backdrop-filter: blur(16px) saturate(125%) !important;
        -webkit-backdrop-filter: blur(16px) saturate(125%) !important;
        border-color: var(--agy-star-border) !important;
      }
      html.agy-star-on :is(header, .titlebar, [data-testid="breadcrumb-segment"], [data-testid="breadcrumb-segment"] *) {
        background-color: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
        border-color: transparent !important;
      }

      /* Popovers, dropdowns & Settings dialogs */
      html.agy-star-on :is([role="dialog"], [role="menu"], [role="listbox"]) {
        background-color: var(--agy-star-popover-bg) !important;
        backdrop-filter: blur(24px) saturate(130%) !important;
        -webkit-backdrop-filter: blur(24px) saturate(130%) !important;
        border-color: var(--agy-star-border) !important;
      }

      /* Main conversation sheet & its parent/dot-rail wrappers: ZERO border, ring, or white backdrop */
      html.agy-star-on .agy-sheet,
      html.agy-star-on .agy-sheet > div,
      html.agy-star-on [data-agy-star-sheet-host] {
        background-color: transparent !important;
        background-image: none !important;
        border: none !important;
        border-color: transparent !important;
        outline: none !important;
        box-shadow: none !important;
        --tw-ring-shadow: 0 0 #0000 !important;
        --tw-shadow: 0 0 #0000 !important;
      }
      html.agy-star-on [data-agy-star-fade],
      html.agy-star-on .md-sticky-message-bleed,
      html.agy-star-on .md-sticky-message-bleed::before,
      html.agy-star-on .md-sticky-message-bleed::after {
        background: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
        border: none !important;
      }

      /* User message bubbles: airy 13% translucent frosted glass */
      html.agy-star-on :is([data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame) {
        background-color: var(--agy-star-bubble-bg) !important;
        backdrop-filter: blur(7px) saturate(120%) !important;
        -webkit-backdrop-filter: blur(7px) saturate(120%) !important;
        border: 1px solid var(--agy-star-bubble-border) !important;
        box-shadow: 0 2px 10px var(--agy-star-shadow) !important;
      }
      html.agy-star-on :is([data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame) > div {
        background-color: transparent !important;
      }

      /* Single-layer composer input box: ultra-clear crystal glass (4% tint + subtle blur(3px)) */
      html.agy-star-on [data-agy-star-composer-wrap] {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        border: none !important;
        box-shadow: none !important;
      }
      html.agy-star-on .surface-composer {
        background-color: transparent !important;
        background-image: linear-gradient(180deg, var(--agy-star-composer-bg) 0%, var(--agy-star-composer-bg-bottom) 100%) !important;
        backdrop-filter: blur(10px) saturate(124%) !important;
        -webkit-backdrop-filter: blur(10px) saturate(124%) !important;
        border: 1px solid var(--agy-star-composer-border) !important;
        border-radius: 20px !important;
        box-shadow: 0 3px 14px var(--agy-star-shadow) !important;
        --muted-foreground: var(--agy-star-composer-muted);
        --secondary-foreground: var(--agy-star-composer-ink);
      }
      html.agy-star-on .surface-composer :is(.text-muted-foreground, [class*="text-muted"]) {
        color: var(--agy-star-composer-muted) !important;
      }
      html.agy-star-on .surface-composer :is(button, [role="button"]):not([disabled]):not([class*="bg-white"]):not([class*="bg-foreground"]):not([class*="bg-primary"]) {
        text-shadow: var(--agy-star-composer-text-shadow);
      }
      html.agy-star-on .surface-composer :is(button, [role="button"]):not([disabled]):not([class*="bg-white"]):not([class*="bg-foreground"]):not([class*="bg-primary"]) svg {
        filter: var(--agy-star-composer-icon-shadow);
      }
      html.agy-star-on .surface-composer::before,
      html.agy-star-on .surface-composer::after,
      html.agy-star-on .surface-composer *:not([role="menu"]):not([role="listbox"]):not(button):not(button *):not([role="button"]):not([role="button"] *)::before,
      html.agy-star-on .surface-composer *:not([role="menu"]):not([role="listbox"]):not(button):not(button *):not([role="button"]):not([role="button"] *)::after {
        background: transparent !important;
      }
      html.agy-star-on .surface-composer :is(.surface-composer-card, form, textarea, [contenteditable="true"], div, section):not([role="menu"]):not([role="listbox"]):not(button):not(button *):not([role="button"]):not([role="button"] *) {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        box-shadow: none !important;
      }
      html.agy-star-on .surface-composer-card { border: none !important; }

      /* DSH-style per-line / per-paragraph AI text backing (17% opacity, hugs each line/item, NEVER wraps bottom files-changed bars!) */
      html.agy-star-on[data-agy-star-mode="glass"] [data-agy-star-line] {
        display: block;
        width: fit-content !important;
        max-width: 100% !important;
        background-color: var(--agy-star-ai-line-bg) !important;
        backdrop-filter: blur(8px) saturate(120%) !important;
        -webkit-backdrop-filter: blur(8px) saturate(120%) !important;
        border: none !important;
        border-radius: 7px !important;
        padding: 3px 9px !important;
        margin-top: 3px !important;
        margin-bottom: 3px !important;
        box-shadow: none !important;
      }
      html.agy-star-on[data-agy-star-mode="glass"] li[data-agy-star-line] {
        display: list-item !important;
        width: fit-content !important;
      }

      /* Right auxiliary / diff / file preview pane: ~70% transparent (30% opacity) frosted glass! */
      html.agy-star-on [data-agy-star-rightpane] {
        background-color: var(--agy-star-rightpane-bg) !important;
        background-image: none !important;
        backdrop-filter: blur(16px) saturate(130%) !important;
        -webkit-backdrop-filter: blur(16px) saturate(130%) !important;
        border: 1px solid var(--agy-star-border) !important;
        border-radius: 14px !important;
        box-shadow: none !important;
      }
      html.agy-star-on [data-agy-star-rightpane] :is(div, section, article, main, header, table, thead, tbody, tr, td, th, pre, code):not([data-agy-diff-add]):not([data-agy-diff-del]):not([role="menu"]):not([role="dialog"]):not([role="listbox"]):not(button):not(:where([data-testid="tab-file-tree-sidebar"], [data-testid="tab-file-tree-sidebar"] [role="treeitem"])) {
        background-color: transparent !important;
        background-image: none !important;
      }
      html.agy-star-on [data-agy-diff-add] {
        background-color: var(--agy-star-diff-add) !important;
      }
      html.agy-star-on [data-agy-diff-del] {
        background-color: var(--agy-star-diff-del) !important;
      }
      html.agy-star-on :is(.monaco-editor, .monaco-editor .monaco-editor-background, .monaco-editor .margin, .monaco-editor .margin-view-overlays, .cm-editor, .cm-gutters) {
        background-color: transparent !important;
      }

      /* True Full-Transparent Mode (v12): AI replies, user messages, composer input, sidebar, header & right pane ALL glassless & transparent! */
      html.agy-star-on[data-agy-star-mode="transparent"] [data-agy-star-sidebar],
      html.agy-star-on[data-agy-star-mode="transparent"] :is(header, .titlebar, [role="tablist"]),
      html.agy-star-on[data-agy-star-mode="transparent"] [data-agy-star-rightpane] {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border-color: transparent !important;
        box-shadow: none !important;
      }
      html.agy-star-on[data-agy-star-mode="transparent"] [data-agy-star-sidebar] :is([aria-selected="true"], [aria-current="true"], [data-state="active"]) {
        background-color: transparent !important;
        box-shadow: inset 3px 0 0 var(--agy-star-accent) !important;
      }
      html.agy-star-on[data-agy-star-mode="transparent"] :is([data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame) {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border-color: transparent !important;
        box-shadow: none !important;
      }
      html.agy-star-on[data-agy-star-mode="transparent"] .surface-composer {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border: 1px solid var(--agy-star-composer-border) !important;
        box-shadow: none !important;
      }

      /* Wallpaper-driven Auto Night-Ink / Day-Ink engine (v14.6):
         NEVER apply -webkit-text-fill-color on generic text (it inherits across Shadow DOM boundaries and breaks Shadow DOM plugins!).
         Reserve -webkit-text-fill-color STRICTLY for background-clip: text shimmer elements! */
      html.agy-star-on[data-agy-star-auto-ink="to-light"] [data-agy-star-ink="primary"] {
        color: #f3eeff !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] [data-agy-star-ink="muted"] {
        color: #cdc3eb !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] [data-agy-star-ink="shimmer"] {
        color: #f3eeff !important;
        -webkit-text-fill-color: #f3eeff !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] :is(#acm-cdp-composer-host, #acm-cdp-topbar-host) {
        -webkit-text-fill-color: initial !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] [data-agy-star-darkcard] {
        background-color: rgba(24, 19, 44, 0.94) !important;
        backdrop-filter: blur(22px) saturate(135%) !important;
        -webkit-backdrop-filter: blur(22px) saturate(135%) !important;
        border-color: rgba(186, 160, 250, 0.30) !important;
        color: #f2edff !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] [data-agy-star-darkcard-sub] {
        background-color: rgba(164, 134, 248, 0.14) !important;
        border-color: rgba(186, 160, 250, 0.22) !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] :is(textarea, input, [contenteditable="true"]) {
        color: #f5f0ff !important;
        caret-color: #d4beff !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] :is(textarea, input)::placeholder {
        color: rgba(214, 202, 245, 0.68) !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] code:not(pre code) {
        background-color: rgba(164, 134, 248, 0.22) !important;
        color: #f4ecff !important;
        border: 1px solid rgba(196, 172, 255, 0.22) !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] pre {
        background-color: rgba(14, 10, 28, 0.56) !important;
        border: 1px solid rgba(186, 160, 250, 0.20) !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] :is([role="menu"], [role="listbox"], [data-testid="model-selector-panel"]) {
        background-color: rgba(20, 16, 36, 0.96) !important;
        border-color: rgba(186, 160, 250, 0.28) !important;
        color: #f2edff !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] .ces-ag-section {
        color: #ebe2ff !important;
        border-color: rgba(186, 160, 250, 0.22) !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] a {
        color: #a6d0ff !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-light"] [data-agy-star-line] {
        border: none !important;
      }

      html.agy-star-on[data-agy-star-auto-ink="to-dark"] [data-agy-star-ink="primary"] {
        color: #1f1936 !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-dark"] [data-agy-star-ink="muted"] {
        color: #544978 !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-dark"] :is(textarea, input, [contenteditable="true"]) {
        color: #1f1936 !important;
        caret-color: #7c56e0 !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-dark"] :is(textarea, input)::placeholder {
        color: rgba(76, 62, 118, 0.62) !important;
      }
      html.agy-star-on[data-agy-star-auto-ink="to-dark"] code:not(pre code) {
        background-color: rgba(138, 104, 232, 0.14) !important;
        color: #2f2058 !important;
      }

      /* Floating wallpaper switcher pill */
      #agy-star-switcher-wrap {
        position: fixed;
        right: 14px;
        bottom: 12px;
        z-index: 2147483000;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
        user-select: none;
      }
      #agy-star-switcher-pill {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        height: 28px;
        padding: 0 4px;
        border-radius: 999px;
        background: rgba(28, 22, 46, 0.74);
        color: #f3ecff;
        border: 1px solid rgba(196, 172, 255, 0.36);
        backdrop-filter: blur(14px) saturate(130%);
        box-shadow: 0 4px 16px rgba(15, 10, 30, 0.26);
        font-size: 12px;
        opacity: 0.76;
        transition: opacity 0.18s ease, box-shadow 0.18s ease;
      }
      #agy-star-switcher-pill:hover, #agy-star-switcher-wrap.open #agy-star-switcher-pill {
        opacity: 1;
        box-shadow: 0 6px 20px rgba(115, 86, 200, 0.36);
      }
      #agy-star-switcher-pill button {
        all: unset;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 0 7px;
        height: 22px;
        border-radius: 999px;
        color: inherit;
        font-size: 12px;
        line-height: 1;
        transition: background 0.15s ease;
      }
      #agy-star-switcher-pill .agy-sp-pill-label {
        display: inline-block;
        max-width: 164px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      #agy-star-switcher-pill button:hover { background: rgba(188, 160, 255, 0.24); }
      #agy-star-switcher-panel {
        position: absolute;
        right: 0;
        bottom: 36px;
        width: 280px;
        padding: 12px;
        border-radius: 16px;
        background: rgba(24, 20, 40, 0.92);
        color: #f4eeff;
        border: 1px solid rgba(196, 172, 255, 0.34);
        backdrop-filter: blur(22px) saturate(140%);
        box-shadow: 0 12px 34px rgba(10, 6, 24, 0.45);
        display: none;
        flex-direction: column;
        gap: 10px;
      }
      #agy-star-switcher-wrap.open #agy-star-switcher-panel { display: flex; }
      .agy-sp-title { font-size: 12px; font-weight: 600; color: #dfd2ff; }
      .agy-sp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
      .agy-sp-btn {
        all: unset;
        box-sizing: border-box;
        min-width: 0;
        cursor: pointer;
        text-align: center;
        padding: 7px 8px;
        border-radius: 10px;
        font-size: 11.5px;
        color: #e9e0ff;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(196, 172, 255, 0.2);
        transition: all 0.15s ease;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .agy-sp-btn:hover { background: rgba(186, 158, 255, 0.22); }
      .agy-sp-btn.active {
        background: linear-gradient(135deg, rgba(154, 118, 245, 0.6), rgba(114, 148, 248, 0.52));
        border-color: rgba(220, 200, 255, 0.75);
        color: #ffffff;
        font-weight: 600;
      }
      .agy-sp-btn[data-motion="starburst"].active {
        background: linear-gradient(135deg, rgba(178, 118, 255, 0.72), rgba(235, 174, 96, 0.58));
        border-color: rgba(255, 224, 166, 0.85);
        box-shadow: 0 0 12px rgba(224, 168, 255, 0.32);
      }
      .agy-sp-sb-tools {
        display: none;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 5px;
        margin-top: 2px;
        padding: 6px;
        border-radius: 10px;
        background: linear-gradient(135deg, rgba(142, 102, 232, 0.16), rgba(232, 180, 104, 0.12));
        border: 1px solid rgba(230, 198, 255, 0.28);
      }
      .agy-sp-sb-tools.visible { display: grid; }
      .agy-sp-sb-tools .agy-sp-btn { font-size: 10.5px; padding: 6px 2px; }
      .agy-sp-sb-tools .agy-sp-btn[data-sb-act="whiteout"].active {
        background: linear-gradient(135deg, rgba(255, 248, 235, 0.38), rgba(214, 188, 255, 0.42));
        border-color: rgba(255, 244, 214, 0.88);
        color: #ffffff;
      }
      .agy-sp-sb-sub {
        display: none;
        grid-column: 1 / -1;
        grid-template-columns: 1fr 1fr;
        gap: 5px;
        padding-top: 5px;
        margin-top: 1px;
        border-top: 1px dashed rgba(226, 200, 255, 0.22);
      }
      .agy-sp-sb-sub.visible { display: grid; }
      .agy-sp-sb-sub .agy-sp-btn { font-size: 10.5px; padding: 5px 4px; }
      .agy-sp-sb-sub .agy-sp-btn.active {
        background: linear-gradient(135deg, rgba(255, 248, 232, 0.34), rgba(188, 152, 255, 0.46));
        border-color: rgba(255, 238, 198, 0.86);
        color: #ffffff;
      }

      /* Antigravity Clean Showcase / Recording Mode:
       * Keeps iconic centered Antigravity Logo + Slogan + Glass Input + Pet + Starburst Wallpaper,
       * collapses sidebar (via native toggle button) & hides the 3 suggested prompt lines above the composer!
       */
      html.agy-star-showcase [data-agy-showcase-suggest="1"] {
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      html.agy-star-showcase #agy-star-switcher-wrap:not(.open) #agy-star-switcher-pill {
        opacity: 0.30;
      }
      html.agy-star-showcase #agy-star-switcher-wrap:not(.open) #agy-star-switcher-pill:hover {
        opacity: 1;
      }
      .agy-sp-row { display: flex; flex-direction: column; gap: 4px; font-size: 11px; color: #cbbcf0; }
      .agy-sp-row-head { display: flex; justify-content: space-between; align-items: center; }
      .agy-sp-slider { width: 100%; accent-color: #b494ff; cursor: pointer; }
      .agy-sp-hint { font-size: 10px; color: rgba(215, 200, 250, 0.68); line-height: 1.4; }
    `;
    if (taskUiCss) styleEl.textContent += '\n' + taskUiCss;
    document.head.appendChild(styleEl);
  }

  function sc(baseVal, maxCap = 0.88) {
    return Math.min(maxCap, Math.max(0.02, baseVal * (prefs.glassScale / 100))).toFixed(2);
  }

  function syncShadowPlugins(autoInkMode) {
    const hosts = document.querySelectorAll('#acm-cdp-composer-host, #acm-cdp-topbar-host');
    for (const host of hosts) {
      const sr = host.shadowRoot;
      if (!sr) continue;
      let st = sr.getElementById('agy-star-acm-dark');
      if (autoInkMode === 'to-light') {
        if (!st) {
          st = document.createElement('style');
          st.id = 'agy-star-acm-dark';
          st.textContent = `
:host, :host([data-theme="light"]) {
  --acm-bg: rgba(18, 14, 34, 0.94) !important;
  --acm-surface: rgba(24, 19, 44, 0.96) !important;
  --acm-surface-solid: #18132c !important;
  --acm-well: rgba(164, 134, 248, 0.14) !important;
  --acm-hover: rgba(186, 160, 250, 0.22) !important;
  --acm-track: rgba(186, 160, 250, 0.20) !important;
  --acm-border: rgba(186, 160, 250, 0.24) !important;
  --acm-border-strong: rgba(186, 160, 250, 0.36) !important;
  --acm-control-border: rgba(186, 160, 250, 0.38) !important;
  --acm-ink: #f3eeff !important;
  --acm-ink-secondary: #cdc3eb !important;
  --acm-ink-muted: #a699cc !important;
  --acm-accent: #7da6ff !important;
  --acm-accent-hover: #9bbbff !important;
  --acm-accent-ink: #0c0a18 !important;
  --acm-good: #4ade80 !important;
  --acm-good-tint: rgba(74, 222, 128, 0.16) !important;
  --acm-good-border: rgba(74, 222, 128, 0.36) !important;
  --acm-warn: #fbbf24 !important;
  --acm-danger: #f87171 !important;
  --acm-shadow: 0 14px 36px rgba(6, 4, 16, 0.56), 0 2px 10px rgba(6, 4, 16, 0.36) !important;
  color: #f3eeff !important;
  color-scheme: dark !important;
}
*, *::before, *::after { -webkit-text-fill-color: initial; }
`;
          sr.appendChild(st);
        }
      } else if (st) {
        st.remove();
      }
    }
  }

  function applyPalette(isDark, wpTone) {
    const html = document.documentElement;
    const effTone = wpTone || (isDark ? 'dark' : 'light');
    const visualDark = effTone === 'dark';
    const lightOnDark = !isDark && visualDark;
    const darkOnLight = isDark && !visualDark;

    html.removeAttribute('data-agy-star-mismatch');
    if (lightOnDark) {
      html.setAttribute('data-agy-star-auto-ink', 'to-light');
    } else if (darkOnLight) {
      html.setAttribute('data-agy-star-auto-ink', 'to-dark');
    } else {
      html.removeAttribute('data-agy-star-auto-ink');
      syncShadowPlugins(null);
      // Clear any previously tagged ink overrides when returning to matched theme (include body portals!)
      const cleanRoot = document.body || root;
      if (cleanRoot) {
        for (const el of cleanRoot.querySelectorAll('[data-agy-star-ink], [data-agy-star-darkcard], [data-agy-star-darkcard-sub]')) {
          el.removeAttribute('data-agy-star-ink');
          el.removeAttribute('data-agy-star-darkcard');
          el.removeAttribute('data-agy-star-darkcard-sub');
        }
      }
    }

    // Palette strictly follows the ACTIVE WALLPAPER tone (true harmonious glass, zero white plaster mismatch!)
    if (visualDark) {
      html.style.setProperty('--agy-star-base', '#0c0a18');
      html.style.setProperty('--agy-star-sidebar-bg', `rgba(14, 11, 26, ${sc(0.32)})`);
      html.style.setProperty('--agy-star-sidebar-action-bg', 'rgba(22, 16, 42, 0.96)');
      html.style.setProperty('--agy-star-header-bg', `rgba(14, 11, 26, ${sc(0.24)})`);
      html.style.setProperty('--agy-star-hover-bg', 'rgba(186, 160, 255, 0.15)');
      html.style.setProperty('--agy-star-selected-bg', 'rgba(154, 122, 242, 0.26)');
      html.style.setProperty('--agy-star-accent', '#c2a6ff');
      html.style.setProperty('--agy-star-border', 'rgba(182, 156, 248, 0.18)');
      html.style.setProperty('--agy-star-popover-bg', 'rgba(20, 16, 36, 0.94)');
      html.style.setProperty('--agy-star-composer-bg', `rgba(18, 14, 34, ${sc(lightOnDark ? 0.24 : 0.14)})`);
      html.style.setProperty('--agy-star-composer-bg-bottom', `rgba(14, 10, 28, ${sc(lightOnDark ? 0.42 : 0.34)})`);
      html.style.setProperty('--agy-star-composer-ink', '#f4efff');
      html.style.setProperty('--agy-star-composer-muted', 'rgba(236, 229, 255, 0.88)');
      html.style.setProperty('--agy-star-composer-text-shadow', '0 1px 2px rgba(8, 5, 20, 0.58)');
      html.style.setProperty('--agy-star-composer-icon-shadow', 'drop-shadow(0 1px 2px rgba(8, 5, 20, 0.58))');
      html.style.setProperty('--agy-star-composer-border', 'rgba(176, 152, 255, 0.44)');
      html.style.setProperty('--agy-star-bubble-bg', `rgba(30, 22, 58, ${sc(lightOnDark ? 0.30 : 0.20)})`);
      html.style.setProperty('--agy-star-bubble-border', 'rgba(186, 160, 250, 0.26)');
      html.style.setProperty('--agy-star-ai-line-bg', `rgba(18, 14, 34, ${sc(lightOnDark ? 0.24 : 0.18)})`);
      html.style.setProperty('--agy-star-rightpane-bg', `rgba(16, 12, 30, ${sc(lightOnDark ? 0.26 : 0.16)})`);
      html.style.setProperty('--agy-star-diff-add', 'rgba(34, 197, 94, 0.16)');
      html.style.setProperty('--agy-star-diff-del', 'rgba(239, 68, 68, 0.16)');
      html.style.setProperty('--agy-star-shadow', 'rgba(5, 3, 14, 0.26)');
    } else {
      html.style.setProperty('--agy-star-base', '#f6f2ff');
      html.style.setProperty('--agy-star-sidebar-bg', `rgba(248, 244, 255, ${sc(0.26)})`);
      html.style.setProperty('--agy-star-sidebar-action-bg', 'rgba(244, 238, 255, 0.96)');
      html.style.setProperty('--agy-star-header-bg', `rgba(248, 244, 255, ${sc(0.20)})`);
      html.style.setProperty('--agy-star-hover-bg', 'rgba(148, 118, 230, 0.12)');
      html.style.setProperty('--agy-star-selected-bg', 'rgba(148, 114, 236, 0.18)');
      html.style.setProperty('--agy-star-accent', '#8e6ce2');
      html.style.setProperty('--agy-star-border', 'rgba(150, 124, 218, 0.14)');
      html.style.setProperty('--agy-star-popover-bg', 'rgba(255, 253, 255, 0.92)');
      html.style.setProperty('--agy-star-composer-bg', `rgba(255, 253, 255, ${sc(darkOnLight ? 0.18 : 0.08)})`);
      html.style.setProperty('--agy-star-composer-bg-bottom', `rgba(248, 244, 255, ${sc(darkOnLight ? 0.38 : 0.24)})`);
      html.style.setProperty('--agy-star-composer-ink', '#1f1936');
      html.style.setProperty('--agy-star-composer-muted', 'rgba(54, 42, 86, 0.86)');
      html.style.setProperty('--agy-star-composer-text-shadow', '0 1px 2px rgba(255, 255, 255, 0.65)');
      html.style.setProperty('--agy-star-composer-icon-shadow', 'drop-shadow(0 1px 2px rgba(255, 255, 255, 0.65))');
      html.style.setProperty('--agy-star-composer-border', 'rgba(142, 112, 224, 0.44)');
      html.style.setProperty('--agy-star-bubble-bg', `rgba(255, 253, 255, ${sc(0.17)})`);
      html.style.setProperty('--agy-star-bubble-border', 'rgba(168, 142, 236, 0.28)');
      html.style.setProperty('--agy-star-ai-line-bg', `rgba(255, 253, 255, ${sc(0.17)})`);
      html.style.setProperty('--agy-star-rightpane-bg', `rgba(252, 249, 255, ${sc(0.15)})`);
      html.style.setProperty('--agy-star-diff-add', 'rgba(34, 197, 94, 0.12)');
      html.style.setProperty('--agy-star-diff-del', 'rgba(239, 68, 68, 0.12)');
      html.style.setProperty('--agy-star-shadow', 'rgba(98, 72, 168, 0.08)');
    }
  }

  function tagSidebarActionOverlays(scopeEl) {
    const sb = scopeEl?.closest?.('[data-agy-star-sidebar]') || document.querySelector('[data-agy-star-sidebar]');
    if (!sb) return;
    const targetScope = scopeEl && sb.contains(scopeEl) ? scopeEl : sb;
    for (const el of targetScope.querySelectorAll('div, span')) {
      if (el.hasAttribute('data-agy-star-sb-actions')) continue;
      if (el.closest(PROTECT_SEL)) continue;
      const cs = getComputedStyle(el);
      if (cs.position !== 'absolute') continue;
      if (!el.querySelector('button')) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= 68 || r.width < 36 || r.width > 190 || r.height < 16 || r.height > 54) continue;
      if (el.parentElement?.closest('[data-agy-star-sb-actions]')) continue;
      saved.push([el, 'data-agy-star-sb-actions', null]);
      el.setAttribute('data-agy-star-sb-actions', '1');
    }
  }

  function onSidebarPointerOver(e) {
    if (!active || !getActiveWallpaper()) return;
    const sb = e.target?.closest?.('[data-agy-star-sidebar]');
    if (!sb) return;
    const row = e.target.closest('li, a, [role="listitem"], [role="option"], [role="button"]') || sb;
    tagSidebarActionOverlays(row);
    // Catch React async hover-mounted action strips on the next animation frame
    requestAnimationFrame(() => tagSidebarActionOverlays(row));
  }

  function scan() {
    if (!active || !root) return;
    const wp = getActiveWallpaper();
    if (!wp) return;

    for (let i = saved.length - 1; i >= 0; i--) {
      if (!saved[i][0].isConnected) {
        restoreEntry(saved[i]);
        seen.delete(saved[i][0]);
        saved.splice(i, 1);
      }
    }

    const isDark = detectAppDark();
    if (lastThemeDark !== isDark) {
      lastThemeDark = isDark;
      applyPalette(isDark, wp.tone);
    }

    // 0. Tag ONLY the true left main sidebar (left <= 24px, width >= 150px, tall > 55% height)
    for (const sb of root.querySelectorAll('.bg-sidebar, aside, nav, [role="navigation"]')) {
      if (sb.closest(PROTECT_SEL) || sb.hasAttribute('data-agy-star-sidebar')) continue;
      const r = sb.getBoundingClientRect();
      if (r.left <= 24 && r.width >= 150 && r.width <= 420 && r.height > innerHeight * 0.55) {
        if (!sb.parentElement?.closest('[data-agy-star-sidebar]')) {
          mark(sb, 'data-agy-star-sidebar');
        }
      }
    }
    tagSidebarActionOverlays();

    // 0b. Clear any opaque wrapper shells immediately around .surface-composer so input box is truly translucent!
    for (const comp of root.querySelectorAll('.surface-composer')) {
      for (let p = comp.parentElement, d = 0; p && p !== root && d < 3; p = p.parentElement, d++) {
        if (p.matches('.agy-sheet') || p.closest(PROTECT_SEL)) break;
        const r = p.getBoundingClientRect();
        if (r.height > 320 || r.width > innerWidth * 0.85) break;
        if (!p.hasAttribute('data-agy-star-composer-wrap')) {
          mark(p, 'data-agy-star-composer-wrap');
        }
      }
    }

    // 1. Strip white/dark linear-gradient fade overlays
    for (const fade of root.querySelectorAll('.pointer-events-none')) {
      if (seen.has(fade) || fade.closest(PROTECT_SEL)) continue;
      const r = fade.getBoundingClientRect();
      if (r.height > 10 && r.height <= 120 && r.width > 180) {
        const bgImg = getComputedStyle(fade).backgroundImage || '';
        if (bgImg.includes('gradient')) {
          mark(fade, 'data-agy-star-fade');
          seen.add(fade);
        }
      }
    }

    // 2. Clean up .agy-sheet host borders/rings AND narrow vertical dot-indicator rail (<nav>/<aside>/<div> NOT in main sidebar!)
    for (const sheet of root.querySelectorAll('.agy-sheet')) {
      for (let p = sheet.parentElement, depth = 0; p && p !== root && depth < 3; p = p.parentElement, depth++) {
        if (!seen.has(p) && !p.closest(PROTECT_SEL) && !p.matches('[data-agy-star-sidebar]')) {
          mark(p, 'data-agy-star-sheet-host');
          seen.add(p);
        }
      }
    }
    for (const el of root.querySelectorAll('div, aside, nav, [role="navigation"], ul, ol')) {
      if (seen.has(el) || el.closest(PROTECT_SEL) || el.matches('[data-agy-star-sidebar]') || el.closest('[data-agy-star-sidebar], .surface-composer')) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 6 && r.width <= 96 && r.height >= 80 && r.left >= 120 && r.left <= innerWidth * 0.45) {
        mark(el, 'data-agy-star-clear');
        seen.add(el);
      }
    }

    // 3. Detect right auxiliary / diff / artifact pane reliably & make it a ~70% transparent frosted pane!
    // Find any panel starting on the right half (or right of chat column) containing diff/code/artifact content
    const rightAnchors = [];
    for (const el of root.querySelectorAll('div, section, main, article')) {
      if (el.closest(PROTECT_SEL) || el.closest('.bg-sidebar, aside, nav, [role="navigation"]')) continue;
      if (el.querySelector('.surface-composer, [aria-label="Agent response"], [aria-label="智能体回复"]')) continue;
      if (el.closest('[aria-label="Agent response"], [aria-label="智能体回复"], .surface-composer')) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') continue;
      const z = Number(cs.zIndex);
      if (Number.isFinite(z) && z >= 10) continue;
      const r = el.getBoundingClientRect();
      if (r.left > innerWidth * 0.30 && r.width > 240 && r.height > innerHeight * 0.40) {
        if (isNeutralSurface(cs.backgroundColor)) {
          rightAnchors.push({ el, area: r.width * r.height });
        }
      }
    }
    if (rightAnchors.length > 0) {
      rightAnchors.sort((a, b) => b.area - a.area);
      const topRight = rightAnchors[0].el;
      if (!topRight.hasAttribute('data-agy-star-rightpane')) {
        mark(topRight, 'data-agy-star-rightpane');
      }
      // Convert solid green/red diff lines inside right pane to crisp translucent highlights
      for (const node of topRight.querySelectorAll('div, tr, td, pre, span')) {
        if (seen.has(node) || node.closest(PROTECT_SEL) || node.matches('button, [role="button"]')) continue;
        const cbg = getComputedStyle(node).backgroundColor;
        const diffKind = classifyDiffColor(cbg);
        if (diffKind === 'add') {
          mark(node, 'data-agy-diff-add');
          seen.add(node);
        } else if (diffKind === 'del') {
          mark(node, 'data-agy-diff-del');
          seen.add(node);
        }
      }
    }

    // 4. Make large layout wrapper containers transparent (NEVER touch fixed overlays / lightboxes!)
    const wrappers = root.querySelectorAll('div, main, section');
    for (const el of wrappers) {
      if (seen.has(el) || el.closest(PROTECT_SEL)) continue;
      if (el.hasAttribute('data-agy-star-rightpane') || el.closest('[data-agy-star-rightpane]')) continue;
      if (el.matches('.bg-sidebar, aside, nav, [role="navigation"], header, .titlebar, .surface-composer, .surface-composer-card, .agy-sheet, [data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame, button, [role="button"]')) continue;
      if (el.closest('.surface-composer, .bg-sidebar, aside, nav, [role="navigation"], [data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame')) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') continue;
      const z = Number(cs.zIndex);
      if (Number.isFinite(z) && z >= 10) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 220 || r.height < innerHeight * 0.35) continue;
      if (isNeutralSurface(cs.backgroundColor)) {
        mark(el, 'data-agy-star-clear');
        seen.add(el);
      }
    }

    // 5. DSH-style per-line / per-paragraph AI text bubbles (v11: resilient to Antigravity v2.36+ DOM renames & React re-renders!)
    const USER_MSG_SEL = '[data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame, [data-testid="user-input-step"], [aria-label="User message"], [aria-label="用户消息"]';
    const AI_LINE_EXCLUDE_SEL = `${PROTECT_SEL}, ${USER_MSG_SEL}, [data-agy-star-sidebar], [data-agy-star-rightpane], .bg-sidebar, aside, nav, [role="navigation"], header, .titlebar, [role="tablist"], .surface-composer, form, [contenteditable="true"], [data-agy-slogan-host], pre, table, button, [role="button"], .files-changed-header, [data-testid="cleared-step-notice"], [data-testid="cascade-system-message-toolbar"]`;

    const tagAiLinesIn = (container) => {
      let tagged = 0;
      const lines = container.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote');
      for (const ln of lines) {
        if (ln.closest(AI_LINE_EXCLUDE_SEL)) continue;
        // Prevent nested box-in-box on <li> containing nested sub-lists (<ul>/<ol>):
        // let child <p> & child <li> get their own crisp individual bubbles instead of double-wrapping!
        if (ln.tagName === 'LI' && ln.querySelector('ul, ol')) continue;
        // Avoid double-wrapping <p> inside leaf <li> or <blockquote>
        if (ln.tagName === 'P') {
          const parentLi = ln.parentElement?.closest('li');
          if (parentLi && !parentLi.querySelector('ul, ol')) continue;
          if (ln.parentElement?.closest('blockquote')) continue;
        }
        // Skip empty / tiny decorative labels
        const txt = (ln.textContent || '').trim();
        if (!txt) continue;
        const cs = getComputedStyle(ln);
        if (cs.position === 'fixed') continue;
        const r = ln.getBoundingClientRect();
        if (r.width < 18 || r.height < 10) continue;
        // Do NOT cache in `seen` WeakSet: React streaming re-renders may strip custom attributes, so always re-ensure!
        if (!ln.hasAttribute('data-agy-star-line')) {
          mark(ln, 'data-agy-star-line');
        }
        tagged += 1;
      }
      return tagged;
    };

    let matchedLines = 0;
    // Tier 1: Explicit response containers (EN + ZH + flexible v2.36+ aria/testid variants)
    const respContainers = root.querySelectorAll(
      '[aria-label="Agent response"], [aria-label="智能体回复"], [aria-label*="Agent" i], [aria-label*="Assistant" i], [aria-label*="回复"], [data-testid="agent-response"], [data-testid*="agent-response" i], [data-testid*="assistant-message" i]'
    );
    for (const rc of respContainers) {
      if (rc.closest(PROTECT_SEL) || rc.closest(USER_MSG_SEL)) continue;
      const proseBlocks = rc.querySelectorAll('.prose, [class*="prose"], .markdown-body, [class*="markdown" i]');
      if (proseBlocks.length > 0) {
        for (const pb of proseBlocks) {
          if (pb.closest(AI_LINE_EXCLUDE_SEL)) continue;
          matchedLines += tagAiLinesIn(pb);
        }
      } else {
        matchedLines += tagAiLinesIn(rc);
      }
    }

    // Tier 2: Direct Markdown / Prose containers inside main chat area (when aria-label was changed/removed)
    if (matchedLines === 0) {
      const mdBlocks = root.querySelectorAll('.prose, [class*="prose"], .markdown-body, [class*="markdown" i], [data-testid*="markdown" i]');
      for (const md of mdBlocks) {
        if (md.closest(AI_LINE_EXCLUDE_SEL)) continue;
        matchedLines += tagAiLinesIn(md);
      }
    }

    // Tier 3: Structural fallback inside chat sheet/main column (immune to future CSS class hashing!)
    if (matchedLines === 0) {
      const chatHost = root.querySelector('.agy-sheet') || root.querySelector('main') || root;
      if (chatHost && !chatHost.closest(PROTECT_SEL)) {
        // Only activate fallback when actual conversation messages exist (keeps empty welcome screen clean)
        const hasConvo = Boolean(
          chatHost.querySelector(USER_MSG_SEL) ||
          chatHost.querySelectorAll('p, li').length >= 3
        );
        if (hasConvo) {
          tagAiLinesIn(chatHost);
        }
      }
    }

    // 6. Auto Night-Ink / Day-Ink selective neutral-text & white-card conversion (v14.4)
    //    - Scans BOTH #root AND document.body portals (model selector, Context Monitor popover, dialogs, menus!)
    //    - Converts opaque white floating approval/popover cards into harmonious dark-purple glass cards
    //    - Flips ONLY neutral dark/gray text & shimmer status bars to crisp starlight white (NEVER white-on-white!)
    //    - Preserves chromatic colors (+108 green, -18 red, primary colored buttons, syntax highlights)
    const autoInkMode = document.documentElement.getAttribute('data-agy-star-auto-ink');
    syncShadowPlugins(autoInkMode);
    if (autoInkMode === 'to-light' || autoInkMode === 'to-dark') {
      const scanScopes = [root];
      if (document.body) {
        for (const child of document.body.children) {
          if (child === root) continue;
          if (child.hasAttribute('data-agy-star-ui')) continue;
          const tag = child.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'CANVAS') continue;
          if (child.id && child.id.startsWith('agy-star-')) continue;
          scanScopes.push(child);
        }
      }

      if (autoInkMode === 'to-light') {
        // Step 6a: Clear small opaque white topbar corner buttons (e.g. top-right pane toggle square!)
        // AND convert bright neutral white approval/tool/popover cards (including body portals!) into dark-purple glass!
        for (const scope of scanScopes) {
          const candidates = [scope, ...scope.querySelectorAll('div, section, form, button, aside, nav, [role="dialog"], [role="menu"], [role="listbox"]')];
          for (const box of candidates) {
            if (box === root) continue;
            if (box.closest('[data-agy-star-ui], .xterm, .integrated-terminal, .monaco-editor, .cm-editor')) continue;
            const bcs = getComputedStyle(box);
            const bgc = parseRgba(bcs.backgroundColor);
            if (!bgc || bgc.a < 0.65) continue;
            const spread = Math.max(bgc.r, bgc.g, bgc.b) - Math.min(bgc.r, bgc.g, bgc.b);
            const lum = bgc.r * 0.299 + bgc.g * 0.587 + bgc.b * 0.114;
            if (spread <= 28 && lum >= 195) {
              const r = box.getBoundingClientRect();
              if (r.width === 0 || r.height === 0) continue;
              if (scope === root && r.top <= 56 && r.height <= 64 && r.width <= 260) {
                mark(box, 'data-agy-star-clear');
              } else if (box.parentElement?.closest('[data-agy-star-darkcard]') && r.width >= 48 && r.height >= 20) {
                mark(box, 'data-agy-star-darkcard-sub');
              } else if (r.width >= 140 && r.height >= 40) {
                mark(box, 'data-agy-star-darkcard');
              }
            }
          }
        }
      }

      const findOpaqueBgLum = (node) => {
        let cur = node;
        for (let d = 0; cur && cur !== document.body && d < 14; d++, cur = cur.parentElement) {
          const bg = parseRgba(getComputedStyle(cur).backgroundColor);
          if (bg && bg.a >= 0.72) {
            return bg.r * 0.299 + bg.g * 0.587 + bg.b * 0.114;
          }
        }
        return null;
      };

      for (const scope of scanScopes) {
        const inkNodes = scope.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote, span, a, label, button, div, time, strong, em, svg');
        for (const el of inkNodes) {
          if (el.hasAttribute('data-agy-star-ink')) continue;
          if (el.shadowRoot || el.id === 'acm-cdp-composer-host' || el.id === 'acm-cdp-topbar-host') continue;
          if (el.closest('[data-agy-star-ui], #acm-cdp-composer-host, #acm-cdp-topbar-host, .xterm, .integrated-terminal, .monaco-editor, .cm-editor')) continue;
          const cs = getComputedStyle(el);
          // Skip colored primary submit buttons (e.g., blue Send/Submit/Open Panel button)
          const bgc = parseRgba(cs.backgroundColor);
          if (bgc && bgc.a >= 0.55) {
            const bgSpread = Math.max(bgc.r, bgc.g, bgc.b) - Math.min(bgc.r, bgc.g, bgc.b);
            if (bgSpread > 40) continue;
          }

          // Handle gradient shimmer status text (e.g. live focus progress line using background-clip: text!)
          const isClippedText = cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text';
          if (autoInkMode === 'to-light' && isClippedText) {
            saved.push([el, 'data-agy-star-ink', null]);
            el.setAttribute('data-agy-star-ink', 'shimmer');
            continue;
          }

          const cc = parseRgba(cs.color);
          if (!cc) continue;
          const spread = Math.max(cc.r, cc.g, cc.b) - Math.min(cc.r, cc.g, cc.b);
          if (spread > 38) continue; // Preserve chromatic text (+108 green, -18 red, blue links, etc.)
          const lum = cc.r * 0.299 + cc.g * 0.587 + cc.b * 0.114;

          if (autoInkMode === 'to-light' && lum < 165) {
            // Hard guard: NEVER turn text white if it still sits on an un-darkened bright white card!
            const effBgLum = findOpaqueBgLum(el);
            if (effBgLum !== null && effBgLum > 180) continue;
            const kind = lum < 92 ? 'primary' : 'muted';
            saved.push([el, 'data-agy-star-ink', null]);
            el.setAttribute('data-agy-star-ink', kind);
          } else if (autoInkMode === 'to-dark' && lum > 120) {
            const effBgLum = findOpaqueBgLum(el);
            if (effBgLum !== null && effBgLum < 80) continue;
            const kind = lum > 205 ? 'primary' : 'muted';
            saved.push([el, 'data-agy-star-ink', null]);
            el.setAttribute('data-agy-star-ink', kind);
          }
        }
      }
    }
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scan();
      applySlogan();
    }, 160);
  }

  function applyWallpaperVisual() {
    if (!root) return;
    ensureStyle();
    const wp = getActiveWallpaper();

    if (!wp) {
      document.documentElement.classList.remove('agy-star-on');
      document.documentElement.removeAttribute('data-agy-star-mode');
      document.documentElement.removeAttribute('data-agy-star-auto-ink');
      syncShadowPlugins(null);
      if (layer) {
        layer.style.display = 'none';
        delete layer.dataset.wallpaperId;
        delete layer.dataset.tone;
      }
      restoreAllTracked();
      lastThemeDark = null;
      renderSwitcherUI();
      return;
    }

    if (!layer || !layer.isConnected) {
      layer = document.createElement('div');
      layer.id = 'agy-star-wallpaper-v4';
      layer.setAttribute('aria-hidden', 'true');
      layer.setAttribute('data-agy-star-ui', '1');
      Object.assign(layer.style, {
        position: 'fixed',
        inset: '0',
        width: '100vw',
        height: '100vh',
        zIndex: '0',
        pointerEvents: 'none',
        overflow: 'hidden',
        transition: 'opacity 0.25s ease'
      });
      wallpaperImage = document.createElement('img');
      wallpaperImage.alt = '';
      wallpaperImage.draggable = false;
      wallpaperImage.decoding = 'async';
      Object.assign(wallpaperImage.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%', maxWidth: 'none',
        objectFit: 'cover', pointerEvents: 'none'
      });
      layer.appendChild(wallpaperImage);
      document.body.prepend(layer);
    }

    const isDark = detectAppDark();
    lastThemeDark = isDark;
    document.documentElement.classList.add('agy-star-on');
    document.documentElement.setAttribute('data-agy-star-mode', prefs.outputMode);
    applyPalette(isDark, wp.tone);

    layer.style.display = 'block';
    layer.style.opacity = String((prefs.opacity / 100).toFixed(2));
    layer.dataset.nativeMotion = String(wp.nativeMotion);
    layer.dataset.wallpaperId = wp.id;
    layer.dataset.tone = wp.tone || 'light';
    const position = `${(wp.x ?? 1) * 100}% ${(wp.y ?? 0.5) * 100}%`;
    wallpaperImage.style.objectPosition = position;
    wallpaperImage.style.transformOrigin = position;
    wallpaperImage.style.transform = `scale(${wp.zoom ?? 1})`;
    if (wallpaperImage.getAttribute('src') !== wp.dataUri) wallpaperImage.src = wp.dataUri;

    scan();
    renderSwitcherUI();
  }

  function cycleWallpaper() {
    const order = [...WALLPAPERS.map((w) => w.id), 'off'];
    const curId = prefs.wallpaperId === 'auto' ? (getActiveWallpaper()?.id || order[0]) : prefs.wallpaperId;
    const idx = order.indexOf(curId);
    prefs.wallpaperId = order[(idx + 1) % order.length];
    savePrefs(prefs);
    applyWallpaperVisual();
  }

  function renderSwitcherUI() {
    if (!uiWrap) return;
    const wp = getActiveWallpaper();
    const curId = wp ? wp.id : 'off';
    const labelBtn = uiWrap.querySelector('[data-role="cycle"]');
    if (labelBtn) {
      const labelSpan = labelBtn.querySelector('.agy-sp-pill-label') || labelBtn;
      labelSpan.textContent = wp ? `✦ ${wp.short}` : t('✦ 原版', '✦ Original');
      labelBtn.title = wp
        ? `${wp.label} · ${t('点击切换下一张壁纸（快捷键 Ctrl/Cmd+Shift+B）', 'Click for next wallpaper (Ctrl/Cmd+Shift+B)')}`
        : t('点击切换下一张壁纸（快捷键 Ctrl/Cmd+Shift+B）', 'Next wallpaper (Ctrl/Cmd+Shift+B)');
    }
    for (const btn of uiWrap.querySelectorAll('[data-wp]')) {
      btn.classList.toggle('active', btn.getAttribute('data-wp') === curId);
    }
    for (const btn of uiWrap.querySelectorAll('[data-mode]')) {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === prefs.outputMode);
    }
    const opVal = uiWrap.querySelector('[data-role="op-val"]');
    const opSlider = uiWrap.querySelector('[data-role="op-slider"]');
    if (opVal) opVal.textContent = `${prefs.opacity}%`;
    if (opSlider && Number(opSlider.value) !== prefs.opacity) opSlider.value = String(prefs.opacity);

    const glVal = uiWrap.querySelector('[data-role="gl-val"]');
    const glSlider = uiWrap.querySelector('[data-role="gl-slider"]');
    if (glVal) glVal.textContent = `${prefs.glassScale}%`;
    if (glSlider && Number(glSlider.value) !== prefs.glassScale) glSlider.value = String(prefs.glassScale);
    for (const btn of uiWrap.querySelectorAll('[data-slogan]')) {
      const mode = btn.getAttribute('data-slogan');
      const isActive =
        (mode === 'auto' && prefs.sloganMode === 'auto' && previewTierIdx < 0) ||
        (mode === 'photo' && prefs.sloganMode === 'photo') ||
        (mode === 'preview' && previewTierIdx >= 0);
      btn.classList.toggle('active', isActive);
    }
    const prevBtn = uiWrap.querySelector('[data-slogan="preview"]');
    if (prevBtn) {
      prevBtn.textContent = previewTierIdx >= 0 ? `${t('预览', 'Preview')}: ${QUOTA_SLOGANS[previewTierIdx].label}` : t('预览8境', 'Preview 8');
    }
  }

  function getReactFiberNode(el) {
    if (!el || typeof el !== 'object') return null;
    for (const k of Object.keys(el)) {
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) return el[k];
    }
    return null;
  }

  function parseQuotaDetail(q) {
    if (!q || typeof q !== 'object') return null;
    const resetTs = q.resetTime
      ? (typeof q.resetTime === 'string' ? Date.parse(q.resetTime) : Number(q.resetTime?.seconds || 0) * 1000)
      : NaN;
    const waitMs = Number.isFinite(resetTs) ? Math.max(0, resetTs - Date.now()) : 0;
    const unlimited = Boolean(q.isUnlimited || q.unlimited) ||
      (typeof q.remainingFraction === 'number' && q.remainingFraction > 1.01);
    if (unlimited) return { pct: 100, unlimited: true, waitMs: 0 };
    if (typeof q.remainingFraction === 'number' && Number.isFinite(q.remainingFraction)) {
      return { pct: Math.max(0, Math.min(100, Math.round(q.remainingFraction * 100))), unlimited: false, waitMs };
    }
    if (waitMs > 5000) return { pct: 0, unlimited: false, waitMs };
    return { pct: 100, unlimited: false, waitMs: 0 };
  }

  function detectServiceOverload() {
    try {
      for (const el of document.querySelectorAll('[role="alert"], [data-testid*="error"], [data-testid*="banner"], [data-testid*="toast"]')) {
        if (el.closest('[data-agy-star-ui]')) continue;
        const txt = (el.textContent || '').trim();
        if (txt && txt.length < 320 && OVERLOAD_RE.test(txt)) return true;
      }
    } catch (_) {}
    return false;
  }

  function readLiveModelQuota() {
    try {
      const trigger = document.querySelector('[data-testid="model-selector-trigger"]');
      const activeRawName = (trigger?.textContent || '').replace(/\b(Low|Medium|High|Extra High|Extra|Max|Minimal)\b/gi, '').trim().toLowerCase();
      const entries = [];
      const visitedFibers = new Set();
      const visitedObjs = new Set();

      const inspectArray = (arr) => {
        if (!Array.isArray(arr) || arr.length === 0 || arr.length > 60 || visitedObjs.has(arr)) return;
        visitedObjs.add(arr);
        for (const item of arr) {
          if (!item || typeof item !== 'object') continue;
          const q = item.quotaInfo || item.quota || item.modelConfig?.quotaInfo;
          if (q && typeof q === 'object' && ('remainingFraction' in q || 'resetTime' in q || 'isUnlimited' in q || 'unlimited' in q)) {
            const det = parseQuotaDetail(q);
            if (det !== null) {
              const label = String(item.label || item.displayName || item.name || item.modelOrAlias?.model || '').trim();
              entries.push({ label, ...det });
            }
          }
        }
      };

      const inspectObj = (obj, depth) => {
        if (!obj || typeof obj !== 'object' || depth > 2 || visitedObjs.has(obj)) return;
        if (Array.isArray(obj)) { inspectArray(obj); return; }
        visitedObjs.add(obj);
        if (obj.quotaInfo && typeof obj.quotaInfo === 'object') {
          const det = parseQuotaDetail(obj.quotaInfo);
          if (det !== null) entries.push({ label: String(obj.label || obj.displayName || '').trim(), ...det });
        }
        for (const k of ['modelOptions', 'clientModelConfigs', 'modelConfigs', 'configs', 'models', 'cascadeModelConfigData', 'value', 'selectedModel', 'data']) {
          if (k in obj && obj[k]) inspectObj(obj[k], depth + 1);
        }
      };

      // 1. Walk up from model selector trigger first (fastest & most direct)
      const startEl = trigger || root;
      let cur = getReactFiberNode(startEl);
      for (let step = 0; cur && step < 450; step += 1, cur = cur.return) {
        if (visitedFibers.has(cur)) break;
        visitedFibers.add(cur);
        if (cur.memoizedProps) inspectObj(cur.memoizedProps, 0);
        let st = cur.memoizedState;
        for (let hs = 0; st && hs < 24; hs += 1, st = st.next) {
          if (st.memoizedState) inspectObj(st.memoizedState, 0);
        }
        if (entries.length >= 2) break;
      }

      // 2. Fallback shallow BFS from #root fiber if trigger didn't have quota in ancestors
      if (entries.length === 0 && root) {
        const q = [];
        const rf = getReactFiberNode(root) || getReactFiberNode(root.firstElementChild);
        if (rf) q.push(rf);
        let scanned = 0;
        while (q.length > 0 && scanned < 650 && entries.length === 0) {
          const f = q.shift();
          if (!f || visitedFibers.has(f)) continue;
          visitedFibers.add(f);
          scanned += 1;
          if (f.memoizedProps) inspectObj(f.memoizedProps, 0);
          let st = f.memoizedState;
          for (let hs = 0; st && hs < 16; hs += 1, st = st.next) {
            if (st.memoizedState) inspectObj(st.memoizedState, 0);
          }
          if (f.child) q.push(f.child);
          if (f.sibling) q.push(f.sibling);
        }
      }

      if (entries.length === 0) return null;
      if (activeRawName) {
        const matched = entries.filter((e) => e.label && (e.label.toLowerCase().includes(activeRawName) || activeRawName.includes(e.label.toLowerCase())));
        if (matched.length > 0) {
          matched.sort((a, b) => a.pct - b.pct);
          return { ...matched[0], model: matched[0].label };
        }
      }
      return { ...entries[0], model: entries[0].label || t('当前模型', 'Current model') };
    } catch (_) {
      return null;
    }
  }

  function pickQuotaSlogan(q, isOverloaded) {
    if (isOverloaded) return SLOGAN_BY_KEY.overload;
    if (!q) return SLOGAN_BY_KEY.high;
    if (q.unlimited) return SLOGAN_BY_KEY.unlimited;
    if (q.pct <= 0) {
      // Distinguish 5h short window exhaustion (<= 6h wait) from Weekly exhaustion (> 6h wait)!
      return q.waitMs > 6 * 3600 * 1000 ? SLOGAN_BY_KEY.weekly0 : SLOGAN_BY_KEY.short0;
    }
    if (q.pct >= 80) return SLOGAN_BY_KEY.high;
    if (q.pct >= 50) return SLOGAN_BY_KEY.mid;
    if (q.pct >= 20) return SLOGAN_BY_KEY.cruise;
    return SLOGAN_BY_KEY.low;
  }

  function formatWaitHint(waitMs) {
    if (!waitMs || waitMs < 60000) return '';
    const hrs = Math.round(waitMs / 3600000);
    if (hrs >= 24) {
      const days = Math.floor(hrs / 24);
      const remH = hrs % 24;
      return remH > 0
        ? t(`（约 ${days} 天 ${remH} 小时后恢复）`, ` (~${days}d ${remH}h until reset)`)
        : t(`（约 ${days} 天后恢复）`, ` (~${days}d until reset)`);
    }
    if (hrs >= 1) return t(`（约 ${hrs} 小时后恢复）`, ` (~${hrs}h until reset)`);
    const mins = Math.max(1, Math.round(waitMs / 60000));
    return t(`（约 ${mins} 分钟后恢复）`, ` (~${mins}m until reset)`);
  }

  function applySlogan() {
    if (!root) return;
    let targetText;
    let tooltipText;
    if (previewTierIdx >= 0) {
      const tier = QUOTA_SLOGANS[previewTierIdx];
      targetText = tier.text;
      tooltipText = t(`观象预览（${tier.label}）· 点击恢复随额自动或切拍照标语`, `Preview (${tier.label}) · click to switch slogan`);
    } else if (prefs.sloganMode === 'photo') {
      targetText = SLOGAN_PHOTO;
      tooltipText = t('拍照大片模式 · 点击切回随额自动标语', 'Photo slogan · click to return to quota mode');
    } else {
      const overloaded = detectServiceOverload();
      const q = readLiveModelQuota();
      const tier = pickQuotaSlogan(q, overloaded);
      targetText = tier.text;
      if (overloaded) {
        tooltipText = t('检测到服务端过载/维护提示（您的额度未损）· 点击切拍照标语', 'Service overloaded/maintenance detected · click for photo slogan');
      } else if (q?.unlimited) {
        tooltipText = t(`${q.model} 无限星河算力 · 点击切拍照标语`, `${q.model}: unlimited quota · click for photo slogan`);
      } else if (q) {
        tooltipText = t(`${q.model} 剩余额度：${q.pct}%${q.pct <= 0 ? formatWaitHint(q.waitMs) : ''} · 点击切拍照标语`, `${q.model}: ${q.pct}% quota left${q.pct <= 0 ? formatWaitHint(q.waitMs) : ''} · click for photo slogan`);
      } else {
        tooltipText = t('随额自动模式 · 点击切拍照标语', 'Quota mode · click for photo slogan');
      }
    }

    for (const el of root.querySelectorAll('[data-agy-slogan-host="1"], h1, h2, h3, p, div, span')) {
      if (el.closest('[data-agy-star-ui]')) continue;
      const isTagged = el.getAttribute('data-agy-slogan-host') === '1';
      if (!isTagged && el.children.length > 0) continue;
      const t = (el.textContent || '').trim();
      if (isTagged || ALL_SLOGAN_TEXTS.has(t) || UPSTREAM_GREETING_RE.test(t)) {
        if (!isTagged) {
          el.setAttribute('data-agy-slogan-host', '1');
          el.setAttribute('data-agy-hans-ui', '1');
        }
        if (t !== targetText) el.textContent = targetText;
        el.title = tooltipText;
        if (!el.hasAttribute('data-agy-slogan-bound')) {
          el.setAttribute('data-agy-slogan-bound', '1');
          el.style.cursor = 'pointer';
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            previewTierIdx = -1;
            prefs.sloganMode = prefs.sloganMode === 'photo' ? 'auto' : 'photo';
            savePrefs(prefs);
            applySlogan();
            renderSwitcherUI();
          });
        }
      }
    }
    if (document.documentElement.classList.contains('agy-star-showcase')) {
      try { window.__agyTagShowcaseSuggestions?.(); } catch (_) {}
    }
  }

  function buildSwitcherUI() {
    if (uiWrap && uiWrap.isConnected) return;
    uiWrap = document.createElement('div');
    uiWrap.id = 'agy-star-switcher-wrap';
    uiWrap.setAttribute('data-agy-star-ui', '1');
    uiWrap.setAttribute('data-agy-hans-ui', '1');

    uiWrap.innerHTML = `
      <div id="agy-star-switcher-panel">
        <div class="agy-sp-title">${t('✦ 星语壁纸 & 磨砂调节', '✦ Wallpaper & glass')}</div>
        <div class="agy-sp-grid" data-role="wp-grid"></div>
        <div class="agy-sp-row">
          <div class="agy-sp-row-head"><span>${t('界面衬底模式', 'Surface style')}</span></div>
          <div class="agy-sp-grid">
            <button type="button" class="agy-sp-btn" data-mode="glass">${t('磨砂轻泡', 'Frosted glass')}</button>
            <button type="button" class="agy-sp-btn" data-mode="transparent">${t('全透无底', 'Transparent')}</button>
          </div>
        </div>
        <div class="agy-sp-row">
          <div class="agy-sp-row-head"><span>${t('玻璃浓度倍率', 'Glass intensity')}</span><span data-role="gl-val">${prefs.glassScale}%</span></div>
          <input type="range" class="agy-sp-slider" data-role="gl-slider" min="40" max="200" step="5" value="${prefs.glassScale}" />
        </div>
        <div class="agy-sp-row">
          <div class="agy-sp-row-head"><span>${t('壁纸透明度', 'Wallpaper opacity')}</span><span data-role="op-val">${prefs.opacity}%</span></div>
          <input type="range" class="agy-sp-slider" data-role="op-slider" min="15" max="100" step="1" value="${prefs.opacity}" />
        </div>
        <div class="agy-sp-row" data-feature="motion">
          <div class="agy-sp-row-head"><span>${t('动态星尘壁纸', 'Animated starfield')}</span><span data-role="sb-badge" style="display:none;font-size:10px;color:#ffdca0;">${t('✦ 重开恢复日常档', '✦ Resets on restart')}</span></div>
          <div class="agy-sp-grid" style="grid-template-columns:1fr 1fr 1fr 1fr;">
            <button type="button" class="agy-sp-btn" data-motion="soft">${t('柔和', 'Soft')}</button>
            <button type="button" class="agy-sp-btn" data-motion="vivid">${t('璀璨', 'Vivid')}</button>
            <button type="button" class="agy-sp-btn" data-motion="starburst" title="${t('录屏展示专用：持续流星雨 + 大彗星 + 7星齐飞，重启自动恢复日常档', 'Showcase mode: continuous meteors, grand comets & 7-star waves (resets to Vivid on restart)')}">${t('星爆', 'Burst')}</button>
            <button type="button" class="agy-sp-btn" data-motion="off">${t('关闭', 'Off')}</button>
          </div>
          <div class="agy-sp-sb-tools" data-role="starburst-tools">
            <button type="button" class="agy-sp-btn" data-sb-act="comet" title="${t('立即在屏幕左下方召唤大彗星坠落绽放（可连点齐飞）', 'Launch a grand comet now')}">${t('☄️ 大彗星', '☄️ Comet')}</button>
            <button type="button" class="agy-sp-btn" data-sb-act="seven" title="${t('立即召唤 7 星齐飞编队', 'Launch a 7-star meteor wave')}">${t('✨ 7星雨', '✨ 7-Star')}</button>
            <button type="button" class="agy-sp-btn" data-sb-act="whiteout" title="${t('开关观赏/录屏模式：自动收起侧边栏并开启超频星爆（按 Esc 也可随时退出）', 'Toggle Showcase mode (press Esc to exit)')}">${t('🎬 观赏:关', '🎬 Show:Off')}</button>
            <div class="agy-sp-sb-sub" data-role="showcase-sub">
              <button type="button" class="agy-sp-btn" data-sb-flash="full" title="${t('大彗星撞击时触发 100% 全屏纯白圣光（420ms），适合后期卡白屏转场', 'Full whiteout flash on comet impact (420ms)')}">${t('⚪ 全白转场', '⚪ Whiteout')}</button>
              <button type="button" class="agy-sp-btn" data-sb-flash="soft" title="${t('大彗星撞击时触发短促柔和圣辉，不盖死画面直出漫天散星', 'Soft radiance flash on comet impact')}">${t('✨ 柔光圣辉', '✨ Soft Glow')}</button>
            </div>
          </div>
        </div>
        <div class="agy-sp-row" data-feature="pet">
          <div class="agy-sp-row-head"><span>${t('Q 版星猫娘挂件', 'Starlight pet')}</span></div>
          <div class="agy-sp-grid">
            <button type="button" class="agy-sp-btn" data-pet="show">${t('显示猫娘', 'Show pet')}</button>
            <button type="button" class="agy-sp-btn" data-pet="hide">${t('暂时隐藏', 'Hide pet')}</button>
          </div>
        </div>
        <div class="agy-sp-row">
          <div class="agy-sp-row-head"><span>${t('首页标语（实时随额度变化）', 'Home slogan')}</span></div>
          <div class="agy-sp-grid" style="grid-template-columns:1fr 1fr 1fr;">
            <button type="button" class="agy-sp-btn" data-slogan="auto">${t('随额自动', 'Quota-aware')}</button>
            <button type="button" class="agy-sp-btn" data-slogan="photo">${t('星穹无界', 'Photo slogan')}</button>
            <button type="button" class="agy-sp-btn" data-slogan="preview">${t('预览8境', 'Preview 8')}</button>
          </div>
        </div>
        <div class="agy-sp-hint">${t('⌘⇧B 切壁纸 · ⌘⇧M 开关猫娘 · 右键猫娘换款', 'Ctrl/Cmd+Shift+B cycles wallpapers')}</div>
      </div>
      <div id="agy-star-switcher-pill">
        <button type="button" data-role="cycle"><span class="agy-sp-pill-label">${t('✦ 壁纸', '✦ Wallpaper')}</span></button>
        <button type="button" data-role="toggle" title="${t('展开壁纸与玻璃调节', 'Open wallpaper settings')}">▾</button>
      </div>
    `;

    const wpGrid = uiWrap.querySelector('[data-role="wp-grid"]');
    if (wpGrid) {
      WALLPAPERS.forEach((w, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'agy-sp-btn';
        btn.setAttribute('data-wp', w.id);
        btn.textContent = w.label;
        btn.title = w.label;
        if (WALLPAPERS.length % 2 === 1 && idx === WALLPAPERS.length - 1) {
          btn.style.gridColumn = '1 / -1';
        }
        wpGrid.appendChild(btn);
      });
      const offBtn = document.createElement('button');
      offBtn.type = 'button';
      offBtn.className = 'agy-sp-btn';
      offBtn.setAttribute('data-wp', 'off');
      offBtn.style.gridColumn = '1 / -1';
      offBtn.textContent = t('关闭壁纸', 'Turn off wallpaper');
      wpGrid.appendChild(offBtn);
    }

    if (!includeMotion) uiWrap.querySelector('[data-feature="motion"]')?.remove();
    if (!includePet) uiWrap.querySelector('[data-feature="pet"]')?.remove();

    uiWrap.querySelector('[data-role="cycle"]').addEventListener('click', (e) => {
      e.stopPropagation();
      cycleWallpaper();
    });
    uiWrap.querySelector('[data-role="toggle"]').addEventListener('click', (e) => {
      e.stopPropagation();
      panelOpen = !panelOpen;
      uiWrap.classList.toggle('open', panelOpen);
    });
    for (const btn of uiWrap.querySelectorAll('[data-wp]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        prefs.wallpaperId = btn.getAttribute('data-wp');
        savePrefs(prefs);
        applyWallpaperVisual();
      });
    }
    for (const btn of uiWrap.querySelectorAll('[data-mode]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        prefs.outputMode = btn.getAttribute('data-mode');
        savePrefs(prefs);
        applyWallpaperVisual();
      });
    }
    uiWrap.querySelector('[data-role="op-slider"]').addEventListener('input', (e) => {
      prefs.opacity = Number(e.target.value);
      savePrefs(prefs);
      applyWallpaperVisual();
    });
    uiWrap.querySelector('[data-role="gl-slider"]').addEventListener('input', (e) => {
      prefs.glassScale = Number(e.target.value);
      savePrefs(prefs);
      applyPalette(detectAppDark(), getActiveWallpaper()?.tone);
      renderSwitcherUI();
    });
    const syncPetButtons = (visible) => {
      for (const btn of uiWrap.querySelectorAll('[data-pet]')) {
        btn.classList.toggle('active', (btn.getAttribute('data-pet') === 'show') === Boolean(visible));
      }
    };
    for (const btn of uiWrap.querySelectorAll('[data-pet]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.getAttribute('data-pet');
        window.dispatchEvent(new CustomEvent('agy-star-pet-command', { detail: { action: act } }));
        syncPetButtons(act === 'show');
      });
    }
    for (const btn of uiWrap.querySelectorAll('[data-slogan]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mode = btn.getAttribute('data-slogan');
        if (mode === 'preview') {
          previewTierIdx = (previewTierIdx + 1) % QUOTA_SLOGANS.length;
        } else {
          previewTierIdx = -1;
          prefs.sloganMode = mode === 'photo' ? 'photo' : 'auto';
          savePrefs(prefs);
        }
        applySlogan();
        renderSwitcherUI();
      });
    }
    window.addEventListener('agy-star-pet-state', (e) => {
      syncPetButtons(e?.detail?.visible);
    });
    window.dispatchEvent(new CustomEvent('agy-star-pet-command', { detail: { action: 'query' } }));
    let currentMotionMode = 'soft';
    let currentShowcaseMode = 'off'; // 'off' | 'full' | 'soft'
    let preferredShowcaseFlash = 'full'; // Remembers last chosen flash style when toggling showcase on!
    let showcaseDOMActive = false;
    let showcaseCollapsedSidebar = false;
    const sbToolsEl = uiWrap.querySelector('[data-role="starburst-tools"]');
    const sbSubEl = uiWrap.querySelector('[data-role="showcase-sub"]');
    const sbBadgeEl = uiWrap.querySelector('[data-role="sb-badge"]');
    const sbWhiteoutBtn = uiWrap.querySelector('[data-sb-act="whiteout"]');

    const isSidebarExpanded = () => {
      if (!root) return false;
      for (const sb of root.querySelectorAll('[data-agy-star-sidebar], .bg-sidebar, aside, nav, [role="navigation"]')) {
        if (sb.closest('[data-agy-star-ui]')) continue;
        const r = sb.getBoundingClientRect();
        if (r.left <= 24 && r.width >= 150 && r.width <= 420 && r.height > innerHeight * 0.55) {
          return true;
        }
      }
      return false;
    };

    const findSidebarToggleBtn = () => {
      const explicit = document.querySelector(
        'button[aria-label*="sidebar" i], button[aria-label*="侧边栏"], button[title*="sidebar" i], button[title*="侧边栏"], button[data-testid*="sidebar" i]'
      );
      if (explicit && !explicit.closest('[data-agy-star-ui]')) return explicit;
      let best = null;
      let bestLeft = Infinity;
      for (const btn of document.querySelectorAll('button')) {
        if (btn.closest('[data-agy-star-ui]')) continue;
        const r = btn.getBoundingClientRect();
        if (r.top >= 0 && r.top <= 48 && r.left >= 58 && r.left <= 160 && r.width >= 16 && r.width <= 44 && r.height >= 16 && r.height <= 40) {
          if (r.left < bestLeft) {
            bestLeft = r.left;
            best = btn;
          }
        }
      }
      return best;
    };

    const tagShowcaseSuggestions = () => {
      if (!root) return;
      const sloganEl = root.querySelector('[data-agy-slogan-host="1"]');
      const compEl = root.querySelector('.surface-composer')
        || root.querySelector('[contenteditable="true"], textarea')?.closest('form, div');
      if (!sloganEl || !compEl) return;
      const sr = sloganEl.getBoundingClientRect();
      const cr = compEl.getBoundingClientRect();
      if (sr.height <= 0 || cr.height <= 0 || cr.top <= sr.bottom + 20) return;

      for (const el of root.querySelectorAll('button, [role="button"], a, li, div[class*="cursor-pointer"]')) {
        if (el.closest('[data-agy-star-ui], [data-agy-star-sidebar], .surface-composer, [data-agy-slogan-host]')) continue;
        if (el.querySelector('.surface-composer, textarea, [contenteditable="true"], [data-agy-slogan-host]')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 90 || r.height < 16 || r.height > 72) continue;
        if (r.top >= sr.bottom - 6 && r.bottom <= cr.top + 8 && r.left >= cr.left - 80 && r.right <= cr.right + 80) {
          const txt = (el.textContent || '').trim();
          if (txt.length >= 6) {
            el.setAttribute('data-agy-showcase-suggest', '1');
          }
        }
      }
    };
    window.__agyTagShowcaseSuggestions = tagShowcaseSuggestions;

    const setShowcaseDOM = (nextMode) => {
      const normalized = ['off', 'full', 'soft'].includes(nextMode)
        ? nextMode
        : (nextMode ? 'full' : 'off');
      currentShowcaseMode = normalized;
      const nextActive = normalized !== 'off';
      if (nextActive === showcaseDOMActive) return;
      showcaseDOMActive = nextActive;
      if (nextActive) {
        tagShowcaseSuggestions();
        if (isSidebarExpanded()) {
          const toggleBtn = findSidebarToggleBtn();
          if (toggleBtn) {
            toggleBtn.click();
            showcaseCollapsedSidebar = true;
          }
        }
        document.documentElement.classList.add('agy-star-showcase');
        // Re-tag once after sidebar collapse layout settles
        setTimeout(tagShowcaseSuggestions, 180);
      } else {
        document.documentElement.classList.remove('agy-star-showcase');
        if (showcaseCollapsedSidebar) {
          showcaseCollapsedSidebar = false;
          if (!isSidebarExpanded()) {
            const toggleBtn = findSidebarToggleBtn();
            if (toggleBtn) toggleBtn.click();
          }
        }
      }
    };
    const syncMotionButtons = (mode, showcaseArg) => {
      currentMotionMode = mode || 'soft';
      const isSb = currentMotionMode === 'starburst';
      if (typeof showcaseArg === 'string') {
        setShowcaseDOM(isSb ? showcaseArg : 'off');
      } else if (typeof showcaseArg === 'boolean') {
        setShowcaseDOM(isSb && showcaseArg ? (currentShowcaseMode === 'soft' ? 'soft' : 'full') : 'off');
      } else if (!isSb && showcaseDOMActive) {
        setShowcaseDOM('off');
        window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'set-showcase', mode: 'off' } }));
      }
      for (const btn of uiWrap.querySelectorAll('[data-motion]')) {
        btn.classList.toggle('active', btn.getAttribute('data-motion') === currentMotionMode);
      }
      if (sbToolsEl) sbToolsEl.classList.toggle('visible', isSb);
      const isShowcaseOn = isSb && currentShowcaseMode !== 'off';
      if (isShowcaseOn) preferredShowcaseFlash = currentShowcaseMode;
      if (sbSubEl) sbSubEl.classList.toggle('visible', isShowcaseOn);
      for (const fbtn of uiWrap.querySelectorAll('[data-sb-flash]')) {
        fbtn.classList.toggle('active', isShowcaseOn && fbtn.getAttribute('data-sb-flash') === currentShowcaseMode);
      }
      if (sbBadgeEl) {
        sbBadgeEl.style.display = isSb ? 'inline' : 'none';
        sbBadgeEl.textContent = isShowcaseOn ? t('✦ 观赏中 · 按 Esc 退出', '✦ Showcase · Esc to exit') : t('✦ 重开恢复日常档', '✦ Resets on restart');
      }
      if (sbWhiteoutBtn) {
        sbWhiteoutBtn.classList.toggle('active', isShowcaseOn);
        sbWhiteoutBtn.textContent = isShowcaseOn ? t('🎬 观赏:开', '🎬 Show:On') : t('🎬 观赏:关', '🎬 Show:Off');
      }
    };
    for (const btn of uiWrap.querySelectorAll('[data-motion]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mode = btn.getAttribute('data-motion');
        if (mode !== 'starburst' && showcaseDOMActive) {
          setShowcaseDOM('off');
          window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'set-showcase', mode: 'off' } }));
        }
        window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'set-mode', mode } }));
        syncMotionButtons(mode, mode === 'starburst' ? currentShowcaseMode : 'off');
      });
    }
    for (const btn of uiWrap.querySelectorAll('[data-sb-act]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.getAttribute('data-sb-act');
        if (act === 'comet') {
          window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'trigger-comet' } }));
        } else if (act === 'seven') {
          window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'trigger-seven' } }));
        } else if (act === 'whiteout') {
          const nextMode = currentShowcaseMode === 'off' ? preferredShowcaseFlash : 'off';
          setShowcaseDOM(nextMode);
          syncMotionButtons(currentMotionMode, nextMode);
          window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'set-showcase', mode: nextMode } }));
        }
      });
    }
    for (const fbtn of uiWrap.querySelectorAll('[data-sb-flash]')) {
      fbtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextFlash = fbtn.getAttribute('data-sb-flash') === 'soft' ? 'soft' : 'full';
        preferredShowcaseFlash = nextFlash;
        setShowcaseDOM(nextFlash);
        syncMotionButtons(currentMotionMode, nextFlash);
        window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'set-showcase', mode: nextFlash } }));
      });
    }
    window.addEventListener('agy-star-motion-state', (e) => {
      const nextShowcase = typeof e?.detail?.showcaseMode === 'string'
        ? e.detail.showcaseMode
        : Boolean(e?.detail?.recordWhiteout);
      syncMotionButtons(e?.detail?.mode || 'soft', nextShowcase);
    });
    window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'query' } }));
    document.addEventListener('click', (e) => {
      if (panelOpen && uiWrap && !uiWrap.contains(e.target)) {
        panelOpen = false;
        uiWrap.classList.remove('open');
      }
    });

    document.body.appendChild(uiWrap);
    renderSwitcherUI();
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && document.documentElement.classList.contains('agy-star-showcase')) {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent('agy-star-motion-command', { detail: { action: 'set-showcase', mode: 'off' } }));
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      cycleWallpaper();
    }
  }

  function destroy() {
    active = false;
    clearTimeout(scanTimer);
    clearInterval(quotaPollTimer);
    observer?.disconnect();
    window.removeEventListener('keydown', onKeydown);
    document.removeEventListener('pointerover', onSidebarPointerOver, true);
    layer?.remove();
    styleEl?.remove();
    uiWrap?.remove();
    document.documentElement.classList.remove('agy-star-on');
    document.documentElement.classList.remove('agy-star-showcase');
    document.documentElement.removeAttribute('data-agy-star-mode');
    document.documentElement.removeAttribute('data-agy-star-mismatch');
    document.documentElement.removeAttribute('data-agy-star-auto-ink');
    syncShadowPlugins(null);
    restoreAllTracked();
    delete window[STATE_KEY];
  }

  function boot() {
    root = document.querySelector('#root') || document.querySelector('#app');
    if (!root) {
      setTimeout(boot, 350);
      return;
    }
    ensureStyle();
    buildSwitcherUI();
    applyWallpaperVisual();

    observer = new MutationObserver((mutations) => {
      if (!active || !getActiveWallpaper()) return;
      for (const m of mutations) {
        const t = m.target;
        if (t?.nodeType === 1 && (t.closest?.('[data-agy-star-ui]') || (t.id && t.id.startsWith('agy-star-')))) continue;
        scheduleScan();
        break;
      }
    });
    observer.observe(document.body || root, { childList: true, subtree: true });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
    window.addEventListener('keydown', onKeydown);
    document.addEventListener('pointerover', onSidebarPointerOver, true);
    setTimeout(applySlogan, 600);
    quotaPollTimer = setInterval(applySlogan, 8000);
  }

  window[STATE_KEY] = { installed: true, doc: document, destroy, cycle: cycleWallpaper };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(/*__AGY_STAR_WALLPAPERS__*/);
