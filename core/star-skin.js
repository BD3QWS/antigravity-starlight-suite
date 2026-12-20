/* Antigravity Star Skin v4 (DSH line-by-line AI bubbles, exact opacities: input 14% / AI 17% / user 23% / right pane 30%) */
(function (WALLPAPERS, config) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!Array.isArray(WALLPAPERS) || WALLPAPERS.length === 0) return;
  if (location.protocol === 'plugin:') return;

  const { withZh = true, includeMotion = true, includePet = true, includeComposer = true, taskUiCss = '' } = config || {};
  const t = (zh, en) => withZh ? zh : en;

  const STATE_KEY = '__agyStarSkinRuntimeV15_15';
  const PREF_KEY = 'agyStarSkinPrefsV4';
  const SPLASH_SESSION_KEY = 'agyStarSplashPlayedV1';
  for (const oldKey of ['__agyStarSkinRuntimeV1', '__agyStarSkinRuntimeV2', '__agyStarSkinRuntimeV3', '__agyStarSkinRuntimeV4', '__agyStarSkinRuntimeV5', '__agyStarSkinRuntimeV6', '__agyStarSkinRuntimeV7', '__agyStarSkinRuntimeV8', '__agyStarSkinRuntimeV9', '__agyStarSkinRuntimeV10', '__agyStarSkinRuntimeV11', '__agyStarSkinRuntimeV12', '__agyStarSkinRuntimeV13', '__agyStarSkinRuntimeV14', '__agyStarSkinRuntimeV14_1', '__agyStarSkinRuntimeV14_2', '__agyStarSkinRuntimeV14_3', '__agyStarSkinRuntimeV14_4', '__agyStarSkinRuntimeV14_5', '__agyStarSkinRuntimeV14_6', '__agyStarSkinRuntimeV14_7', '__agyStarSkinRuntimeV14_8', '__agyStarSkinRuntimeV14_9', '__agyStarSkinRuntimeV15_0', '__agyStarSkinRuntimeV15_1', '__agyStarSkinRuntimeV15_2', '__agyStarSkinRuntimeV15_3', '__agyStarSkinRuntimeV15_4', '__agyStarSkinRuntimeV15_5', '__agyStarSkinRuntimeV15_6', '__agyStarSkinRuntimeV15_7', '__agyStarSkinRuntimeV15_8', '__agyStarSkinRuntimeV15_9', '__agyStarSkinRuntimeV15_10', '__agyStarSkinRuntimeV15_11', '__agyStarSkinRuntimeV15_12', '__agyStarSkinRuntimeV15_13', '__agyStarSkinRuntimeV15_14']) {
    try { window[oldKey]?.destroy?.(); } catch (_) {}
  }
  if (window[STATE_KEY]?.installed && window[STATE_KEY]?.doc === document) return;
  try { window[STATE_KEY]?.destroy?.(); } catch (_) {}

  const DEFAULT_PREFS = {
    wallpaperId: 'auto',    // First-run only: adapts to current app tone; once user picks any wallpaper, strictly remembers last selection!
    outputMode: 'glass',    // 'glass' (DSH per-line/paragraph bubbles) | 'transparent' (full glassless)
    opacity: 90,            // wallpaper opacity 15..100
    glassScale: 100,        // multiplier 40..200
    sloganMode: 'auto',     // 'auto' (live quota) | 'photo'
    splashEnabled: true,    // 'Antigravity, GO!!!' cold-boot splash screen
    splashSound: true       // Web Audio synthesized launch sound effects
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
        sloganMode: best.sloganMode === 'photo' ? 'photo' : 'auto',
        splashEnabled: best.splashEnabled !== false,
        splashSound: best.splashSound !== false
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
  let splashActiveCleanup = null;
  let browserResizeObserver = null;
  let browserObservedEls = new Set();
  let lastBrowserCutoutKey = '';
  let browserCutoutRaf = 0;
  let browserClickTimer = 0;

  const PROTECT_SEL = '.xterm,.integrated-terminal,[role="dialog"],[role="menu"],[role="listbox"],[data-agy-star-ui],[data-testid="model-selector-panel"],.ces-ag-section,.ces-root,.ces-set,#agy-star-splash,#agy-star-splash *';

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

  let cinemaTempWallpaperId = null;
  let cinemaFadeEl = null;

  function getBaseWallpaper() {
    if (prefs.wallpaperId === 'off') return null;
    if (!prefs.wallpaperId || prefs.wallpaperId === 'auto') {
      const preferDark = detectAppDark();
      return WALLPAPERS.find((w) => w.id === (preferDark ? 'a-dark' : 'a-light')) || WALLPAPERS[0];
    }
    return WALLPAPERS.find((w) => w.id === prefs.wallpaperId) || WALLPAPERS[0];
  }

  function getActiveWallpaper() {
    if (cinemaTempWallpaperId) {
      return WALLPAPERS.find((w) => w.id === cinemaTempWallpaperId) || WALLPAPERS[0];
    }
    return getBaseWallpaper();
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
      html.agy-star-on[data-agy-star-browser-open],
      html.agy-star-on[data-agy-star-browser-open] body {
        background: transparent !important;
        background-color: transparent !important;
      }
      html.agy-star-on #agy-star-wallpaper-v4 {
        background: var(--agy-star-base);
      }
      html.agy-star-on [data-agy-star-browser-hole] {
        background-color: transparent !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      html.agy-star-on #root, html.agy-star-on #app {
        position: relative !important;
        z-index: 0 !important;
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

      /* Tab lists keep light glass; main top bar stays 100% transparent so wallpaper artwork reaches the top edge unobstructed */
      html.agy-star-on [role="tablist"] {
        background-color: var(--agy-star-header-bg) !important;
        backdrop-filter: blur(16px) saturate(125%) !important;
        -webkit-backdrop-filter: blur(16px) saturate(125%) !important;
        border-color: var(--agy-star-border) !important;
      }
      html.agy-star-on :is(header, .titlebar, [data-agy-star-topbar]) {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        box-shadow: none !important;
        border-color: transparent !important;
        color: var(--agy-star-header-ink);
        --foreground: var(--agy-star-header-ink);
        --muted-foreground: var(--agy-star-header-muted);
        --secondary-foreground: var(--agy-star-header-ink);
      }
      html.agy-star-on :is([data-agy-star-topbar], header, .titlebar) *:not([role="menu"], [role="listbox"], [role="dialog"], [role="tooltip"], [role="menu"] *, [role="listbox"] *, [role="dialog"] *, [role="tooltip"] *, [class*="bg-primary"], [class*="bg-blue"]),
      html.agy-star-on :is([data-agy-star-topbar], header, .titlebar) *::before,
      html.agy-star-on :is([data-agy-star-topbar], header, .titlebar) *::after,
      html.agy-star-on :is([data-testid="breadcrumb-segment"], [data-testid="breadcrumb-segment"] *) {
        background-color: transparent !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        box-shadow: none !important;
        border-color: transparent !important;
      }
      html.agy-star-on :is(header, .titlebar, [data-agy-star-topbar]) :is(button, a, [role="button"]):not([class*="bg-primary"]):not([class*="bg-blue"]) {
        color: var(--agy-star-header-ink) !important;
        text-shadow: var(--agy-star-header-shadow);
      }
      html.agy-star-on :is(header, .titlebar, [data-agy-star-topbar]) :is(button, a, [role="button"]):not([class*="bg-primary"]):not([class*="bg-blue"]) svg {
        filter: var(--agy-star-header-icon-shadow);
      }
      html.agy-star-on :is(header, .titlebar, [data-agy-star-topbar]) :is(button, a, [role="button"]):not([class*="bg-primary"]):not([class*="bg-blue"]):hover {
        background-color: var(--agy-star-hover-bg) !important;
        border-radius: 6px;
      }
      html.agy-star-on :is(header, .titlebar, [data-agy-star-topbar]) button:is([aria-label*="Close" i], [aria-label*="关闭"]):hover {
        background-color: rgba(232, 17, 35, 0.85) !important;
        color: #ffffff !important;
        border-radius: 0;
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
        background-color: var(--agy-star-composer-bg) !important;
        background-image: none !important;
        backdrop-filter: blur(3px) saturate(112%) !important;
        -webkit-backdrop-filter: blur(3px) saturate(112%) !important;
        border: 1px solid var(--agy-star-composer-border) !important;
        border-radius: 20px !important;
        box-shadow: 0 3px 14px var(--agy-star-shadow) !important;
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
      html.agy-star-on[data-agy-star-mode="transparent"] :is(header, .titlebar, [role="tablist"], [data-agy-star-topbar]),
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

      /* Keep home screen above the composer clean so composer dioramas & wallpapers never clash with prompt suggestions */
      html.agy-star-on [data-agy-showcase-suggest="1"],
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
      /* Antigravity, GO!!! Cold-Boot Splash Screen (v0.2.2) */
      #agy-star-splash {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        background: #ffffff;
        overflow: hidden;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        pointer-events: auto;
        transform: translate3d(0, 0, 0);
        opacity: 1;
        will-change: transform, opacity;
      }
      #agy-star-splash.exiting {
        pointer-events: none;
      }
      .agy-sp-spl-canvas {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        pointer-events: none;
      }
      .agy-sp-spl-skip {
        position: fixed;
        top: 18px;
        right: 22px;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(29, 29, 31, 0.045);
        border: 1px solid rgba(29, 29, 31, 0.075);
        font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', sans-serif;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.04em;
        color: rgba(29, 29, 31, 0.44);
        pointer-events: none;
        transition: opacity 0.2s ease;
      }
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
    const prevAutoInk = html.getAttribute('data-agy-star-auto-ink') || '';
    const nextAutoInk = lightOnDark ? 'to-light' : (darkOnLight ? 'to-dark' : '');
    if (nextAutoInk) {
      html.setAttribute('data-agy-star-auto-ink', nextAutoInk);
    } else {
      html.removeAttribute('data-agy-star-auto-ink');
      syncShadowPlugins(null);
    }
    if (prevAutoInk !== nextAutoInk) {
      // Clear any previously tagged ink overrides whenever auto-ink mode transitions (include body portals!)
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
      html.style.setProperty('--agy-star-header-ink', '#f5f1ff');
      html.style.setProperty('--agy-star-header-muted', 'rgba(236, 229, 255, 0.88)');
      html.style.setProperty('--agy-star-header-shadow', '0 1px 2px rgba(8, 5, 20, 0.72)');
      html.style.setProperty('--agy-star-header-icon-shadow', 'drop-shadow(0 1px 2px rgba(8, 5, 20, 0.72))');
      html.style.setProperty('--agy-star-hover-bg', 'rgba(186, 160, 255, 0.15)');
      html.style.setProperty('--agy-star-selected-bg', 'rgba(154, 122, 242, 0.26)');
      html.style.setProperty('--agy-star-accent', '#c2a6ff');
      html.style.setProperty('--agy-star-border', 'rgba(182, 156, 248, 0.18)');
      html.style.setProperty('--agy-star-popover-bg', 'rgba(20, 16, 36, 0.94)');
      html.style.setProperty('--agy-star-composer-bg', `rgba(18, 14, 34, ${sc(lightOnDark ? 0.16 : 0.08)})`);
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
      html.style.setProperty('--agy-star-header-ink', '#1f1936');
      html.style.setProperty('--agy-star-header-muted', 'rgba(45, 34, 74, 0.88)');
      html.style.setProperty('--agy-star-header-shadow', '0 1px 2px rgba(255, 255, 255, 0.75)');
      html.style.setProperty('--agy-star-header-icon-shadow', 'drop-shadow(0 1px 2px rgba(255, 255, 255, 0.75))');
      html.style.setProperty('--agy-star-hover-bg', 'rgba(148, 118, 230, 0.12)');
      html.style.setProperty('--agy-star-selected-bg', 'rgba(148, 114, 236, 0.18)');
      html.style.setProperty('--agy-star-accent', '#8e6ce2');
      html.style.setProperty('--agy-star-border', 'rgba(150, 124, 218, 0.14)');
      html.style.setProperty('--agy-star-popover-bg', 'rgba(255, 253, 255, 0.92)');
      html.style.setProperty('--agy-star-composer-bg', `rgba(255, 253, 255, ${sc(0.04)})`);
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

    // 0a. Tag the actual Electron top bar / titlebar container & clear ALL opaque neutral corner control boxes
    for (const el of root.querySelectorAll('header, .titlebar, [role="tablist"], div, nav')) {
      if (el.closest(PROTECT_SEL) || el.matches('[data-agy-star-sidebar], [data-agy-star-topbar]') || el.closest('[data-agy-star-sidebar], [data-agy-star-topbar]')) continue;
      if (el.querySelector('.surface-composer, [aria-label="Agent response"], [aria-label="智能体回复"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < -2 || r.top > 6 || r.height < 28 || r.height > 60 || r.width < Math.min(360, innerWidth * 0.45)) continue;
      if (!el.querySelector('button, [role="button"], [data-testid="breadcrumb-segment"]')) continue;
      const cs = getComputedStyle(el);
      const isTopStrip = r.right >= innerWidth - 180 || cs.webkitAppRegion === 'drag' || el.matches('header, .titlebar, [role="tablist"]') || Boolean(el.querySelector('[data-testid="breadcrumb-segment"]'));
      if (isTopStrip) {
        mark(el, 'data-agy-star-topbar');
        seen.add(el);
      }
    }
    const cornerScopes = [root];
    if (document.body) {
      for (const child of document.body.children) {
        if (child === root || child.hasAttribute('data-agy-star-ui')) continue;
        if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE' || child.tagName === 'LINK' || child.tagName === 'CANVAS') continue;
        if (child.id && child.id.startsWith('agy-star-')) continue;
        cornerScopes.push(child);
      }
    }
    let hasTopRightBar = false;
    for (const tb of root.querySelectorAll('[data-agy-star-topbar]')) {
      if (tb.getBoundingClientRect().right >= innerWidth - 24) {
        hasTopRightBar = true;
        break;
      }
    }
    if (!hasTopRightBar) {
      for (const scope of cornerScopes) {
        const ctrlNodes = scope === root
          ? scope.querySelectorAll('div, section, nav, header')
          : [scope, ...scope.querySelectorAll('div, section, nav, header')];
        for (const el of ctrlNodes) {
          if (el === root || el.closest(`${PROTECT_SEL}, [data-agy-star-sidebar], [data-agy-star-topbar]`)) continue;
          const r = el.getBoundingClientRect();
          if (r.top < -2 || r.top > 6 || r.height < 28 || r.height > 60 || r.width < 72 || r.width > 220 || r.right < innerWidth - 24) continue;
          if (!el.querySelector('button, [role="button"]')) continue;
          mark(el, 'data-agy-star-topbar');
          seen.add(el);
          break;
        }
      }
    }
    for (const scope of cornerScopes) {
      const cornerNodes = scope === root
        ? scope.querySelectorAll('div, section, button, aside, nav, span')
        : [scope, ...scope.querySelectorAll('div, section, button, aside, nav, span')];
      for (const el of cornerNodes) {
        if (el === root || seen.has(el)) continue;
        if (el.closest(`${PROTECT_SEL}, [role="tooltip"], [data-agy-star-sidebar], [data-agy-star-topbar], .surface-composer`)) continue;
        const r = el.getBoundingClientRect();
        if (r.top < -2 || r.top > 56 || r.height < 16 || r.height > 64 || r.width < 16 || r.width > 320) continue;
        const bgc = parseRgba(getComputedStyle(el).backgroundColor);
        if (!bgc || bgc.a < 0.55) continue;
        const spread = Math.max(bgc.r, bgc.g, bgc.b) - Math.min(bgc.r, bgc.g, bgc.b);
        if (spread <= 28) {
          mark(el, 'data-agy-star-clear');
          seen.add(el);
        }
      }
    }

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

    // 2.5. Detect built-in browser viewports (native Electron WebContentsView behind renderer)
    //      and punch a transparent cutout through html/body + #agy-star-wallpaper-v4.
    const browserInfo = syncBrowserCutout();

    // 3. Detect right auxiliary / diff / artifact pane reliably & make it a ~70% transparent frosted pane!
    // Find any panel starting on the right half (or right of chat column) containing diff/code/artifact content
    const rightAnchors = [];
    for (const el of root.querySelectorAll('div, section, main, article')) {
      if (el.closest(PROTECT_SEL) || el.closest('.bg-sidebar, aside, nav, [role="navigation"]')) continue;
      if (el.querySelector('.surface-composer, [aria-label="Agent response"], [aria-label="智能体回复"]')) continue;
      if (el.closest('[aria-label="Agent response"], [aria-label="智能体回复"], .surface-composer')) continue;
      if (el.matches('[data-agy-star-browser-hole], [data-agy-star-browser-pane]') || el.closest('[data-agy-star-browser-hole], [data-agy-star-browser-pane]') || el.querySelector('[data-agy-star-browser-hole], [data-agy-star-browser-pane]')) continue;
      if (browserInfo.panes.some((p) => p === el || el.contains(p) || p.contains(el))) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') continue;
      if (cs.backgroundImage && cs.backgroundImage.includes('url(')) continue;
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
      if (el.matches('.bg-sidebar, aside, nav, [role="navigation"], header, .titlebar, [data-agy-star-topbar], .surface-composer, .surface-composer-card, .agy-sheet, [data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame, button, [role="button"]')) continue;
      if (el.closest('[data-agy-star-topbar], .surface-composer, .bg-sidebar, aside, nav, [role="navigation"], [data-testid="user-message-bubble"], .agy-user-bubble, .agy-user-bubble-frame')) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') continue;
      if (cs.backgroundImage && cs.backgroundImage.includes('url(')) continue;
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
    const AI_LINE_EXCLUDE_SEL = `${PROTECT_SEL}, ${USER_MSG_SEL}, [data-agy-star-sidebar], [data-agy-star-topbar], [data-agy-star-rightpane], .bg-sidebar, aside, nav, [role="navigation"], header, .titlebar, [role="tablist"], .surface-composer, form, [contenteditable="true"], [data-agy-slogan-host], pre, table, button, [role="button"], .files-changed-header, [data-testid="cleared-step-notice"], [data-testid="cascade-system-message-toolbar"]`;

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

      const pointCache = new Map();
      for (const scope of scanScopes) {
        const inkNodes = scope.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote, span, a, label, button, div, time, strong, em, svg, input, textarea, [contenteditable="true"]');
        for (const el of inkNodes) {
          syncElementAutoInk(el, autoInkMode, pointCache);
        }
      }
    }
  }

  function hasDirectText(el) {
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim().length > 0) return true;
    }
    return false;
  }

  function findOpaqueBgLum(node, pointCache) {
    let accR = 0, accG = 0, accB = 0, accA = 0;
    let cur = node;
    for (let d = 0; cur && cur !== document.body && cur !== document.documentElement && d < 64; d++, cur = cur.parentElement) {
      const bg = parseRgba(getComputedStyle(cur).backgroundColor);
      if (bg && bg.a > 0.02) {
        const w = bg.a * (1 - accA);
        accR += bg.r * w;
        accG += bg.g * w;
        accB += bg.b * w;
        accA += w;
        if (accA >= 0.62) {
          return (accR * 0.299 + accG * 0.587 + accB * 0.114) / accA;
        }
      }
    }
    if (accA < 0.62 && typeof document.elementsFromPoint === 'function') {
      const r = node.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 &&
          r.left < (window.innerWidth || 0) && r.top < (window.innerHeight || 0)) {
        const cx = Math.max(0, Math.min((window.innerWidth || 1) - 1, r.left + r.width / 2));
        const cy = Math.max(0, Math.min((window.innerHeight || 1) - 1, r.top + r.height / 2));
        let hits;
        if (pointCache) {
          const key = `${Math.round(cx / 24)},${Math.round(cy / 24)}`;
          hits = pointCache.get(key);
          if (!hits) {
            hits = document.elementsFromPoint(cx, cy);
            pointCache.set(key, hits);
          }
        } else {
          hits = document.elementsFromPoint(cx, cy);
        }
        let passedNode = false;
        for (const hit of hits) {
          if (hit === document.body || hit === document.documentElement || hit.id === 'agy-star-wallpaper-v4' || hit.hasAttribute?.('data-agy-star-ui')) break;
          if (hit === node) {
            passedNode = true;
            continue;
          }
          if (node.contains(hit)) continue;
          if (!passedNode && !hit.contains(node)) continue;
          if (hit.contains(node)) continue;
          const bg = parseRgba(getComputedStyle(hit).backgroundColor);
          if (bg && bg.a > 0.02) {
            const w = bg.a * (1 - accA);
            accR += bg.r * w;
            accG += bg.g * w;
            accB += bg.b * w;
            accA += w;
            if (accA >= 0.62) {
              return (accR * 0.299 + accG * 0.587 + accB * 0.114) / accA;
            }
          }
        }
      }
    }
    return null;
  }

  function syncElementAutoInk(el, autoInkMode, pointCache) {
    if (!el || !el.isConnected) return;
    if (autoInkMode !== 'to-light' && autoInkMode !== 'to-dark') return;
    if (el.shadowRoot || el.id === 'acm-cdp-composer-host' || el.id === 'acm-cdp-topbar-host') return;
    if (el.closest('[data-agy-star-ui], #agy-star-splash, #acm-cdp-composer-host, #acm-cdp-topbar-host, .xterm, .integrated-terminal, .monaco-editor, .cm-editor')) return;

    const isTextlessDiv = (el.tagName === 'DIV' && !el.isContentEditable && !hasDirectText(el));
    if (el.hasAttribute('data-agy-star-ink')) {
      const curKind = el.getAttribute('data-agy-star-ink');
      if (isTextlessDiv && curKind !== 'shimmer') {
        el.removeAttribute('data-agy-star-ink');
        return;
      }
      const effBgLum = findOpaqueBgLum(el, pointCache);
      if ((autoInkMode === 'to-dark' && effBgLum !== null && effBgLum < 95) ||
          (autoInkMode === 'to-light' && effBgLum !== null && effBgLum > 175)) {
        el.removeAttribute('data-agy-star-ink');
      }
      return;
    }

    const cs = getComputedStyle(el);
    // Skip colored primary submit buttons (e.g., blue Send/Submit/Open Panel button)
    const bgc = parseRgba(cs.backgroundColor);
    if (bgc && bgc.a >= 0.55) {
      const bgSpread = Math.max(bgc.r, bgc.g, bgc.b) - Math.min(bgc.r, bgc.g, bgc.b);
      if (bgSpread > 40) return;
    }

    // Handle gradient shimmer status text (e.g. live focus progress line using background-clip: text!)
    const isClippedText = cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text';
    if (autoInkMode === 'to-light' && isClippedText) {
      saved.push([el, 'data-agy-star-ink', null]);
      el.setAttribute('data-agy-star-ink', 'shimmer');
      return;
    }

    // NEVER tag non-editable layout wrapper <div>s without direct text (prevents dark ink cascading into opaque panels)
    if (isTextlessDiv) return;

    const cc = parseRgba(cs.color);
    if (!cc || cc.a < 0.15) return; // Skip intentionally transparent inputs (e.g. browser omnibox overlay)
    const spread = Math.max(cc.r, cc.g, cc.b) - Math.min(cc.r, cc.g, cc.b);
    if (spread > 38) return; // Preserve chromatic text (+108 green, -18 red, blue links, etc.)
    const lum = cc.r * 0.299 + cc.g * 0.587 + cc.b * 0.114;

    if (autoInkMode === 'to-light' && lum < 165) {
      // Hard guard: NEVER turn text white if it still sits on an un-darkened bright white card!
      const effBgLum = findOpaqueBgLum(el, pointCache);
      if (effBgLum !== null && effBgLum > 175) return;
      const kind = lum < 92 ? 'primary' : 'muted';
      saved.push([el, 'data-agy-star-ink', null]);
      el.setAttribute('data-agy-star-ink', kind);
    } else if (autoInkMode === 'to-dark' && lum > 155) {
      const effBgLum = findOpaqueBgLum(el, pointCache);
      if (effBgLum !== null && effBgLum < 95) return;
      const kind = lum > 205 ? 'primary' : 'muted';
      saved.push([el, 'data-agy-star-ink', null]);
      el.setAttribute('data-agy-star-ink', kind);
    }
  }

  function onEditableFocusIn(e) {
    const el = e.target;
    if (!el || el.nodeType !== 1) return;
    if (!(el.matches('input, textarea') || el.isContentEditable)) return;
    const mode = document.documentElement.getAttribute('data-agy-star-auto-ink');
    if (mode !== 'to-light' && mode !== 'to-dark') return;
    syncElementAutoInk(el, mode);
    requestAnimationFrame(() => syncElementAutoInk(el, mode));
  }

  function onEditableFocusOut(e) {
    const el = e.target;
    if (!el || el.nodeType !== 1) return;
    if (!(el.matches('input, textarea') || el.isContentEditable)) return;
    const mode = document.documentElement.getAttribute('data-agy-star-auto-ink');
    if (mode !== 'to-light' && mode !== 'to-dark') return;
    if (el.hasAttribute('data-agy-star-ink')) {
      el.removeAttribute('data-agy-star-ink');
    }
    requestAnimationFrame(() => syncElementAutoInk(el, mode));
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scan();
      applySlogan();
    }, 160);
  }

  function isVisibleRect(r) {
    if (!r) return false;
    const w = Number.isFinite(r.width) ? r.width : (r.right - r.left);
    const h = Number.isFinite(r.height) ? r.height : (r.bottom - r.top);
    return w > 0 && h > 0 && r.right > 0 && r.bottom > 0 &&
      r.left < (window.innerWidth || 0) && r.top < (window.innerHeight || 0);
  }

  function detectBrowserHoles() {
    const searchRoot = document.body || root;
    if (!searchRoot) return { holes: [], panes: [], holeEls: [] };
    const raw = [];
    const seenBars = new Set();
    const allPanes = new Set();
    const allHoleEls = new Set();
    const excludeSel = '[data-agy-star-ui], [data-agy-star-sidebar], .surface-composer, [role="dialog"], [role="menu"], [role="listbox"]';

    const pushHoleForRect = (el, pane, bar, rect) => {
      if (!isVisibleRect(rect)) return;
      const vw = window.innerWidth || 0;
      const vh = window.innerHeight || 0;
      const clamped = {
        left: Math.max(0, Math.min(vw, rect.left)),
        top: Math.max(0, Math.min(vh, rect.top)),
        right: Math.max(0, Math.min(vw, rect.right)),
        bottom: Math.max(0, Math.min(vh, rect.bottom))
      };
      if (clamped.right - clamped.left < 160 || clamped.bottom - clamped.top < 120) return;
      const effPane = pane || el;
      if (effPane) allPanes.add(effPane);
      if (el) allHoleEls.add(el);
      raw.push({ el, pane: effPane, bar: bar || null, rect: clamped });
    };

    // Detector 0: Native Antigravity browser hole container (.browser-hole-ancestor)
    for (const anc of searchRoot.querySelectorAll('.browser-hole-ancestor')) {
      if (anc.closest(excludeSel)) continue;
      if (anc.querySelector('.browser-hole-ancestor')) continue;
      const ancRect = anc.getBoundingClientRect();
      if (!isVisibleRect(ancRect) || ancRect.width < 160 || ancRect.height < 120) continue;

      let barEl = null;
      let toolbarBottom = ancRect.top;
      for (const cand of anc.querySelectorAll('div, header, nav, form')) {
        if (cand.closest('[data-agy-star-ui], [role="menu"], [role="dialog"], [role="tooltip"]')) continue;
        const cr = cand.getBoundingClientRect();
        if (cr.top > ancRect.top + 8 || cr.height < 24 || cr.height > 64 || cr.width < ancRect.width - 32) continue;
        if (!cand.querySelector('input, [role="textbox"], button')) continue;
        if (!barEl || cr.bottom > toolbarBottom) {
          barEl = cand;
          toolbarBottom = cr.bottom;
        }
      }
      if (barEl) seenBars.add(barEl);

      let holeEl = null;
      let holeRect = null;
      let bestArea = 0;
      const minW = Math.max(160, ancRect.width - 32);
      for (const child of anc.querySelectorAll('div, section, main, webview')) {
        if (barEl && (child === barEl || child.contains(barEl) || barEl.contains(child))) continue;
        if (child.closest('[data-agy-star-ui], [role="menu"], [role="dialog"], [role="tooltip"]')) continue;
        const cr = child.getBoundingClientRect();
        if (cr.top < toolbarBottom - 4 || cr.height < 100 || cr.width < minW) continue;
        const area = cr.width * cr.height;
        if (area > bestArea + 1) {
          bestArea = area;
          const top = Math.max(cr.top, toolbarBottom);
          holeEl = child;
          holeRect = {
            left: cr.left,
            top,
            right: cr.right,
            bottom: cr.bottom,
            width: cr.right - cr.left,
            height: cr.bottom - top
          };
        }
      }
      if (!holeRect) {
        holeEl = anc;
        holeRect = {
          left: ancRect.left,
          top: toolbarBottom,
          right: ancRect.right,
          bottom: ancRect.bottom,
          width: ancRect.width,
          height: ancRect.bottom - toolbarBottom
        };
      }
      pushHoleForRect(holeEl, anc, barEl, holeRect);
    }

    // Detector 1: Explicit webview or browser viewport testid elements
    const explicitViews = searchRoot.querySelectorAll(
      'webview, [data-testid*="browser-view" i], [data-testid*="browser-viewport" i], [data-testid*="browser-content" i], [data-testid*="webview-container" i]'
    );
    for (const el of explicitViews) {
      if (el.closest(excludeSel)) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 160 && r.height >= 120) {
        pushHoleForRect(el, el.parentElement || el, null, r);
      }
    }

    const inspectToolbarBar = (bar) => {
      if (!bar || bar.closest(excludeSel)) return;
      if (bar.matches('[data-agy-star-topbar], [role="tablist"], [aria-label="File Viewer header"]') || bar.closest('[data-agy-star-topbar], [role="tablist"], [aria-label="File Viewer header"]')) return;
      for (let d = 0; d < 3 && bar.parentElement; d++) {
        const pe = bar.parentElement;
        if (pe.matches('#root, #app, body, [data-agy-star-topbar], [role="tablist"], [data-agy-star-sidebar]')) break;
        const pr = pe.getBoundingClientRect();
        if (pr.height <= 64 && pr.top >= 20 && pr.width >= 180) {
          bar = pe;
        } else {
          break;
        }
      }
      if (seenBars.has(bar)) return;
      const barRect = bar.getBoundingClientRect();
      if (barRect.top < 20 || barRect.height < 24 || barRect.height > 64 || barRect.width < 180) return;
      seenBars.add(bar);

      let pane = bar.parentElement;
      for (let d = 0; pane && d < 8; d++) {
        if (pane.matches('#root, #app, body')) { pane = null; break; }
        const pr = pane.getBoundingClientRect();
        if (pr.height >= barRect.height + 100 && pr.width >= 160) break;
        pane = pane.parentElement;
      }
      if (!pane || pane.matches('[data-agy-star-sidebar]') || pane.querySelector('.surface-composer, [aria-label="Agent response"], [aria-label="智能体回复"]')) return;
      const paneRect = pane.getBoundingClientRect();
      if (paneRect.width < 160 || paneRect.height < barRect.height + 100) return;

      // Prefer outermost largest viewport container inside pane below the toolbar
      let holeEl = null;
      let holeRect = null;
      let bestArea = 0;
      const minW = Math.max(160, barRect.width - 32);
      for (const child of pane.querySelectorAll('div, section, main, webview')) {
        if (child === bar || child.contains(bar) || bar.contains(child)) continue;
        if (child.closest('[data-agy-star-ui], [role="menu"], [role="dialog"], [role="tooltip"]')) continue;
        const cr = child.getBoundingClientRect();
        if (cr.top < barRect.bottom - 4 || cr.height < 100 || cr.width < minW) continue;
        const area = cr.width * cr.height;
        if (area > bestArea + 1) {
          bestArea = area;
          const top = Math.max(cr.top, barRect.bottom);
          holeEl = child;
          holeRect = {
            left: cr.left,
            top,
            right: cr.right,
            bottom: cr.bottom,
            width: cr.right - cr.left,
            height: cr.bottom - top
          };
        }
      }
      if (!holeRect) {
        holeEl = pane;
        holeRect = {
          left: paneRect.left,
          top: barRect.bottom,
          right: paneRect.right,
          bottom: paneRect.bottom,
          width: paneRect.right - paneRect.left,
          height: paneRect.bottom - barRect.bottom
        };
      }
      pushHoleForRect(holeEl, pane, bar, holeRect);
    };

    const urlTextRe = /(?:(?:https?|file|about|chrome):\/\/?|localhost(?::\d+)?|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?::\d+)?(?:\/|\b)|\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:\/|\b))/i;
    const urlValRe = /^(?:(?:https?|file|about|chrome|data):\/\/?|localhost(?::\d+)?|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?::\d+)?(?:[/?#]|$)|(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:[/?#]|$))/i;

    // Detector 2: Browser navigation toolbar (EN + zh-CN Back/Forward/Refresh/Reload/Stop across aria-label/title/data-tooltip-content)
    const navButtons = searchRoot.querySelectorAll(
      'button[aria-label*="Back" i], button[aria-label*="Forward" i], button[aria-label*="Refresh" i], button[aria-label*="Reload" i], button[aria-label*="Stop" i], button[aria-label*="后退"], button[aria-label*="返回"], button[aria-label*="前进"], button[aria-label*="刷新"], button[aria-label*="重新加载"], button[aria-label*="停止"], button[title*="Back" i], button[title*="Forward" i], button[title*="Refresh" i], button[title*="Reload" i], button[title*="Stop" i], button[title*="后退"], button[title*="返回"], button[title*="前进"], button[title*="刷新"], button[title*="重新加载"], button[title*="停止"], button[data-tooltip-content*="Back" i], button[data-tooltip-content*="Forward" i], button[data-tooltip-content*="Refresh" i], button[data-tooltip-content*="Reload" i], button[data-tooltip-content*="Stop" i], button[data-tooltip-content*="后退"], button[data-tooltip-content*="返回"], button[data-tooltip-content*="前进"], button[data-tooltip-content*="刷新"], button[data-tooltip-content*="重新加载"], button[data-tooltip-content*="停止"]'
    );
    const refreshRe = /refresh|reload|stop|刷新|重新加载|停止/i;
    const backFwdRe = /back|forward|后退|返回|前进/i;
    for (const btn of navButtons) {
      if (btn.closest(excludeSel)) continue;
      let cur = btn.parentElement;
      for (let d = 0; cur && d < 8; d++, cur = cur.parentElement) {
        if (cur.matches('#root, #app, body')) break;
        const cr = cur.getBoundingClientRect();
        if (cr.height > 64) break;
        if (cr.top < 20 || cr.height < 24 || cr.width < 180) continue;
        if (seenBars.has(cur)) break;
        const btns = cur.querySelectorAll('button');
        let hasRefresh = false;
        let hasBackFwd = false;
        for (const b of btns) {
          const hint = `${b.getAttribute('aria-label') || ''} ${b.getAttribute('title') || ''} ${b.getAttribute('data-tooltip-content') || ''}`;
          if (refreshRe.test(hint)) hasRefresh = true;
          if (backFwdRe.test(hint)) hasBackFwd = true;
        }
        const hasUrlInput = Boolean(cur.querySelector('input, [role="textbox"]'));
        const hasUrlText = btns.length >= 2 && urlTextRe.test(cur.textContent || '');
        if ((hasRefresh && hasBackFwd) || hasUrlInput || hasUrlText) {
          inspectToolbarBar(cur);
          break;
        }
      }
    }

    // Detector 3: URL <input> / [role="textbox"] fallback (handles bare hostnames like zh.postal.wiki/...)
    const urlHintRe = /(url|address|omnibox|search or enter|网址|地址|链接|搜索或输入)/i;
    for (const inp of searchRoot.querySelectorAll('input, [role="textbox"]')) {
      if (inp.closest(excludeSel) || inp.closest('[data-agy-star-topbar], [aria-label="File Viewer header"]')) continue;
      const ir = inp.getBoundingClientRect();
      if (ir.top < 20 || ir.top > 160 || ir.width < 60) continue;
      const hint = `${inp.getAttribute('aria-label') || ''} ${inp.getAttribute('placeholder') || ''} ${inp.getAttribute('data-testid') || ''} ${inp.getAttribute('title') || ''}`;
      const rawVal = ((typeof inp.value === 'string' ? inp.value : inp.textContent) || '').trim();
      let isUrlBar = urlHintRe.test(hint) || urlValRe.test(rawVal);
      let cur = inp.parentElement;
      for (let d = 0; cur && d < 8; d++, cur = cur.parentElement) {
        if (cur.matches('#root, #app, body')) break;
        const cr = cur.getBoundingClientRect();
        if (cr.height > 64) break;
        if (cr.top < 20 || cr.height < 24 || cr.width < 180) continue;
        const btnCount = cur.querySelectorAll('button').length;
        if (!isUrlBar && btnCount >= 3 && urlTextRe.test(cur.textContent || '')) {
          isUrlBar = true;
        }
        if (isUrlBar && btnCount >= 2) {
          inspectToolbarBar(cur);
          break;
        }
      }
    }

    // Detector 4: Structural browser toolbar fallback (works even with hover-only Radix tooltips & bare domain URLs)
    if (raw.length === 0) {
      for (const el of searchRoot.querySelectorAll('div, header, nav')) {
        if (seenBars.has(el) || el.closest(excludeSel)) continue;
        if (el.matches('[data-agy-star-topbar], [role="tablist"], [aria-label="File Viewer header"]') || el.closest('[data-agy-star-topbar], [role="tablist"], [aria-label="File Viewer header"]')) continue;
        const r = el.getBoundingClientRect();
        if (r.top < 20 || r.top > 120 || r.height < 28 || r.height > 64 || r.width < 240) continue;
        const btnCount = el.querySelectorAll('button').length;
        if (btnCount < 4) continue;
        const hasInput = Boolean(el.querySelector('input, [role="textbox"]'));
        const hasDomain = urlTextRe.test(el.textContent || '');
        if (!hasInput && !hasDomain) continue;
        let pane = el.parentElement;
        for (let d = 0; pane && d < 8; d++) {
          if (pane.matches('#root, #app, body')) { pane = null; break; }
          const pr = pane.getBoundingClientRect();
          if (pr.height >= r.height + 100 && pr.width >= 160) break;
          pane = pane.parentElement;
        }
        if (pane) {
          let hasVisibleEditor = false;
          for (const ed of pane.querySelectorAll('.monaco-editor, .cm-editor, .xterm')) {
            if (isVisibleRect(ed.getBoundingClientRect())) {
              hasVisibleEditor = true;
              break;
            }
          }
          if (hasVisibleEditor) continue;
        }
        inspectToolbarBar(el);
      }
    }

    // Deduplicate overlapping rects (critical for evenodd clip-path so two holes never cancel out!)
    const unique = [];
    for (const item of raw) {
      const r = item.rect;
      const area = Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);
      const dupIdx = unique.findIndex((u) => {
        const ix = Math.max(0, Math.min(r.right, u.rect.right) - Math.max(r.left, u.rect.left));
        const iy = Math.max(0, Math.min(r.bottom, u.rect.bottom) - Math.max(r.top, u.rect.top));
        const uArea = Math.max(0, u.rect.right - u.rect.left) * Math.max(0, u.rect.bottom - u.rect.top);
        return ix * iy >= 0.35 * Math.min(area, uArea);
      });
      if (dupIdx === -1) {
        unique.push(item);
      } else if ((item.bar && !unique[dupIdx].bar) || (Boolean(item.bar) === Boolean(unique[dupIdx].bar))) {
        unique[dupIdx] = item;
      }
    }
    return { holes: unique, panes: [...allPanes], holeEls: [...allHoleEls] };
  }

  function buildBrowserCutoutPath(rects) {
    const vw = Math.ceil(Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0));
    const vh = Math.ceil(Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0));
    if (vw <= 0 || vh <= 0 || !Array.isArray(rects) || rects.length === 0) return '';
    const pts = [`0px 0px`, `${vw}px 0px`, `${vw}px ${vh}px`, `0px ${vh}px`, `0px 0px`];
    for (const r of rects) {
      const l = Math.max(0, Math.min(vw, Math.round(r.left)));
      const t = Math.max(0, Math.min(vh, Math.round(r.top)));
      const ri = Math.max(0, Math.min(vw, Math.round(r.right)));
      const b = Math.max(0, Math.min(vh, Math.round(r.bottom)));
      if (ri - l >= 4 && b - t >= 4) {
        pts.push(`${l}px ${t}px`, `${l}px ${b}px`, `${ri}px ${b}px`, `${ri}px ${t}px`, `${l}px ${t}px`, `0px 0px`);
      }
    }
    if (pts.length <= 5) return '';
    return `polygon(evenodd, ${pts.join(', ')})`;
  }

  function onUiClickSyncBrowser(e) {
    if (!active || !getActiveWallpaper()) return;
    if (e.target?.closest?.('[data-agy-star-ui]')) return;
    scheduleBrowserCutout();
    clearTimeout(browserClickTimer);
    browserClickTimer = setTimeout(scheduleBrowserCutout, 160);
  }

  function scheduleBrowserCutout() {
    if (browserCutoutRaf) return;
    browserCutoutRaf = requestAnimationFrame(() => {
      browserCutoutRaf = 0;
      syncBrowserCutout(undefined, true);
    });
  }

  function syncBrowserCutout(resultArg, fromObserver = false) {
    const empty = { holes: [], panes: [], holeEls: [] };
    const clearCutout = () => {
      document.documentElement.removeAttribute('data-agy-star-browser-open');
      if (layer) {
        layer.style.clipPath = '';
        layer.style.webkitClipPath = '';
      }
      if (cinemaFadeEl && cinemaFadeEl.isConnected) {
        cinemaFadeEl.style.clipPath = '';
        cinemaFadeEl.style.webkitClipPath = '';
      }
      for (const el of document.querySelectorAll('[data-agy-star-browser-hole]')) {
        el.removeAttribute('data-agy-star-browser-hole');
      }
      for (const el of document.querySelectorAll('[data-agy-star-browser-pane]')) {
        el.removeAttribute('data-agy-star-browser-pane');
      }
      browserResizeObserver?.disconnect();
      browserObservedEls.clear();
      lastBrowserCutoutKey = '';
    };

    if (!active || !layer || layer.style.display === 'none' || !getActiveWallpaper()) {
      clearCutout();
      return empty;
    }

    let info;
    if (Array.isArray(resultArg)) {
      info = {
        holes: resultArg,
        panes: resultArg.map((h) => h.pane).filter(Boolean),
        holeEls: resultArg.map((h) => h.el).filter(Boolean)
      };
    } else if (resultArg && Array.isArray(resultArg.holes)) {
      info = resultArg;
    } else {
      info = detectBrowserHoles();
    }

    const { holes, panes, holeEls } = info;
    const activeHoleEls = new Set(holeEls.filter(Boolean));
    const activePanes = new Set(panes.filter(Boolean));
    for (const el of document.querySelectorAll('[data-agy-star-browser-hole]')) {
      if (!activeHoleEls.has(el)) el.removeAttribute('data-agy-star-browser-hole');
    }
    for (const el of activeHoleEls) {
      if (!el.hasAttribute('data-agy-star-browser-hole')) el.setAttribute('data-agy-star-browser-hole', '1');
    }
    for (const el of document.querySelectorAll('[data-agy-star-browser-pane]')) {
      if (!activePanes.has(el)) el.removeAttribute('data-agy-star-browser-pane');
    }
    for (const el of activePanes) {
      if (!el.hasAttribute('data-agy-star-browser-pane')) el.setAttribute('data-agy-star-browser-pane', '1');
    }

    if (holes.length === 0) {
      clearCutout();
      return empty;
    }

    document.documentElement.setAttribute('data-agy-star-browser-open', '1');
    const clipPath = buildBrowserCutoutPath(holes.map((h) => h.rect));
    if (clipPath !== lastBrowserCutoutKey || layer.style.clipPath !== clipPath) {
      lastBrowserCutoutKey = clipPath;
      layer.style.clipPath = clipPath;
      layer.style.webkitClipPath = clipPath;
      if (cinemaFadeEl && cinemaFadeEl.isConnected) {
        cinemaFadeEl.style.clipPath = clipPath;
        cinemaFadeEl.style.webkitClipPath = clipPath;
      }
    }

    // Remove frosted right-pane overlay immediately when switching a right-pane tab to Browser
    let strippedRightPane = false;
    for (const rp of document.querySelectorAll('[data-agy-star-rightpane]')) {
      if (panes.some((p) => p === rp || rp.contains(p) || p.contains(rp))) {
        rp.removeAttribute('data-agy-star-rightpane');
        strippedRightPane = true;
      }
    }
    if (strippedRightPane && fromObserver) {
      scheduleScan();
    }

    if (typeof ResizeObserver !== 'undefined') {
      if (!browserResizeObserver) {
        browserResizeObserver = new ResizeObserver(scheduleBrowserCutout);
      }
      const nextObserved = new Set();
      for (const h of holes) {
        for (const el of [h.el, h.pane, h.bar]) {
          if (el && el.isConnected) nextObserved.add(el);
        }
      }
      for (const el of panes) {
        if (el && el.isConnected) nextObserved.add(el);
      }
      for (const el of browserObservedEls) {
        if (!nextObserved.has(el)) {
          try { browserResizeObserver.unobserve(el); } catch (_) {}
        }
      }
      for (const el of nextObserved) {
        if (!browserObservedEls.has(el)) {
          try { browserResizeObserver.observe(el); } catch (_) {}
        }
      }
      browserObservedEls = nextObserved;
    }

    return info;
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
      syncBrowserCutout([]);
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
        overflow: 'hidden'
      });
      wallpaperImage = document.createElement('img');
      wallpaperImage.alt = '';
      wallpaperImage.draggable = false;
      wallpaperImage.decoding = 'async';
      Object.assign(wallpaperImage.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%', maxWidth: 'none',
        objectFit: 'cover', pointerEvents: 'none', transition: 'opacity 0.25s ease'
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
    layer.style.opacity = '1';
    layer.dataset.nativeMotion = String(wp.nativeMotion);
    layer.dataset.wallpaperId = wp.id;
    layer.dataset.tone = wp.tone || 'light';
    const position = `${(wp.x ?? 1) * 100}% ${(wp.y ?? 0.5) * 100}%`;
    wallpaperImage.style.opacity = String((prefs.opacity / 100).toFixed(2));
    wallpaperImage.style.objectPosition = position;
    wallpaperImage.style.transformOrigin = position;
    wallpaperImage.style.transform = `scale(${wp.zoom ?? 1})`;
    if (wallpaperImage.getAttribute('src') !== wp.dataUri) wallpaperImage.src = wp.dataUri;

    scan();
    scheduleBrowserCutout();
    renderSwitcherUI();
  }

  function cycleWallpaper() {
    cinemaTempWallpaperId = null;
    const order = [...WALLPAPERS.map((w) => w.id), 'off'];
    const curId = prefs.wallpaperId === 'auto' ? (getActiveWallpaper()?.id || order[0]) : prefs.wallpaperId;
    const idx = order.indexOf(curId);
    prefs.wallpaperId = order[(idx + 1) % order.length];
    savePrefs(prefs);
    applyWallpaperVisual();
  }

  function spawnWallpaperCrossfade(durationMs = 780) {
    if (!layer || !layer.isConnected || layer.style.display === 'none') return;
    if (cinemaFadeEl && cinemaFadeEl.isConnected) {
      try { cinemaFadeEl.remove(); } catch (_) {}
    }
    const ov = layer.cloneNode(true);
    ov.removeAttribute('id');
    ov.setAttribute('aria-hidden', 'true');
    ov.setAttribute('data-agy-star-ui', '1');
    ov.style.background = 'var(--agy-star-base)';
    ov.style.transition = `opacity ${Math.max(220, durationMs)}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    ov.style.opacity = '1';
    layer.insertAdjacentElement('afterend', ov);
    cinemaFadeEl = ov;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        ov.style.opacity = '0';
      });
    });
    setTimeout(() => {
      try { if (ov.isConnected) ov.remove(); } catch (_) {}
      if (cinemaFadeEl === ov) cinemaFadeEl = null;
    }, Math.max(260, durationMs) + 120);
  }

  function setCinemaTempTone(targetTone, durationMs = 780) {
    const base = getBaseWallpaper();
    if (!base) return;
    const prefix = String(base.id || '').split('-')[0];
    const mate = WALLPAPERS.find((w) => w.id === `${prefix}-${targetTone}`)
      || WALLPAPERS.find((w) => w.tone === targetTone);
    if (!mate) return;
    const curShown = getActiveWallpaper();
    if (curShown && curShown.id === mate.id) {
      cinemaTempWallpaperId = mate.id === base.id ? null : mate.id;
      return;
    }
    spawnWallpaperCrossfade(durationMs);
    cinemaTempWallpaperId = mate.id;
    applyWallpaperVisual();
  }

  function restoreCinemaTempWallpaper(durationMs = 760) {
    if (cinemaTempWallpaperId === null) return;
    const curShown = getActiveWallpaper();
    const base = getBaseWallpaper();
    cinemaTempWallpaperId = null;
    if (curShown && base && curShown.id !== base.id) {
      spawnWallpaperCrossfade(durationMs);
    }
    applyWallpaperVisual();
  }

  function toggleDayNightWallpaper() {
    const cur = getActiveWallpaper();
    if (!cur) return;
    const targetTone = cur.tone === 'dark' ? 'light' : 'dark';
    const prefix = String(cur.id || '').split('-')[0];
    const mate = WALLPAPERS.find((w) => w.id === `${prefix}-${targetTone}`)
      || WALLPAPERS.find((w) => w.tone === targetTone);
    if (!mate || mate.id === cur.id) return;
    spawnWallpaperCrossfade(760);
    prefs.wallpaperId = mate.id;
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
    const spToggleBtn = uiWrap.querySelector('[data-splash-act="toggle"]');
    if (spToggleBtn) {
      spToggleBtn.textContent = prefs.splashEnabled ? t('开屏:开', 'Splash:On') : t('开屏:关', 'Splash:Off');
      spToggleBtn.classList.toggle('active', Boolean(prefs.splashEnabled));
    }
    const spSoundBtn = uiWrap.querySelector('[data-splash-act="sound"]');
    if (spSoundBtn) {
      spSoundBtn.textContent = prefs.splashSound ? t('音效:开', 'SFX:On') : t('音效:关', 'SFX:Off');
      spSoundBtn.classList.toggle('active', Boolean(prefs.splashSound));
    }
  }

  /* ── Antigravity, GO!!! Splash Engine (v15.9) ── */
  function createSplashAudio(enabled) {
    const noop = {
      playChime() {},
      startRumble() {},
      stopRumble() {},
      playWhoosh() {},
      playBangPop() {},
      close() {}
    };
    if (!enabled) return noop;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return noop;
    let ctx = null;
    let masterGain = null;
    let noiseBuffer = null;
    let rumbleNodes = null;
    let closed = false;

    const ensureCtx = () => {
      if (closed) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.88;
        masterGain.connect(ctx.destination);
        const len = Math.floor(ctx.sampleRate * 1.5);
        noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
      return ctx;
    };

    const withRunning = (fn) => {
      try {
        const c = ensureCtx();
        if (!c || closed) return;
        if (c.state === 'running') {
          fn(c);
        } else if (c.state === 'suspended') {
          const ts = performance.now();
          c.resume().then(() => {
            if (!closed && c.state === 'running' && performance.now() - ts < 120) {
              try { fn(c); } catch (_) {}
            }
          }).catch(() => {});
        }
      } catch (_) {}
    };

    try {
      const c0 = ensureCtx();
      if (c0 && c0.state === 'suspended') {
        c0.resume().catch(() => {});
      }
    } catch (_) { return noop; }

    return {
      playChime() {
        withRunning((c) => {
          const now = c.currentTime;
          const notes = [
            { freq: 1046.50, type: 'sine', peak: 0.20, dur: 0.96 },     // C6
            { freq: 1318.51, type: 'sine', peak: 0.11, dur: 0.74 },     // E6
            { freq: 1567.98, type: 'triangle', peak: 0.13, dur: 0.90 }, // G6
            { freq: 2093.00, type: 'sine', peak: 0.11, dur: 1.06 },     // C7
            { freq: 2637.02, type: 'sine', peak: 0.045, dur: 0.62 }     // E7 shimmer
          ];
          for (let i = 0; i < notes.length; i++) {
            const n = notes[i];
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = n.type;
            osc.frequency.setValueAtTime(n.freq, now + i * 0.022);
            g.gain.setValueAtTime(0.0001, now + i * 0.022);
            g.gain.linearRampToValueAtTime(n.peak, now + i * 0.022 + 0.016);
            g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.022 + n.dur);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(now + i * 0.022);
            osc.stop(now + i * 0.022 + n.dur + 0.05);
          }
        });
      },
      startRumble() {
        withRunning((c) => {
          if (rumbleNodes) return;
          const now = c.currentTime;
          // 1) High-pressure white-noise hiss ramping up
          const nSrc = c.createBufferSource();
          nSrc.buffer = noiseBuffer;
          nSrc.loop = true;
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.setValueAtTime(1.8, now);
          bp.frequency.setValueAtTime(850, now);
          bp.frequency.exponentialRampToValueAtTime(2900, now + 0.76);
          const nGain = c.createGain();
          nGain.gain.setValueAtTime(0.001, now);
          nGain.gain.linearRampToValueAtTime(0.12, now + 0.22);
          nGain.gain.linearRampToValueAtTime(0.23, now + 0.74);
          nSrc.connect(bp);
          bp.connect(nGain);
          nGain.connect(masterGain);
          nSrc.start(now);

          // 2) Low thruster growl
          const osc = c.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(62, now);
          osc.frequency.exponentialRampToValueAtTime(145, now + 0.76);
          const lp = c.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(250, now);
          const oGain = c.createGain();
          oGain.gain.setValueAtTime(0.001, now);
          oGain.gain.linearRampToValueAtTime(0.10, now + 0.18);
          oGain.gain.linearRampToValueAtTime(0.17, now + 0.74);
          osc.connect(lp);
          lp.connect(oGain);
          oGain.connect(masterGain);
          osc.start(now);

          rumbleNodes = { nSrc, nGain, osc, oGain };
        });
      },
      stopRumble() {
        try {
          if (!rumbleNodes || !ctx) return;
          const now = ctx.currentTime;
          const { nSrc, nGain, osc, oGain } = rumbleNodes;
          rumbleNodes = null;
          nGain.gain.cancelScheduledValues(now);
          nGain.gain.setValueAtTime(Math.max(0.0001, nGain.gain.value), now);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
          oGain.gain.cancelScheduledValues(now);
          oGain.gain.setValueAtTime(Math.max(0.0001, oGain.gain.value), now);
          oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
          setTimeout(() => {
            try { nSrc.stop(); } catch (_) {}
            try { osc.stop(); } catch (_) {}
          }, 110);
        } catch (_) {}
      },
      playWhoosh() {
        withRunning((c) => {
          const now = c.currentTime;
          // Aerodynamic supersonic air-tear "Shoooow!"
          const nSrc = c.createBufferSource();
          nSrc.buffer = noiseBuffer;
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.Q.setValueAtTime(1.15, now);
          bp.frequency.setValueAtTime(3900, now);
          bp.frequency.exponentialRampToValueAtTime(150, now + 0.44);
          const nGain = c.createGain();
          nGain.gain.setValueAtTime(0.001, now);
          nGain.gain.linearRampToValueAtTime(0.45, now + 0.025);
          nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
          nSrc.connect(bp);
          bp.connect(nGain);
          nGain.connect(masterGain);
          nSrc.start(now);
          nSrc.stop(now + 0.56);

          // Sub-sonic ignition thump
          const sub = c.createOscillator();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(300, now);
          sub.frequency.exponentialRampToValueAtTime(46, now + 0.28);
          const sGain = c.createGain();
          sGain.gain.setValueAtTime(0.30, now);
          sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
          sub.connect(sGain);
          sGain.connect(masterGain);
          sub.start(now);
          sub.stop(now + 0.34);
        });
      },
      playBangPop(idx) {
        withRunning((c) => {
          const freqs = [2637.02, 3135.96, 4186.01]; // E7 / G7 / C8
          const freq = freqs[idx] || freqs[0];
          const now = c.currentTime;
          const osc = c.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.075, now + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now);
          osc.stop(now + 0.16);
        });
      },
      close() {
        if (closed) return;
        closed = true;
        try { this.stopRumble(); } catch (_) {}
        try {
          if (masterGain && ctx) {
            const now = ctx.currentTime;
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
          }
          setTimeout(() => { try { ctx?.close?.().catch(() => {}); } catch (_) {} }, 160);
        } catch (_) {}
      }
    };
  }

  const AGY_SPLASH_LOGO_URI = 'data:image/webp;base64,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';

  function playStarlightSplash(opts = {}) {
    const force = Boolean(opts.force);
    if (!force) {
      if (!prefs.splashEnabled) return;
      try {
        if (window.sessionStorage?.getItem(SPLASH_SESSION_KEY) === '1') return;
        window.sessionStorage?.setItem(SPLASH_SESSION_KEY, '1');
      } catch (_) {}
    }

    if (typeof splashActiveCleanup === 'function') {
      try { splashActiveCleanup(true); } catch (_) {}
      splashActiveCleanup = null;
    }

    const mountHost = document.body || document.documentElement;
    if (!mountHost) return;

    const audio = createSplashAudio(prefs.splashSound);

    const overlay = document.createElement('div');
    overlay.id = 'agy-star-splash';
    overlay.setAttribute('data-agy-star-ui', '1');

    const canvas = document.createElement('canvas');
    canvas.className = 'agy-sp-spl-canvas';
    overlay.appendChild(canvas);

    const skipHint = document.createElement('div');
    skipHint.className = 'agy-sp-spl-skip';
    skipHint.textContent = t('点击或按 Esc / Space 跳过', 'Click or press Esc / Space to skip');
    overlay.appendChild(skipHint);

    mountHost.appendChild(overlay);

    const ctx = canvas.getContext('2d');
    let viewW = Math.max(320, window.innerWidth || 1280);
    let viewH = Math.max(240, window.innerHeight || 800);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      viewW = Math.max(320, window.innerWidth || 1280);
      viewH = Math.max(240, window.innerHeight || 800);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const easeOutCubic = (t) => {
      const u = 1 - clamp01(t);
      return 1 - u * u * u;
    };
    const easeInOutCubic = (t) => {
      const x = clamp01(t);
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };
    const easeOutQuart = (t) => {
      const u = 1 - clamp01(t);
      return 1 - u * u * u * u;
    };
    const easeInOutQuart = (t) => {
      const x = clamp01(t);
      return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
    };
    const easeOutBack = (t) => {
      const x = clamp01(t);
      const c1 = 2.1;
      const c3 = c1 + 1.0;
      const u = x - 1.0;
      return 1.0 + c3 * u * u * u + c1 * u * u;
    };

    const logoLaunchYAt = (t) => {
      if (t <= 1.36) return -11.0;
      const u = (t - 1.36) / 0.44;
      return -11.0 + 1220.0 * Math.pow(u, 2.55) + 210.0 * u;
    };
    const findLaunchCrossTime = (targetHeight) => {
      let lo = 1.36;
      let hi = 2.00;
      for (let i = 0; i < 30; i++) {
        const mid = 0.5 * (lo + hi);
        if (logoLaunchYAt(mid) < targetHeight) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    };
    const bangTriggers = [
      findLaunchCrossTime(30.0),
      findLaunchCrossTime(180.0),
      findLaunchCrossTime(400.0)
    ];

    // 10 deterministic launch bottom sparkle motes (sampled directly from official Logo: green/yellow/red/blue)
    const LAUNCH_SPARKS = [
      { ox: -84, oy: 18, vx: -52, vy: 58, r: 2.4, color: '142,196,96' },  // Logo green
      { ox: -62, oy: 36, vx: -36, vy: 94, r: 3.1, color: '235,162,39' },  // Logo yellow
      { ox: -40, oy: 22, vx: -22, vy: 72, r: 2.1, color: '52,136,254' },  // Logo blue
      { ox: -22, oy: 48, vx: -14, vy: 110, r: 3.5, color: '248,98,56' },  // Logo red
      { ox: -6,  oy: 28, vx: -4,  vy: 86, r: 2.6, color: '142,196,96' },  // Logo green
      { ox: 10,  oy: 44, vx: 8,   vy: 102, r: 3.2, color: '52,136,254' }, // Logo blue
      { ox: 28,  oy: 16, vx: 20,  vy: 64, r: 2.0, color: '235,162,39' },  // Logo yellow
      { ox: 46,  oy: 52, vx: 32,  vy: 114, r: 3.6, color: '248,98,56' },  // Logo red
      { ox: 66,  oy: 24, vx: 42,  vy: 78, r: 2.5, color: '52,136,254' },  // Logo blue
      { ox: 82,  oy: 40, vx: 54,  vy: 46, r: 1.9, color: '248,98,56' }    // Logo red
    ];

    const drawSoftShadow = (sxPos, syPos, rx, ry, alpha) => {
      if (alpha <= 0.002 || rx <= 1 || ry <= 1) return;
      ctx.save();
      ctx.translate(sxPos, syPos);
      ctx.scale(rx, ry);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0.0, `rgba(41, 56, 97, ${alpha.toFixed(4)})`);
      grad.addColorStop(0.55, `rgba(46, 61, 107, ${(alpha * 0.42).toFixed(4)})`);
      grad.addColorStop(1.0, 'rgba(51, 66, 115, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawLogoTransformed = (img, lx, ly, w, h, sx, sy, rotRad, alpha) => {
      if (!img || !img.complete || img.naturalWidth <= 0 || alpha <= 0.001) return;
      ctx.save();
      ctx.globalAlpha = clamp01(alpha);
      ctx.translate(lx, ly);
      if (Math.abs(rotRad) > 1e-6) ctx.rotate(-rotRad);
      ctx.scale(sx, sy);
      ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
      ctx.restore();
    };

    const drawGlyphAt = (text, glyphW, leftX, baselineTop, fontSize, scale, yOffCg, S, alpha, fillSpec = '29, 29, 31') => {
      if (alpha <= 0.001 || scale <= 0.01) return;
      const gcx = leftX + glyphW * 0.5;
      const gcy = baselineTop - fontSize * 0.34 - yOffCg * S;
      const a = clamp01(alpha).toFixed(4);
      ctx.save();
      ctx.translate(gcx, gcy);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      if (fillSpec && typeof fillSpec === 'object' && fillSpec.type === 'logo-grad') {
        const v = fillSpec.variant || 0;
        const x0 = v === 0 ? glyphW * 0.22 : (v === 2 ? -glyphW * 0.22 : 0);
        const x1 = v === 0 ? -glyphW * 0.18 : (v === 2 ? glyphW * 0.18 : 0);
        const s1 = v === 0 ? 0.24 : (v === 2 ? 0.38 : 0.30);
        const s2 = v === 0 ? 0.52 : (v === 2 ? 0.62 : 0.56);
        const s3 = v === 0 ? 0.80 : (v === 2 ? 0.85 : 0.82);
        const grad = ctx.createLinearGradient(x0, -fontSize * 0.44, x1, fontSize * 0.36);
        grad.addColorStop(0.00, `rgba(248, 98, 56, ${a})`);   // Logo red
        grad.addColorStop(s1,   `rgba(235, 162, 39, ${a})`);  // Logo yellow
        grad.addColorStop(s2,   `rgba(142, 196, 96, ${a})`);  // Logo green
        grad.addColorStop(s3,   `rgba(52, 136, 254, ${a})`);  // Logo blue
        grad.addColorStop(1.00, `rgba(52, 136, 254, ${a})`);  // Logo blue anchor
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = `rgba(${typeof fillSpec === 'string' ? fillSpec : '29, 29, 31'}, ${a})`;
      }
      ctx.fillText(text, 0, fontSize * 0.34);
      ctx.restore();
    };

    const drawPart2Frame = (img, t) => {
      if (!ctx) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Pure Apple-grade #FFFFFF canvas
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, viewW, viewH);

      const S = Math.min(viewW / 1720, viewH / 1112);
      const cx = viewW * 0.5;
      const aspect = (img && img.naturalWidth > 0) ? (img.naturalHeight / img.naturalWidth) : (323 / 348);
      const logoW = 278.0 * S;
      const logoH = logoW * aspect;
      const logoRestTop = viewH * 0.380;
      const shadowTop = logoRestTop + logoH * 0.56;
      const textTop = viewH * 0.622;
      const goTop = viewH * 0.772;

      // 1. Wordmark ("Antigravity", stays anchored below)
      let textAlpha = 0.0;
      let textOffsetYCg = 0.0;
      if (t >= 0.16) {
        const p = easeOutCubic((t - 0.16) / 0.38);
        textAlpha = p;
        textOffsetYCg = -14.0 * (1.0 - p);
      }
      if (t >= 1.36 && t < 1.56) {
        const rp = (t - 1.36) / 0.20;
        textOffsetYCg -= Math.sin(rp * Math.PI) * 5.0 * (1.0 - rp);
      }
      if (textAlpha > 0.001) {
        const wmSize = 83.0 * S;
        const wmAlpha = clamp01(textAlpha).toFixed(4);
        const wmBaselineY = textTop - textOffsetYCg * S;
        ctx.save();
        ctx.font = `600 ${wmSize.toFixed(2)}px "SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${(-1.3 * S).toFixed(2)}px`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const wmGrad = ctx.createLinearGradient(0, wmBaselineY - wmSize * 0.78, 0, wmBaselineY + wmSize * 0.16);
        wmGrad.addColorStop(0.00, `rgba(244, 114, 58, ${wmAlpha})`);  // 顶锋暖珊瑚橙
        wmGrad.addColorStop(0.24, `rgba(232, 170, 52, ${wmAlpha})`);  // 小红书顶段暖金
        wmGrad.addColorStop(0.50, `rgba(122, 196, 134, ${wmAlpha})`); // 小红书中腰青翠薄荷绿
        wmGrad.addColorStop(0.76, `rgba(72, 166, 236, ${wmAlpha})`);  // 小红书中下清澈水蓝
        wmGrad.addColorStop(1.00, `rgba(52, 136, 254, ${wmAlpha})`);  // 底部通透电光蓝
        ctx.fillStyle = wmGrad;
        ctx.fillText('Antigravity', cx, wmBaselineY);
        ctx.restore();
      }

      // 2. "GO" + progressive starlight "!", "!", "!" driven by Logo liftoff altitude
      if (t >= 0.56) {
        const goSize = 92.0 * S;
        ctx.save();
        ctx.font = `800 ${goSize.toFixed(2)}px "SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", sans-serif`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${(2.0 * S).toFixed(2)}px`;
        const wGO = ctx.measureText('GO').width;
        const wBang = ctx.measureText('!').width;
        const gapGO = 6.0 * S;
        const gapBang = 3.0 * S;

        const bScale = [0, 0, 0];
        const bAlpha = [0, 0, 0];
        const bShiftYCg = [0, 0, 0];
        let effectiveBangW = 0.0;
        for (let k = 0; k < 3; k++) {
          if (t >= bangTriggers[k]) {
            const dt = t - bangTriggers[k];
            const prog = clamp01(dt / 0.14);
            bAlpha[k] = easeOutCubic(clamp01(dt / 0.05));
            bScale[k] = 0.35 + 0.65 * easeOutBack(prog);
            bShiftYCg[k] = -14.0 * (1.0 - easeOutCubic(clamp01(dt / 0.11)));
            const wEase = easeOutCubic(clamp01(dt / 0.12));
            effectiveBangW += ((k === 0 ? gapGO : gapBang) + wBang) * wEase;
          }
        }

        const goDt = t - 0.56;
        const goAlpha = easeOutCubic(clamp01(goDt / 0.18));
        let goScale = 0.84 + 0.16 * easeOutCubic(clamp01(goDt / 0.22));
        const goYOffCg = -10.0 * (1.0 - easeOutCubic(clamp01(goDt / 0.22)));
        if (t >= 1.36 && t < 1.52) {
          const kp = (t - 1.36) / 0.16;
          goScale += 0.06 * Math.sin(kp * Math.PI);
        }

        const startX = cx - (wGO + effectiveBangW) * 0.5;
        drawGlyphAt('GO', wGO, startX, goTop, goSize, goScale, goYOffCg, S, goAlpha, '29, 29, 31');

        let curX = startX + wGO;
        for (let k = 0; k < 3; k++) {
          if (bAlpha[k] > 0.001) {
            curX += (k === 0 ? gapGO : gapBang);
            drawGlyphAt('!', wBang, curX, goTop, goSize, bScale[k], bShiftYCg[k], S, bAlpha[k], '29, 29, 31');
            curX += wBang;
          }
        }
        ctx.restore();
      }

      // 3. Logo + Soft Ground Shadow + Antigravity Liftoff Kinematics
      if (t >= 0.08) {
        let logoAlpha = 1.0;
        let dx = 0.0;
        let dy = 0.0;
        let sx = 1.0;
        let sy = 1.0;
        let rot = 0.0;
        let shadowScale = 1.0;
        let shadowAlpha = 0.105;
        let visible = true;

        if (t < 0.50) {
          const p = easeOutQuart((t - 0.08) / 0.42);
          logoAlpha = p;
          const sc = 0.91 + 0.09 * p;
          sx = sc;
          sy = sc;
          dy = -16.0 * (1.0 - p);
          shadowAlpha = 0.105 * p;
          shadowScale = 0.85 + 0.15 * p;
        } else if (t < 0.56) {
          // 0.06s calm grace after fade-in before vibration
          logoAlpha = 1.0;
        } else if (t < 1.30) {
          const vProg = clamp01((t - 0.56) / 0.74);
          const amp = 4.2 * (0.14 * clamp01(vProg * 3.0) + 0.86 * Math.pow(vProg, 1.65));
          const w1 = t * 54.0;
          const w2 = t * 87.3 + 1.3;
          const w3 = t * 127.1 + 2.7;
          dx = amp * (0.58 * Math.sin(w1) + 0.28 * Math.sin(w2) + 0.14 * Math.sin(w3));
          dy = amp * 0.65 * (0.55 * Math.cos(w1 * 1.13 + 0.4) + 0.45 * Math.sin(w2 * 0.91));
          dy += 8.0 * (vProg * vProg);
          rot = (amp / 4.2) * 0.020 * Math.sin(t * 49.0 + 0.7);
          shadowScale = 1.0 - 0.06 * vProg;
          shadowAlpha = 0.105 * (1.0 - 0.14 * vProg);
        } else if (t < 1.36) {
          // Snappy 0.06s anticipation squash right before launch
          const p = easeInOutCubic((t - 1.30) / 0.06);
          dy = 8.0 - 19.0 * p;
          sx = 1.0 + 0.085 * p;
          sy = 1.0 - 0.105 * p;
          shadowScale = 1.0 + 0.10 * p;
          shadowAlpha = 0.12;
        } else {
          const u = (t - 1.36) / 0.44;
          if (u > 1.35) {
            visible = false;
          } else {
            const launchY = -11.0 + 1220.0 * Math.pow(u, 2.55) + 210.0 * u;
            dy = launchY;
            const stretch = clamp01(u / 0.18);
            sx = 1.085 - 0.195 * stretch;
            sy = 0.895 + 0.305 * stretch;

            const sp = clamp01(u / 0.24);
            shadowScale = 1.0 - 0.65 * sp;
            shadowAlpha = 0.115 * (1.0 - sp) * (1.0 - sp);

            // 5 colorful gradient vertical speed streams
            if (u > 0.02 && u < 0.76) {
              const lineAlpha = Math.sin(clamp01((u - 0.02) / 0.74) * Math.PI) * 0.42;
              const xOffs = [-142.0, -74.0, 0.0, 74.0, 142.0];
              const lengths = [132.0, 198.0, 224.0, 186.0, 124.0];
              const yShift = [-52.0, -18.0, 6.0, -24.0, -56.0];
              const widths = [2.1, 2.7, 3.0, 2.7, 2.1];
              const rgbs = ['234,67,53', '251,188,5', '52,168,83', '66,133,244', '139,92,246'];
              ctx.save();
              ctx.lineCap = 'round';
              for (let k = 0; k < 5; k++) {
                const lx = cx + xOffs[k] * S;
                const topY = logoRestTop - (launchY * 0.78 + yShift[k]) * S;
                const botY = topY + lengths[k] * (0.4 + 0.9 * clamp01(u * 2.5)) * S;
                const grad = ctx.createLinearGradient(lx, topY, lx, botY);
                grad.addColorStop(0.0, `rgba(${rgbs[k]}, ${lineAlpha.toFixed(4)})`);
                grad.addColorStop(0.55, `rgba(${rgbs[k]}, ${(lineAlpha * 0.45).toFixed(4)})`);
                grad.addColorStop(1.0, `rgba(${rgbs[k]}, 0)`);
                ctx.strokeStyle = grad;
                ctx.lineWidth = widths[k] * S;
                ctx.beginPath();
                ctx.moveTo(lx, botY);
                ctx.lineTo(lx, topY);
                ctx.stroke();
              }
              ctx.restore();
            }

            // 10 subtle launch dust sparkles drifting from the ground shadow zone
            if (u < 0.78) {
              const sAlpha = Math.sin(clamp01(u / 0.78) * Math.PI) * 0.55;
              if (sAlpha > 0.005) {
                ctx.save();
                for (let si = 0; si < LAUNCH_SPARKS.length; si++) {
                  const spk = LAUNCH_SPARKS[si];
                  const px = cx + (spk.ox + spk.vx * u) * S;
                  const py = shadowTop + (spk.oy + spk.vy * u) * S;
                  const pr = spk.r * S * (1.0 - 0.35 * clamp01(u / 0.78));
                  ctx.fillStyle = `rgba(${spk.color}, ${sAlpha.toFixed(4)})`;
                  ctx.beginPath();
                  ctx.arc(px, py, Math.max(0.6, pr), 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              }
            }

            // 4 motion-trail ghost echoes of the Logo
            for (let g = 4; g >= 1; g--) {
              const ug = u - g * 0.022;
              if (ug <= 0.0) continue;
              const gy = -11.0 + 1220.0 * Math.pow(ug, 2.55) + 210.0 * ug;
              const gAlpha = (0.20 / g) * clamp01(u * 4.0);
              drawLogoTransformed(img, cx, logoRestTop - gy * S, logoW, logoH, sx, sy, 0.0, gAlpha);
            }
          }
        }

        if (visible) {
          drawSoftShadow(cx + dx * 0.35 * S, shadowTop, 108.0 * S * shadowScale, 17.0 * S * shadowScale, shadowAlpha);
          drawLogoTransformed(img, cx + dx * S, logoRestTop - dy * S, logoW, logoH, sx, sy, rot, logoAlpha);
        }
      }

      ctx.restore();
    };

    let rafId = 0;
    let finished = false;
    let started = false;
    let chimePlayed = false;
    let rumbleStarted = false;
    let rumbleStopped = false;
    let whooshPlayed = false;
    const bangAudioPlayed = [false, false, false];
    let t0 = 0;

    const cleanup = (instant) => {
      if (finished) return;
      finished = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('keydown', onSplashKeydown, true);
      overlay.removeEventListener('pointerdown', onSplashPointer);
      audio.close();
      if (splashActiveCleanup === cleanup) splashActiveCleanup = null;

      if (instant) {
        overlay.remove();
        return;
      }
      overlay.classList.add('exiting');
      overlay.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease';
      overlay.style.transform = 'translate3d(0, -18px, 0)';
      overlay.style.opacity = '0';
      setTimeout(() => { try { overlay.remove(); } catch (_) {} }, 260);
    };

    splashActiveCleanup = cleanup;

    const onSplashPointer = (e) => {
      e.stopPropagation();
      e.preventDefault();
      cleanup(false);
    };
    const onSplashKeydown = (e) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.stopPropagation();
        e.preventDefault();
        cleanup(false);
      }
    };

    overlay.addEventListener('pointerdown', onSplashPointer);
    window.addEventListener('keydown', onSplashKeydown, true);

    const logoImg = new Image();
    const tick = (now) => {
      if (finished) return;
      const t = Math.max(0, (now - t0) / 1000);

      if (t >= 0.08 && !chimePlayed) {
        chimePlayed = true;
        audio.playChime();
      }
      if (t >= 0.56 && !rumbleStarted) {
        rumbleStarted = true;
        audio.startRumble();
      }
      if (t >= 1.36) {
        if (!rumbleStopped) {
          rumbleStopped = true;
          audio.stopRumble();
        }
        if (!whooshPlayed) {
          whooshPlayed = true;
          audio.playWhoosh();
        }
      }
      for (let k = 0; k < 3; k++) {
        if (t >= bangTriggers[k] && !bangAudioPlayed[k]) {
          bangAudioPlayed[k] = true;
          audio.playBangPop(k);
        }
      }

      drawPart2Frame(logoImg, t);

      // Phase exit (2.22s - 2.76s): pure white curtain lifts up + fades out to reveal Starlight workspace
      if (t >= 2.22) {
        overlay.classList.add('exiting');
        skipHint.style.opacity = '0';
        const pExit = clamp01((t - 2.22) / 0.54);
        const eUp = easeInOutQuart(pExit);
        const eOp = 1 - Math.pow(pExit, 1.35);
        overlay.style.transform = `translate3d(0, ${(-eUp * 100).toFixed(2)}%, 0)`;
        overlay.style.opacity = Math.max(0, eOp).toFixed(3);

        if (pExit >= 1) {
          cleanup(true);
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const startAnimation = () => {
      if (started || finished) return;
      started = true;
      t0 = performance.now();
      drawPart2Frame(logoImg, 0);
      rafId = requestAnimationFrame(tick);
    };

    logoImg.onload = startAnimation;
    logoImg.onerror = startAnimation;
    logoImg.src = AGY_SPLASH_LOGO_URI;
    if (logoImg.complete && logoImg.naturalWidth > 0) {
      startAnimation();
    } else {
      setTimeout(startAnimation, 120);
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
    let activeTierKey = 'high';
    let activeTierLabel = '';
    if (previewTierIdx >= 0) {
      const tier = QUOTA_SLOGANS[previewTierIdx];
      targetText = tier.text;
      activeTierKey = tier.key;
      activeTierLabel = tier.label;
      tooltipText = t(`观象预览（${tier.label}）· 点击恢复随额自动或切拍照标语`, `Preview (${tier.label}) · click to switch slogan`);
    } else if (prefs.sloganMode === 'photo') {
      const overloaded = detectServiceOverload();
      const q = readLiveModelQuota();
      const liveTier = pickQuotaSlogan(q, overloaded);
      activeTierKey = liveTier.key;
      activeTierLabel = liveTier.label;
      targetText = SLOGAN_PHOTO;
      tooltipText = t('拍照大片模式 · 点击切回随额自动标语', 'Photo slogan · click to return to quota mode');
    } else {
      const overloaded = detectServiceOverload();
      const q = readLiveModelQuota();
      const tier = pickQuotaSlogan(q, overloaded);
      activeTierKey = tier.key;
      activeTierLabel = tier.label;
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

    const prevKey = window.__agyStarQuotaState?.key;
    window.__agyStarQuotaState = {
      key: activeTierKey,
      label: activeTierLabel,
      preview: previewTierIdx >= 0,
      ts: Date.now()
    };
    if (prevKey !== activeTierKey) {
      window.dispatchEvent(new CustomEvent('agy-star-quota-state', { detail: window.__agyStarQuotaState }));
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
    if (document.documentElement.classList.contains('agy-star-on') || document.documentElement.classList.contains('agy-star-showcase')) {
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
        <div class="agy-sp-row" data-feature="composer">
          <div class="agy-sp-row-head"><span>${t('输入栏美化 · 星穹微缩景', 'Composer diorama')}</span></div>
          <div class="agy-sp-grid" style="grid-template-columns:1fr 1fr 1fr 1fr;">
            <button type="button" class="agy-sp-btn" data-composer-act="orbit">${t('星轨月台', 'Orbit')}</button>
            <button type="button" class="agy-sp-btn" data-composer-act="mountain">${t('紫雾星山', 'Mountain')}</button>
            <button type="button" class="agy-sp-btn" data-composer-act="off">${t('关闭', 'Off')}</button>
            <button type="button" class="agy-sp-btn" data-composer-act="cinema" title="${t('播放 7 秒输入栏五幕微剧场小动画（暗夜起幕→流云破晓→自动归原）', 'Play 7s 5-act composer cinema showcase (Night -> Dawn crossfade -> Auto-restore)')}">${t('🎬 小动画', '🎬 Cinema')}</button>
          </div>
        </div>
        <div class="agy-sp-row">
          <div class="agy-sp-row-head"><span>${t('开机动画 · Antigravity, GO!!!', 'Startup splash · Antigravity, GO!!!')}</span></div>
          <div class="agy-sp-grid" style="grid-template-columns:1fr 1fr 1fr;">
            <button type="button" class="agy-sp-btn" data-splash-act="toggle">${t('开屏:开', 'Splash:On')}</button>
            <button type="button" class="agy-sp-btn" data-splash-act="sound">${t('音效:开', 'SFX:On')}</button>
            <button type="button" class="agy-sp-btn" data-splash-act="replay">${t('▶ 重播', '▶ Replay')}</button>
          </div>
        </div>
        <div class="agy-sp-hint">${t('⌘⇧B 切壁纸 · ⌘⇧D 切输入栏 · ⌘⇧M 开关猫娘', 'Ctrl/Cmd+Shift+B wallpapers · +D diorama')}</div>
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
    if (!includeComposer) uiWrap.querySelector('[data-feature="composer"]')?.remove();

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
        cinemaTempWallpaperId = null;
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
    const syncComposerButtons = (preset) => {
      for (const btn of uiWrap.querySelectorAll('[data-composer-act]')) {
        const act = btn.getAttribute('data-composer-act');
        if (act === 'flight' || act === 'cinema') continue;
        btn.classList.toggle('active', act === preset);
      }
    };
    for (const btn of uiWrap.querySelectorAll('[data-composer-act]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.getAttribute('data-composer-act');
        if (act === 'cinema' || act === 'flight') {
          panelOpen = false;
          uiWrap.classList.remove('open');
          renderSwitcherUI();
          window.dispatchEvent(new CustomEvent('agy-star-composer-command', {
            detail: { action: 'cinema', toggleDayNight: true }
          }));
        } else {
          window.dispatchEvent(new CustomEvent('agy-star-composer-command', { detail: { action: 'set-preset', preset: act } }));
          syncComposerButtons(act);
        }
      });
    }
    window.addEventListener('agy-star-skin-command', (e) => {
      const act = e?.detail?.action;
      if (act === 'cinema-tone') {
        setCinemaTempTone(e.detail.tone === 'light' ? 'light' : 'dark', Number(e.detail.durationMs) || 780);
      } else if (act === 'cinema-restore') {
        restoreCinemaTempWallpaper(Number(e.detail.durationMs) || 760);
      } else if (act === 'toggle-daynight') {
        toggleDayNightWallpaper();
      }
    });
    window.addEventListener('agy-star-composer-state', (e) => {
      syncComposerButtons(e?.detail?.preset || 'orbit');
    });
    window.dispatchEvent(new CustomEvent('agy-star-composer-command', { detail: { action: 'query' } }));
    for (const btn of uiWrap.querySelectorAll('[data-splash-act]')) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.getAttribute('data-splash-act');
        if (act === 'toggle') {
          prefs.splashEnabled = !prefs.splashEnabled;
          savePrefs(prefs);
          renderSwitcherUI();
        } else if (act === 'sound') {
          prefs.splashSound = !prefs.splashSound;
          savePrefs(prefs);
          renderSwitcherUI();
        } else if (act === 'replay') {
          panelOpen = false;
          renderSwitcherUI();
          playStarlightSplash({ force: true });
        }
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
        if (r.top >= sr.bottom - 6 && r.bottom <= cr.top + 20 && r.left >= cr.left - 80 && r.right <= cr.right + 80) {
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
    if (browserCutoutRaf) {
      cancelAnimationFrame(browserCutoutRaf);
      browserCutoutRaf = 0;
    }
    if (browserClickTimer) {
      clearTimeout(browserClickTimer);
      browserClickTimer = 0;
    }
    browserResizeObserver?.disconnect();
    browserObservedEls.clear();
    observer?.disconnect();
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('resize', scheduleBrowserCutout);
    document.removeEventListener('pointerover', onSidebarPointerOver, true);
    document.removeEventListener('focusin', onEditableFocusIn, true);
    document.removeEventListener('focusout', onEditableFocusOut, true);
    document.removeEventListener('click', onUiClickSyncBrowser, true);
    try { splashActiveCleanup?.(true); } catch (_) {}
    layer?.remove();
    styleEl?.remove();
    uiWrap?.remove();
    document.documentElement.classList.remove('agy-star-on');
    document.documentElement.classList.remove('agy-star-showcase');
    document.documentElement.removeAttribute('data-agy-star-mode');
    document.documentElement.removeAttribute('data-agy-star-mismatch');
    document.documentElement.removeAttribute('data-agy-star-auto-ink');
    document.documentElement.removeAttribute('data-agy-star-browser-open');
    for (const el of document.querySelectorAll('[data-agy-star-browser-hole]')) {
      el.removeAttribute('data-agy-star-browser-hole');
    }
    for (const el of document.querySelectorAll('[data-agy-star-browser-pane]')) {
      el.removeAttribute('data-agy-star-browser-pane');
    }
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
    playStarlightSplash({ force: false });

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
    window.addEventListener('resize', scheduleBrowserCutout);
    document.addEventListener('pointerover', onSidebarPointerOver, true);
    document.addEventListener('focusin', onEditableFocusIn, true);
    document.addEventListener('focusout', onEditableFocusOut, true);
    document.addEventListener('click', onUiClickSyncBrowser, true);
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
