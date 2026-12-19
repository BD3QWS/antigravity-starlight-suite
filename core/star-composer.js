/* Antigravity Starlight Composer Diorama v0.3-v6 (Multi-Preset: Starlight Orbit + Violet Mist Mountain) */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (location.protocol === 'plugin:') return;

  const STATE_KEY = '__agyStarComposerRuntimeV24';
  const PREF_KEY = 'agyStarComposerPrefsV1';
  const VALID_PRESETS = new Set(['orbit', 'mountain', 'off']);
  for (const oldKey of [
    '__agyStarComposerRuntimeV1',
    '__agyStarComposerRuntimeV2',
    '__agyStarComposerRuntimeV3',
    '__agyStarComposerRuntimeV4',
    '__agyStarComposerRuntimeV5',
    '__agyStarComposerRuntimeV6',
    '__agyStarComposerRuntimeV7',
    '__agyStarComposerRuntimeV8',
    '__agyStarComposerRuntimeV9',
    '__agyStarComposerRuntimeV10',
    '__agyStarComposerRuntimeV11',
    '__agyStarComposerRuntimeV12',
    '__agyStarComposerRuntimeV13',
    '__agyStarComposerRuntimeV14',
    '__agyStarComposerRuntimeV15',
    '__agyStarComposerRuntimeV16',
    '__agyStarComposerRuntimeV17',
    '__agyStarComposerRuntimeV18',
    '__agyStarComposerRuntimeV19',
    '__agyStarComposerRuntimeV20',
    '__agyStarComposerRuntimeV21',
    '__agyStarComposerRuntimeV22',
    '__agyStarComposerRuntimeV23',
    STATE_KEY
  ]) {
    try { window[oldKey]?.destroy?.(); } catch (_) {}
  }

  const DEFAULT_PREFS = {
    preset: 'orbit' // 'orbit' (星轨月台) | 'mountain' (紫雾星山) | 'off'
  };

  function normalizePreset(val) {
    return VALID_PRESETS.has(val) ? val : 'orbit';
  }

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    } catch (_) { return null; }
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
          if (obj && typeof obj === 'object' && (!best || (Number(obj._ts) || 0) >= (Number(best._ts) || 0))) {
            best = obj;
          }
        } catch (_) {}
      }
      if (!best) return { ...DEFAULT_PREFS };
      return { preset: normalizePreset(best.preset) };
    } catch (_) {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs(p) {
    const payload = JSON.stringify({ ...p, _ts: Date.now() });
    try { window.localStorage?.setItem(PREF_KEY, payload); } catch (_) {}
    writeCookie(PREF_KEY, payload);
    window.dispatchEvent(new CustomEvent('agy-star-composer-state', { detail: { preset: p.preset } }));
  }

  function detectVisualDark() {
    const html = document.documentElement;
    const base = (html.style.getPropertyValue('--agy-star-base') || '').trim().toLowerCase();
    if (base === '#0c0a18') return true;
    if (base === '#f6f2ff') return false;
    const ink = html.getAttribute('data-agy-star-auto-ink');
    if (ink === 'to-light') return true;
    if (ink === 'to-dark') return false;
    const dt = (html.getAttribute('data-theme') || '').toLowerCase();
    const cls = (html.className || '').toLowerCase();
    if (dt === 'dark' || /\bdark\b/.test(cls)) return true;
    if (dt === 'light' || /\blight\b/.test(cls)) return false;
    try {
      const bg = getComputedStyle(document.body || html).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) < 128;
    } catch (_) {}
    return true;
  }

  let prefs = loadPrefs();
  let renderedPreset = '';
  let styleEl = null;
  let stageEl = null;
  let sceneWrapEl = null;
  let canvasEl = null;
  let ctx = null;

  // Orbit preset DOM refs
  let butterflyEl = null;
  let astrolabeOuter = null;
  let astrolabeInner = null;
  let astrolabeCore = null;
  let midStarCrest = null;
  let midMoonNode = null;

  // Mountain preset DOM refs
  let craneEl = null;
  let mtMoonGroup = null;
  let mtCloudLeft = null;
  let mtCloudRight = null;
  let mtMidStar = null;

  // Shared Cinema Showcase DOM refs
  let railEl = null;
  let leftAnchorEl = null;
  let midAnchorEl = null;
  let rightAnchorEl = null;

  let composerEl = null;
  let resizeObs = null;
  let rafId = 0;
  let lastTs = 0;
  let destroyed = false;

  let isDark = detectVisualDark();
  let isRunning = false;
  let wasRunning = false;
  let stageW = 0;
  const stageH = 60;
  const CANVAS_TOP = 116; // Extended sky headroom for 5-act cinema showcase & messengers
  const canvasH = 184;
  const RAIL_Y = 168;
  let visibleNow = false;

  // Shared dynamics & interactive energy
  let outerAngle = 0;
  let innerAngle = 0;
  let typingEnergy = 0;
  let crestPulse = 0;
  let runningFade = 0;
  let cometProgress = -0.16;
  let cometTrailAcc = 0;
  let sweepProgress = -1;
  let lastFocusFlightAt = 0;
  let lastSendFxAt = 0;
  let sendPulse = 0;

  // 8-State Quota Live Weather ('radiant' | 'clear' | 'mist' | 'snow' | 'storm')
  let weatherMode = 'clear';
  let lastWeatherPollAt = 0;
  let stormFlash = 0;
  let nextStormFlashAt = 2.6;
  let stormFlashX = 0.5;
  const messengers = [];

  function resolveWeatherMode(key) {
    if (key === 'unlimited') return 'radiant';
    if (key === 'low') return 'mist';
    if (key === 'short0' || key === 'weekly0') return 'snow';
    if (key === 'overload') return 'storm';
    return 'clear';
  }

  function syncWeatherState(force = false) {
    const now = performance.now();
    if (!force && now - lastWeatherPollAt < 320) return;
    lastWeatherPollAt = now;
    const key = window.__agyStarQuotaState?.key || 'high';
    const nextMode = resolveWeatherMode(key);
    if (nextMode !== weatherMode || force) {
      weatherMode = nextMode;
      if (stageEl) {
        stageEl.classList.toggle('weather-radiant', weatherMode === 'radiant');
        stageEl.classList.toggle('weather-mist', weatherMode === 'mist');
        stageEl.classList.toggle('weather-snow', weatherMode === 'snow');
        stageEl.classList.toggle('weather-storm', weatherMode === 'storm');
      }
    }
  }

  // Living accent state (Butterfly for orbit / Starlight Crane for mountain)
  const bf = {
    mode: 'perch',
    t: 0,
    dur: 3.2,
    x: 58,
    y: 12,
    angle: -10,
    facing: 1,
    flapPhase: 0,
    nextIdleFlapAt: 2.6,
    idleFlapT: -1
  };

  const dust = [];
  const trails = [];
  const ripples = [];

  function initDust() {
    dust.length = 0;
    for (let i = 0; i < 12; i += 1) {
      dust.push({
        x: 0.06 + Math.random() * 0.88,
        y: (RAIL_Y - 34) + Math.random() * 28,
        vy: 5.0 + Math.random() * 6.8,
        r: 0.95 + Math.random() * 1.35,
        alpha: 0.24 + Math.random() * 0.44,
        phase: Math.random() * Math.PI * 2,
        gold: i % 3 === 0,
        sparkle: i % 4 === 0,
        extra: i >= 9 // Only active during radiant/unlimited or snow states
      });
    }
  }

  function ensureStyle() {
    if (styleEl && styleEl.isConnected) return;
    styleEl = document.createElement('style');
    styleEl.id = 'agy-star-composer-style';
    styleEl.textContent = `
      #agy-star-composer-stage {
        position: fixed !important;
        z-index: 5 !important;
        pointer-events: none !important;
        overflow: visible !important;
        opacity: 0;
        transition: opacity 0.35s ease !important;
        user-select: none !important;
      }
      #agy-star-composer-stage.visible { opacity: 1; }
      #agy-star-composer-stage.occluded { opacity: 0 !important; }
      #agy-star-composer-stage.off { display: none !important; }
      /* Layering invariant: in transparent Starlight skin, sink diorama to z-index:-1 inside #root
         so it always floats ABOVE the wallpaper (z-index:0 outside #root) while staying strictly BELOW
         every functional workspace UI (AI question cards, approvals, popovers, chat text). */
      html.agy-star-on #agy-star-composer-stage {
        z-index: -1 !important;
      }
      #agy-star-composer-stage .agy-sc-scene {
        position: absolute !important;
        inset: 0 !important;
        overflow: visible !important;
        pointer-events: none !important;
      }

      /* ===== Shared & Orbit Day/Night Palette ===== */
      #agy-star-composer-stage {
        --sc-crys-top: #faf4ff;
        --sc-crys-lit: rgba(218, 194, 255, 0.92);
        --sc-crys-mid: rgba(146, 108, 240, 0.78);
        --sc-crys-shade: rgba(68, 42, 146, 0.84);
        --sc-crys-edge: rgba(248, 226, 174, 0.88);
        --sc-gold: rgba(250, 224, 164, 0.94);
        --sc-gold-soft: rgba(248, 220, 158, 0.48);
        --sc-ring-silver: rgba(218, 200, 255, 0.86);
        --sc-arc: rgba(196, 172, 255, 0.44);
        --sc-core-fill: #fff9eb;
        --sc-mist: rgba(164, 126, 255, 0.28);

        /* Mountain (Violet Mist Eastern Night) Dark Palette */
        --sc-mt-far-top: rgba(154, 130, 224, 0.56);
        --sc-mt-far-bot: rgba(58, 42, 118, 0.14);
        --sc-mt-mid-top: rgba(118, 88, 204, 0.82);
        --sc-mt-mid-bot: rgba(34, 24, 78, 0.76);
        --sc-mt-near-top: rgba(74, 52, 146, 0.90);
        --sc-mt-near-bot: rgba(22, 16, 52, 0.84);
        --sc-mt-ridge: rgba(232, 214, 255, 0.82);
        --sc-mt-ridge-gold: rgba(250, 224, 164, 0.76);
        --sc-mt-cloud-a: rgba(220, 204, 255, 0.56);
        --sc-mt-cloud-b: rgba(250, 226, 174, 0.40);
        --sc-mt-pine: rgba(44, 30, 96, 0.94);
        --sc-mt-pine-rim: rgba(228, 212, 255, 0.72);
        --sc-mt-moon-fill: #fffaf0;
        --sc-mt-moon-rim: rgba(250, 226, 168, 0.92);
        --sc-mt-crane-fill: #fdf8ff;
        --sc-mt-crane-wing: rgba(214, 194, 255, 0.92);
      }
      #agy-star-composer-stage.light {
        --sc-crys-top: #ffffff;
        --sc-crys-lit: rgba(226, 210, 255, 0.92);
        --sc-crys-mid: rgba(154, 120, 232, 0.64);
        --sc-crys-shade: rgba(102, 72, 188, 0.54);
        --sc-crys-edge: rgba(206, 158, 74, 0.86);
        --sc-gold: rgba(196, 146, 62, 0.92);
        --sc-gold-soft: rgba(196, 146, 62, 0.42);
        --sc-ring-silver: rgba(132, 98, 216, 0.78);
        --sc-arc: rgba(142, 108, 224, 0.36);
        --sc-core-fill: #fffdf8;
        --sc-mist: rgba(152, 118, 232, 0.18);

        /* Mountain (Ink-Wash Celadon-Violet Mist) Light Palette */
        --sc-mt-far-top: rgba(164, 144, 218, 0.42);
        --sc-mt-far-bot: rgba(216, 206, 246, 0.08);
        --sc-mt-mid-top: rgba(132, 106, 202, 0.66);
        --sc-mt-mid-bot: rgba(168, 150, 222, 0.34);
        --sc-mt-near-top: rgba(98, 76, 168, 0.78);
        --sc-mt-near-bot: rgba(126, 106, 190, 0.42);
        --sc-mt-ridge: rgba(255, 250, 242, 0.90);
        --sc-mt-ridge-gold: rgba(198, 148, 66, 0.82);
        --sc-mt-cloud-a: rgba(255, 252, 255, 0.82);
        --sc-mt-cloud-b: rgba(212, 168, 92, 0.46);
        --sc-mt-pine: rgba(74, 56, 134, 0.88);
        --sc-mt-pine-rim: rgba(242, 232, 255, 0.86);
        --sc-mt-moon-fill: #fffdf6;
        --sc-mt-moon-rim: rgba(198, 148, 64, 0.90);
        --sc-mt-crane-fill: #ffffff;
        --sc-mt-crane-wing: rgba(144, 114, 216, 0.82);
      }

      /* Top hairline optical rail spanning cleanly edge-to-edge */
      #agy-star-composer-stage .agy-sc-rail {
        position: absolute !important;
        left: 12px !important;
        right: 12px !important;
        bottom: 7px !important;
        height: 1.5px !important;
        border-radius: 999px !important;
        background: linear-gradient(
          90deg,
          rgba(200, 180, 255, 0) 0%,
          rgba(200, 174, 255, 0.62) 10%,
          rgba(250, 224, 166, 0.55) 50%,
          rgba(168, 208, 255, 0.64) 90%,
          rgba(168, 208, 255, 0) 100%
        ) !important;
        box-shadow: 0 0 11px rgba(190, 160, 255, 0.34) !important;
        transition: filter 0.25s ease, background 0.65s ease !important;
      }
      #agy-star-composer-stage.preset-mountain .agy-sc-rail {
        background: linear-gradient(
          90deg,
          rgba(190, 174, 248, 0) 0%,
          rgba(182, 162, 244, 0.56) 14%,
          rgba(244, 224, 178, 0.44) 52%,
          rgba(232, 218, 255, 0.62) 88%,
          rgba(232, 218, 255, 0) 100%
        ) !important;
        box-shadow: 0 0 10px rgba(176, 152, 245, 0.28) !important;
      }
      #agy-star-composer-stage.light .agy-sc-rail {
        background: linear-gradient(
          90deg,
          rgba(142, 108, 226, 0) 0%,
          rgba(146, 112, 228, 0.48) 10%,
          rgba(208, 158, 76, 0.52) 50%,
          rgba(128, 154, 232, 0.50) 90%,
          rgba(128, 154, 232, 0) 100%
        ) !important;
        box-shadow: 0 0 8px rgba(150, 116, 232, 0.22) !important;
      }
      #agy-star-composer-stage.running .agy-sc-rail,
      #agy-star-composer-stage.typing .agy-sc-rail {
        filter: brightness(1.32) drop-shadow(0 0 6px rgba(220, 188, 255, 0.62)) !important;
      }
      /* Coordinated whole-bar send-pulse luminescence across left, mid & right anchors */
      #agy-star-composer-stage.sending .agy-sc-rail {
        filter: brightness(1.52) drop-shadow(0 0 10px rgba(252, 230, 178, 0.85)) !important;
      }
      #agy-star-composer-stage.sending .agy-sc-left,
      #agy-star-composer-stage.sending .agy-sc-mt-left {
        filter: brightness(1.22) drop-shadow(0 0 13px rgba(222, 194, 255, 0.68)) !important;
      }
      #agy-star-composer-stage.sending .agy-sc-right,
      #agy-star-composer-stage.sending .agy-sc-mt-right {
        filter: brightness(1.24) drop-shadow(0 0 16px rgba(252, 232, 180, 0.78)) !important;
      }
      #agy-star-composer-stage.sending .agy-sc-mid,
      #agy-star-composer-stage.sending .agy-sc-mt-mid {
        filter: brightness(1.24) drop-shadow(0 0 11px rgba(252, 230, 174, 0.74)) !important;
      }

      /* ===== Preset 1: Orbit Diorama ===== */
      #agy-star-composer-stage .agy-sc-left {
        position: absolute !important;
        left: 14px !important;
        bottom: 5px !important;
        width: 195px !important;
        height: 50px !important;
        overflow: visible !important;
        transition: filter 0.65s ease !important;
        filter: drop-shadow(0 2px 9px rgba(164, 128, 255, 0.32));
      }
      #agy-star-composer-stage.light .agy-sc-left {
        filter: drop-shadow(0 2px 6px rgba(124, 90, 204, 0.20));
      }
      #agy-star-composer-stage .agy-sc-mid {
        position: absolute !important;
        left: 50% !important;
        bottom: 2px !important;
        width: min(56%, 340px) !important;
        height: 26px !important;
        transform: translateX(-50%) !important;
        overflow: visible !important;
        transition: filter 0.35s ease, opacity 0.4s ease !important;
        filter: drop-shadow(0 0 6px rgba(210, 182, 255, 0.34));
      }
      #agy-star-composer-stage.light .agy-sc-mid {
        filter: drop-shadow(0 1px 4px rgba(142, 106, 220, 0.22));
      }
      #agy-star-composer-stage.typing .agy-sc-mid,
      #agy-star-composer-stage.running .agy-sc-mid {
        filter: drop-shadow(0 0 9px rgba(248, 222, 162, 0.56));
      }
      #agy-star-composer-stage .agy-sc-right {
        position: absolute !important;
        right: 14px !important;
        bottom: 3px !important;
        width: 132px !important;
        height: 53px !important;
        overflow: visible !important;
        transition: filter 0.5s ease !important;
        filter: drop-shadow(0 3px 11px rgba(188, 152, 255, 0.36));
      }
      #agy-star-composer-stage.light .agy-sc-right {
        filter: drop-shadow(0 2px 7px rgba(132, 98, 212, 0.20));
      }
      #agy-star-composer-stage.running .agy-sc-right,
      #agy-star-composer-stage.typing .agy-sc-right {
        filter: drop-shadow(0 0 15px rgba(238, 204, 255, 0.64));
      }

      /* Staggered anti-gravity mini shards */
      #agy-star-composer-stage .agy-sc-shard-a { animation: agyScFloatA 4.6s ease-in-out infinite !important; }
      #agy-star-composer-stage .agy-sc-shard-b { animation: agyScFloatB 5.7s ease-in-out infinite !important; }
      #agy-star-composer-stage .agy-sc-shard-c { animation: agyScFloatC 6.5s ease-in-out infinite !important; }
      @keyframes agyScFloatA { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-3.2px); } }
      @keyframes agyScFloatB { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-2.5px); } }
      @keyframes agyScFloatC { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-3.4px); } }

      /* Translucent Starlight Butterfly (Orbit) */
      #agy-star-composer-stage .agy-sc-butterfly {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 28px !important;
        height: 23px !important;
        transform-origin: center center !important;
        will-change: transform !important;
        filter: drop-shadow(0 0 7px rgba(238, 188, 255, 0.70));
      }
      #agy-star-composer-stage.light .agy-sc-butterfly {
        filter: drop-shadow(0 1px 5px rgba(154, 108, 226, 0.40));
      }
      #agy-star-composer-stage .agy-sc-wing-l,
      #agy-star-composer-stage .agy-sc-wing-r {
        transform-origin: 15px 12.5px;
      }

      /* ===== Preset 3: Violet Mist Mountain Diorama ===== */
      #agy-star-composer-stage .agy-sc-mt-left {
        position: absolute !important;
        left: 10px !important;
        bottom: 6px !important;
        width: 211px !important;
        height: 47.5px !important;
        overflow: visible !important;
        transition: filter 0.65s ease !important;
        filter: drop-shadow(0 2px 10px rgba(146, 114, 232, 0.30));
      }
      #agy-star-composer-stage.light .agy-sc-mt-left {
        filter: drop-shadow(0 2px 6px rgba(118, 92, 192, 0.18));
      }
      #agy-star-composer-stage .agy-sc-mt-mid {
        position: absolute !important;
        left: 50% !important;
        bottom: 5px !important;
        width: min(58%, 352px) !important;
        height: 30px !important;
        transform: translateX(-50%) !important;
        overflow: visible !important;
        transition: filter 0.35s ease, opacity 0.4s ease !important;
        filter: drop-shadow(0 0 6px rgba(206, 184, 255, 0.28));
      }
      #agy-star-composer-stage.light .agy-sc-mt-mid {
        filter: drop-shadow(0 1px 4px rgba(136, 108, 212, 0.18));
      }
      #agy-star-composer-stage .agy-sc-mt-right {
        position: absolute !important;
        right: 12px !important;
        bottom: 5px !important;
        width: 152px !important;
        height: 52px !important;
        overflow: visible !important;
        transition: filter 0.55s ease !important;
        filter: drop-shadow(0 2px 11px rgba(212, 192, 255, 0.34));
      }
      #agy-star-composer-stage.light .agy-sc-mt-right {
        filter: drop-shadow(0 2px 7px rgba(132, 102, 206, 0.20));
      }
      #agy-star-composer-stage.running .agy-sc-mt-right,
      #agy-star-composer-stage.typing .agy-sc-mt-right {
        filter: drop-shadow(0 0 14px rgba(252, 230, 178, 0.58));
      }

      /* Ethereal Fine-Brush Starlight Red-Crowned Crane (Mountain) */
      #agy-star-composer-stage .agy-sc-crane {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 40px !important;
        height: 26px !important;
        transform-origin: center center !important;
        will-change: transform !important;
        filter: drop-shadow(0 0 6px rgba(242, 224, 255, 0.68));
      }
      #agy-star-composer-stage.light .agy-sc-crane {
        filter: drop-shadow(0 1px 4px rgba(126, 98, 204, 0.36));
      }
      #agy-star-composer-stage .agy-sc-crane-wing-back {
        transform-origin: 24.5px 17px;
      }
      #agy-star-composer-stage .agy-sc-crane-wing-front {
        transform-origin: 23px 17.8px;
      }

      /* Live Quota Weather Mood Modifiers */
      #agy-star-composer-stage.weather-radiant .agy-sc-rail {
        filter: brightness(1.18) drop-shadow(0 0 8px rgba(252, 232, 176, 0.56)) !important;
      }
      #agy-star-composer-stage.weather-mist .agy-sc-scene {
        filter: saturate(0.88) brightness(0.95);
        transition: filter 0.8s ease !important;
      }
      #agy-star-composer-stage.weather-snow .agy-sc-scene {
        filter: saturate(0.72) brightness(0.92) hue-rotate(8deg);
        transition: filter 0.8s ease !important;
      }
      #agy-star-composer-stage.weather-storm .agy-sc-scene {
        filter: saturate(0.84) brightness(0.88);
        transition: filter 0.8s ease !important;
      }

      /* Micro-Particle, Send Messenger, Weather, Cinema Showcase & Comet Trail Canvas */
      #agy-star-composer-stage canvas.agy-sc-canvas {
        position: absolute !important;
        left: 0 !important;
        top: -116px !important;
        width: 100% !important;
        height: 184px !important;
        pointer-events: none !important;
      }
    `;
    document.head.appendChild(styleEl);
  }

  function orbitSceneHTML() {
    return `
      <div class="agy-sc-rail"></div>

      <!-- Left Anchor (-8% scaled): Slender Faceted Amethyst Needle Crystals + Filigree Arch -->
      <svg class="agy-sc-left" viewBox="0 0 212 54" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="agyScLit" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stop-color="var(--sc-crys-top)" />
            <stop offset="46%" stop-color="var(--sc-crys-lit)" />
            <stop offset="100%" stop-color="var(--sc-crys-mid)" />
          </linearGradient>
          <linearGradient id="agyScMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--sc-crys-lit)" />
            <stop offset="56%" stop-color="var(--sc-crys-mid)" />
            <stop offset="100%" stop-color="var(--sc-crys-shade)" />
          </linearGradient>
          <linearGradient id="agyScShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--sc-crys-mid)" />
            <stop offset="100%" stop-color="var(--sc-crys-shade)" />
          </linearGradient>
          <radialGradient id="agyScMist" cx="50%" cy="85%" r="55%">
            <stop offset="0%" stop-color="var(--sc-mist)" stop-opacity="0.90" />
            <stop offset="100%" stop-color="var(--sc-mist)" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="agyScArcGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-gold)" stop-opacity="0.80" />
            <stop offset="46%" stop-color="var(--sc-ring-silver)" stop-opacity="0.50" />
            <stop offset="100%" stop-color="var(--sc-arc)" stop-opacity="0" />
          </linearGradient>
        </defs>

        <ellipse cx="48" cy="50" rx="38" ry="6.5" fill="url(#agyScMist)" />
        <path d="M 8 51 Q 82 24 202 51" stroke="url(#agyScArcGrad)" stroke-width="1.15" stroke-linecap="round" />
        <path d="M 20 51 Q 86 34 174 51" stroke="url(#agyScArcGrad)" stroke-width="0.7" stroke-dasharray="2.4 3.6" stroke-linecap="round" opacity="0.78" />

        <g>
          <polygon points="23,51 17,33 21,23 25,29 29,51" fill="url(#agyScMid)" />
          <polygon points="21,23 17,33 23,51 25,51 22.5,32" fill="url(#agyScLit)" opacity="0.92" />
          <polygon points="21,23 25,29 29,51 25,51 22.5,32" fill="url(#agyScShade)" opacity="0.74" />
          <polyline points="17,33 21,23 25,29" stroke="var(--sc-crys-edge)" stroke-width="0.7" />
          <line x1="21" y1="23" x2="25" y2="51" stroke="var(--sc-crys-top)" stroke-width="0.65" opacity="0.82" />
        </g>

        <g>
          <polygon points="31,51 29,28 35,17 39,26 40,51" fill="url(#agyScMid)" />
          <polygon points="35,17 29,28 31,51 35,51 34.5,27" fill="url(#agyScLit)" opacity="0.9" />
          <polygon points="35,17 39,26 40,51 35,51 34.5,27" fill="url(#agyScShade)" opacity="0.72" />
          <polyline points="29,28 35,17 39,26" stroke="var(--sc-crys-edge)" stroke-width="0.75" />
          <line x1="35" y1="17" x2="35" y2="51" stroke="var(--sc-crys-top)" stroke-width="0.65" opacity="0.82" />
        </g>

        <g>
          <polygon points="41,51 41.5,22 48,10 47.5,23 47,51" fill="url(#agyScLit)" />
          <polygon points="48,10 53.5,21 53.5,51 47,51 47.5,23" fill="url(#agyScMid)" />
          <polygon points="53.5,21 56,26 56.5,51 53.5,51" fill="url(#agyScShade)" />
          <polygon points="41.5,22 48,10 47.5,23" fill="var(--sc-crys-top)" opacity="0.62" />
          <path d="M 47.8 29 L 48.6 32.0 L 51.2 33.0 L 48.6 34.0 L 47.8 37.0 L 47.0 34.0 L 44.4 33.0 L 47.0 32.0 Z" fill="var(--sc-crys-top)" opacity="0.76" />
          <polyline points="41,51 41.5,22 48,10 53.5,21 56,26 56.5,51" stroke="var(--sc-crys-edge)" stroke-width="0.85" stroke-linejoin="round" />
          <polyline points="41.5,22 47.5,23 53.5,21" stroke="var(--sc-crys-top)" stroke-width="0.7" opacity="0.88" />
          <line x1="48" y1="10" x2="47.5" y2="23" stroke="var(--sc-crys-top)" stroke-width="0.9" opacity="0.96" />
          <line x1="47.5" y1="23" x2="47" y2="51" stroke="var(--sc-crys-top)" stroke-width="0.65" opacity="0.72" />
        </g>

        <g>
          <polygon points="56,51 60,30 67,21 70,29 66,51" fill="url(#agyScMid)" />
          <polygon points="67,21 60,30 56,51 61.5,51 64.5,31" fill="url(#agyScLit)" opacity="0.9" />
          <polygon points="67,21 70,29 66,51 61.5,51 64.5,31" fill="url(#agyScShade)" opacity="0.75" />
          <polyline points="60,30 67,21 70,29" stroke="var(--sc-crys-edge)" stroke-width="0.75" />
          <line x1="67" y1="21" x2="64.5" y2="31" stroke="var(--sc-crys-top)" stroke-width="0.75" opacity="0.9" />
        </g>

        <g>
          <polygon points="69,51 75,37 79,41 77,51" fill="url(#agyScLit)" opacity="0.86" />
          <polygon points="75,37 79,41 77,51 73,51" fill="url(#agyScShade)" opacity="0.65" />
          <polyline points="69,51 75,37 79,41" stroke="var(--sc-gold-soft)" stroke-width="0.65" />
        </g>

        <path d="M 14 51 Q 47 42 84 51" stroke="var(--sc-gold)" stroke-width="1.1" stroke-linecap="round" opacity="0.86" />
        <circle cx="48" cy="46.5" r="1.6" fill="var(--sc-core-fill)" stroke="var(--sc-gold)" stroke-width="0.65" />
        <circle cx="31" cy="48.4" r="1.0" fill="var(--sc-gold)" />
        <circle cx="66" cy="48.4" r="1.0" fill="var(--sc-gold)" />

        <g class="agy-sc-shard-a">
          <polygon points="27,10 29.2,14.2 27,18.4 24.8,14.2" fill="var(--sc-gold)" opacity="0.92" />
        </g>
        <g class="agy-sc-shard-b">
          <polygon points="88,24 90.0,27.5 88,31.0 86.0,27.5" fill="var(--sc-crys-lit)" stroke="var(--sc-gold-soft)" stroke-width="0.5" />
        </g>
        <g class="agy-sc-shard-c">
          <path d="M 118 33 L 119.3 36.0 L 122.4 37.3 L 119.3 38.6 L 118 41.6 L 116.7 38.6 L 113.6 37.3 L 116.7 36.0 Z" fill="var(--sc-gold)" opacity="0.82" />
        </g>
      </svg>

      <!-- Mid-Span Asymmetric Starlight Composition (v5 locked: star x=96, moon x=274) -->
      <svg class="agy-sc-mid" viewBox="0 0 340 26" preserveAspectRatio="xMidYMax meet" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="agyScMidRib" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-ring-silver)" stop-opacity="0" />
            <stop offset="26%" stop-color="var(--sc-ring-silver)" stop-opacity="0.68" />
            <stop offset="44%" stop-color="var(--sc-gold)" stop-opacity="0.88" />
            <stop offset="74%" stop-color="var(--sc-ring-silver)" stop-opacity="0.64" />
            <stop offset="100%" stop-color="var(--sc-ring-silver)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d="M 8 21 C 40 21 62 14 96 13 C 148 12 192 20 246 16 C 282 12.5 306 20 334 21" stroke="url(#agyScMidRib)" stroke-width="1.0" stroke-linecap="round" />
        <path d="M 32 21 C 64 18 84 16 122 18" stroke="var(--sc-gold-soft)" stroke-width="0.65" stroke-dasharray="2.2 3.2" stroke-linecap="round" />

        <g class="agy-sc-mid-star" transform="translate(96, 13)">
          <ellipse cx="0" cy="0" rx="10.5" ry="4.4" transform="rotate(-14)" stroke="var(--sc-gold-soft)" stroke-width="0.65" />
          <path d="M 0 -6.4 C 0.7 -1.9 1.9 -0.7 6.4 0 C 1.9 0.7 0.7 1.9 0 6.4 C -0.7 1.9 -1.9 0.7 -6.4 0 C -1.9 -0.7 -0.7 -1.9 0 -6.4 Z" fill="var(--sc-core-fill)" stroke="var(--sc-gold)" stroke-width="0.7" />
          <circle cx="0" cy="0" r="1.25" fill="var(--sc-crys-mid)" opacity="0.85" />
        </g>

        <g opacity="0.9">
          <polyline points="228,18.2 252,12.5 278,15.8 298,11.2" stroke="var(--sc-ring-silver)" stroke-width="0.65" stroke-dasharray="1.8 2.2" opacity="0.75" />
          <circle cx="228" cy="18.2" r="1.2" fill="var(--sc-ring-silver)" />
          <circle cx="252" cy="12.5" r="1.65" fill="var(--sc-gold)" />
          <circle cx="278" cy="15.8" r="1.15" fill="var(--sc-core-fill)" />
          <path d="M 298 8.2 L 298.7 10.4 L 301 11.2 L 298.7 12.0 L 298 14.2 L 297.3 12.0 L 295 11.2 L 297.3 10.4 Z" fill="var(--sc-gold)" />
        </g>
        <g class="agy-sc-mid-moon" transform="translate(274, 9)" style="filter: drop-shadow(0 0 4px rgba(255, 240, 196, 0.72));">
          <path d="M 3.3 -4.3 A 4.9 4.9 0 1 0 3.3 4.3 A 3.65 3.65 0 1 1 3.3 -4.3 Z" fill="var(--sc-core-fill)" stroke="var(--sc-gold)" stroke-width="0.45" opacity="0.98" />
        </g>
        <circle cx="68" cy="16.5" r="1.0" fill="var(--sc-gold)" opacity="0.75" />
        <circle cx="144" cy="16.8" r="0.95" fill="var(--sc-ring-silver)" opacity="0.70" />
      </svg>

      <!-- Right Anchor (-6% scaled): Counter-Rotating Starlight Astrolabe (core star -13%) -->
      <svg class="agy-sc-right" viewBox="0 0 140 56" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="agyScCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fff8e8" stop-opacity="0.95" />
            <stop offset="44%" stop-color="#d4b8ff" stop-opacity="0.50" />
            <stop offset="100%" stop-color="#9e7bff" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="agyScMoonGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--sc-gold)" />
            <stop offset="100%" stop-color="var(--sc-ring-silver)" />
          </linearGradient>
        </defs>
        <path d="M 2 51 Q 48 39 84 50" stroke="var(--sc-arc)" stroke-width="1.05" stroke-linecap="round" />
        <path d="M 64 51 A 29 17 0 0 1 122 51" stroke="url(#agyScMoonGrad)" stroke-width="1.4" stroke-linecap="round" opacity="0.88" />
        <path d="M 73 51 A 20 11 0 0 1 113 51" stroke="var(--sc-gold-soft)" stroke-width="0.85" stroke-linecap="round" />
        <circle cx="64" cy="51" r="1.4" fill="var(--sc-gold)" />
        <circle cx="122" cy="51" r="1.4" fill="var(--sc-gold)" />
        <circle cx="93" cy="27" r="22" fill="url(#agyScCoreGlow)" opacity="0.74" />
        <g class="agy-sc-astro-outer" transform="translate(93, 27)">
          <circle cx="0" cy="0" r="22" stroke="var(--sc-gold)" stroke-width="1.0" opacity="0.88" />
          <circle cx="0" cy="0" r="19.2" stroke="var(--sc-ring-silver)" stroke-width="0.58" stroke-dasharray="1.8 2.6" opacity="0.8" />
          <line x1="0" y1="-25" x2="0" y2="-19" stroke="var(--sc-gold)" stroke-width="1.15" stroke-linecap="round" />
          <line x1="0" y1="19" x2="0" y2="25" stroke="var(--sc-gold)" stroke-width="1.15" stroke-linecap="round" />
          <line x1="-25" y1="0" x2="-19" y2="0" stroke="var(--sc-gold)" stroke-width="1.15" stroke-linecap="round" />
          <line x1="19" y1="0" x2="25" y2="0" stroke="var(--sc-gold)" stroke-width="1.15" stroke-linecap="round" />
          <circle cx="15.5" cy="-15.5" r="1.9" fill="var(--sc-core-fill)" stroke="var(--sc-gold)" stroke-width="0.6" />
          <circle cx="-15.5" cy="15.5" r="1.45" fill="var(--sc-gold)" />
          <circle cx="-15.5" cy="-15.5" r="1.1" fill="var(--sc-ring-silver)" />
          <circle cx="15.5" cy="15.5" r="1.1" fill="var(--sc-ring-silver)" />
        </g>
        <g class="agy-sc-astro-inner" transform="translate(93, 27)">
          <ellipse cx="0" cy="0" rx="16.2" ry="7.4" transform="rotate(28)" stroke="var(--sc-ring-silver)" stroke-width="1.0" opacity="0.90" />
          <ellipse cx="0" cy="0" rx="16.2" ry="7.4" transform="rotate(-28)" stroke="var(--sc-gold-soft)" stroke-width="0.9" opacity="0.90" />
          <circle cx="0" cy="0" r="10.2" stroke="var(--sc-gold-soft)" stroke-width="0.55" stroke-dasharray="1.5 2.2" />
        </g>
        <g class="agy-sc-astro-core" transform="translate(93, 27)">
          <path d="M 0 -8.7 C 0.87 -2.52 2.52 -0.87 8.7 0 C 2.52 0.87 0.87 2.52 0 8.7 C -0.87 2.52 -2.52 0.87 -8.7 0 C -2.52 -0.87 -0.87 -2.52 0 -8.7 Z" fill="var(--sc-core-fill)" stroke="var(--sc-gold)" stroke-width="0.72" />
          <path d="M 0 -4.87 L 1.22 -1.22 L 4.87 0 L 1.22 1.22 L 0 4.87 L -1.22 1.22 L -4.87 0 L -1.22 -1.22 Z" fill="var(--sc-crys-lit)" opacity="0.82" />
          <circle cx="0" cy="0" r="1.35" fill="var(--sc-core-fill)" />
        </g>
      </svg>

      <!-- Living Accent: Translucent Starlight Butterfly -->
      <svg class="agy-sc-butterfly" viewBox="0 0 30 25" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="agyScWingG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffebfc" stop-opacity="0.96" />
            <stop offset="50%" stop-color="#d4aaff" stop-opacity="0.88" />
            <stop offset="100%" stop-color="#8ec7ff" stop-opacity="0.80" />
          </linearGradient>
        </defs>
        <g class="agy-sc-wing-l">
          <path d="M 14.5 12 C 10.2 3.5 2.0 2.4 1.6 8.4 C 1.4 12.1 6.7 14.0 13.6 13.1 Z" fill="url(#agyScWingG)" stroke="var(--sc-gold)" stroke-width="0.65" />
          <path d="M 14.1 13.5 C 8.5 14.0 4.3 17.9 6.4 20.9 C 8.2 23.4 12.9 20.2 14.3 14.7 Z" fill="url(#agyScWingG)" opacity="0.88" />
          <circle cx="7.2" cy="8.5" r="1.05" fill="#fff8de" opacity="0.95" />
        </g>
        <g class="agy-sc-wing-r">
          <path d="M 15.5 12 C 19.8 3.5 28.0 2.4 28.4 8.4 C 28.6 12.1 23.3 14.0 16.4 13.1 Z" fill="url(#agyScWingG)" stroke="var(--sc-gold)" stroke-width="0.65" />
          <path d="M 15.9 13.5 C 21.5 14.0 25.7 17.9 23.6 20.9 C 21.8 23.4 17.1 20.2 15.7 14.7 Z" fill="url(#agyScWingG)" opacity="0.88" />
          <circle cx="22.8" cy="8.5" r="1.05" fill="#fff8de" opacity="0.95" />
        </g>
        <ellipse cx="15" cy="13.0" rx="0.9" ry="3.7" fill="var(--sc-gold)" />
      </svg>
    `;
  }

  function mountainSceneHTML() {
    return `
      <div class="agy-sc-rail"></div>

      <!-- Left Anchor (-5% scaled): Layered Violet-Mist Peaks + Enlarged Fine Pine (+8%) + Unobstructed Right-Shoulder Pagoda + Cloud Ribbons -->
      <svg class="agy-sc-mt-left" viewBox="0 0 226 52" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="agyMtFarG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--sc-mt-far-top)" />
            <stop offset="100%" stop-color="var(--sc-mt-far-bot)" />
          </linearGradient>
          <linearGradient id="agyMtMidG" x1="0" y1="0" x2="0.15" y2="1">
            <stop offset="0%" stop-color="var(--sc-mt-mid-top)" />
            <stop offset="100%" stop-color="var(--sc-mt-mid-bot)" />
          </linearGradient>
          <linearGradient id="agyMtNearG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--sc-mt-near-top)" />
            <stop offset="100%" stop-color="var(--sc-mt-near-bot)" />
          </linearGradient>
          <linearGradient id="agyMtRidgeG" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-mt-ridge)" stop-opacity="0.18" />
            <stop offset="35%" stop-color="var(--sc-mt-ridge)" stop-opacity="0.92" />
            <stop offset="68%" stop-color="var(--sc-mt-ridge-gold)" stop-opacity="0.72" />
            <stop offset="100%" stop-color="var(--sc-mt-ridge)" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="agyMtCloudG" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
            <stop offset="28%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0.88" />
            <stop offset="68%" stop-color="var(--sc-mt-cloud-b)" stop-opacity="0.78" />
            <stop offset="100%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="agyMtMistG" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
            <stop offset="40%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0.46" />
            <stop offset="100%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
          </linearGradient>
          <radialGradient id="agyMtLanternGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fff4cc" stop-opacity="0.96" />
            <stop offset="45%" stop-color="#ffd580" stop-opacity="0.52" />
            <stop offset="100%" stop-color="#ffd580" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- Distant hazy mountain silhouette sloping gently out to a right-edge promontory for the pagoda -->
        <path d="M 4 50 C 26 43 48 27 76 25 C 102 23 122 33 148 34.5 C 170 35.8 184 39.2 198 42.2 C 208 44.5 216 47.5 224 50 Z" fill="url(#agyMtFarG)" />
        <path d="M 38 35 C 54 27 66 25 76 25 C 96 24 118 33 148 34.5 C 170 35.8 186 39.4 202 43.2" stroke="var(--sc-mt-ridge)" stroke-width="0.6" opacity="0.45" stroke-linecap="round" />

        <!-- Unobstructed slender 3-tier Eastern pagoda standing gracefully at the far-right slope toe (x=188) -->
        <g transform="translate(188, 42.5)">
          <!-- Spire & finial -->
          <line x1="0" y1="-16.5" x2="0" y2="-12.2" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.75" stroke-linecap="round" />
          <circle cx="0" cy="-15.0" r="0.7" fill="var(--sc-mt-moon-fill)" />
          <!-- Top tier roof + body -->
          <path d="M -4.2 -10.0 Q 0 -12.0 4.2 -10.0 L 3.0 -9.0 L -3.0 -9.0 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.42" />
          <rect x="-2.1" y="-9.0" width="4.2" height="2.7" fill="var(--sc-mt-near-top)" />
          <!-- Middle tier upturned eaves + warm lantern glow -->
          <path d="M -5.8 -5.8 Q 0 -7.6 5.8 -5.8 L 4.0 -4.7 L -4.0 -4.7 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.46" />
          <rect x="-2.9" y="-4.7" width="5.8" height="3.1" fill="var(--sc-mt-near-top)" />
          <circle cx="0" cy="-3.1" r="3.6" fill="url(#agyMtLanternGlow)" opacity="0.80" />
          <rect x="-0.85" y="-3.8" width="1.7" height="1.7" rx="0.4" fill="#fff4cf" />
          <!-- Base tier upturned eaves + foundation resting cleanly on the slope -->
          <path d="M -7.4 -1.0 Q 0 -2.8 7.4 -1.0 L 5.2 0.1 L -5.2 0.1 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.48" />
          <rect x="-4.0" y="0.1" width="8.0" height="3.2" fill="var(--sc-mt-pine)" opacity="0.94" />
        </g>

        <!-- Hero graceful Eastern peak (slightly lower profile to keep crane balanced) -->
        <path d="M 8 50 C 20 44 33 32 45 22.5 C 51.5 17 56.5 16.2 62.5 19.8 C 72 26 84 37 106 40 C 122 42 136 45.5 150 50 Z" fill="url(#agyMtMidG)" />
        <path d="M 55.5 17.2 C 52.5 25.5 44.5 37 32 50 L 103 50 C 86 42 72 31 62.5 19.8 C 59.5 17.6 57.5 17.0 55.5 17.2 Z" fill="var(--sc-mt-near-bot)" opacity="0.34" />
        <path d="M 16 46.5 C 28 37 37 28.5 46 21.5 C 52 16.8 56.5 16.5 62.5 20 C 74 28 87 37.5 109 40.5" stroke="url(#agyMtRidgeG)" stroke-width="1.05" stroke-linecap="round" />

        <!-- Enlarged (+8% visual) fine Song-style gnarled ridge pine on the left shoulder -->
        <g transform="translate(38, 26.5) scale(1.14)">
          <!-- Gnarled S-curved trunk & sweeping welcoming boughs -->
          <path d="M 0 1.2 C -0.4 -2.6 0.6 -6.2 2.2 -10.2 C 2.9 -12.0 3.8 -13.2 4.8 -14.2" stroke="var(--sc-mt-pine)" stroke-width="1.35" stroke-linecap="round" />
          <path d="M 0.3 -4.8 C -3.8 -5.4 -7.2 -5.0 -10.4 -6.6" stroke="var(--sc-mt-pine)" stroke-width="0.92" stroke-linecap="round" />
          <path d="M 1.4 -8.2 C 5.2 -9.4 8.6 -9.6 11.8 -8.6" stroke="var(--sc-mt-pine)" stroke-width="0.88" stroke-linecap="round" />
          <path d="M 2.8 -11.4 C 0.2 -12.6 -2.6 -12.8 -5.0 -12.0" stroke="var(--sc-mt-pine)" stroke-width="0.75" stroke-linecap="round" />
          <!-- Layered Song-ink flat-topped pine needle clouds with moonlit frost rim -->
          <path d="M -12.6 -6.8 C -10.4 -9.4 -5.2 -9.6 -2.2 -7.4 C -4.6 -6.0 -9.6 -5.8 -12.6 -6.8 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-pine-rim)" stroke-width="0.42" />
          <path d="M -9.2 -8.2 C -7.4 -9.0 -4.8 -8.8 -3.4 -7.7" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.4" opacity="0.72" stroke-linecap="round" />

          <path d="M -6.8 -12.0 C -4.2 -14.4 0.8 -14.5 3.6 -12.4 C 0.8 -11.2 -4.0 -11.0 -6.8 -12.0 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-pine-rim)" stroke-width="0.44" />
          <path d="M 0.6 -14.2 C 3.6 -16.8 9.2 -16.6 12.2 -14.2 C 9.0 -12.8 3.6 -12.8 0.6 -14.2 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-pine-rim)" stroke-width="0.46" />
          <path d="M 2.8 -15.3 C 5.2 -16.2 8.6 -16.0 10.6 -14.7" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.45" opacity="0.82" stroke-linecap="round" />

          <path d="M 5.6 -9.0 C 8.8 -11.4 13.8 -11.2 16.4 -8.8 C 13.4 -7.6 8.6 -7.6 5.6 -9.0 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-pine-rim)" stroke-width="0.42" />
          <path d="M 8.0 -10.0 C 10.6 -10.7 13.2 -10.5 14.8 -9.3" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.38" opacity="0.70" stroke-linecap="round" />

          <path d="M -3.2 -5.0 C -0.4 -6.8 3.6 -6.8 6.2 -5.0 C 3.4 -4.0 -0.4 -4.0 -3.2 -5.0 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-pine-rim)" stroke-width="0.36" opacity="0.92" />
        </g>

        <!-- Low foreground ink-violet knoll -->
        <path d="M 2 50 C 16 44.5 28 39 40 40 C 54 41 68 45.5 86 50 Z" fill="url(#agyMtNearG)" />
        <path d="M 10 47.8 C 22 42.6 32 39.8 42 40.4 C 52 41.0 64 44.6 78 48.6" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.65" opacity="0.58" stroke-linecap="round" />

        <!-- Drifting Eastern cloud ribbons wrapping around the mountain waist -->
        <g class="agy-sc-mt-cloud-l">
          <path d="M 18 38.5 C 46 34.5 64 42 96 38.2 C 122 35.2 144 41 176 38.8 C 192 37.6 204 40 216 43" stroke="url(#agyMtCloudG)" stroke-width="1.3" stroke-linecap="round" />
          <path d="M 32 43.2 C 62 40.5 84 45 118 42.4 C 146 40 168 44 198 44.5" stroke="url(#agyMtMistG)" stroke-width="2.5" stroke-linecap="round" />
          <path d="M 64 35.6 C 74 33.4 86 33.6 95 35.8" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.68" opacity="0.66" stroke-linecap="round" />
        </g>

        <!-- Subtle floating star motes -->
        <g class="agy-sc-shard-a">
          <path d="M 18 14 L 18.6 16.0 L 20.6 16.6 L 18.6 17.2 L 18 19.2 L 17.4 17.2 L 15.4 16.6 L 17.4 16.0 Z" fill="var(--sc-mt-ridge-gold)" opacity="0.86" />
        </g>
        <circle cx="98" cy="19" r="1.1" fill="var(--sc-mt-ridge)" opacity="0.72" />
        <circle cx="176" cy="23" r="0.95" fill="var(--sc-mt-ridge-gold)" opacity="0.68" />
      </svg>

      <!-- Mid-Span Poetic Negative Space: Far Mountain Echo + Thin Mist + Solitary Starlight Boat with Warm Lantern -->
      <svg class="agy-sc-mt-mid" viewBox="0 0 352 30" preserveAspectRatio="xMidYMax meet" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="agyMtMidRidge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-mt-far-top)" stop-opacity="0" />
            <stop offset="30%" stop-color="var(--sc-mt-far-top)" stop-opacity="0.52" />
            <stop offset="72%" stop-color="var(--sc-mt-far-top)" stop-opacity="0.28" />
            <stop offset="100%" stop-color="var(--sc-mt-far-top)" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="agyMtMidVeil" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
            <stop offset="28%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0.58" />
            <stop offset="56%" stop-color="var(--sc-mt-cloud-b)" stop-opacity="0.64" />
            <stop offset="86%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0.44" />
            <stop offset="100%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
          </linearGradient>
          <radialGradient id="agyMtBoatLantern" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fff8d8" stop-opacity="0.98" />
            <stop offset="45%" stop-color="#ffd27d" stop-opacity="0.58" />
            <stop offset="100%" stop-color="#ffd27d" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- Whisper-faint distant mountain echo on the left-mid -->
        <path d="M 12 27 C 46 21 76 16 108 18.5 C 134 20.5 156 25 186 27 Z" fill="url(#agyMtMidRidge)" opacity="0.52" />
        <path d="M 32 23.2 C 62 18.4 86 16.5 112 18.8" stroke="var(--sc-mt-ridge)" stroke-width="0.55" opacity="0.42" stroke-linecap="round" />

        <!-- Long wispy Eastern cloud / star-river thread bridging left mountain and right moon -->
        <path d="M 16 24.5 C 68 23.5 104 18.5 152 21 C 204 23.8 248 18.8 336 22.8" stroke="url(#agyMtMidVeil)" stroke-width="1.0" stroke-linecap="round" />
        <path d="M 192 25.0 C 234 22.8 272 24.2 316 21.2" stroke="var(--sc-mt-cloud-a)" stroke-width="0.62" opacity="0.46" stroke-dasharray="3.2 4.2" stroke-linecap="round" />

        <!-- Off-center right poetic accent: Clear, sculpted Solitary Eastern Skiff with Bamboo Canopy, Oar & Warm Bow Lantern (x=284) -->
        <g class="agy-sc-mt-mid-star" transform="translate(284, 21.5)" style="filter: drop-shadow(0 0 5px rgba(242, 224, 255, 0.52));">
          <!-- Crisp silver-gold mist/water ripples beneath the skiff -->
          <path d="M -20 3.6 Q -5 5.0 10 3.4 Q 17 2.8 22 3.8" stroke="var(--sc-mt-ridge)" stroke-width="0.78" opacity="0.74" stroke-linecap="round" />
          <path d="M -12 5.6 Q 1 6.5 14 5.5" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.62" opacity="0.58" stroke-linecap="round" />
          <!-- Slender stern sculling oar -->
          <line x1="-11.5" y1="-0.2" x2="-19.5" y2="3.4" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.75" stroke-linecap="round" opacity="0.88" />
          <!-- Sculpted upturned Song-style hull (high-contrast dark violet silhouette + crisp gold gunwale rim) -->
          <path d="M -17.5 -1.4 C -11.8 2.8 9.2 2.8 16.8 -2.0 C 12.6 0.2 -10.8 0.5 -17.5 -1.4 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.88" stroke-linejoin="round" />
          <!-- Highlight strip along the top edge of the hull -->
          <path d="M -15.2 -0.6 C -9.6 1.2 8.2 1.1 14.8 -1.2" stroke="var(--sc-mt-moon-fill)" stroke-width="0.45" opacity="0.72" stroke-linecap="round" />
          <!-- Refined arched bamboo awning canopy with subtle warm cabin window glow -->
          <path d="M -7.6 -0.2 C -6.8 -5.4 2.4 -5.6 4.8 -0.2 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-ridge)" stroke-width="0.78" stroke-linejoin="round" />
          <path d="M -4.2 -0.4 C -3.8 -3.6 0.8 -3.8 2.2 -0.4" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.48" opacity="0.78" />
          <ellipse cx="1.2" cy="-1.6" rx="1.5" ry="1.0" fill="#ffe6a8" opacity="0.78" />
          <!-- Graceful curved bow lantern pole facing the cold moon -->
          <path d="M 11.4 -1.0 C 12.8 -5.2 14.5 -7.0 16.4 -6.6" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.78" stroke-linecap="round" />
          <!-- Luminous warm golden fishing lantern + shimmering water reflection -->
          <circle cx="16.5" cy="-4.6" r="5.6" fill="url(#agyMtBoatLantern)" opacity="0.95" />
          <ellipse cx="16.5" cy="-4.6" rx="1.35" ry="1.65" fill="#fff8de" stroke="#ffd27d" stroke-width="0.4" />
          <ellipse cx="16.5" cy="3.6" rx="4.2" ry="0.9" fill="#ffe09c" opacity="0.62" />
        </g>

        <circle cx="94" cy="12.5" r="1.05" fill="var(--sc-mt-ridge)" opacity="0.68" />
        <circle cx="132" cy="15.0" r="0.85" fill="var(--sc-mt-ridge-gold)" opacity="0.58" />
        <circle cx="232" cy="13.8" r="0.95" fill="var(--sc-mt-ridge)" opacity="0.68" />
        <circle cx="320" cy="12.2" r="1.05" fill="var(--sc-mt-ridge-gold)" opacity="0.74" />
      </svg>

      <!-- Right Anchor: Luminous Eastern Cold Moon + Veiling Cloud Wisp + Subtle Low Knoll -->
      <svg class="agy-sc-mt-right" viewBox="0 0 156 54" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="agyMtMoonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fff9ea" stop-opacity="0.88" />
            <stop offset="42%" stop-color="#d8c2ff" stop-opacity="0.38" />
            <stop offset="100%" stop-color="#9e7bff" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="agyMtMoonDisc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="55%" stop-color="var(--sc-mt-moon-fill)" />
            <stop offset="100%" stop-color="#f6e2b4" />
          </linearGradient>
          <linearGradient id="agyMtRightHill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--sc-mt-mid-top)" stop-opacity="0.78" />
            <stop offset="100%" stop-color="var(--sc-mt-mid-bot)" stop-opacity="0.45" />
          </linearGradient>
          <linearGradient id="agyMtMoonCloud" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
            <stop offset="36%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0.90" />
            <stop offset="74%" stop-color="var(--sc-mt-cloud-b)" stop-opacity="0.82" />
            <stop offset="100%" stop-color="var(--sc-mt-cloud-a)" stop-opacity="0" />
          </linearGradient>
        </defs>

        <path d="M 38 51 C 64 46 86 38 112 37 C 130 36.2 142 42 152 51 Z" fill="url(#agyMtRightHill)" opacity="0.78" />
        <path d="M 52 48.2 C 74 43 92 38 112 37.2 C 126 36.7 137 40.5 147 47.5" stroke="var(--sc-mt-ridge)" stroke-width="0.75" opacity="0.62" stroke-linecap="round" />

        <g class="agy-sc-mt-moon" transform="translate(106, 22)">
          <circle cx="0" cy="0" r="23" fill="url(#agyMtMoonHalo)" opacity="0.82" />
          <circle cx="0" cy="0" r="16.5" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.55" stroke-dasharray="2.4 3.4" opacity="0.52" />
          <g transform="rotate(-14)">
            <path d="M 6.4 -11.0 A 12.6 12.6 0 1 0 6.4 11.0 A 9.7 9.7 0 1 1 6.4 -11.0 Z" fill="url(#agyMtMoonDisc)" stroke="var(--sc-mt-moon-rim)" stroke-width="0.65" />
          </g>
          <path d="M -14.5 -8.8 L -13.9 -7.0 L -12.1 -6.4 L -13.9 -5.8 L -14.5 -4.0 L -15.1 -5.8 L -16.9 -6.4 L -15.1 -7.0 Z" fill="var(--sc-mt-moon-fill)" opacity="0.90" />
        </g>

        <g class="agy-sc-mt-cloud-r">
          <path d="M 28 36 C 54 31.5 76 36.5 104 32.2 C 120 29.8 134 32.5 148 34.5" stroke="url(#agyMtMoonCloud)" stroke-width="2.2" stroke-linecap="round" />
          <path d="M 48 39.5 C 76 36.5 102 38.5 138 37" stroke="url(#agyMtMoonCloud)" stroke-width="1.05" stroke-linecap="round" opacity="0.84" />
          <path d="M 86 29.6 C 98 27.6 112 27.8 124 30.2" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.65" opacity="0.68" stroke-linecap="round" />
        </g>

        <circle cx="52" cy="22" r="1.0" fill="var(--sc-mt-ridge)" opacity="0.66" />
        <circle cx="136" cy="14" r="1.15" fill="var(--sc-mt-ridge-gold)" opacity="0.80" />
      </svg>

      <!-- Living Accent: Fine-Brush Red-Crowned Starlight Crane (Snow Plumes + Ink-Violet Wingtips + Ruby Crown + Trailing Legs) -->
      <svg class="agy-sc-crane" viewBox="0 0 52 34" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="agyMtCraneBody" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stop-color="var(--sc-mt-crane-wing)" />
            <stop offset="45%" stop-color="var(--sc-mt-crane-fill)" />
            <stop offset="100%" stop-color="#ffffff" />
          </linearGradient>
          <linearGradient id="agyMtCraneWingTip" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--sc-mt-pine)" stop-opacity="0.96" />
            <stop offset="46%" stop-color="var(--sc-mt-crane-wing)" stop-opacity="0.94" />
            <stop offset="100%" stop-color="var(--sc-mt-crane-fill)" stop-opacity="0.98" />
          </linearGradient>
        </defs>

        <!-- Back wing with feathered ink-violet primary tips -->
        <g class="agy-sc-crane-wing-back">
          <path d="M 25.0 16.8 C 24.0 11.4 20.0 6.8 14.0 4.4 L 15.8 7.8 L 12.6 7.4 L 15.6 10.6 L 13.8 11.2 C 16.8 13.8 20.0 16.0 23.0 17.2 Z" fill="url(#agyMtCraneWingTip)" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.45" stroke-linejoin="round" opacity="0.88" />
        </g>

        <!-- Slender outstretched trailing legs -->
        <line x1="15.4" y1="19.8" x2="4.2" y2="22.8" stroke="var(--sc-mt-pine)" stroke-width="0.85" stroke-linecap="round" />
        <line x1="15.0" y1="20.5" x2="5.4" y2="24.2" stroke="var(--sc-mt-pine)" stroke-width="0.72" stroke-linecap="round" opacity="0.84" />
        <line x1="15.4" y1="19.8" x2="4.6" y2="22.6" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.32" opacity="0.65" />

        <!-- Ink-violet tail plume tuft -->
        <path d="M 12.6 18.8 C 14.4 17.6 16.8 17.8 18.4 19.2 C 16.6 20.6 14.0 20.8 11.4 20.2 Z" fill="var(--sc-mt-pine)" stroke="var(--sc-mt-ridge)" stroke-width="0.35" />

        <!-- Graceful crane torso, S-curved neck, head & golden beak -->
        <path d="M 15.6 19.6 C 18.6 17.2 23.2 16.2 27.6 16.6 C 32.2 17.0 36.2 15.6 40.4 13.8 C 42.2 13.0 43.8 13.2 45.0 14.0 C 43.8 14.6 42.2 15.0 40.4 15.4 C 36.4 17.2 32.4 19.4 27.4 20.2 C 22.8 20.9 18.6 20.8 15.6 19.6 Z" fill="url(#agyMtCraneBody)" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.45" />
        <!-- Slender ink-violet throat stripe (signature red-crowned crane elegance) -->
        <path d="M 35.8 16.2 C 38.4 15.5 40.8 14.7 42.6 14.1" stroke="var(--sc-mt-pine)" stroke-width="0.95" stroke-linecap="round" opacity="0.82" />
        <!-- Sharp golden beak -->
        <path d="M 44.6 13.6 L 50.2 13.2 L 44.8 14.7 Z" fill="var(--sc-mt-ridge-gold)" />
        <!-- Ruby-coral red crown accent -->
        <ellipse cx="43.0" cy="13.2" rx="1.2" ry="0.72" fill="#ff7878" />
        <circle cx="43.4" cy="13.0" r="0.38" fill="#ffd8d8" />

        <!-- Front sweeping primary wing with 4 carved flight feathers -->
        <g class="agy-sc-crane-wing-front">
          <path d="M 27.2 17.6 C 26.8 11.4 23.2 6.0 16.6 2.2 L 18.8 6.4 L 14.8 5.6 L 17.6 9.4 L 14.2 9.4 L 17.4 12.6 L 15.4 13.2 C 18.4 15.6 21.4 17.4 24.4 18.6 Z" fill="url(#agyMtCraneWingTip)" stroke="var(--sc-mt-ridge-gold)" stroke-width="0.52" stroke-linejoin="round" />
          <!-- Inner snow-white wing covert highlight -->
          <path d="M 26.4 17.2 C 25.4 13.0 23.0 9.6 19.8 7.8 C 21.4 11.6 22.6 14.8 24.4 17.8 Z" fill="var(--sc-mt-crane-fill)" opacity="0.92" />
        </g>
      </svg>
    `;
  }

  function renderPresetScene() {
    if (!sceneWrapEl) return;
    if (prefs.preset === 'off') {
      sceneWrapEl.innerHTML = '';
      renderedPreset = 'off';
      butterflyEl = astrolabeOuter = astrolabeInner = astrolabeCore = midStarCrest = midMoonNode = null;
      craneEl = mtMoonGroup = mtCloudLeft = mtCloudRight = mtMidStar = null;
      railEl = leftAnchorEl = midAnchorEl = rightAnchorEl = null;
      return;
    }
    if (renderedPreset === prefs.preset) return;
    renderedPreset = prefs.preset;

    if (prefs.preset === 'mountain') {
      sceneWrapEl.innerHTML = mountainSceneHTML();
      butterflyEl = astrolabeOuter = astrolabeInner = astrolabeCore = midStarCrest = midMoonNode = null;
      craneEl = sceneWrapEl.querySelector('.agy-sc-crane');
      mtMoonGroup = sceneWrapEl.querySelector('.agy-sc-mt-moon');
      mtCloudLeft = sceneWrapEl.querySelector('.agy-sc-mt-cloud-l');
      mtCloudRight = sceneWrapEl.querySelector('.agy-sc-mt-cloud-r');
      mtMidStar = sceneWrapEl.querySelector('.agy-sc-mt-mid-star');
      railEl = sceneWrapEl.querySelector('.agy-sc-rail');
      leftAnchorEl = sceneWrapEl.querySelector('.agy-sc-mt-left');
      midAnchorEl = sceneWrapEl.querySelector('.agy-sc-mt-mid');
      rightAnchorEl = sceneWrapEl.querySelector('.agy-sc-mt-right');
      bf.mode = 'perch';
      bf.x = 92;
      bf.y = 16.5;
      bf.angle = -5;
      bf.facing = 1;
      bf.idleFlapT = -1;
      bf.nextIdleFlapAt = 2.8;
    } else {
      sceneWrapEl.innerHTML = orbitSceneHTML();
      craneEl = mtMoonGroup = mtCloudLeft = mtCloudRight = mtMidStar = null;
      butterflyEl = sceneWrapEl.querySelector('.agy-sc-butterfly');
      astrolabeOuter = sceneWrapEl.querySelector('.agy-sc-astro-outer');
      astrolabeInner = sceneWrapEl.querySelector('.agy-sc-astro-inner');
      astrolabeCore = sceneWrapEl.querySelector('.agy-sc-astro-core');
      midStarCrest = sceneWrapEl.querySelector('.agy-sc-mid-star');
      midMoonNode = sceneWrapEl.querySelector('.agy-sc-mid-moon');
      railEl = sceneWrapEl.querySelector('.agy-sc-rail');
      leftAnchorEl = sceneWrapEl.querySelector('.agy-sc-left');
      midAnchorEl = sceneWrapEl.querySelector('.agy-sc-mid');
      rightAnchorEl = sceneWrapEl.querySelector('.agy-sc-right');
      bf.mode = 'perch';
      bf.x = 58;
      bf.y = 12;
      bf.angle = -10;
      bf.facing = 1;
      bf.idleFlapT = -1;
      bf.nextIdleFlapAt = 2.6;
    }
  }

  function buildDOM() {
    if (stageEl && stageEl.isConnected) return;
    stageEl = document.createElement('div');
    stageEl.id = 'agy-star-composer-stage';
    stageEl.setAttribute('data-agy-star-ui', '1');
    stageEl.setAttribute('data-agy-hans-ui', '1');

    sceneWrapEl = document.createElement('div');
    sceneWrapEl.className = 'agy-sc-scene';
    canvasEl = document.createElement('canvas');
    canvasEl.className = 'agy-sc-canvas';

    stageEl.appendChild(sceneWrapEl);
    stageEl.appendChild(canvasEl);

    // Mount inside #root/#app when safe (no transform/filter) so both in-root popovers (z-50)
    // and body portals (Model picker, Usage card, Slash menu) naturally stack ABOVE the diorama!
    let mountHost = document.body;
    const appRoot = document.querySelector('#root, #app');
    if (appRoot) {
      try {
        const rcs = getComputedStyle(appRoot);
        if ((!rcs.transform || rcs.transform === 'none') && (!rcs.filter || rcs.filter === 'none')) {
          mountHost = appRoot;
        }
      } catch (_) {}
    }
    mountHost.appendChild(stageEl);

    ctx = canvasEl.getContext('2d');
    applyThemeClass(true);
    applyPresetClass();
    renderPresetScene();
  }

  function applyThemeClass(silent = false) {
    const nextDark = detectVisualDark();
    const changed = nextDark !== isDark;
    isDark = nextDark;
    if (stageEl) {
      stageEl.classList.toggle('light', !isDark);
      stageEl.classList.toggle('dark', isDark);
    }
    if (changed && !silent && visibleNow && prefs.preset !== 'off' && !cinema.active) {
      sweepProgress = 0;
      triggerAccentFlight();
    }
  }

  function applyPresetClass() {
    if (!stageEl) return;
    stageEl.classList.toggle('off', prefs.preset === 'off');
    stageEl.classList.toggle('preset-orbit', prefs.preset === 'orbit');
    stageEl.classList.toggle('preset-mountain', prefs.preset === 'mountain');
  }

  function findActiveComposer() {
    const list = document.querySelectorAll('.surface-composer');
    let best = null;
    let bestArea = 0;
    for (const el of list) {
      const r = el.getBoundingClientRect();
      if (r.width < 220 || r.height < 36 || r.bottom < 0 || r.top > window.innerHeight) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.1) continue;
      const area = r.width * r.height;
      if (area > bestArea) {
        bestArea = area;
        best = el;
      }
    }
    return best;
  }

  function hasRoundedCardSurface(el) {
    try {
      const cs = getComputedStyle(el);
      const rad = parseFloat(cs.borderTopLeftRadius || '0');
      if (rad < 6) return false;
      const bg = cs.backgroundColor || '';
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      const bgAlpha = m ? (m[4] === undefined ? 1 : parseFloat(m[4])) : 0;
      if (bgAlpha > 0.08) return true;
      const bw = parseFloat(cs.borderTopWidth || '0') + parseFloat(cs.borderBottomWidth || '0');
      if (bw > 0 && cs.borderTopStyle !== 'none') return true;
      if (cs.backdropFilter && cs.backdropFilter !== 'none') return true;
    } catch (_) {}
    return false;
  }

  const DOCK_ACTION_BTN_RE = /^(?:跳过|继续|提交|批准|允许|拒绝|取消|发送|排队|确认|下一步|Skip|Continue|Submit|Approve|Allow|Reject|Deny|Cancel|Confirm|Next|Queued|Dismiss|Accept|Decline)$/i;

  function isInsideMainChatScrollDeep(el, comp) {
    let cur = el;
    for (let i = 0; i < 24 && cur && cur !== document.body && cur !== document.documentElement; i += 1) {
      if (cur === comp || cur.contains(comp)) return false;
      if (cur.matches?.('[role="log"], [aria-label="Agent response"], [aria-label="智能体回复"], article')) {
        return true;
      }
      try {
        const cs = getComputedStyle(cur);
        if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight + 24) {
          const r = cur.getBoundingClientRect();
          // Main chat transcript scroller is tall and does not itself look like a bounded dock card
          if (r.height > Math.max(260, window.innerHeight * 0.42) && !hasRoundedCardSurface(cur)) {
            return true;
          }
        }
      } catch (_) {}
      cur = cur.parentElement;
    }
    return false;
  }

  function isInteractiveComposerDockCard(el, comp, baseRect) {
    if (!el || el === comp || el.contains(comp) || comp.contains(el)) return false;
    if (el.id === 'agy-star-composer-stage' || el.hasAttribute('data-agy-star-ui') || el.hasAttribute('data-agy-showcase-suggest')) return false;
    if (isInsideMainChatScrollDeep(el, comp)) return false;
    if (el.querySelector?.('[role="log"], [aria-label="Agent response"], [aria-label="智能体回复"]')) return false;
    try {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.1) return false;
      const isCard = hasRoundedCardSurface(el);
      if (!isCard) return false;
      const sr = el.getBoundingClientRect();
      const alignedW = sr.width >= baseRect.width * 0.62 && sr.width <= baseRect.width + 64;
      const alignedX = Math.abs(sr.left - baseRect.left) <= 48;
      if (!alignedW || !alignedX || sr.height < 28) return false;

      // Strong whitelist fingerprint: must be a real interactive dock card (ask_question / approval / queued bar),
      // NEVER a passive chat markdown bubble!
      const btns = el.querySelectorAll('button, [role="button"]');
      let hasActionBtn = false;
      for (const b of btns) {
        const t = (b.textContent || '').trim();
        if (DOCK_ACTION_BTN_RE.test(t)) {
          hasActionBtn = true;
          break;
        }
      }
      const hasFormInput = Boolean(el.querySelector('input, textarea, [role="radio"], [role="option"], [role="checkbox"]'));
      const hasPager = /\b\d+\s*\/\s*\d+\b/.test((el.textContent || '').slice(0, 220));
      const isCompactDockBar = sr.height <= 96 && btns.length >= 1;
      if (!hasActionBtn && !hasFormInput && !hasPager && !isCompactDockBar) return false;

      return true;
    } catch (_) {
      return false;
    }
  }

  let lastDockProbeAt = 0;
  let cachedDockResult = { lift: 0, hideForTallCard: false };

  function probeComposerDockCard(comp, baseRect) {
    const now = performance.now();
    if (now - lastDockProbeAt < 120) return cachedDockResult;
    lastDockProbeAt = now;

    // Relaxed C strategy: ride cleanly atop interactive dock cards <= 420px; softly hide on ultra-tall cards (>420px)
    // so reading long questions stays 100% crisp with zero bleed-through!
    const maxRideH = Math.min(420, Math.round(window.innerHeight * 0.54));
    let anchorTop = baseRect.top;
    let totalCardH = 0;
    let foundTallCard = false;

    // Pass 1: Piercing hit-test right above composer (catches portal / sibling / floating ask_question cards!)
    // Completely safe from DSH chat bubbles thanks to deep 24-level chat-scroller rejection + action-button whitelist!
    if (typeof document.elementsFromPoint === 'function') {
      for (let pass = 0; pass < 2; pass += 1) {
        let matchedRect = null;
        const probeOffsets = [14, 28, 44];
        const xs = [
          Math.round(baseRect.left + baseRect.width * 0.5),
          Math.round(baseRect.left + Math.min(90, baseRect.width * 0.2)),
          Math.round(baseRect.right - Math.min(90, baseRect.width * 0.2))
        ];
        for (const dy of probeOffsets) {
          const probeY = anchorTop - dy;
          if (probeY < 28) break;
          for (const px of xs) {
            if (px < 0 || px > window.innerWidth) continue;
            const hits = document.elementsFromPoint(px, probeY);
            for (const hit of hits) {
              if (!hit || hit.closest?.('[data-agy-star-ui], [data-agy-showcase-suggest]') || comp.contains(hit)) continue;
              let cand = hit;
              for (let up = 0; up < 10 && cand && cand !== document.body; up += 1) {
                if (cand === comp || cand.contains(comp)) break;
                if (isInteractiveComposerDockCard(cand, comp, baseRect)) {
                  const cr = cand.getBoundingClientRect();
                  const touchingTop = cr.bottom <= anchorTop + 28 && cr.bottom >= anchorTop - 48;
                  if (touchingTop && cr.top < anchorTop - 16) {
                    matchedRect = cr;
                    break;
                  }
                }
                cand = cand.parentElement;
              }
              if (matchedRect) break;
            }
            if (matchedRect) break;
          }
          if (matchedRect) break;
        }
        if (!matchedRect) break;
        const nextLift = baseRect.top - matchedRect.top;
        if (nextLift <= maxRideH && matchedRect.top - 53 >= 48) {
          anchorTop = Math.min(anchorTop, matchedRect.top);
          totalCardH = nextLift;
        } else {
          foundTallCard = true;
          break;
        }
      }
    }

    cachedDockResult = {
      lift: foundTallCard ? 0 : Math.max(0, totalCardH),
      hideForTallCard: foundTallCard
    };
    return cachedDockResult;
  }

  function syncGeometry() {
    if (!stageEl || prefs.preset === 'off') return false;
    const comp = findActiveComposer();
    if (!comp) {
      if (visibleNow) {
        visibleNow = false;
        stageEl.classList.remove('visible');
      }
      return false;
    }
    if (comp !== composerEl) {
      composerEl = comp;
      if (resizeObs) {
        try { resizeObs.disconnect(); } catch (_) {}
        try { resizeObs.observe(comp); } catch (_) {}
      }
    }
    const r = comp.getBoundingClientRect();
    const dock = probeComposerDockCard(comp, r);
    const w = Math.round(r.width);
    const left = Math.round(r.left);
    const top = Math.round(r.top - dock.lift - 53);
    stageEl.classList.toggle('occluded', dock.hideForTallCard || top < 24);
    stageEl.style.left = `${left}px`;
    stageEl.style.top = `${top}px`;
    stageEl.style.width = `${w}px`;
    stageEl.style.height = `${stageH}px`;

    const mid = stageEl.querySelector('.agy-sc-mid, .agy-sc-mt-mid');
    if (mid && !cinema.active) mid.style.opacity = w < 440 ? '0' : '1';

    if (w !== stageW && canvasEl) {
      stageW = w;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvasEl.width = Math.max(1, Math.round(w * dpr));
      canvasEl.height = Math.round(canvasH * dpr);
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (!visibleNow) {
      visibleNow = true;
      stageEl.classList.add('visible');
    }
    return true;
  }

  function triggerAccentFlight() {
    if (cinema.active || bf.mode === 'fly' || stageW < 260) return;
    bf.mode = 'fly';
    bf.t = 0;
    bf.dur = prefs.preset === 'mountain' ? 4.2 : 3.2;
  }

  // ===== 5-Act Cinema Showcase Engine V17 (Scroll Unveil + Layered Cloud Puffs + Fixed Dark->Light & Auto-Restore) =====
  const cinema = {
    active: false,
    t: 0,
    dur: 7.8,
    preset: 'mountain',
    toggleDayNight: true,
    switchedToLight: false,
    restoredWallpaper: false,
    rippleSpawned: false,
    act1LeftCue: false,
    act1MidCue: false,
    act1RightCue: false,
    lastGroundRippleAt: -1,
    unveilMoteAcc: 0,
    wakeAcc: 0,
    cloudAcc: 0,
    petalAcc: 0,
    wake: [],
    clouds: [],
    petals: [],
    waterRings: [],
    haloPulses: []
  };

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }
  function easeOutCubic(x) {
    const t = clamp01(x);
    return 1 - Math.pow(1 - t, 3);
  }
  function easeOutQuart(x) {
    const t = clamp01(x);
    return 1 - Math.pow(1 - t, 4);
  }
  function easeInOutCubic(x) {
    const t = clamp01(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function clearCinemaInlineStyles() {
    for (const el of [railEl, leftAnchorEl, midAnchorEl, rightAnchorEl, craneEl, butterflyEl]) {
      if (!el) continue;
      el.style.removeProperty('opacity');
      el.style.removeProperty('transform');
      el.style.removeProperty('transform-origin');
      el.style.removeProperty('clip-path');
      el.style.removeProperty('transition');
      el.style.removeProperty('filter');
    }
    if (midAnchorEl) midAnchorEl.style.opacity = stageW < 440 ? '0' : '1';
  }

  function abortCinemaShowcase() {
    if (!cinema.active) return;
    cinema.active = false;
    cinema.wake.length = 0;
    cinema.clouds.length = 0;
    cinema.petals.length = 0;
    cinema.waterRings.length = 0;
    cinema.haloPulses.length = 0;
    clearCinemaInlineStyles();
    if (cinema.toggleDayNight && !cinema.restoredWallpaper) {
      cinema.restoredWallpaper = true;
      window.dispatchEvent(new CustomEvent('agy-star-skin-command', {
        detail: { action: 'cinema-restore', durationMs: 420 }
      }));
    }
  }

  function triggerCinemaShowcase(opts = {}) {
    if (prefs.preset === 'off') {
      setPreset('mountain');
    }
    if (!syncGeometry() && !visibleNow) return;
    clearCinemaInlineStyles();
    cinema.active = true;
    cinema.t = 0;
    cinema.preset = prefs.preset === 'mountain' ? 'mountain' : 'orbit';
    cinema.dur = 7.22;
    cinema.toggleDayNight = opts.toggleDayNight !== false;
    cinema.switchedToLight = false;
    cinema.restoredWallpaper = false;
    cinema.rippleSpawned = false;
    cinema.act1LeftCue = false;
    cinema.act1MidCue = false;
    cinema.act1RightCue = false;
    cinema.lastGroundRippleAt = -1;
    cinema.unveilMoteAcc = 0;
    cinema.wakeAcc = 0;
    cinema.cloudAcc = 0;
    cinema.petalAcc = 0;
    cinema.wake.length = 0;
    cinema.clouds.length = 0;
    cinema.petals.length = 0;
    cinema.waterRings.length = 0;
    cinema.haloPulses.length = 0;

    // Fixed director direction: ALWAYS open in serene Dark Violet Night (temp only, never mutates saved prefs!)
    if (cinema.toggleDayNight) {
      window.dispatchEvent(new CustomEvent('agy-star-skin-command', {
        detail: { action: 'cinema-tone', tone: 'dark', durationMs: 520 }
      }));
    }

    bf.mode = 'perch';
    bf.t = 0;
    bf.x = cinema.preset === 'mountain' ? 92 : 58;
    bf.y = cinema.preset === 'mountain' ? 16.5 : 12;
    bf.angle = cinema.preset === 'mountain' ? -5 : -10;
    bf.facing = 1;
    bf.flapPhase = 0;

    for (const el of [railEl, leftAnchorEl, midAnchorEl, rightAnchorEl]) {
      if (el) el.style.setProperty('transition', 'none', 'important');
    }
  }

  function spawnCinemaCloudPuff(x, y, isMountain, isDawnPhase) {
    const palettes = isMountain
      ? (isDawnPhase
          ? [
              { core: 'rgba(255, 246, 232,', mid: 'rgba(238, 214, 255,' },
              { core: 'rgba(255, 224, 238,', mid: 'rgba(222, 198, 255,' },
              { core: 'rgba(244, 232, 255,', mid: 'rgba(255, 234, 194,' }
            ]
          : [
              { core: 'rgba(224, 198, 255,', mid: 'rgba(164, 134, 242,' },
              { core: 'rgba(255, 232, 194,', mid: 'rgba(202, 174, 255,' },
              { core: 'rgba(246, 206, 234,', mid: 'rgba(176, 148, 246,' }
            ])
      : [
          { core: 'rgba(214, 196, 255,', mid: 'rgba(148, 126, 248,' },
          { core: 'rgba(255, 238, 200,', mid: 'rgba(196, 174, 255,' },
          { core: 'rgba(202, 224, 255,', mid: 'rgba(174, 152, 252,' }
        ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    cinema.clouds.push({
      x,
      y,
      vx: 36 + Math.random() * 52,
      vy: (Math.random() - 0.52) * 11,
      rx: 26 + Math.random() * 34,
      ry: 11 + Math.random() * 14,
      rot: (Math.random() - 0.5) * 0.24,
      grow: 1.24 + Math.random() * 0.35,
      alpha: 0.16 + Math.random() * 0.14,
      life: 0,
      maxLife: 1.35 + Math.random() * 0.85,
      core: pal.core,
      mid: pal.mid
    });
    if (cinema.clouds.length > 64) cinema.clouds.shift();
  }

  function spawnCinemaPetal(x, y, isMountain) {
    const palettes = isMountain
      ? [
          { fill: '#ffe0ee', tip: '#f6a8cc', rim: 'rgba(255,250,254,0.85)' },
          { fill: '#eedaff', tip: '#c8a2f8', rim: 'rgba(252,246,255,0.82)' },
          { fill: '#fff0c8', tip: '#f2cb7c', rim: 'rgba(255,252,240,0.85)' },
          { fill: '#ffd0e4', tip: '#ea98c2', rim: 'rgba(255,244,250,0.80)' }
        ]
      : [
          { fill: '#e6d4ff', tip: '#b492f8', rim: 'rgba(250,244,255,0.85)' },
          { fill: '#f8d8ff', tip: '#d89cf4', rim: 'rgba(255,246,255,0.85)' },
          { fill: '#fff0c4', tip: '#ecc472', rim: 'rgba(255,252,238,0.85)' },
          { fill: '#d2e6ff', tip: '#94baf6', rim: 'rgba(244,250,255,0.85)' }
        ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    cinema.petals.push({
      x,
      y,
      vx: 30 + Math.random() * 58,
      vy: -10 + Math.random() * 20,
      w: 3.6 + Math.random() * 3.2,
      h: 1.8 + Math.random() * 1.7,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 3.2,
      spin: Math.random() * Math.PI * 2,
      vspin: 2.2 + Math.random() * 2.8,
      swayPhase: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 2.0 + Math.random() * 1.35,
      fill: pal.fill,
      tip: pal.tip,
      rim: pal.rim,
      isStarShard: !isMountain && Math.random() < 0.25
    });
    if (cinema.petals.length > 52) cinema.petals.shift();
  }

  function evalCinemaFlight(u, isMountain) {
    const w = Math.max(320, stageW);
    const x0 = isMountain ? 92 : 58;
    const xRight = w - (isMountain ? 44 : 52);
    const xLeftSweep = isMountain ? 34 : 28;
    if (u <= 0.56) {
      // Sweeping cinematic diagonal ascent across clouds toward dawn moon
      const p = easeInOutCubic(u / 0.56);
      const x = x0 + (xRight - x0) * p;
      const arch = Math.sin(p * Math.PI);
      const wave = Math.sin(p * Math.PI * 2) * 4.5;
      const y = (isMountain ? 15 : 12) - arch * (isMountain ? 52 : 46) + wave;
      const depthScale = 1 + Math.sin(p * Math.PI) * (isMountain ? 0.24 : 0.20);
      return { x, y, dir: 1, scale: depthScale };
    }
    // Unhurried high-arc return softly alighting back on the pine peak
    const p = easeInOutCubic((u - 0.56) / 0.44);
    const x = xRight + (x0 - xRight) * p - Math.sin(p * Math.PI) * Math.min(24, Math.max(0, x0 - xLeftSweep));
    const y = (isMountain ? 16.5 : 12) - Math.sin(p * Math.PI) * (isMountain ? 26 : 24);
    const depthScale = 1 + Math.sin(p * Math.PI) * 0.08;
    return { x, y, dir: -1, scale: depthScale };
  }

  function applyScrollClip(el, p) {
    if (!el) return;
    if (p >= 0.998) {
      el.style.removeProperty('clip-path');
    } else {
      const rightPct = Math.max(0, (1 - p) * 100);
      el.style.setProperty('clip-path', `inset(-32px ${rightPct.toFixed(2)}% -18px -28px)`, 'important');
    }
  }

  function updateCinemaShowcase(dt) {
    if (!cinema.active) return false;
    cinema.t += dt;
    const t = cinema.t;
    const isMountain = cinema.preset === 'mountain';
    const w = Math.max(320, stageW);
    const actor = isMountain ? craneEl : butterflyEl;

    // Act 1 (0.00 - 0.58s): Calm mist fade-out (ZERO stretching/compression!) while settling into dark night
    if (t < 0.58) {
      const p = easeInOutCubic(t / 0.58);
      const op = 1 - p;
      const driftY = p * 3.5;
      if (railEl) railEl.style.setProperty('opacity', op.toFixed(3), 'important');
      if (leftAnchorEl) {
        leftAnchorEl.style.setProperty('opacity', op.toFixed(3), 'important');
        leftAnchorEl.style.setProperty('transform', `translate3d(0, ${driftY.toFixed(1)}px, 0)`, 'important');
      }
      if (midAnchorEl) {
        midAnchorEl.style.setProperty('opacity', (stageW < 440 ? 0 : op).toFixed(3), 'important');
        midAnchorEl.style.setProperty('transform', `translateX(-50%) translate3d(0, ${(driftY * 0.8).toFixed(1)}px, 0)`, 'important');
      }
      if (rightAnchorEl) {
        rightAnchorEl.style.setProperty('opacity', op.toFixed(3), 'important');
        rightAnchorEl.style.setProperty('transform', `translate3d(0, ${driftY.toFixed(1)}px, 0)`, 'important');
      }
      if (actor) actor.style.setProperty('opacity', op.toFixed(3), 'important');
    } else {
      // Act 2 (0.58 - 2.15s): Handscroll Ink-Mist Unveil (1:1 rigid geometry via left-to-right clip-path, ZERO distortion!)
      const pScroll = easeInOutCubic((t - 0.58) / 1.38);
      if (railEl) {
        railEl.style.setProperty('opacity', clamp01((t - 0.58) / 0.25).toFixed(3), 'important');
        applyScrollClip(railEl, pScroll);
      }

      const pLeft = easeOutQuart((t - 0.62) / 0.82);
      if (leftAnchorEl) {
        const ty = (1 - pLeft) * 5.0;
        leftAnchorEl.style.setProperty('opacity', clamp01(pLeft * 1.4).toFixed(3), 'important');
        leftAnchorEl.style.setProperty('transform', `translate3d(0, ${ty.toFixed(2)}px, 0)`, 'important');
        applyScrollClip(leftAnchorEl, pLeft);
      }

      const pMid = easeOutQuart((t - 1.02) / 0.72);
      if (midAnchorEl) {
        const ty = (1 - pMid) * 4.5;
        midAnchorEl.style.setProperty('opacity', (stageW < 440 ? 0 : clamp01(pMid * 1.35)).toFixed(3), 'important');
        midAnchorEl.style.setProperty('transform', `translateX(-50%) translate3d(0, ${ty.toFixed(2)}px, 0)`, 'important');
        applyScrollClip(midAnchorEl, pMid);
      }

      const pRight = easeOutQuart((t - 1.34) / 0.72);
      if (rightAnchorEl) {
        const ty = (1 - pRight) * 5.0;
        rightAnchorEl.style.setProperty('opacity', clamp01(pRight * 1.35).toFixed(3), 'important');
        rightAnchorEl.style.setProperty('transform', `translate3d(0, ${ty.toFixed(2)}px, 0)`, 'important');
        applyScrollClip(rightAnchorEl, pRight);
      }

      // Act 1 poetic brush-awaken cues: left peak/crystal glow -> mid skiff/star pulse -> right moon/astrolabe halo
      if (!cinema.act1LeftCue && t >= 0.88) {
        cinema.act1LeftCue = true;
        const lx = isMountain ? 84 : 62;
        cinema.waterRings.push({ x: lx, r: 4, maxR: 44, life: 0, maxLife: 1.05, subtle: true });
        cinema.haloPulses.push({ x: lx, y: RAIL_Y - 16, r0: 6, r1: 34, life: 0, maxLife: 0.95, kind: 'mist' });
      }
      if (!cinema.act1MidCue && t >= 1.28) {
        cinema.act1MidCue = true;
        const mx = isMountain ? Math.min(w - 90, w * 0.5 + 88) : Math.max(90, w * 0.5 - 42);
        cinema.waterRings.push({ x: mx, r: 3, maxR: 34, life: 0, maxLife: 1.05, subtle: true });
        cinema.haloPulses.push({ x: mx, y: RAIL_Y - 10, r0: 4, r1: 24, life: 0, maxLife: 0.82, kind: isMountain ? 'mist' : 'star' });
      }
      if (!cinema.act1RightCue && t >= 1.66) {
        cinema.act1RightCue = true;
        const rx = w - (isMountain ? 58 : 56);
        const ry = RAIL_Y - (isMountain ? 34 : 32);
        cinema.haloPulses.push({ x: rx, y: ry, r0: 8, r1: 46, life: 0, maxLife: 1.10, kind: 'ring' });
        cinema.waterRings.push({ x: rx, r: 3, maxR: 36, life: 0, maxLife: 1.00, subtle: true });
      }

      // Soft mist & gold ink motes drifting off the calligraphic unveil brush during Act 2
      if (t >= 0.58 && t <= 2.00) {
        const frontX = 14 + (w - 28) * pScroll;
        const brushY = RAIL_Y - 16 - Math.sin(pScroll * Math.PI * 1.35) * 18;
        cinema.unveilMoteAcc += dt;
        while (cinema.unveilMoteAcc >= 0.055) {
          cinema.unveilMoteAcc -= 0.055;
          trails.push({
            x: frontX + (Math.random() - 0.5) * 12,
            y: brushY + (Math.random() - 0.5) * 20,
            vx: 5 + Math.random() * 14,
            vy: -(7 + Math.random() * 14),
            r: 0.8 + Math.random() * 1.15,
            life: 0,
            maxLife: 0.82 + Math.random() * 0.45,
            gold: Math.random() < 0.72,
            star: Math.random() < 0.34
          });
        }
      }

      // Living actor gracefully emerges at 1.62-2.06s, then leads the Act 3 cloud sweep (2.10-4.88s)
      if (actor) {
        const actOp = clamp01((t - 1.62) / 0.42);
        actor.style.setProperty('opacity', actOp.toFixed(3), 'important');
      }
      if (t >= 2.10 && t <= 4.88) {
        const u = clamp01((t - 2.10) / 2.78);
        const prevX = bf.x;
        const prevY = bf.y;
        const pt = evalCinemaFlight(u, isMountain);
        bf.x = pt.x;
        bf.y = pt.y;
        bf.facing = pt.dir;
        const sc = pt.scale || 1;
        const dx = bf.x - prevX;
        const dy = bf.y - prevY;
        const rawPitch = (dy / Math.max(0.6, Math.abs(dx))) * 15;
        bf.angle = isMountain
          ? Math.max(-20, Math.min(20, bf.facing > 0 ? rawPitch : -rawPitch))
          : Math.max(-26, Math.min(26, rawPitch + (dx < 0 ? -8 : 8)));

        if (isMountain && craneEl) {
          bf.flapPhase += dt * 11.2;
          const flapDeg = Math.sin(bf.flapPhase) * 38;
          const wingBack = craneEl.querySelector('.agy-sc-crane-wing-back');
          const wingFront = craneEl.querySelector('.agy-sc-crane-wing-front');
          craneEl.style.transform = `translate3d(${(bf.x - 20).toFixed(1)}px, ${(bf.y - 13).toFixed(1)}px, 0) scale(${(bf.facing * sc).toFixed(3)}, ${sc.toFixed(3)}) rotate(${bf.angle.toFixed(1)}deg)`;
          if (wingFront) wingFront.style.transform = `rotate(${flapDeg.toFixed(1)}deg)`;
          if (wingBack) wingBack.style.transform = `rotate(${(flapDeg * 0.72 - 6).toFixed(1)}deg)`;
        } else if (!isMountain && butterflyEl) {
          bf.flapPhase += dt * 21;
          const wingScaleX = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(bf.flapPhase));
          const wingL = butterflyEl.querySelector('.agy-sc-wing-l');
          const wingR = butterflyEl.querySelector('.agy-sc-wing-r');
          butterflyEl.style.transform = `translate3d(${(bf.x - 14).toFixed(1)}px, ${(bf.y - 11.5).toFixed(1)}px, 0) scale(${sc.toFixed(3)}) rotate(${bf.angle.toFixed(1)}deg)`;
          if (wingL) wingL.style.transform = `scaleX(${wingScaleX.toFixed(3)})`;
          if (wingR) wingR.style.transform = `scaleX(${wingScaleX.toFixed(3)})`;
        }

        // Luminous feather stardust trail
        if (Math.random() < 0.80) {
          trails.push({
            x: bf.x - bf.facing * 10 + (Math.random() - 0.5) * 7,
            y: bf.y + (CANVAS_TOP - 1) + (Math.random() - 0.5) * 6,
            vx: -bf.facing * (7 + Math.random() * 12),
            vy: 2 + Math.random() * 8,
            r: 0.95 + Math.random() * 1.35,
            life: 0,
            maxLife: 1.0 + Math.random() * 0.65,
            gold: Math.random() < 0.62,
            star: Math.random() < 0.30
          });
        }

        // Sample true wing-wake points on the outbound cloud-parting sweep (u <= 0.58)
        if (u <= 0.58) {
          const tailX = bf.x - 18;
          const tailY = bf.y + CANVAS_TOP + 2;
          const isDawnPhase = t >= 2.82;

          cinema.wakeAcc += dt;
          if (cinema.wakeAcc >= 0.022 || cinema.wake.length === 0) {
            cinema.wakeAcc = 0;
            cinema.wake.push({ x: tailX, y: tailY, born: t });
          }

          // Soft atmospheric mist puffs trailing organically off the crane's wings
          cinema.cloudAcc += dt;
          while (cinema.cloudAcc >= 0.052) {
            cinema.cloudAcc -= 0.052;
            const cx = tailX - 6 - Math.random() * 44;
            const cy = tailY + (Math.random() - 0.5) * 28;
            spawnCinemaCloudPuff(cx, cy, isMountain, isDawnPhase);
          }

          // Translucent petals drifting off the crane's slipstream
          cinema.petalAcc += dt;
          const pInterval = isMountain ? 0.056 : 0.060;
          while (cinema.petalAcc >= pInterval) {
            cinema.petalAcc -= pInterval;
            const px = tailX - 4 - Math.random() * 48;
            const py = tailY + (Math.random() - 0.5) * 32;
            spawnCinemaPetal(px, py, isMountain);
          }
        }
      } else {
        // Calm perch pose before takeoff and after alighting
        if (isMountain && craneEl) {
          const px = 92;
          const py = 16.5 + Math.sin(t * 2.2) * 1.0;
          craneEl.style.transform = `translate3d(${(px - 20).toFixed(1)}px, ${(py - 13).toFixed(1)}px, 0) scaleX(1) rotate(-5deg)`;
        } else if (!isMountain && butterflyEl) {
          const px = 58;
          const py = 12 + Math.sin(t * 2.6) * 0.9;
          butterflyEl.style.transform = `translate3d(${(px - 14).toFixed(1)}px, ${(py - 11.5).toFixed(1)}px, 0) rotate(-10deg)`;
        }
      }
    }

    // Drift & expire crane wing-wake ribbon nodes smoothly on the breeze
    for (let i = cinema.wake.length - 1; i >= 0; i -= 1) {
      const wn = cinema.wake[i];
      const age = t - wn.born;
      if (age > 1.55) {
        cinema.wake.splice(i, 1);
        continue;
      }
      wn.x += 12 * dt;
      wn.y += Math.sin(age * 3.0 + wn.born * 4.0) * 4.5 * dt;
    }

    // Water ripples around the mid skiff as crane sweeps overhead (2.62s)
    if (!cinema.rippleSpawned && t >= 2.62) {
      cinema.rippleSpawned = true;
      const rx = isMountain ? (w * 0.5 + 88) : (w * 0.5 - 42);
      cinema.waterRings.push({ x: Math.min(w - 64, Math.max(64, rx)), r: 4, maxR: 54, life: 0, maxLife: 1.45 });
      cinema.waterRings.push({ x: Math.min(w - 64, Math.max(64, rx)), r: 2, maxR: 36, life: -0.24, maxLife: 1.25 });
    }

    // Fixed director climax (2.82s): Cloud sweep breaks open into Light Violet Dawn (temp cross-fade!)
    if (cinema.toggleDayNight && !cinema.switchedToLight && t >= 2.82) {
      cinema.switchedToLight = true;
      window.dispatchEvent(new CustomEvent('agy-star-skin-command', {
        detail: { action: 'cinema-tone', tone: 'light', durationMs: 880 }
      }));
    }

    // Act 5 gentle epilogue (6.42s): Seamlessly cross-fade back to user's original pre-cinema wallpaper!
    if (cinema.toggleDayNight && !cinema.restoredWallpaper && t >= 6.42) {
      cinema.restoredWallpaper = true;
      window.dispatchEvent(new CustomEvent('agy-star-skin-command', {
        detail: { action: 'cinema-restore', durationMs: 760 }
      }));
    }

    // Update layered cloud puffs
    for (let i = cinema.clouds.length - 1; i >= 0; i -= 1) {
      const cl = cinema.clouds[i];
      cl.life += dt;
      if (cl.life >= cl.maxLife) {
        cinema.clouds.splice(i, 1);
        continue;
      }
      cl.x += cl.vx * dt;
      cl.y += cl.vy * dt;
      cl.vx *= Math.pow(0.95, dt * 10);
    }

    // Update petals
    for (let i = cinema.petals.length - 1; i >= 0; i -= 1) {
      const pt = cinema.petals[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        cinema.petals.splice(i, 1);
        continue;
      }
      pt.swayPhase += dt * 2.5;
      pt.x += (pt.vx + Math.sin(pt.swayPhase) * 13) * dt;
      pt.y += (pt.vy + Math.cos(pt.swayPhase * 0.85) * 9) * dt;
      pt.vx *= Math.pow(0.93, dt * 10);
      pt.vy = Math.min(22, pt.vy + 12 * dt);
      pt.rot += pt.vrot * dt;
      pt.spin += pt.vspin * dt;

      // Restrained ground interaction: a few falling petals kiss the horizon rail with tiny water ripples + 2 micro-sparks
      if (pt.y >= RAIL_Y - 2 && pt.x > 24 && pt.x < w - 24) {
        if (t - cinema.lastGroundRippleAt >= 0.28 && cinema.waterRings.length < 8) {
          cinema.lastGroundRippleAt = t;
          cinema.waterRings.push({
            x: pt.x,
            r: 2,
            maxR: 15 + Math.random() * 9,
            life: 0,
            maxLife: 0.78 + Math.random() * 0.25,
            subtle: true
          });
          for (let k = 0; k < 2; k += 1) {
            trails.push({
              x: pt.x + (Math.random() - 0.5) * 5,
              y: RAIL_Y - 2,
              vx: (Math.random() - 0.5) * 16,
              vy: -(11 + Math.random() * 11),
              r: 0.75 + Math.random() * 0.75,
              life: 0,
              maxLife: 0.48 + Math.random() * 0.22,
              gold: k === 0,
              star: false
            });
          }
        }
        cinema.petals.splice(i, 1);
      }
    }

    // Update water ripples
    for (let i = cinema.waterRings.length - 1; i >= 0; i -= 1) {
      const wr = cinema.waterRings[i];
      wr.life += dt;
      if (wr.life >= wr.maxLife) {
        cinema.waterRings.splice(i, 1);
      }
    }

    // Update Act 1 scene awakening halo pulses
    for (let i = cinema.haloPulses.length - 1; i >= 0; i -= 1) {
      const hp = cinema.haloPulses[i];
      hp.life += dt;
      if (hp.life >= hp.maxLife) {
        cinema.haloPulses.splice(i, 1);
      }
    }

    // End of Act 5 -> spotless handoff back to everyday diorama
    if (t >= cinema.dur) {
      cinema.active = false;
      cinema.wake.length = 0;
      cinema.clouds.length = 0;
      cinema.petals.length = 0;
      cinema.waterRings.length = 0;
      cinema.haloPulses.length = 0;
      clearCinemaInlineStyles();
      bf.mode = 'perch';
      bf.x = isMountain ? 92 : 58;
      bf.y = isMountain ? 16.5 : 12;
      bf.angle = isMountain ? -5 : -10;
      bf.facing = 1;
      bf.nextIdleFlapAt = 3.2;
      return false;
    }
    return true;
  }

  function drawCinemaOverlay(c, dt) {
    if (!cinema.active) return;
    const t = cinema.t;
    const w = stageW;
    const railY = RAIL_Y;
    const isMountain = cinema.preset === 'mountain';

    // 1. Act 1 -> Act 2: Poetic "Ink-Gold Brush Unveil" (left spark seed -> curved calligraphic silk brush -> awakening halos!)
    if (t >= 0.24 && t <= 0.64) {
      const su = clamp01((t - 0.24) / 0.40);
      const sp = Math.sin(su * Math.PI);
      const sx = 18;
      const sy = railY - 4;
      const sg = c.createRadialGradient(sx, sy, 1, sx, sy, 26);
      sg.addColorStop(0, `rgba(255, 248, 224, ${(0.82 * sp).toFixed(3)})`);
      sg.addColorStop(0.5, `rgba(218, 192, 255, ${(0.38 * sp).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(196, 174, 255, 0)');
      c.save();
      c.fillStyle = sg;
      c.beginPath();
      c.arc(sx, sy, 26, 0, Math.PI * 2);
      c.fill();
      drawFourPointStar(c, sx, sy, 2.8 * sp, `rgba(255, 246, 214, ${sp.toFixed(3)})`);
      c.strokeStyle = `rgba(252, 236, 192, ${(0.45 * (1 - su)).toFixed(3)})`;
      c.lineWidth = 1.0;
      c.beginPath();
      c.ellipse(sx, railY, 6 + su * 24, (6 + su * 24) * 0.24, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    if (t >= 0.58 && t <= 2.04) {
      const u = clamp01((t - 0.58) / 1.46);
      const env = u < 0.12 ? (u / 0.12) : (u > 0.78 ? (1 - (u - 0.78) / 0.22) : 1);
      const headEase = easeInOutCubic(u);
      const fx = 14 + (w - 28) * headEase;
      const fy = railY - 16 - Math.sin(headEase * Math.PI * 1.35) * 18;
      const trailLen = Math.min(200, w * 0.34);
      const tailX = Math.max(12, fx - trailLen);

      c.save();
      // Graceful curved ink-gold brush filament painting the scroll open
      const brushG = c.createLinearGradient(tailX, railY - 18, fx, fy);
      brushG.addColorStop(0, 'rgba(216,192,255,0)');
      brushG.addColorStop(0.52, `rgba(218, 194, 255, ${(0.34 * env).toFixed(3)})`);
      brushG.addColorStop(0.88, `rgba(255, 242, 202, ${(0.76 * env).toFixed(3)})`);
      brushG.addColorStop(1, `rgba(255, 252, 238, ${(0.90 * env).toFixed(3)})`);
      c.strokeStyle = brushG;
      c.lineWidth = 2.0;
      c.lineCap = 'round';
      c.beginPath();
      const bSteps = 18;
      for (let s = 0; s <= bSteps; s += 1) {
        const bx = tailX + (fx - tailX) * (s / bSteps);
        const bp = clamp01((bx - 14) / Math.max(1, w - 28));
        const by = railY - 16 - Math.sin(bp * Math.PI * 1.35) * 18;
        if (s === 0) c.moveTo(bx, by);
        else c.lineTo(bx, by);
      }
      c.stroke();

      // Synchronized luminous ground trace lighting up the rail edge right under the brush tip
      const railG = c.createLinearGradient(tailX, railY, fx + 12, railY);
      railG.addColorStop(0, 'rgba(216,192,255,0)');
      railG.addColorStop(0.65, `rgba(226, 204, 255, ${(0.42 * env).toFixed(3)})`);
      railG.addColorStop(0.92, `rgba(255, 244, 208, ${(0.82 * env).toFixed(3)})`);
      railG.addColorStop(1, 'rgba(255,244,208,0)');
      c.strokeStyle = railG;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(tailX, railY);
      c.lineTo(Math.min(w - 10, fx + 12), railY);
      c.stroke();

      // Soft warm star-brush tip glow + micro 4-point star
      const tipG = c.createRadialGradient(fx, fy, 1, fx, fy, 26);
      tipG.addColorStop(0, `rgba(255, 250, 232, ${(0.62 * env).toFixed(3)})`);
      tipG.addColorStop(0.5, `rgba(218, 194, 255, ${(0.24 * env).toFixed(3)})`);
      tipG.addColorStop(1, 'rgba(196, 174, 255, 0)');
      c.fillStyle = tipG;
      c.beginPath();
      c.arc(fx, fy, 26, 0, Math.PI * 2);
      c.fill();
      drawFourPointStar(c, fx, fy, 2.7 * env, `rgba(255, 248, 224, ${(0.92 * env).toFixed(3)})`);
      c.restore();
    }

    // Scene awakening halo pulses (left peak, mid skiff/star, right moon/astrolabe)
    for (const hp of cinema.haloPulses) {
      const u = clamp01(hp.life / hp.maxLife);
      const r = hp.r0 + (hp.r1 - hp.r0) * easeOutCubic(u);
      const a = Math.sin(u * Math.PI) * 0.56;
      c.save();
      if (hp.kind === 'ring') {
        c.strokeStyle = isDark ? `rgba(255, 244, 206, ${(a * 0.92).toFixed(3)})` : `rgba(176, 140, 238, ${(a * 0.85).toFixed(3)})`;
        c.lineWidth = 1.25;
        c.beginPath();
        c.arc(hp.x, hp.y, r, 0, Math.PI * 2);
        c.stroke();
        const mg = c.createRadialGradient(hp.x, hp.y, 1, hp.x, hp.y, r * 0.85);
        mg.addColorStop(0, `rgba(255, 248, 226, ${(a * 0.45).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(226, 206, 255, 0)');
        c.fillStyle = mg;
        c.beginPath();
        c.arc(hp.x, hp.y, r * 0.85, 0, Math.PI * 2);
        c.fill();
      } else if (hp.kind === 'star') {
        drawFourPointStar(c, hp.x, hp.y, 2.4 + (1 - u) * 3.8, `rgba(255, 246, 214, ${(a * 1.15).toFixed(3)})`);
      } else {
        const mg = c.createRadialGradient(hp.x, hp.y, 2, hp.x, hp.y, r);
        mg.addColorStop(0, `rgba(255, 244, 214, ${(a * 0.46).toFixed(3)})`);
        mg.addColorStop(0.55, `rgba(218, 194, 255, ${(a * 0.24).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(218, 194, 255, 0)');
        c.fillStyle = mg;
        c.beginPath();
        c.ellipse(hp.x, hp.y, r * 1.25, r * 0.55, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // 2. Act 3: Layered Feathered Mist Cloud Puffs (soft gossamer mist drifting off the crane's wings)
    for (const cl of cinema.clouds) {
      const u = clamp01(cl.life / cl.maxLife);
      const fade = u < 0.24 ? easeOutCubic(u / 0.24) : (1 - easeInOutCubic((u - 0.24) / 0.76));
      const a = cl.alpha * fade * 0.92;
      if (a <= 0.006) continue;
      const sc = 0.78 + (cl.grow - 0.78) * easeOutCubic(u);
      c.save();
      c.translate(cl.x, cl.y);
      c.rotate(cl.rot);
      c.scale(cl.rx * sc, cl.ry * sc);
      const g = c.createRadialGradient(0, 0, 0.05, 0, 0, 1);
      g.addColorStop(0, `${cl.core}${Math.min(0.42, a * 1.08).toFixed(3)})`);
      g.addColorStop(0.48, `${cl.mid}${Math.min(0.28, a * 0.65).toFixed(3)})`);
      g.addColorStop(1, `${cl.mid}0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 1, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // 3. Act 3: Gossamer Triple Silk-Cloud Ribbons drawn directly from the Crane/Butterfly's true wing wake!
    if (cinema.wake.length >= 3) {
      const wake = cinema.wake;
      const maxAge = 1.55;
      const tailNode = wake[0];
      const headNode = wake[wake.length - 1];
      const overallFade = clamp01(1 - Math.max(0, (t - headNode.born) - 0.25) / 1.15);

      if (overallFade > 0.01) {
        const ribbons = [
          {
            yOff: 1.5,
            amp: 5.2,
            phase: 0.2,
            maxHalfW: 6.2,
            spineW: 1.15,
            colTail: isDark ? 'rgba(196,162,255,' : 'rgba(148,112,232,',
            colMid: isDark ? 'rgba(232,202,255,' : 'rgba(182,142,240,',
            colHead: isDark ? 'rgba(255,238,186,' : 'rgba(234,180,88,',
            glow: isDark ? 'rgba(218,190,255,0.26)' : 'rgba(176,138,240,0.20)',
            alpha: 0.24
          },
          {
            yOff: 10.5,
            amp: 4.4,
            phase: 1.9,
            maxHalfW: 4.3,
            spineW: 0.85,
            colTail: isDark ? 'rgba(255,198,232,' : 'rgba(218,138,194,',
            colMid: isDark ? 'rgba(244,214,255,' : 'rgba(188,144,238,',
            colHead: isDark ? 'rgba(255,244,208,' : 'rgba(228,176,88,',
            glow: isDark ? 'rgba(255,204,234,0.22)' : 'rgba(214,142,194,0.18)',
            alpha: 0.19
          },
          {
            yOff: -8.5,
            amp: 4.0,
            phase: 3.4,
            maxHalfW: 3.4,
            spineW: 0.70,
            colTail: isDark ? 'rgba(182,210,255,' : 'rgba(130,158,232,',
            colMid: isDark ? 'rgba(224,206,255,' : 'rgba(164,136,236,',
            colHead: isDark ? 'rgba(255,246,214,' : 'rgba(224,174,84,',
            glow: isDark ? 'rgba(196,218,255,0.20)' : 'rgba(148,168,236,0.16)',
            alpha: 0.16
          }
        ];

        c.save();
        for (const rb of ribbons) {
          const pts = [];
          const n = wake.length;
          for (let i = 0; i < n; i += 1) {
            const wn = wake[i];
            const age = clamp01((t - wn.born) / maxAge);
            const frac = i / Math.max(1, n - 1); // 0 = trailing tail, 1 = near crane wing
            // Slight organic billowing as the ribbon drifts behind the wings
            const sway = Math.sin(frac * Math.PI * 2.6 + rb.phase - t * 2.4) * rb.amp * (0.35 + 0.65 * age);
            const spreadY = rb.yOff * (0.45 + 0.75 * (1 - frac * 0.45));
            const sx = wn.x;
            const sy = wn.y + spreadY + sway;
            // Pointed gossamer tips at both ends; gentle breathing width in the mid-wake
            const taperEnd = Math.pow(Math.sin(frac * Math.PI), 0.78);
            const ageDecay = 1 - age * 0.55;
            const hw = rb.maxHalfW * taperEnd * ageDecay;
            pts.push({ x: sx, y: sy, hw });
          }

          const gx0 = tailNode.x;
          const gy0 = tailNode.y + rb.yOff;
          const gx1 = headNode.x;
          const gy1 = headNode.y + rb.yOff;
          if (Math.hypot(gx1 - gx0, gy1 - gy0) < 6) continue;

          // Layer A: Translucent silk ribbon body with soft restrained glow
          const grad = c.createLinearGradient(gx0, gy0, gx1, gy1);
          grad.addColorStop(0, `${rb.colTail}0)`);
          grad.addColorStop(0.26, `${rb.colTail}${(rb.alpha * 0.75 * overallFade).toFixed(3)})`);
          grad.addColorStop(0.62, `${rb.colMid}${(rb.alpha * 1.05 * overallFade).toFixed(3)})`);
          grad.addColorStop(0.88, `${rb.colHead}${(rb.alpha * 1.12 * overallFade).toFixed(3)})`);
          grad.addColorStop(1, `${rb.colHead}0)`);

          c.save();
          c.shadowColor = rb.glow;
          c.shadowBlur = 8;
          c.fillStyle = grad;
          c.beginPath();
          for (let i = 0; i < pts.length; i += 1) {
            const p = pts[i];
            if (i === 0) c.moveTo(p.x, p.y - p.hw);
            else c.lineTo(p.x, p.y - p.hw);
          }
          for (let i = pts.length - 1; i >= 0; i -= 1) {
            const p = pts[i];
            c.lineTo(p.x, p.y + p.hw);
          }
          c.closePath();
          c.fill();
          c.restore();

          // Layer B: Delicate golden calligraphic filament tracing the wake heart
          const spineG = c.createLinearGradient(gx0, gy0, gx1, gy1);
          spineG.addColorStop(0, 'rgba(255,244,212,0)');
          spineG.addColorStop(0.32, isDark ? `rgba(232, 212, 255, ${(0.34 * overallFade).toFixed(3)})` : `rgba(176, 138, 240, ${(0.30 * overallFade).toFixed(3)})`);
          spineG.addColorStop(0.76, isDark ? `rgba(255, 244, 208, ${(0.56 * overallFade).toFixed(3)})` : `rgba(224, 170, 74, ${(0.48 * overallFade).toFixed(3)})`);
          spineG.addColorStop(1, 'rgba(255,244,212,0)');
          c.strokeStyle = spineG;
          c.lineWidth = rb.spineW;
          c.lineCap = 'round';
          c.beginPath();
          for (let i = 0; i < pts.length; i += 1) {
            const p = pts[i];
            if (i === 0) c.moveTo(p.x, p.y);
            else c.lineTo(p.x, p.y);
          }
          c.stroke();
        }
        c.restore();
      }
    }

    // 4. Dawn Curtain Wash at 2.68s - 3.60s & Gentle Epilogue Mist Veil at 6.42s - 7.18s
    if (cinema.toggleDayNight && t >= 2.68 && t <= 3.60) {
      const u = clamp01((t - 2.68) / 0.92);
      const a = Math.sin(u * Math.PI) * 0.28;
      const vx = w * (0.10 + u * 0.82);
      const vg = c.createRadialGradient(vx, railY - 38, 10, vx, railY - 38, Math.max(190, w * 0.42));
      vg.addColorStop(0, `rgba(255, 250, 238, ${a.toFixed(3)})`);
      vg.addColorStop(0.55, `rgba(236, 218, 255, ${(a * 0.60).toFixed(3)})`);
      vg.addColorStop(1, 'rgba(236, 218, 255, 0)');
      c.fillStyle = vg;
      c.fillRect(0, 0, w, canvasH);
    } else if (cinema.toggleDayNight && t >= 6.42 && t <= 7.18) {
      const u = clamp01((t - 6.42) / 0.76);
      const a = Math.sin(u * Math.PI) * 0.16;
      const eg = c.createLinearGradient(0, railY - 40, w, railY - 40);
      eg.addColorStop(0, 'rgba(206,184,255,0)');
      eg.addColorStop(0.5, `rgba(226, 208, 255, ${a.toFixed(3)})`);
      eg.addColorStop(1, 'rgba(206,184,255,0)');
      c.fillStyle = eg;
      c.fillRect(0, railY - 64, w, 74);
    }

    // 4.5. Restrained Ground-Level Sky-Mirror Reflection & Dawn Horizon Pulse during Act 3 (2.10s - 4.88s)
    if (t >= 2.10 && t <= 4.88) {
      const fu = clamp01((t - 2.10) / 2.78);
      const fEnv = fu < 0.10 ? (fu / 0.10) : (fu > 0.85 ? (1 - (fu - 0.85) / 0.15) : 1);
      const dirFactor = fu <= 0.58 ? 1.0 : 0.62;
      const rx = Math.max(24, Math.min(w - 24, bf.x));
      const halfSpan = 58;
      const xA = Math.max(12, rx - halfSpan);
      const xB = Math.min(w - 12, rx + halfSpan);
      const ra = 0.56 * fEnv * dirFactor;

      c.save();
      // Soft violet-gold shimmer gliding along the rail directly beneath the soaring crane/butterfly
      const refHalo = c.createLinearGradient(xA, railY, xB, railY);
      refHalo.addColorStop(0, 'rgba(218,194,255,0)');
      refHalo.addColorStop(0.5, isDark ? `rgba(226, 204, 255, ${(ra * 0.55).toFixed(3)})` : `rgba(156, 120, 236, ${(ra * 0.45).toFixed(3)})`);
      refHalo.addColorStop(1, 'rgba(218,194,255,0)');
      c.strokeStyle = refHalo;
      c.lineWidth = 4.2;
      c.beginPath();
      c.moveTo(xA, railY);
      c.lineTo(xB, railY);
      c.stroke();

      const refCore = c.createLinearGradient(xA + 12, railY, xB - 12, railY);
      refCore.addColorStop(0, 'rgba(255,244,210,0)');
      refCore.addColorStop(0.5, isDark ? `rgba(255, 246, 214, ${(ra * 0.92).toFixed(3)})` : `rgba(224, 170, 74, ${(ra * 0.80).toFixed(3)})`);
      refCore.addColorStop(1, 'rgba(255,244,210,0)');
      c.strokeStyle = refCore;
      c.lineWidth = 1.65;
      c.beginPath();
      c.moveTo(xA + 12, railY);
      c.lineTo(xB - 12, railY);
      c.stroke();
      c.restore();
    }

    // Gentle Dawn Horizon Pulse sweeping the ground rail as night breaks into dawn (2.82s - 3.74s)
    if (cinema.toggleDayNight && t >= 2.82 && t <= 3.74) {
      const du = clamp01((t - 2.82) / 0.92);
      const dx = 12 + (w - 24) * easeOutCubic(du);
      const da = Math.sin(du * Math.PI) * 0.62;
      const dHalf = 95;
      const dA = Math.max(12, dx - dHalf);
      const dB = Math.min(w - 12, dx + dHalf);
      c.save();
      const dg = c.createLinearGradient(dA, railY, dB, railY);
      dg.addColorStop(0, 'rgba(255,244,212,0)');
      dg.addColorStop(0.5, `rgba(255, 246, 218, ${da.toFixed(3)})`);
      dg.addColorStop(1, 'rgba(255,244,212,0)');
      c.strokeStyle = dg;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(dA, railY);
      c.lineTo(dB, railY);
      c.stroke();
      c.restore();
    }

    // 5. Water ripples around the mid skiff, Act 1 awakenings, and falling petals kissing the rail
    for (const wr of cinema.waterRings) {
      if (wr.life < 0) continue;
      const u = clamp01(wr.life / wr.maxLife);
      const rr = wr.r + (wr.maxR - wr.r) * easeOutCubic(u);
      const a = (1 - u) * (wr.subtle ? 0.44 : 0.58);
      c.save();
      c.strokeStyle = isDark ? `rgba(252, 236, 192, ${a.toFixed(3)})` : `rgba(164, 124, 232, ${a.toFixed(3)})`;
      c.lineWidth = wr.subtle ? 0.95 : 1.15;
      c.beginPath();
      c.ellipse(wr.x, railY - 1.5, rr, rr * 0.21, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // 6. Soft Translucent 3D Tumbling Petals
    for (const pt of cinema.petals) {
      const u = clamp01(pt.life / pt.maxLife);
      const fade = u < 0.15 ? (u / 0.15) : (u > 0.68 ? (1 - (u - 0.68) / 0.32) : 1);
      const a = fade * (isDark ? 0.84 : 0.78);
      if (a <= 0.02) continue;
      c.save();
      c.translate(pt.x, pt.y);
      c.rotate(pt.rot);
      const flipY = 0.28 + 0.72 * Math.abs(Math.cos(pt.spin));
      c.scale(1, flipY);
      c.globalAlpha = a;
      if (pt.isStarShard) {
        drawFourPointStar(c, 0, 0, pt.w * 0.50, pt.fill);
      } else {
        const pg = c.createLinearGradient(-pt.w, 0, pt.w, 0);
        pg.addColorStop(0, pt.fill);
        pg.addColorStop(1, pt.tip);
        c.fillStyle = pg;
        c.beginPath();
        c.moveTo(-pt.w, 0.2);
        c.bezierCurveTo(-pt.w * 0.45, -pt.h * 1.25, pt.w * 0.45, -pt.h * 0.95, pt.w, -0.15);
        c.bezierCurveTo(pt.w * 0.55, pt.h * 0.85, -pt.w * 0.35, pt.h * 1.05, -pt.w, 0.2);
        c.closePath();
        c.fill();
        c.strokeStyle = pt.rim;
        c.lineWidth = 0.45;
        c.stroke();
      }
      c.restore();
    }

    // 7. Act 4: Poetic Ink Calligraphy & Cinnabar Seal Stamp (4.72s - 6.42s; crisp 0.76s hold)
    if (t >= 4.72 && t <= 6.42) {
      const u = clamp01((t - 4.72) / 1.70);
      const alpha = u < 0.259 ? easeOutCubic(u / 0.259) : (u > 0.706 ? (1 - easeInOutCubic((u - 0.706) / 0.294)) : 1);
      const riseY = (1 - easeOutCubic(Math.min(1, u / 0.28))) * 7;
      const cx = w * 0.5;
      const cy = railY - 58 + riseY;

      c.save();
      c.globalAlpha = alpha;
      c.textAlign = 'center';
      c.textBaseline = 'middle';

      // Airy silk-mist backdrop for crisp legibility over dawn/night wallpaper
      const backG = c.createRadialGradient(cx, cy + 4, 8, cx, cy + 4, 126);
      backG.addColorStop(0, isDark ? 'rgba(18, 12, 42, 0.50)' : 'rgba(250, 246, 255, 0.72)');
      backG.addColorStop(0.65, isDark ? 'rgba(28, 18, 62, 0.20)' : 'rgba(246, 240, 255, 0.34)');
      backG.addColorStop(1, 'rgba(18, 12, 42, 0)');
      c.fillStyle = backG;
      c.beginPath();
      c.ellipse(cx, cy + 4, 126, 31, 0, 0, Math.PI * 2);
      c.fill();

      const mainTitle = isMountain ? '紫 雾 星 山' : '星 轨 月 台';
      const subTitle = isMountain
        ? (isDark ? '星 海 夜 月 · 松 云 渡 星 舟' : '星 海 晨 岚 · 松 云 渡 星 舟')
        : (isDark ? '星 穹 夜 影 · 轨 韵 逐 流 光' : '星 穹 晨 辉 · 轨 影 逐 流 光');

      c.shadowColor = isDark ? 'rgba(255, 236, 186, 0.48)' : 'rgba(116, 82, 198, 0.24)';
      c.shadowBlur = 9;
      c.fillStyle = isDark ? '#fff7e4' : '#352262';
      c.font = '600 18px "Songti SC", "STSong", "Noto Serif SC", "PingFang SC", Georgia, serif';
      c.fillText(mainTitle, cx - (isMountain ? 8 : 0), cy);

      if (isMountain) {
        // Miniature Song-style cinnabar seal stamp ("星") beside calligraphy
        const sx = cx + 52;
        const sy = cy - 8;
        c.save();
        c.shadowColor = 'rgba(204, 56, 56, 0.36)';
        c.shadowBlur = 5;
        c.fillStyle = 'rgba(202, 54, 54, 0.90)';
        c.beginPath();
        c.roundRect ? c.roundRect(sx, sy, 15, 15, 2.5) : c.rect(sx, sy, 15, 15);
        c.fill();
        c.strokeStyle = 'rgba(255, 224, 224, 0.72)';
        c.lineWidth = 0.7;
        c.stroke();
        c.shadowBlur = 0;
        c.fillStyle = '#fff5f2';
        c.font = '600 9.5px "Songti SC", "STSong", "PingFang SC", serif';
        c.fillText('星', sx + 7.5, sy + 8.0);
        c.restore();
      } else {
        drawFourPointStar(c, cx - 58, cy, 2.9, isDark ? '#ffe8a8' : '#b27ce4');
        drawFourPointStar(c, cx + 58, cy, 2.9, isDark ? '#ffe8a8' : '#b27ce4');
      }

      // Delicate poetic subtitle & flanking hairline rule
      c.shadowBlur = 0;
      c.fillStyle = isDark ? 'rgba(236, 224, 255, 0.86)' : 'rgba(82, 58, 144, 0.86)';
      c.font = '500 10px "Songti SC", "STSong", "Noto Serif SC", "PingFang SC", serif';
      c.fillText(subTitle, cx, cy + 18);

      const lineHalf = 74;
      const lineG = c.createLinearGradient(cx - lineHalf, cy + 9, cx + lineHalf, cy + 9);
      lineG.addColorStop(0, 'rgba(255,240,200,0)');
      lineG.addColorStop(0.5, isDark ? 'rgba(252, 232, 182, 0.52)' : 'rgba(134, 100, 214, 0.45)');
      lineG.addColorStop(1, 'rgba(255,240,200,0)');
      c.strokeStyle = lineG;
      c.lineWidth = 0.75;
      c.beginPath();
      c.moveTo(cx - lineHalf, cy + 9.5);
      c.lineTo(cx + lineHalf, cy + 9.5);
      c.stroke();

      c.restore();
    }
  }

  function pickWeightedXRatio() {
    // Bell-like natural density: Center (36%..64%) ~48%, Left-Mid/Right-Mid ~19% each, Far Edges (<18% or >82%) only ~14% total
    const u = Math.random();
    if (u < 0.48) return 0.36 + Math.random() * 0.28;
    if (u < 0.67) return 0.18 + Math.random() * 0.18;
    if (u < 0.86) return 0.64 + Math.random() * 0.18;
    if (u < 0.93) return 0.06 + Math.random() * 0.12;
    return 0.82 + Math.random() * 0.12;
  }

  function spawnTypingBurst() {
    if (!visibleNow || prefs.preset === 'off' || stageW < 200) return;
    const isMountain = prefs.preset === 'mountain';
    typingEnergy = Math.min(1, typingEnergy + (isMountain ? 0.35 : 0.36));
    crestPulse = Math.min(1, crestPulse + (isMountain ? 0.65 : 0.72));

    const cx = stageW * pickWeightedXRatio();
    ripples.push({
      x: cx,
      r: 8,
      maxR: isMountain ? (130 + Math.random() * 68) : (135 + Math.random() * 75),
      alpha: isMountain ? 0.86 : 0.90,
      width: isMountain ? 2.45 : 2.6
    });
    if (ripples.length > 10) ripples.shift();

    // Mountain preset keeps fewer 4-point stars while restoring crisp, lively firefly & mist motes
    const count = isMountain
      ? (3 + (Math.random() < 0.65 ? 1 : 0))
      : (4 + (Math.random() < 0.5 ? 1 : 0));
    for (let i = 0; i < count; i += 1) {
      const sx = Math.max(18, Math.min(stageW - 18, stageW * pickWeightedXRatio()));
      trails.push({
        x: sx,
        y: RAIL_Y - 1,
        vx: (Math.random() - 0.5) * (isMountain ? 21 : 24),
        vy: isMountain ? -(17 + Math.random() * 23) : -(18 + Math.random() * 26),
        r: isMountain ? (1.10 + Math.random() * 1.35) : (1.15 + Math.random() * 1.45),
        life: 0,
        maxLife: 0.85 + Math.random() * 0.55,
        gold: i % 2 === 0,
        star: isMountain ? (i === 0 && Math.random() < 0.30) : (i < 2)
      });
    }
    if (trails.length > 96) trails.splice(0, trails.length - 96);
  }

  function evalFlightPoint(u, isMountain) {
    const x0 = isMountain ? 92 : 58;
    const x1 = Math.max(210, stageW - (isMountain ? 56 : 60));
    if (u <= 0.54) {
      const p = u / 0.54;
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const x = x0 + (x1 - x0) * e;
      const y = isMountain
        ? (16.5 - Math.sin(e * Math.PI) * 18 + Math.sin(e * Math.PI * 2) * 2.0)
        : (12 - Math.sin(e * Math.PI) * 21 + Math.sin(e * Math.PI * 2) * 3.5);
      return { x, y, dir: 1 };
    } else {
      const p = (u - 0.54) / 0.46;
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const x = x1 + (x0 - x1) * e;
      const y = isMountain
        ? (17.5 - Math.sin(e * Math.PI) * 11 + Math.sin(e * Math.PI * 2) * 1.5)
        : (14 - Math.sin(e * Math.PI) * 13 + Math.sin(e * Math.PI * 2) * 2.5);
      return { x, y, dir: -1 };
    }
  }

  function updateButterfly(dt) {
    if (!butterflyEl) return;
    const wingL = butterflyEl.querySelector('.agy-sc-wing-l');
    const wingR = butterflyEl.querySelector('.agy-sc-wing-r');
    let wingScaleX = 1;

    if (bf.mode === 'fly') {
      bf.t += dt;
      const u = Math.min(1, bf.t / bf.dur);
      const prevX = bf.x;
      const prevY = bf.y;
      const pt = evalFlightPoint(u, false);
      bf.x = pt.x;
      bf.y = pt.y;
      const dx = bf.x - prevX;
      const dy = bf.y - prevY;
      bf.angle = Math.max(-28, Math.min(28, (dy / Math.max(0.5, Math.abs(dx))) * 16 + (dx < 0 ? -8 : 8)));
      bf.flapPhase += dt * 19;
      wingScaleX = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(bf.flapPhase));

      if (Math.random() < 0.70) {
        trails.push({
          x: bf.x + (Math.random() - 0.5) * 7,
          y: bf.y + (CANVAS_TOP - 1) + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 12,
          vy: 4 + Math.random() * 9,
          r: 0.95 + Math.random() * 1.35,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.55,
          gold: Math.random() < 0.55,
          star: Math.random() < 0.22
        });
      }
      if (u >= 1) {
        bf.mode = 'perch';
        bf.x = 58;
        bf.y = 12;
        bf.angle = -10;
        bf.nextIdleFlapAt = 3.2 + Math.random() * 2.8;
      }
    } else {
      bf.x = 58;
      bf.y = 12 + Math.sin(performance.now() * 0.0014) * 1.2;
      bf.angle = -10;
      bf.nextIdleFlapAt -= dt;
      if (bf.nextIdleFlapAt <= 0 && bf.idleFlapT < 0) bf.idleFlapT = 0;
      if (bf.idleFlapT >= 0) {
        bf.idleFlapT += dt;
        const p = bf.idleFlapT / 0.95;
        if (p >= 1) {
          bf.idleFlapT = -1;
          bf.nextIdleFlapAt = 3.6 + Math.random() * 3.4;
          wingScaleX = 1;
        } else {
          wingScaleX = 1 - 0.58 * Math.sin(p * Math.PI);
        }
      }
    }

    butterflyEl.style.transform = `translate3d(${(bf.x - 14).toFixed(1)}px, ${(bf.y - 11.5).toFixed(1)}px, 0) rotate(${bf.angle.toFixed(1)}deg)`;
    if (wingL) wingL.style.transform = `scaleX(${wingScaleX.toFixed(3)})`;
    if (wingR) wingR.style.transform = `scaleX(${wingScaleX.toFixed(3)})`;
  }

  function updateCrane(dt) {
    if (!craneEl) return;
    const wingBack = craneEl.querySelector('.agy-sc-crane-wing-back');
    const wingFront = craneEl.querySelector('.agy-sc-crane-wing-front');
    let flapDeg = 0;

    if (bf.mode === 'fly') {
      bf.t += dt;
      const u = Math.min(1, bf.t / bf.dur);
      const prevX = bf.x;
      const prevY = bf.y;
      const pt = evalFlightPoint(u, true);
      bf.x = pt.x;
      bf.y = pt.y;
      bf.facing = pt.dir;
      const dx = bf.x - prevX;
      const dy = bf.y - prevY;
      const rawPitch = (dy / Math.max(0.6, Math.abs(dx))) * 15;
      bf.angle = Math.max(-18, Math.min(18, bf.facing > 0 ? rawPitch : -rawPitch));
      // Graceful, unhurried crane wingbeats
      bf.flapPhase += dt * 10.5;
      flapDeg = Math.sin(bf.flapPhase) * 34;

      if (Math.random() < 0.62) {
        trails.push({
          x: bf.x - bf.facing * 10 + (Math.random() - 0.5) * 5,
          y: bf.y + (CANVAS_TOP - 1) + (Math.random() - 0.5) * 4,
          vx: -bf.facing * (4 + Math.random() * 8),
          vy: 2 + Math.random() * 6,
          r: 0.85 + Math.random() * 1.15,
          life: 0,
          maxLife: 0.95 + Math.random() * 0.55,
          gold: Math.random() < 0.45,
          star: Math.random() < 0.18
        });
      }
      if (u >= 1) {
        bf.mode = 'perch';
        bf.x = 92;
        bf.y = 16.5;
        bf.angle = -5;
        bf.facing = 1;
        bf.nextIdleFlapAt = 3.8 + Math.random() * 3.4;
      }
    } else {
      // Gently hovering in the open valley between the pine peak and the distant pagoda
      const now = performance.now();
      bf.x = 92 + Math.sin(now * 0.00085) * 2.4;
      bf.y = 16.5 + Math.sin(now * 0.00145) * 1.4;
      bf.angle = -4 + Math.sin(now * 0.0011) * 2.0;
      bf.facing = 1;
      bf.nextIdleFlapAt -= dt;
      if (bf.nextIdleFlapAt <= 0 && bf.idleFlapT < 0) bf.idleFlapT = 0;
      if (bf.idleFlapT >= 0) {
        bf.idleFlapT += dt;
        const p = bf.idleFlapT / 1.35;
        if (p >= 1) {
          bf.idleFlapT = -1;
          bf.nextIdleFlapAt = 4.2 + Math.random() * 3.8;
          flapDeg = 0;
        } else {
          flapDeg = Math.sin(p * Math.PI * 2) * 18;
        }
      } else {
        flapDeg = Math.sin(now * 0.0019) * 5;
      }
    }

    craneEl.style.transform = `translate3d(${(bf.x - 20).toFixed(1)}px, ${(bf.y - 13).toFixed(1)}px, 0) scaleX(${bf.facing}) rotate(${bf.angle.toFixed(1)}deg)`;
    if (wingFront) wingFront.style.transform = `rotate(${flapDeg.toFixed(1)}deg)`;
    if (wingBack) wingBack.style.transform = `rotate(${(flapDeg * 0.72 - 6).toFixed(1)}deg)`;
  }

  function drawFourPointStar(c, x, y, r, color) {
    c.save();
    c.translate(x, y);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -r * 2.1);
    c.quadraticCurveTo(r * 0.25, -r * 0.25, r * 2.1, 0);
    c.quadraticCurveTo(r * 0.25, r * 0.25, 0, r * 2.1);
    c.quadraticCurveTo(-r * 0.25, r * 0.25, -r * 2.1, 0);
    c.quadraticCurveTo(-r * 0.25, -r * 0.25, 0, -r * 2.1);
    c.closePath();
    c.fill();
    c.restore();
  }

  function spawnSendMessenger() {
    if (!visibleNow || prefs.preset === 'off' || stageW < 200) return;
    const now = Date.now();
    if (now - lastSendFxAt < 340) return;
    lastSendFxAt = now;
    typingEnergy = Math.min(1, typingEnergy + 0.65);
    crestPulse = Math.min(1, crestPulse + 0.90);
    sendPulse = 1.0;

    // Perched butterfly / crane gives a gentle acknowledging wing-flutter in unison with the bar
    if (bf.mode === 'perch' && bf.idleFlapT < 0) {
      bf.idleFlapT = 0;
    }

    // Subtle synchronized sparks along left & right anchors so the whole diorama responds together
    const isMountain = prefs.preset === 'mountain';
    const anchorXs = [
      Math.max(24, stageW * 0.10),
      Math.max(36, stageW * 0.24),
      Math.min(stageW - 36, stageW * 0.76),
      Math.min(stageW - 24, stageW * 0.90)
    ];
    for (let i = 0; i < anchorXs.length; i += 1) {
      trails.push({
        x: anchorXs[i] + (Math.random() - 0.5) * 14,
        y: RAIL_Y - 2,
        vx: (i < 2 ? 1 : -1) * (8 + Math.random() * 10),
        vy: -(12 + Math.random() * 14),
        r: 1.0 + Math.random() * 1.1,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        gold: i === 0 || i === 3,
        star: !isMountain && (i === 1 || i === 2)
      });
    }

    messengers.push({
      kind: isMountain ? 'swallow' : 'arrow',
      t: 0,
      dur: isMountain ? 1.02 : 0.92,
      cx: stageW * 0.5,
      sway: (Math.random() < 0.5 ? 1 : -1) * (isMountain ? 10 : 7),
      trailAcc: 0,
      bursted: false
    });
    if (messengers.length > 4) messengers.shift();
  }

  function drawStarArrowMessenger(c, x, y, angle, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(0.82, 0.82);
    // Soft golden-violet aura
    const aura = c.createRadialGradient(0, 0, 1, 0, 0, 13);
    aura.addColorStop(0, `rgba(255, 248, 224, ${(alpha * 0.76).toFixed(3)})`);
    aura.addColorStop(0.5, `rgba(208, 178, 255, ${(alpha * 0.34).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(180, 148, 255, 0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, 13, 0, Math.PI * 2);
    c.fill();
    // Slender faceted starlight dart pointing upward along local -Y
    c.fillStyle = isDark ? `rgba(255, 250, 234, ${alpha.toFixed(3)})` : `rgba(218, 162, 64, ${alpha.toFixed(3)})`;
    c.beginPath();
    c.moveTo(0, -10.5);
    c.lineTo(4.0, 2.4);
    c.lineTo(0, 0.2);
    c.lineTo(-4.0, 2.4);
    c.closePath();
    c.fill();
    // Side translucent violet wings
    c.fillStyle = isDark ? `rgba(218, 188, 255, ${(alpha * 0.84).toFixed(3)})` : `rgba(146, 108, 232, ${(alpha * 0.80).toFixed(3)})`;
    c.beginPath();
    c.moveTo(0, -4.5);
    c.lineTo(7.0, 5.0);
    c.lineTo(0, 2.5);
    c.lineTo(-7.0, 5.0);
    c.closePath();
    c.fill();
    c.restore();
  }

  function drawInkSwallowMessenger(c, x, y, angle, flap, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(0.82, 0.82);
    const aura = c.createRadialGradient(0, 0, 1, 0, 0, 14);
    aura.addColorStop(0, `rgba(255, 246, 220, ${(alpha * 0.68).toFixed(3)})`);
    aura.addColorStop(0.55, `rgba(208, 192, 255, ${(alpha * 0.30).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(176, 156, 240, 0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, 14, 0, Math.PI * 2);
    c.fill();

    const wingTipY = 2.5 + Math.sin(flap) * 4.2;
    // Left & right graceful paper-crane / Eastern swallow wings
    c.fillStyle = isDark ? `rgba(250, 244, 255, ${(alpha * 0.92).toFixed(3)})` : `rgba(98, 76, 168, ${(alpha * 0.86).toFixed(3)})`;
    c.strokeStyle = isDark ? `rgba(250, 226, 168, ${(alpha * 0.82).toFixed(3)})` : `rgba(198, 148, 64, ${(alpha * 0.82).toFixed(3)})`;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(0, -6.5);
    c.quadraticCurveTo(-5.5, -2.5, -10.5, wingTipY);
    c.quadraticCurveTo(-4.8, 1.5, 0, 1.6);
    c.quadraticCurveTo(4.8, 1.5, 10.5, wingTipY);
    c.quadraticCurveTo(5.5, -2.5, 0, -6.5);
    c.closePath();
    c.fill();
    c.stroke();

    // Forked slender ink-violet tail
    c.strokeStyle = isDark ? `rgba(218, 198, 255, ${(alpha * 0.80).toFixed(3)})` : `rgba(120, 94, 196, ${(alpha * 0.80).toFixed(3)})`;
    c.lineWidth = 0.85;
    c.beginPath();
    c.moveTo(-1.2, 1.8);
    c.lineTo(-3.2, 7.2);
    c.moveTo(1.2, 1.8);
    c.lineTo(3.2, 7.2);
    c.stroke();
    c.restore();
  }

  function renderCanvas(dt) {
    if (!ctx || !canvasEl || stageW < 100) return;
    const w = stageW;
    const isMountain = prefs.preset === 'mountain';
    ctx.clearRect(0, 0, w, canvasH);

    const railY = RAIL_Y;
    const nowSec = performance.now() * 0.001;

    // 0. Quota Live Weather Atmosphere (Mist / Overload Storm Clouds)
    if (weatherMode === 'mist' || weatherMode === 'storm') {
      const bands = weatherMode === 'storm' ? 3 : 2;
      for (let b = 0; b < bands; b += 1) {
        const cx = w * (0.22 + b * 0.28) + Math.sin(nowSec * (0.28 + b * 0.11) + b * 2.1) * 28;
        const cy = railY - 12 - b * 7;
        const rx = Math.min(180, w * 0.28);
        const ry = weatherMode === 'storm' ? 20 : 14;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const cg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        if (weatherMode === 'storm') {
          cg.addColorStop(0, isDark ? 'rgba(92, 68, 152, 0.34)' : 'rgba(116, 98, 166, 0.24)');
          cg.addColorStop(0.6, isDark ? 'rgba(66, 48, 118, 0.16)' : 'rgba(136, 118, 184, 0.12)');
          cg.addColorStop(1, 'rgba(66, 48, 118, 0)');
        } else {
          cg.addColorStop(0, isDark ? 'rgba(182, 164, 240, 0.22)' : 'rgba(156, 136, 214, 0.18)');
          cg.addColorStop(0.65, isDark ? 'rgba(154, 134, 224, 0.09)' : 'rgba(156, 136, 214, 0.07)');
          cg.addColorStop(1, 'rgba(154, 134, 224, 0)');
        }
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Subtle occasional cloud lightning wisp during 503 Overload
      if (weatherMode === 'storm') {
        nextStormFlashAt -= dt;
        if (nextStormFlashAt <= 0 && stormFlash <= 0) {
          stormFlash = 1;
          stormFlashX = 0.22 + Math.random() * 0.56;
          nextStormFlashAt = 2.6 + Math.random() * 2.4;
        }
        if (stormFlash > 0) {
          stormFlash = Math.max(0, stormFlash - dt * 4.8);
          const lx = w * stormFlashX;
          const fa = Math.sin(stormFlash * Math.PI) * 0.55;
          const lg = ctx.createRadialGradient(lx, railY - 18, 2, lx, railY - 18, 46);
          lg.addColorStop(0, `rgba(218, 232, 255, ${fa.toFixed(3)})`);
          lg.addColorStop(0.5, `rgba(176, 162, 255, ${(fa * 0.42).toFixed(3)})`);
          lg.addColorStop(1, 'rgba(176, 162, 255, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, railY - 18, 46, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 1. Calm sparse anti-gravity stardust (reverses into gentle falling star-snow when quota is 0%)
    const isSnow = weatherMode === 'snow';
    const isRadiant = weatherMode === 'radiant';
    const minDustY = railY - 58;
    for (const d of dust) {
      if (d.extra && !isRadiant && !isSnow) continue;
      if (isSnow) {
        d.y += (d.vy * 1.15) * dt;
        d.phase += dt * 1.1;
        if (d.y > railY + 2) {
          d.y = minDustY - Math.random() * 14;
          d.x = 0.05 + Math.random() * 0.90;
        }
      } else {
        const speedMul = (isMountain ? 0.85 : 1) * (isRadiant ? 1.18 : (weatherMode === 'mist' ? 0.72 : 1));
        d.y -= d.vy * dt * speedMul;
        d.phase += dt * 1.5;
        if (d.y < minDustY) {
          d.y = railY + 2;
          d.x = 0.06 + Math.random() * 0.88;
        }
      }
      const px = d.x * w + Math.sin(d.phase) * (isSnow ? 8.5 : (isMountain ? 6.0 : 4.5));
      const fadeTop = Math.min(1, Math.max(0, (d.y - (minDustY - 4)) / 18));
      const fadeBot = Math.min(1, Math.max(0, (railY + 4 - d.y) / 14));
      const a = d.alpha * fadeTop * fadeBot * (isDark ? 1 : 0.76) * (isRadiant ? 1.18 : 1);
      if (a > 0.02) {
        const col = isSnow
          ? (isDark ? `rgba(214, 232, 255, ${(a * 0.92).toFixed(3)})` : `rgba(126, 152, 224, ${(a * 0.85).toFixed(3)})`)
          : (d.gold || (isRadiant && d.extra)
            ? (isDark ? `rgba(252, 234, 184, ${a.toFixed(3)})` : `rgba(202, 152, 64, ${a.toFixed(3)})`)
            : (isDark ? `rgba(222, 204, 255, ${a.toFixed(3)})` : `rgba(134, 102, 214, ${a.toFixed(3)})`));
        if (d.sparkle || (isRadiant && d.extra)) {
          drawFourPointStar(ctx, px, d.y, d.r * (isSnow ? 0.95 : 1.05), col);
        } else {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, d.y, isSnow ? d.r * 1.05 : d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 2. Full-width typing dual-layer ripples
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      const rp = ripples[i];
      rp.r += dt * 230;
      rp.alpha -= dt * 1.32;
      if (rp.alpha <= 0.01 || rp.r >= rp.maxR) {
        ripples.splice(i, 1);
        continue;
      }
      const x0 = Math.max(12, rp.x - rp.r);
      const x1 = Math.min(w - 12, rp.x + rp.r);
      const haloG = ctx.createLinearGradient(x0, railY, x1, railY);
      haloG.addColorStop(0, 'rgba(196,168,255,0)');
      haloG.addColorStop(0.5, isDark ? `rgba(204, 182, 255, ${(rp.alpha * 0.48).toFixed(3)})` : `rgba(142, 108, 224, ${(rp.alpha * 0.40).toFixed(3)})`);
      haloG.addColorStop(1, 'rgba(196,168,255,0)');
      ctx.strokeStyle = haloG;
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.moveTo(x0, railY);
      ctx.lineTo(x1, railY);
      ctx.stroke();

      const coreG = ctx.createLinearGradient(x0, railY, x1, railY);
      coreG.addColorStop(0, 'rgba(255,244,210,0)');
      coreG.addColorStop(0.5, isDark
        ? (isMountain ? `rgba(255, 248, 226, ${rp.alpha.toFixed(3)})` : `rgba(255, 242, 204, ${rp.alpha.toFixed(3)})`)
        : `rgba(212, 160, 70, ${(rp.alpha * 0.88).toFixed(3)})`);
      coreG.addColorStop(1, 'rgba(255,244,210,0)');
      ctx.strokeStyle = coreG;
      ctx.lineWidth = rp.width;
      ctx.beginPath();
      ctx.moveTo(x0, railY);
      ctx.lineTo(x1, railY);
      ctx.stroke();
    }

    // 3. AI Running: refined 3-layer full-width comet energy strand (glides cleanly edge-to-edge!)
    if (runningFade > 0.01) {
      cometProgress += dt * 0.42;
      if (cometProgress > 1.32) cometProgress = -0.16;
      const xStart = 12;
      const xEnd = w - 12;
      const span = Math.max(80, xEnd - xStart);
      const tailLen = Math.min(200, span * 0.30);
      const headX = xStart + span * cometProgress;
      const tailX = headX - tailLen;

      const breath = (0.20 + 0.12 * Math.sin(performance.now() * 0.0045)) * runningFade;
      const baseG = ctx.createLinearGradient(xStart, railY, xEnd, railY);
      baseG.addColorStop(0, 'rgba(200,174,255,0)');
      baseG.addColorStop(0.06, isDark ? `rgba(206, 184, 255, ${breath.toFixed(3)})` : `rgba(146, 110, 232, ${breath.toFixed(3)})`);
      baseG.addColorStop(0.5, isDark ? `rgba(250, 230, 180, ${(breath * 1.12).toFixed(3)})` : `rgba(208, 158, 72, ${(breath * 1.1).toFixed(3)})`);
      baseG.addColorStop(0.94, isDark ? `rgba(190, 214, 255, ${breath.toFixed(3)})` : `rgba(130, 156, 232, ${breath.toFixed(3)})`);
      baseG.addColorStop(1, 'rgba(176,210,255,0)');
      ctx.strokeStyle = baseG;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(xStart, railY);
      ctx.lineTo(xEnd, railY);
      ctx.stroke();

      const segA = Math.max(xStart, tailX);
      const segB = Math.min(xEnd, headX);
      if (segB > segA + 1) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(xStart, railY - 12, span, 24);
        ctx.clip();

        const headEdgeFade = Math.min(
          1,
          Math.max(0, (headX - (xStart - 4)) / 20),
          Math.max(0, ((xEnd + 4) - headX) / 20)
        );
        const f = runningFade;

        const haloG = ctx.createLinearGradient(tailX, railY, headX, railY);
        haloG.addColorStop(0, 'rgba(186, 154, 255, 0)');
        haloG.addColorStop(0.55, isDark ? `rgba(196, 170, 255, ${(0.34 * f).toFixed(3)})` : `rgba(146, 108, 232, ${(0.28 * f).toFixed(3)})`);
        haloG.addColorStop(0.92, isDark ? `rgba(252, 232, 182, ${(0.52 * f).toFixed(3)})` : `rgba(214, 160, 68, ${(0.46 * f).toFixed(3)})`);
        haloG.addColorStop(1, 'rgba(255, 248, 224, 0)');
        ctx.strokeStyle = haloG;
        ctx.lineWidth = 5.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, railY);
        ctx.lineTo(headX, railY);
        ctx.stroke();

        const coreG = ctx.createLinearGradient(tailX + tailLen * 0.22, railY, headX, railY);
        coreG.addColorStop(0, 'rgba(220, 198, 255, 0)');
        coreG.addColorStop(0.65, isDark ? `rgba(236, 222, 255, ${(0.72 * f).toFixed(3)})` : `rgba(164, 126, 242, ${(0.62 * f).toFixed(3)})`);
        coreG.addColorStop(0.96, isDark ? `rgba(255, 252, 238, ${(0.96 * f).toFixed(3)})` : `rgba(228, 174, 76, ${(0.92 * f).toFixed(3)})`);
        coreG.addColorStop(1, 'rgba(255, 250, 232, 0)');
        ctx.strokeStyle = coreG;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(tailX + tailLen * 0.22, railY);
        ctx.lineTo(headX, railY);
        ctx.stroke();

        if (headEdgeFade > 0.03) {
          const ha = headEdgeFade * f;
          drawFourPointStar(ctx, headX, railY, 2.3, isDark ? `rgba(255, 250, 232, ${ha.toFixed(3)})` : `rgba(224, 168, 66, ${ha.toFixed(3)})`);
          cometTrailAcc += dt;
          if (cometTrailAcc >= 0.065) {
            cometTrailAcc = 0;
            trails.push({
              x: headX - 4 - Math.random() * 14,
              y: railY + (Math.random() - 0.5) * 3,
              vx: -(6 + Math.random() * 10),
              vy: -(6 + Math.random() * 11),
              r: 0.75 + Math.random() * 0.9,
              life: 0,
              maxLife: 0.55 + Math.random() * 0.35,
              gold: Math.random() < 0.65,
              star: false
            });
          }
        }
        ctx.restore();
      }
    }

    // 4. Day/Night transition or completion sweep
    if (sweepProgress >= 0) {
      sweepProgress += dt * 1.15;
      if (sweepProgress >= 1.15) {
        sweepProgress = -1;
      } else {
        const sx = 12 + (w - 24) * sweepProgress;
        const sw = 140;
        const a = Math.sin(Math.min(1, sweepProgress) * Math.PI) * 0.86;
        const sg = ctx.createLinearGradient(sx - sw, railY, sx + sw, railY);
        sg.addColorStop(0, 'rgba(255,240,200,0)');
        sg.addColorStop(0.5, isDark ? `rgba(255, 242, 204, ${a.toFixed(3)})` : `rgba(164, 126, 246, ${a.toFixed(3)})`);
        sg.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.strokeStyle = sg;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(Math.max(12, sx - sw), railY);
        ctx.lineTo(Math.min(w - 12, sx + sw), railY);
        ctx.stroke();
      }
    }

    // 5.5. Whole-Bar Send Resonance + Low-Profile Ascending Messengers (Starlight Arrow / Ink Swallow)
    for (let i = messengers.length - 1; i >= 0; i -= 1) {
      const m = messengers[i];
      m.t += dt;
      if (m.t >= m.dur) {
        messengers.splice(i, 1);
        continue;
      }
      // Phase A: Full-width edge-to-center converging light surge (starts cleanly from both outer edges!)
      if (m.t < 0.38) {
        const cp = Math.min(1, m.t / 0.36);
        const ease = 1 - Math.pow(1 - cp, 2.2);
        const maxHalf = Math.max(80, w * 0.5 - 12);
        const halfSpan = maxHalf * (1 - ease);
        const ca = Math.sin(cp * Math.PI) * 0.88;
        // Soft full-rail luminous swell tying left & right anchors together
        const swellA = Math.sin(cp * Math.PI) * 0.34;
        const fullG = ctx.createLinearGradient(12, railY, w - 12, railY);
        fullG.addColorStop(0, 'rgba(206, 182, 255, 0)');
        fullG.addColorStop(0.12, isDark ? `rgba(218, 192, 255, ${swellA.toFixed(3)})` : `rgba(148, 112, 232, ${swellA.toFixed(3)})`);
        fullG.addColorStop(0.5, isDark ? `rgba(255, 240, 196, ${(swellA * 1.45).toFixed(3)})` : `rgba(218, 164, 68, ${(swellA * 1.35).toFixed(3)})`);
        fullG.addColorStop(0.88, isDark ? `rgba(184, 212, 255, ${swellA.toFixed(3)})` : `rgba(134, 158, 232, ${swellA.toFixed(3)})`);
        fullG.addColorStop(1, 'rgba(184, 212, 255, 0)');
        ctx.strokeStyle = fullG;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(12, railY);
        ctx.lineTo(w - 12, railY);
        ctx.stroke();

        for (const side of [-1, 1]) {
          const px = m.cx + side * halfSpan;
          const tail = m.cx + side * Math.min(maxHalf, halfSpan + 84);
          const cg = ctx.createLinearGradient(tail, railY, px, railY);
          cg.addColorStop(0, 'rgba(206, 182, 255, 0)');
          cg.addColorStop(0.68, isDark ? `rgba(218, 194, 255, ${(ca * 0.62).toFixed(3)})` : `rgba(148, 112, 232, ${(ca * 0.56).toFixed(3)})`);
          cg.addColorStop(1, isDark ? `rgba(255, 246, 214, ${ca.toFixed(3)})` : `rgba(220, 166, 68, ${ca.toFixed(3)})`);
          ctx.strokeStyle = cg;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tail, railY);
          ctx.lineTo(px, railY);
          ctx.stroke();
        }
      }
      // Phase B: Restrained, unhurried low-profile ascent (44.5px golden balance)
      if (m.t >= 0.18) {
        const u = Math.min(1, (m.t - 0.18) / (m.dur - 0.18));
        const easeOut = 1 - Math.pow(1 - u, 2.2);
        const climbH = 44.5;
        const x = m.cx + Math.sin(u * Math.PI * (m.kind === 'swallow' ? 1.25 : 0.95)) * m.sway;
        const y = railY - 4 - easeOut * climbH;
        const prevU = Math.max(0, u - 0.05);
        const prevEase = 1 - Math.pow(1 - prevU, 2.2);
        const prevX = m.cx + Math.sin(prevU * Math.PI * (m.kind === 'swallow' ? 1.25 : 0.95)) * m.sway;
        const prevY = railY - 4 - prevEase * climbH;
        const angle = Math.atan2(x - prevX, -(y - prevY));
        const fade = u < 0.20 ? (u / 0.20) : (u > 0.66 ? (1 - (u - 0.66) / 0.34) : 1);

        // Soft trailing silk ribbon
        const tailU = Math.max(0, u - 0.28);
        const tailEase = 1 - Math.pow(1 - tailU, 2.2);
        const tailX = m.cx + Math.sin(tailU * Math.PI * (m.kind === 'swallow' ? 1.25 : 0.95)) * m.sway;
        const tailY = railY - 4 - tailEase * climbH;
        const tg = ctx.createLinearGradient(tailX, tailY, x, y);
        tg.addColorStop(0, 'rgba(206, 182, 255, 0)');
        tg.addColorStop(0.65, isDark ? `rgba(218, 194, 255, ${(fade * 0.36).toFixed(3)})` : `rgba(146, 110, 228, ${(fade * 0.32).toFixed(3)})`);
        tg.addColorStop(1, isDark ? `rgba(255, 246, 218, ${(fade * 0.72).toFixed(3)})` : `rgba(220, 166, 68, ${(fade * 0.68).toFixed(3)})`);
        ctx.strokeStyle = tg;
        ctx.lineWidth = m.kind === 'swallow' ? 1.65 : 1.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.quadraticCurveTo((tailX + x) * 0.5, (tailY + y) * 0.5 + 3, x, y);
        ctx.stroke();

        // Subtle center halo ring on departure
        if (u < 0.42) {
          const rp = u / 0.42;
          const rr = 6 + rp * 26;
          const ra = (1 - rp) * 0.46;
          ctx.strokeStyle = isDark ? `rgba(255, 242, 204, ${ra.toFixed(3)})` : `rgba(210, 158, 66, ${ra.toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(m.cx, railY, rr, rr * 0.22, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (m.kind === 'swallow') {
          drawInkSwallowMessenger(ctx, x, y, angle, m.t * 18, fade * 0.92);
        } else {
          drawStarArrowMessenger(ctx, x, y, angle, fade * 0.92);
        }

        m.trailAcc += dt;
        if (m.trailAcc >= 0.055 && u < 0.80) {
          m.trailAcc = 0;
          trails.push({
            x: x + (Math.random() - 0.5) * 5,
            y: y + 3 + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 10,
            vy: 4 + Math.random() * 8,
            r: 0.8 + Math.random() * 0.95,
            life: 0,
            maxLife: 0.50 + Math.random() * 0.30,
            gold: Math.random() < 0.6,
            star: m.kind === 'arrow' ? Math.random() < 0.35 : Math.random() < 0.14
          });
        }
        // Soft dissolve stardust at restrained apex
        if (!m.bursted && u >= 0.78) {
          m.bursted = true;
          for (let k = 0; k < 5; k += 1) {
            const ang = (Math.PI * 2 * k) / 5 + Math.random() * 0.4;
            const spd = 9 + Math.random() * 14;
            trails.push({
              x,
              y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 4,
              r: 0.85 + Math.random() * 0.95,
              life: 0,
              maxLife: 0.50 + Math.random() * 0.30,
              gold: k % 2 === 0,
              star: k < 1 && m.kind === 'arrow'
            });
          }
        }
      }
    }

    // 5. Flight stardust trails & typing star sparks
    for (let i = trails.length - 1; i >= 0; i -= 1) {
      const p = trails[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        trails.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= 0.985;
      const a = (1 - p.life / p.maxLife) * (isDark ? 0.88 : 0.72);
      const col = p.gold
        ? (isDark ? `rgba(255, 236, 184, ${a.toFixed(3)})` : `rgba(210, 154, 56, ${a.toFixed(3)})`)
        : (isDark ? `rgba(226, 202, 255, ${a.toFixed(3)})` : `rgba(146, 108, 232, ${a.toFixed(3)})`);
      const sr = p.r * (1 - 0.30 * (p.life / p.maxLife));
      if (p.star) {
        drawFourPointStar(ctx, p.x, p.y, sr * 1.2, col);
      } else {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. 5-Act Cinema Showcase overlay (cloud ribbons, day/night veil, 3D petals, ink calligraphy & seal)
    drawCinemaOverlay(ctx, dt);
  }

  function tick(ts) {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);
    if (document.hidden || prefs.preset === 'off') {
      lastTs = ts;
      return;
    }
    const dt = lastTs ? Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;

    if (!syncGeometry()) return;
    applyThemeClass(false);
    syncWeatherState(false);

    typingEnergy = Math.max(0, typingEnergy - dt * 0.85);
    crestPulse = Math.max(0, crestPulse - dt * 3.0);
    sendPulse = Math.max(0, sendPulse - dt * 1.35);

    const petAI = window.__agyStarPetLastAI;
    isRunning = Boolean(petAI && petAI.active);
    if (isRunning && !wasRunning) {
      cometProgress = -0.14;
      cometTrailAcc = 0;
    }
    runningFade = isRunning
      ? Math.min(1, runningFade + dt * 2.2)
      : Math.max(0, runningFade - dt * 2.2);

    if (stageEl) {
      stageEl.classList.toggle('running', isRunning);
      stageEl.classList.toggle('typing', typingEnergy > 0.12);
      stageEl.classList.toggle('sending', sendPulse > 0.18);
    }
    if (wasRunning && !isRunning) {
      sweepProgress = 0;
      triggerAccentFlight();
    }
    wasRunning = isRunning;

    const cinemaActive = updateCinemaShowcase(dt);

    if (prefs.preset === 'mountain') {
      if (mtMoonGroup) {
        const mScale = 1 + (isRunning ? 0.045 : 0.022) * Math.sin(ts * 0.0016) + typingEnergy * 0.03 + sendPulse * 0.065;
        const mY = 22 + Math.sin(ts * 0.0012) * 0.9;
        mtMoonGroup.setAttribute('transform', `translate(106, ${mY.toFixed(2)}) scale(${mScale.toFixed(3)})`);
      }
      if (mtCloudLeft) {
        const driftL = Math.sin(ts * 0.00055) * 4.2 + sendPulse * 3.5;
        mtCloudLeft.setAttribute('transform', `translate(${driftL.toFixed(2)}, 0)`);
      }
      if (mtCloudRight) {
        const driftR = Math.cos(ts * 0.00062) * 3.6 - sendPulse * 3.0;
        mtCloudRight.setAttribute('transform', `translate(${driftR.toFixed(2)}, 0)`);
      }
      if (mtMidStar) {
        // Gentle bobbing of the sculpted starlight skiff (x=284) + soft lantern pulse on typing/sending
        const bY = 21.5 + Math.sin(ts * 0.0015) * 0.75 - sendPulse * 1.1;
        const bRot = Math.sin(ts * 0.0011) * 1.3;
        const bScale = 1 + crestPulse * 0.04 + sendPulse * 0.05;
        mtMidStar.setAttribute('transform', `translate(284, ${bY.toFixed(2)}) rotate(${bRot.toFixed(2)}) scale(${bScale.toFixed(3)})`);
      }
      if (!cinemaActive) updateCrane(dt);
    } else {
      const weatherSpeedMul = weatherMode === 'snow' ? 0.24 : (weatherMode === 'mist' ? 0.52 : (weatherMode === 'radiant' ? 1.25 : 1));
      const outerSpeed = isRunning ? 52 : ((15 + typingEnergy * 24) * weatherSpeedMul + sendPulse * 78 + (cinemaActive ? 46 : 0));
      const innerSpeed = isRunning ? -76 : ((-22 - typingEnergy * 36) * weatherSpeedMul - sendPulse * 112 - (cinemaActive ? 68 : 0));
      outerAngle = (outerAngle + outerSpeed * dt) % 360;
      innerAngle = (innerAngle + innerSpeed * dt) % 360;
      if (astrolabeOuter) astrolabeOuter.setAttribute('transform', `translate(93, 27) rotate(${outerAngle.toFixed(2)})`);
      if (astrolabeInner) astrolabeInner.setAttribute('transform', `translate(93, 27) rotate(${innerAngle.toFixed(2)})`);
      if (astrolabeCore) {
        const pulse = 1 + (isRunning ? 0.10 : 0.045) * Math.sin(ts * (isRunning ? 0.006 : 0.0024)) + typingEnergy * 0.06;
        astrolabeCore.setAttribute('transform', `translate(93, 27) scale(${pulse.toFixed(3)})`);
      }
      if (midStarCrest) {
        const cScale = 1 + 0.035 * Math.sin(ts * 0.0020) + crestPulse * 0.11 + (isRunning ? 0.05 : 0);
        const cRot = typingEnergy * 6;
        midStarCrest.setAttribute('transform', `translate(96, 13) scale(${cScale.toFixed(3)}) rotate(${cRot.toFixed(1)})`);
      }
      if (midMoonNode) {
        const mY = 9 + Math.sin(ts * 0.0018) * 1.1;
        midMoonNode.setAttribute('transform', `translate(274, ${mY.toFixed(2)})`);
      }
      if (!cinemaActive) updateButterfly(dt);
    }

    renderCanvas(dt);
  }

  function onInput(e) {
    if (prefs.preset === 'off') return;
    if (e.target && e.target.closest && e.target.closest('.surface-composer')) {
      spawnTypingBurst();
    }
  }

  function onFocusIn(e) {
    if (prefs.preset === 'off') return;
    if (e.target && e.target.closest && e.target.closest('.surface-composer')) {
      const now = Date.now();
      if (now - lastFocusFlightAt > 26000) {
        lastFocusFlightAt = now;
        spawnTypingBurst();
      }
    }
  }

  function setPreset(next) {
    abortCinemaShowcase();
    const val = normalizePreset(next);
    prefs.preset = val;
    savePrefs(prefs);
    applyPresetClass();
    renderPresetScene();
    if (val !== 'off') {
      syncGeometry();
      sweepProgress = 0;
      triggerAccentFlight();
    }
  }

  function composerHasPayload(comp) {
    if (!comp) return false;
    const inp = comp.querySelector('textarea, [contenteditable="true"]');
    if (inp) {
      const txt = (inp.value ?? inp.textContent ?? '').trim();
      if (txt.length > 0) return true;
    }
    if (comp.querySelector('img[src], [data-attachment], [class*="attachment"]')) return true;
    return false;
  }

  function onComposerKeyDown(e) {
    if (prefs.preset === 'off') return;
    if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.isComposing || e.keyCode === 229) return;
    const comp = e.target?.closest?.('.surface-composer');
    if (comp && composerHasPayload(comp)) {
      spawnSendMessenger();
    }
  }

  function onComposerPointerDown(e) {
    if (prefs.preset === 'off' || e.button !== 0) return;
    const btn = e.target?.closest?.('button, [role="button"]');
    if (!btn) return;
    const comp = btn.closest('.surface-composer');
    if (!comp || btn.disabled) return;
    const label = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''}`.toLowerCase();
    if (/stop|cancel|abort|停止|取消|attach|upload|mic|voice|model|plus|add|mention/.test(label)) return;
    if (/send|submit|发送|提交/.test(label)) {
      if (composerHasPayload(comp)) spawnSendMessenger();
      return;
    }
    // Primary circular submit button at the bottom-right corner of the composer
    const cr = comp.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    if (br.right >= cr.right - 36 && br.bottom >= cr.bottom - 36 && br.width >= 24 && br.width <= 48 && !btn.querySelector('svg rect')) {
      if (composerHasPayload(comp)) spawnSendMessenger();
    }
  }

  function onQuotaStateEvent() {
    syncWeatherState(true);
  }

  function onCommand(e) {
    const act = e?.detail?.action;
    if (act === 'set-preset') setPreset(e.detail.preset);
    else if (act === 'cinema') {
      triggerCinemaShowcase({ toggleDayNight: e.detail?.toggleDayNight !== false });
    } else if (act === 'flight') {
      if (prefs.preset !== 'off') {
        sweepProgress = 0;
        triggerAccentFlight();
      }
    } else if (act === 'send-fx') {
      spawnSendMessenger();
    } else if (act === 'query') {
      window.dispatchEvent(new CustomEvent('agy-star-composer-state', { detail: { preset: prefs.preset } }));
    }
  }

  function destroy() {
    abortCinemaShowcase();
    destroyed = true;
    cancelAnimationFrame(rafId);
    if (resizeObs) { try { resizeObs.disconnect(); } catch (_) {} }
    document.removeEventListener('input', onInput, true);
    document.removeEventListener('focusin', onFocusIn, true);
    document.removeEventListener('keydown', onComposerKeyDown, true);
    document.removeEventListener('pointerdown', onComposerPointerDown, true);
    window.removeEventListener('agy-star-composer-command', onCommand);
    window.removeEventListener('agy-star-quota-state', onQuotaStateEvent);
    stageEl?.remove();
    styleEl?.remove();
    delete window[STATE_KEY];
  }

  function boot() {
    if (!document.body) {
      setTimeout(boot, 300);
      return;
    }
    ensureStyle();
    initDust();
    buildDOM();
    syncWeatherState(true);
    if (typeof ResizeObserver === 'function') {
      resizeObs = new ResizeObserver(() => syncGeometry());
    }
    document.addEventListener('input', onInput, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('keydown', onComposerKeyDown, true);
    document.addEventListener('pointerdown', onComposerPointerDown, true);
    window.addEventListener('agy-star-composer-command', onCommand);
    window.addEventListener('agy-star-quota-state', onQuotaStateEvent);
    window.dispatchEvent(new CustomEvent('agy-star-composer-state', { detail: { preset: prefs.preset } }));
    rafId = requestAnimationFrame(tick);
  }

  window[STATE_KEY] = {
    installed: true,
    setPreset,
    fly: triggerAccentFlight,
    cinema: triggerCinemaShowcase,
    sendFx: spawnSendMessenger,
    getWeather: () => weatherMode,
    getPreset: () => prefs.preset,
    destroy
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
