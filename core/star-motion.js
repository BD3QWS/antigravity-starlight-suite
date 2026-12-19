/* Antigravity Starlight Dynamic Wallpaper Engine v6 (Fixed Starfield + Artist-Replica Edition)
 * Precision refinements in v6:
 * 1) Authentic Fixed Twinkling Starfield (background celestial sky):
 *    - Strictly 50% warm starlight yellow & 50% crisp moon-white stars anchored at fixed sky positions
 *    - Natural multi-magnitude sizes (distant pinpoints, mid stars, bright primary stars with fine cross-glint at peak)
 *    - Soft mode has slightly fewer stars (38 vs 56) and noticeably slower, calmer twinkling than Vivid mode
 * 2) Character purity: strictly-contained native soft-light jewel sheen only (zero external lines/crosses).
 * 3) Decluttered densities: Soft mode -25% falling elements, Vivid mode -15%; micro-dots & orbit trails -60%.
 * 4) 1:1 faithful replica of the artist's 3 signature semi-chromatic 4-point prism stars
 *    (50% Cold-Violet, 25% Ice-Blue, 25% Champagne Moon-White w/ cold-violet center core).
 * 5) Shooting stars: 55% Gold, 25% Violet, 20% Blue + True Gemini Twin Meteors + Vivid 1–3 min Meteor Shower (12–25s).
 * 6) 75% downward fall / 25% upward drift; Pearl-White + Lavender-Purple + Sakura lily petals.
 */
(function (standalone) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (location.protocol === 'plugin:') return;

  const STATE_KEY = '__agyStarMotionRuntimeV13_5';
  const PREF_KEY = 'agyStarMotionPrefsV1';
  const EMPTY_PROFILE = { orbits: [], nativeJewels: [] };
  for (const oldKey of [
    '__agyStarMotionRuntimeV1',
    '__agyStarMotionRuntimeV2',
    '__agyStarMotionRuntimeV3',
    '__agyStarMotionRuntimeV4',
    '__agyStarMotionRuntimeV5',
    '__agyStarMotionRuntimeV6',
    '__agyStarMotionRuntimeV7',
    '__agyStarMotionRuntimeV8',
    '__agyStarMotionRuntimeV9',
    '__agyStarMotionRuntimeV10',
    '__agyStarMotionRuntimeV10_1',
    '__agyStarMotionRuntimeV11_0',
    '__agyStarMotionRuntimeV11_1',
    '__agyStarMotionRuntimeV11_2',
    '__agyStarMotionRuntimeV11_3',
    '__agyStarMotionRuntimeV11_4',
    '__agyStarMotionRuntimeV11_5',
    '__agyStarMotionRuntimeV11_6',
    '__agyStarMotionRuntimeV11_7',
    '__agyStarMotionRuntimeV11_8',
    '__agyStarMotionRuntimeV11_9',
    '__agyStarMotionRuntimeV12_0',
    '__agyStarMotionRuntimeV12_1',
    '__agyStarMotionRuntimeV12_2',
    '__agyStarMotionRuntimeV12_3',
    '__agyStarMotionRuntimeV12_4',
    '__agyStarMotionRuntimeV12_5',
    '__agyStarMotionRuntimeV12_6',
    '__agyStarMotionRuntimeV12_7',
    '__agyStarMotionRuntimeV12_8',
    '__agyStarMotionRuntimeV12_9',
    '__agyStarMotionRuntimeV12_10',
    '__agyStarMotionRuntimeV13_0',
    '__agyStarMotionRuntimeV13_1',
    '__agyStarMotionRuntimeV13_2',
    '__agyStarMotionRuntimeV13_3',
    '__agyStarMotionRuntimeV13_4',
    STATE_KEY
  ]) {
    try { window[oldKey]?.destroy?.(); } catch (_) {}
  }

  const DEFAULT_PREFS = {
    mode: 'soft' // Persistent: 'soft' | 'vivid' | 'off'; Session-only: 'starburst' (restarts into 'vivid')
  };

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
      // Starburst NEVER persists across app restarts; if saved fallback is 'vivid', restores 'vivid'!
      return {
        mode: ['soft', 'vivid', 'off'].includes(best.mode) ? best.mode : DEFAULT_PREFS.mode
      };
    } catch (_) {
      return { ...DEFAULT_PREFS };
    }
  }

  // Session-only Showcase Mode: 'off' | 'full' (100% pure-white cut transition) | 'soft' (ethereal short radiant flash)
  let showcaseMode = 'off';
  let recordWhiteout = false; // Always mirrors showcaseMode !== 'off'

  function broadcastState() {
    window.dispatchEvent(new CustomEvent('agy-star-motion-state', {
      detail: { mode: prefs.mode, showcaseMode, recordWhiteout }
    }));
  }

  function savePrefs(p) {
    // Exiting from 'starburst' persists 'vivid' as next-launch fallback; daily modes persist verbatim!
    const persistedMode = p.mode === 'starburst' ? 'vivid' : p.mode;
    const payload = JSON.stringify({ mode: persistedMode, _ts: Date.now() });
    try { window.localStorage?.setItem(PREF_KEY, payload); } catch (_) {}
    writeCookie(PREF_KEY, payload);
    broadcastState();
  }

  let prefs = loadPrefs();
  let canvas = null;
  let ctx = null;
  let sheenCanvas = null; // Separate subtle soft-light canvas ONLY for native jewel surface sheen
  let sheenCtx = null;
  let rafId = null;
  let retryTimer = null;
  let lastFrameTs = 0;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let destroyed = false;
  let pausedByBlur = false;

  // Entities
  let fixedStars = []; // Authentic fixed-position twinkling sky stars (50% yellow, 50% white)
  let microDust = [];
  let jewelStars = [];
  let needleGlints = [];
  let lilyPetals = [];
  let orbitBeads = [];
  let shootingStars = [];
  let nextMeteorAt = 0;

  // Vivid-mode random Meteor Shower scheduler (strictly 1–3 min interval, 12–25s duration)
  let showerActive = false;
  let showerStartAt = 0;
  let showerEndAt = 0;
  let nextShowerAt = 0;
  let nextShowerMeteorAt = 0;

  // Starburst Showcase Mode (v11.5): Concurrent Multi-Comet Queue + 7-Star Cascade + Antigravity Shards + Optional Recording Whiteout
  let lastSevenStarAt = 0;
  let grandComets = [];
  let nextCometAt = 0;
  let cometEmbers = [];
  let burstShockwaves = [];
  let burstShards = [];
  let impactGlows = [];
  let whiteoutFlash = null;
  let whiteoutEl = null; // Top-most full-screen whiteout layer (covers Logo, Slogan, Composer & Pet cleanly!)

  function ensureWhiteoutOverlay() {
    if (whiteoutEl && whiteoutEl.isConnected) return whiteoutEl;
    if (!document.body) return null;
    const old = document.getElementById('agy-star-whiteout-overlay');
    if (old) old.remove();
    whiteoutEl = document.createElement('div');
    whiteoutEl.id = 'agy-star-whiteout-overlay';
    whiteoutEl.setAttribute('aria-hidden', 'true');
    whiteoutEl.setAttribute('data-agy-star-ui', '1');
    Object.assign(whiteoutEl.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '2147483500',
      display: 'none',
      opacity: '0',
      background: '#ffffff'
    });
    document.body.appendChild(whiteoutEl);
    return whiteoutEl;
  }

  function hideWhiteoutOverlay() {
    if (whiteoutEl) {
      whiteoutEl.style.display = 'none';
      whiteoutEl.style.opacity = '0';
    }
  }

  // Offscreen high-res sprite caches
  const SPRITE_CACHE = {
    ready: false,
    prism5: [],       // 3 artist-matched 5-point faceted prism stars
    prism4Violet: null, // Replica of Ref #1 (Cold-Violet semi-chromatic)
    prism4White: null,  // Replica of Ref #2 (Champagne Moon-White w/ cold-violet center core)
    prism4Blue: null,   // Replica of Ref #3 (Ice-Blue semi-chromatic)
    glintsLight: [],  // 0: Ice-Blue, 1: Champagne-Gold, 2: Cold-Violet, 3: Pearl-White
    glintsDark: [],
    petalsLight: [],  // 0: pearl-white, 1: lavender-violet, 2: sakura-violet
    petalsDark: [],
    skyStarsLight: { yellow: [], white: [] }, // [tier 0: pure airy pinpoint, tier 1: soft glow, tier 2: optical lens flare]
    skyStarsDark: { yellow: [], white: [] }
  };

  const IMG_W = 1920;
  const IMG_H = 1080;

  const CHAR_A = {
    orbits: [
      { cx: 1152, cy: 536, r: 672, minDeg: 127, maxDeg: 233 },
      { cx: 1152, cy: 538, r: 848, minDeg: 136, maxDeg: 224 }
    ],
    // Strictly contained inside the 3 large star jewels for native soft-light surface breathing ONLY
    nativeJewels: [
      { u: 0.757, v: 0.125, r: 34, phase: 0.0 }, // big 5-pt hairpin star
      { u: 0.768, v: 0.706, r: 22, phase: 2.1 }, // lower bodice prism star
      { u: 0.775, v: 0.903, r: 26, phase: 4.2 }  // garter 5-pt prism star
    ]
  };

  const CHAR_B = {
    orbits: [
      { cx: 1120, cy: 540, r: 785, minDeg: 132, maxDeg: 228 }
    ],
    nativeJewels: [
      { u: 0.892, v: 0.185, r: 58, phase: 0.0 },
      { u: 0.930, v: 0.465, r: 24, phase: 2.2 },
      { u: 0.805, v: 0.830, r: 30, phase: 4.1 }
    ]
  };

  function getWallpaperState() {
    const wpLayer = !standalone ? document.getElementById('agy-star-wallpaper-v4') : null;
    let wpId = wpLayer?.dataset?.wallpaperId || 'auto';
    if (wpId === 'auto') {
      try {
        const raw = standalone ? null : (window.localStorage?.getItem('agyStarSkinPrefsV4') || readCookie('agyStarSkinPrefsV4'));
        if (raw) {
          const sp = JSON.parse(raw);
          if (sp.wallpaperId) wpId = sp.wallpaperId;
        }
      } catch (_) {}
    }

    let isDark = false;
    const layerTone = wpLayer && wpLayer.style.display !== 'none' ? wpLayer.dataset?.tone : '';
    if (layerTone === 'dark' || layerTone === 'light') {
      isDark = layerTone === 'dark';
    } else if (wpId === 'a-light' || wpId === 'b-light') {
      isDark = false;
    } else if (wpId === 'a-dark' || wpId === 'b-dark') {
      isDark = true;
    } else {
      const html = document.documentElement;
      const cls = (html.className || '').toLowerCase();
      const dt = (html.getAttribute('data-theme') || '').toLowerCase();
      isDark = dt === 'dark' || /\bdark\b/.test(cls);
    }

    const isB = wpId === 'b-light' || wpId === 'b-dark';
    const followsOriginalArt = !standalone && wpLayer?.dataset?.nativeMotion === 'true';
    return { isDark, isB, followsOriginalArt, profile: followsOriginalArt ? (isB ? CHAR_B : CHAR_A) : EMPTY_PROFILE };
  }

  function getCoverMetrics() {
    const scale = Math.max(w / IMG_W, h / IMG_H);
    const drawW = IMG_W * scale;
    const drawH = IMG_H * scale;
    const ox = w - drawW;
    const oy = (h - drawH) * 0.5;
    return { scale, drawW, drawH, ox, oy };
  }

  function mapUV(u, v, m) {
    return {
      x: m.ox + u * m.drawW,
      y: m.oy + v * m.drawH
    };
  }

  // ---------- Offscreen 4x-supersampled Artist-Replica Jewel Sprites ----------

  function createOffscreen(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  // Helper: Draw a concave curved 4-point star silhouette & 8 distinct semi-chromatic facets
  // Directly replicating the user's 3 zoomed reference crops from the original illustration!
  function buildArtist4PointReplica(cfg, size = 112) {
    const c = createOffscreen(size);
    const g = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const Ry = size * 0.44;
    const Rx = size * 0.33;  // Slender, sharp star tips (never boxy!)
    const ri = size * 0.098; // Crisp concave inner waist

    g.save();
    g.translate(cx, cy);

    // Subtle localized jewel glow
    const aura = g.createRadialGradient(0, 0, ri * 0.3, 0, 0, size * 0.47);
    aura.addColorStop(0, cfg.auraInner);
    aura.addColorStop(0.5, cfg.auraMid);
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = aura;
    g.beginPath();
    g.arc(0, 0, size * 0.47, 0, Math.PI * 2);
    g.fill();

    // 4 tips: 0=Top, 1=Right, 2=Bottom, 3=Left
    const tips = [
      [0, -Ry],
      [Rx, 0],
      [0, Ry],
      [-Rx, 0]
    ];
    // 4 inner concave corners: 0=TR, 1=BR, 2=BL, 3=TL
    const d45 = Math.SQRT1_2 * ri;
    const inns = [
      [d45, -d45],
      [d45, d45],
      [-d45, d45],
      [-d45, -d45]
    ];

    // Clip to gently concave 4-point star path so every facet edge curves gracefully inward like hand-drawn art!
    const traceConcaveStar = () => {
      g.beginPath();
      g.moveTo(tips[0][0], tips[0][1]);
      g.quadraticCurveTo(inns[0][0] * 0.78, inns[0][1] * 0.78, tips[1][0], tips[1][1]);
      g.quadraticCurveTo(inns[1][0] * 0.78, inns[1][1] * 0.78, tips[2][0], tips[2][1]);
      g.quadraticCurveTo(inns[2][0] * 0.78, inns[2][1] * 0.78, tips[3][0], tips[3][1]);
      g.quadraticCurveTo(inns[3][0] * 0.78, inns[3][1] * 0.78, tips[0][0], tips[0][1]);
      g.closePath();
    };

    g.save();
    traceConcaveStar();
    g.clip();

    // Paint all 8 triangular prism facets (counter-clockwise / clockwise from each tip)
    // Order: [Tip0-Left, Tip0-Right, Tip1-Top, Tip1-Bottom, Tip2-Right, Tip2-Left, Tip3-Bottom, Tip3-Top]
    const facetDefs = [
      { tip: tips[0], side: inns[3], colors: cfg.facets[0] }, // Top-Left
      { tip: tips[0], side: inns[0], colors: cfg.facets[1] }, // Top-Right
      { tip: tips[1], side: inns[0], colors: cfg.facets[2] }, // Right-Top
      { tip: tips[1], side: inns[1], colors: cfg.facets[3] }, // Right-Bottom
      { tip: tips[2], side: inns[1], colors: cfg.facets[4] }, // Bottom-Right
      { tip: tips[2], side: inns[2], colors: cfg.facets[5] }, // Bottom-Left
      { tip: tips[3], side: inns[2], colors: cfg.facets[6] }, // Left-Bottom
      { tip: tips[3], side: inns[3], colors: cfg.facets[7] }  // Left-Top
    ];

    for (const f of facetDefs) {
      const grad = g.createLinearGradient(0, 0, f.tip[0], f.tip[1]);
      grad.addColorStop(0, f.colors[0]);
      grad.addColorStop(0.55, f.colors[1]);
      grad.addColorStop(1, f.colors[2] || f.colors[1]);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, 0);
      // Extend slightly outward past clip edge so concave curve fills cleanly with zero gaps
      g.lineTo(f.tip[0] * 1.12, f.tip[1] * 1.12);
      g.lineTo(f.side[0] * 1.45, f.side[1] * 1.45);
      g.closePath();
      g.fill();
    }

    // Optional specular ice/sky highlight gleam inside one facet (like Ref #1 & Ref #3!)
    if (cfg.innerGleam) {
      const gg = g.createRadialGradient(
        cfg.innerGleam.x * size, cfg.innerGleam.y * size, 0,
        cfg.innerGleam.x * size, cfg.innerGleam.y * size, cfg.innerGleam.r * size
      );
      gg.addColorStop(0, cfg.innerGleam.c0);
      gg.addColorStop(0.6, cfg.innerGleam.c1);
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gg;
      g.beginPath();
      g.arc(cfg.innerGleam.x * size, cfg.innerGleam.y * size, cfg.innerGleam.r * size, 0, Math.PI * 2);
      g.fill();
    }

    // Crisp silver-white central ridge lines dividing the 4 arms
    g.strokeStyle = cfg.ridgeColor || 'rgba(255, 255, 255, 0.80)';
    g.lineWidth = size * 0.016;
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      g.moveTo(0, 0);
      g.lineTo(tips[i][0] * 0.90, tips[i][1] * 0.90);
    }
    g.stroke();

    // Signature cold-violet diamond center gem for Ref #2 (Champagne Moon-White star!)
    if (cfg.centerGem) {
      const crY = size * 0.115;
      const crX = size * 0.088;
      const cg = g.createRadialGradient(0, 0, 0, 0, 0, crY);
      cg.addColorStop(0, cfg.centerGem.core);
      cg.addColorStop(0.55, cfg.centerGem.mid);
      cg.addColorStop(1, cfg.centerGem.edge);
      g.fillStyle = cg;
      g.beginPath();
      g.moveTo(0, -crY);
      g.quadraticCurveTo(crX * 0.18, -crY * 0.18, crX, 0);
      g.quadraticCurveTo(crX * 0.18, crY * 0.18, 0, crY);
      g.quadraticCurveTo(-crX * 0.18, crY * 0.18, -crX, 0);
      g.quadraticCurveTo(-crX * 0.18, -crY * 0.18, 0, -crY);
      g.closePath();
      g.fill();
    } else {
      // Crisp pearl center highlight
      const core = g.createRadialGradient(0, 0, 0, 0, 0, ri * 0.95);
      core.addColorStop(0, 'rgba(255,255,255,0.92)');
      core.addColorStop(0.5, 'rgba(255,255,255,0.28)');
      core.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = core;
      g.beginPath();
      g.arc(0, 0, ri * 0.95, 0, Math.PI * 2);
      g.fill();
    }

    g.restore(); // end clip

    // Warm antique champagne-gold metallic beveled outer frame (matching all 3 artist crops!)
    g.lineJoin = 'round';
    traceConcaveStar();
    g.strokeStyle = cfg.rimOuter;
    g.lineWidth = size * 0.042;
    g.stroke();

    const rimGrad = g.createLinearGradient(-Rx, -Ry, Rx, Ry);
    rimGrad.addColorStop(0, cfg.rimInner0);
    rimGrad.addColorStop(0.5, cfg.rimInnerMid);
    rimGrad.addColorStop(1, cfg.rimInner1);
    traceConcaveStar();
    g.strokeStyle = rimGrad;
    g.lineWidth = size * 0.022;
    g.stroke();

    g.restore();
    return c;
  }

  // Artist-matched 5-point faceted prism star (matching hairpin & garter star)
  function buildPrism5Sprite(theme, size = 104) {
    const c = createOffscreen(size);
    const g = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const R = size * 0.39;
    const r = R * 0.41;

    g.save();
    g.translate(cx, cy);

    const aura = g.createRadialGradient(0, 0, R * 0.15, 0, 0, size * 0.48);
    aura.addColorStop(0, theme.auraInner);
    aura.addColorStop(0.55, theme.auraMid);
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = aura;
    g.beginPath();
    g.arc(0, 0, size * 0.48, 0, Math.PI * 2);
    g.fill();

    const outer = [];
    const inner = [];
    for (let i = 0; i < 5; i++) {
      const ao = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      const ai = ao + Math.PI / 5;
      outer.push([Math.cos(ao) * R, Math.sin(ao) * R]);
      inner.push([Math.cos(ai) * r, Math.sin(ai) * r]);
    }

    for (let i = 0; i < 5; i++) {
      const prevIn = inner[(i + 4) % 5];
      const nextIn = inner[i];
      const tip = outer[i];

      const gradL = g.createLinearGradient(0, 0, tip[0], tip[1]);
      const pairL = theme.litFacets[i % theme.litFacets.length];
      gradL.addColorStop(0, pairL[0]);
      gradL.addColorStop(1, pairL[1]);
      g.fillStyle = gradL;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(prevIn[0], prevIn[1]);
      g.lineTo(tip[0], tip[1]);
      g.closePath();
      g.fill();

      const gradR = g.createLinearGradient(0, 0, tip[0], tip[1]);
      const pairR = theme.darkFacets[i % theme.darkFacets.length];
      gradR.addColorStop(0, pairR[0]);
      gradR.addColorStop(1, pairR[1]);
      g.fillStyle = gradR;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(tip[0], tip[1]);
      g.lineTo(nextIn[0], nextIn[1]);
      g.closePath();
      g.fill();
    }

    g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    g.lineWidth = size * 0.013;
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      g.moveTo(0, 0);
      g.lineTo(outer[i][0] * 0.92, outer[i][1] * 0.92);
    }
    g.stroke();

    const traceStar = () => {
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        if (i === 0) g.moveTo(outer[i][0], outer[i][1]);
        else g.lineTo(outer[i][0], outer[i][1]);
        g.lineTo(inner[i][0], inner[i][1]);
      }
      g.closePath();
    };

    g.lineJoin = 'round';
    traceStar();
    g.strokeStyle = '#9D7B5A';
    g.lineWidth = size * 0.042;
    g.stroke();

    const rimGrad = g.createLinearGradient(-R, -R, R, R);
    rimGrad.addColorStop(0, '#FFF5D6');
    rimGrad.addColorStop(0.5, '#E4BD78');
    rimGrad.addColorStop(1, '#FFF0C6');
    traceStar();
    g.strokeStyle = rimGrad;
    g.lineWidth = size * 0.022;
    g.stroke();

    g.restore();
    return c;
  }

  // Slender calligraphic needle glint
  function buildNeedleGlintSprite(cfg, size = 88) {
    const c = createOffscreen(size);
    const g = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const Ry = size * 0.44;
    const Rx = size * 0.32;
    const waist = size * 0.040;

    g.save();
    g.translate(cx, cy);

    const halo = g.createRadialGradient(0, 0, 0, 0, 0, size * 0.24);
    halo.addColorStop(0, cfg.halo0);
    halo.addColorStop(0.45, cfg.halo1);
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, size * 0.24, 0, Math.PI * 2);
    g.fill();

    // Helper: True razor-slender concave 4-point star via cubic Bezier (midpoint waist ~0.125*R vs quadratic's fat 0.25*R!)
    const traceSlimStar = (rx, ry, k = 0.01) => {
      const cx0 = rx * k;
      const cy0 = ry * k;
      g.beginPath();
      g.moveTo(0, -ry);
      g.bezierCurveTo(0, -cy0, cx0, 0, rx, 0);
      g.bezierCurveTo(cx0, 0, 0, cy0, 0, ry);
      g.bezierCurveTo(0, cy0, -cx0, 0, -rx, 0);
      g.bezierCurveTo(-cx0, 0, 0, -cy0, 0, -ry);
      g.closePath();
    };

    const diagR = size * 0.14;
    g.save();
    g.rotate(Math.PI / 4);
    const diagGrad = g.createRadialGradient(0, 0, 0, 0, 0, diagR);
    diagGrad.addColorStop(0, cfg.core);
    diagGrad.addColorStop(0.55, cfg.tip);
    diagGrad.addColorStop(1, cfg.tipFade);
    g.fillStyle = diagGrad;
    traceSlimStar(diagR, diagR, 0.01);
    g.fill();
    g.restore();

    const mainGrad = g.createRadialGradient(0, 0, 0, 0, 0, Ry);
    mainGrad.addColorStop(0, cfg.core);
    mainGrad.addColorStop(0.32, cfg.mid);
    mainGrad.addColorStop(0.76, cfg.tip);
    mainGrad.addColorStop(1, cfg.tipFade);
    g.fillStyle = mainGrad;
    traceSlimStar(Rx, Ry, 0.012);
    g.fill();

    g.fillStyle = 'rgba(255, 255, 255, 0.94)';
    traceSlimStar(Rx * 0.62, Ry * 0.62, 0.005);
    g.fill();

    g.restore();
    return c;
  }

  function buildPetalSprite(tint, size = 56) {
    const c = createOffscreen(size);
    const g = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const len = size * 0.41;
    const wid = size * 0.165;

    g.save();
    g.translate(cx, cy);

    const grad = g.createLinearGradient(0, -len, 0, len);
    grad.addColorStop(0, tint.tip);
    grad.addColorStop(0.55, tint.mid);
    grad.addColorStop(1, tint.base);

    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, -len);
    g.bezierCurveTo(wid * 1.15, -len * 0.35, wid * 0.95, len * 0.55, 0, len);
    g.bezierCurveTo(-wid * 0.95, len * 0.55, -wid * 1.15, -len * 0.35, 0, -len);
    g.closePath();
    g.fill();

    g.strokeStyle = tint.edge;
    g.lineWidth = 1.25;
    g.stroke();

    g.strokeStyle = 'rgba(255,255,255,0.58)';
    g.lineWidth = 0.95;
    g.beginPath();
    g.moveTo(0, -len * 0.72);
    g.lineTo(0, len * 0.65);
    g.stroke();

    g.restore();
    return c;
  }

  // Build authentic Makoto-Shinkai / astronomical optical star sprites (NO boxy '+' strokes + dots!)
  function buildOpticalStarSprite(pal, tier, size = 64) {
    const c = createOffscreen(size);
    const g = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    g.save();
    g.translate(cx, cy);

    // 1. Soft atmospheric optical Airy halo (restrained radius on tier>=1 so core never reads as a round ball + cross!)
    const haloR = size * (tier === 2 ? 0.28 : (tier === 1 ? 0.24 : 0.28));
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, haloR);
    halo.addColorStop(0, pal.inner);
    halo.addColorStop(0.32, pal.mid);
    halo.addColorStop(1, pal.zero);
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, haloR, 0, Math.PI * 2);
    g.fill();

    // 2. Diverse slender stellar styles across tiers (NEVER fat diamond blocks!):
    //    - tier 0: pure airy pinpoint star
    //    - tier 1: pure luminous astronomical star with whisper-fine soft aura (no bulky diamond!)
    //    - tier 2: razor-slender concave 4-point star via cubic Bezier
    if (tier === 2) {
      const rayV = size * 0.46;
      const rayH = rayV * 0.84;
      const flareAlpha = 0.92;

      const drawSlimAstroid = (rx, ry, k, fillStyle) => {
        const cx0 = rx * k;
        const cy0 = ry * k;
        g.fillStyle = fillStyle;
        g.beginPath();
        g.moveTo(0, -ry);
        g.bezierCurveTo(0, -cy0, cx0, 0, rx, 0);
        g.bezierCurveTo(cx0, 0, 0, cy0, 0, ry);
        g.bezierCurveTo(0, cy0, -cx0, 0, -rx, 0);
        g.bezierCurveTo(-cx0, 0, 0, -cy0, 0, -ry);
        g.closePath();
        g.fill();
      };

      const outerGrad = g.createRadialGradient(0, 0, 0, 0, 0, rayV);
      outerGrad.addColorStop(0, pal.core);
      outerGrad.addColorStop(0.28, pal.rayMid.replace('__A__', (flareAlpha * 0.86).toFixed(3)));
      outerGrad.addColorStop(0.68, pal.rayOuter.replace('__A__', (flareAlpha * 0.34).toFixed(3)));
      outerGrad.addColorStop(1, pal.zero);
      drawSlimAstroid(rayH, rayV, 0.01, outerGrad);

      const innerGrad = g.createRadialGradient(0, 0, 0, 0, 0, rayV * 0.62);
      innerGrad.addColorStop(0, pal.hot);
      innerGrad.addColorStop(0.42, pal.core);
      innerGrad.addColorStop(1, pal.zero);
      drawSlimAstroid(rayH * 0.66, rayV * 0.66, 0.004, innerGrad);

      g.save();
      g.rotate(Math.PI / 4);
      const diagR = size * 0.13;
      const dGrad = g.createRadialGradient(0, 0, 0, 0, 0, diagR);
      dGrad.addColorStop(0, pal.core);
      dGrad.addColorStop(0.55, pal.rayMid.replace('__A__', '0.38'));
      dGrad.addColorStop(1, pal.zero);
      drawSlimAstroid(diagR, diagR, 0.005, dGrad);
      g.restore();
    }

    // 3. Seamless luminous stellar nucleus (crisp pinpoint for tier 1/2, soft jewel for tier 0)
    const nucR = size * (tier === 2 ? 0.068 : (tier === 1 ? 0.095 : 0.135));
    const nuc = g.createRadialGradient(0, 0, 0, 0, 0, nucR);
    nuc.addColorStop(0, pal.hot);
    nuc.addColorStop(0.48, pal.core);
    nuc.addColorStop(1, pal.zero);
    g.fillStyle = nuc;
    g.beginPath();
    g.arc(0, 0, nucR, 0, Math.PI * 2);
    g.fill();

    g.restore();
    return c;
  }

  function ensureSprites() {
    if (SPRITE_CACHE.ready) return;

    // --- 1:1 FAITHFUL REPLICAS OF THE 3 REFERENCE 4-POINT STARS ---

    // Ref #1: Cold-Violet Semi-Chromatic (pearl-white + orchid-violet on left, sapphire-violet + ice glint on right)
    SPRITE_CACHE.prism4Violet = buildArtist4PointReplica({
      auraInner: 'rgba(138, 112, 248, 0.34)',
      auraMid: 'rgba(176, 152, 255, 0.14)',
      facets: [
        ['#FFFFFF', '#F4EEFF', '#E2D6FF'], // Top-Left: crisp pearl-white tint
        ['#8D76F2', '#6C5CE6', '#5950DA'], // Top-Right: deep cold amethyst
        ['#A8B0FF', '#7B72F2', '#6462E8'], // Right-Top: sapphire periwinkle
        ['#9E98FF', '#736AF0', '#5E5CE4'], // Right-Bottom: cool blue-violet
        ['#B0D0FF', '#8A86FA', '#6D68EC'], // Bottom-Right: ice-lit violet
        ['#F7E8FF', '#D292FA', '#AE72F0'], // Bottom-Left: orchid lavender
        ['#F2DCFF', '#CE8AF8', '#B476F2'], // Left-Bottom: bright orchid violet
        ['#FFFFFF', '#F6EDFF', '#E8D8FF']  // Left-Top: luminous white-lilac
      ],
      innerGleam: { x: 0.055, y: 0.08, r: 0.13, c0: 'rgba(184, 236, 255, 0.85)', c1: 'rgba(148, 198, 255, 0.35)' },
      ridgeColor: 'rgba(255, 255, 255, 0.88)',
      rimOuter: '#9A7868',
      rimInner0: '#FFF6E2',
      rimInnerMid: '#E2C6A6',
      rimInner1: '#EFE0D0'
    }, 112);

    // Ref #2: Pure Champagne Moon-White Semi-Chromatic (clean silk pearl-white & warm champagne gold, NO purple center dot!)
    SPRITE_CACHE.prism4White = buildArtist4PointReplica({
      auraInner: 'rgba(252, 226, 188, 0.38)',
      auraMid: 'rgba(255, 240, 218, 0.14)',
      facets: [
        ['#FFFFFF', '#FFF9F0', '#F8E2C6'], // Top-Left: silk pearl-white
        ['#F6E0C6', '#E0B994', '#CCA27E'], // Top-Right: soft warm champagne
        ['#FFF7EA', '#EBC7A4', '#D6AA86'], // Right-Top: luminous champagne
        ['#FFFCF6', '#F4D4B2', '#DFB690'], // Right-Bottom: pearl gold highlight
        ['#FFFDF9', '#F8E2C4', '#E6BE98'], // Bottom-Right: bright cream gold
        ['#FBEBD6', '#E6BE96', '#D4A47C'], // Bottom-Left: shaded warm gold
        ['#FFF5E6', '#E9C098', '#D6A880'], // Left-Bottom: warm champagne
        ['#FFFFFF', '#FFF8EE', '#F7DAB8']  // Left-Top: pure pearl sheen
      ],
      ridgeColor: 'rgba(255, 253, 248, 0.90)',
      rimOuter: '#9B7666',
      rimInner0: '#FFF9EC',
      rimInnerMid: '#E9C6A0',
      rimInner1: '#FFF3DE'
    }, 112);

    // Ref #3: Ice-Blue Semi-Chromatic (pearl-white & faint violet on left, crystalline sky-blue & aqua on right)
    SPRITE_CACHE.prism4Blue = buildArtist4PointReplica({
      auraInner: 'rgba(130, 196, 255, 0.36)',
      auraMid: 'rgba(176, 174, 255, 0.14)',
      facets: [
        ['#FFFFFF', '#F7FAFF', '#E8EEFF'], // Top-Left: clean crystal white
        ['#A6D4FF', '#78B0FA', '#6498F0'], // Top-Right: clear sky blue
        ['#E0F4FF', '#92C6FF', '#74A8F8'], // Right-Top: sunlit ice blue
        ['#AEE8FF', '#7CB8FC', '#6E94F2'], // Right-Bottom: luminous aqua-sky
        ['#C2F2FF', '#8CC8FF', '#78A0F4'], // Bottom-Right: bright ice glow
        ['#F4F0FF', '#CEC2F8', '#B4A8EE'], // Bottom-Left: subtle lilac reflection
        ['#FFFFFF', '#EFEAFF', '#D8CEFA'], // Left-Bottom: pearl-lilac shimmer
        ['#FFFFFF', '#F8FAFF', '#EAE6FF']  // Left-Top: pure highlight
      ],
      innerGleam: { x: 0.08, y: 0.11, r: 0.15, c0: 'rgba(218, 252, 255, 0.88)', c1: 'rgba(142, 214, 255, 0.36)' },
      ridgeColor: 'rgba(255, 255, 255, 0.88)',
      rimOuter: '#A47D64',
      rimInner0: '#FFF4D8',
      rimInnerMid: '#E6C294',
      rimInner1: '#F8E6CC'
    }, 112);

    // Artist-matched 5-point prism stars (same warm champagne rim + semi-chromatic white/violet/blue facets)
    const prism5Themes = [
      {
        auraInner: 'rgba(136, 178, 255, 0.32)',
        auraMid: 'rgba(170, 134, 255, 0.13)',
        litFacets: [['#FFFFFF', '#A8E4FF'], ['#F7FAFF', '#D2BCFF'], ['#FFFFFF', '#BCE8FF']],
        darkFacets: [['#947AF4', '#606CE8'], ['#BA88F4', '#7862E2'], ['#82A2FA', '#6476E8']]
      },
      {
        auraInner: 'rgba(178, 136, 252, 0.32)',
        auraMid: 'rgba(220, 156, 240, 0.13)',
        litFacets: [['#FFFFFF', '#E6CEFF'], ['#F7FAFF', '#B6E2FF'], ['#FFF7FC', '#F0C6F4']],
        darkFacets: [['#9672EE', '#6A58DC'], ['#BC82F2', '#7E64E0'], ['#8676EE', '#685CD8']]
      },
      {
        auraInner: 'rgba(244, 206, 146, 0.32)',
        auraMid: 'rgba(196, 168, 250, 0.13)',
        litFacets: [['#FFFFFF', '#FCE0B2'], ['#FFFDF5', '#E6D0FF'], ['#F8FCFF', '#C2E8FF']],
        darkFacets: [['#E2B484', '#A882DC'], ['#CE9CE8', '#8672E4'], ['#D8AA7C', '#B488CC']]
      }
    ];
    SPRITE_CACHE.prism5 = prism5Themes.map((t) => buildPrism5Sprite(t, 104));

    // Calligraphic needle glints: 0=Blue, 1=Gold, 2=Violet, 3=Pearl-White
    const lightGlints = [
      { halo0: 'rgba(84, 156, 245, 0.42)', halo1: 'rgba(128, 190, 255, 0.14)', core: '#FFFFFF', mid: '#86CCFF', tip: '#4A8CF0', tipFade: 'rgba(74, 140, 240, 0)' },
      { halo0: 'rgba(232, 178, 72, 0.44)', halo1: 'rgba(244, 202, 106, 0.15)', core: '#FFFDF5', mid: '#F2C668', tip: '#D49634', tipFade: 'rgba(212, 150, 52, 0)' },
      { halo0: 'rgba(130, 88, 240, 0.44)', halo1: 'rgba(166, 128, 250, 0.15)', core: '#FFFFFF', mid: '#AE86FC', tip: '#744CE0', tipFade: 'rgba(116, 76, 224, 0)' },
      { halo0: 'rgba(204, 190, 244, 0.42)', halo1: 'rgba(232, 224, 255, 0.14)', core: '#FFFFFF', mid: '#EDE6FF', tip: '#B8A6EA', tipFade: 'rgba(184, 166, 234, 0)' }
    ];
    const darkGlints = [
      { halo0: 'rgba(128, 208, 255, 0.48)', halo1: 'rgba(128, 196, 255, 0.15)', core: '#FFFFFF', mid: '#A8E4FF', tip: '#6AB8FF', tipFade: 'rgba(106, 184, 255, 0)' },
      { halo0: 'rgba(255, 212, 118, 0.50)', halo1: 'rgba(255, 196, 96, 0.16)', core: '#FFFDF4', mid: '#FFE296', tip: '#F0B852', tipFade: 'rgba(240, 184, 82, 0)' },
      { halo0: 'rgba(192, 152, 255, 0.48)', halo1: 'rgba(168, 128, 255, 0.15)', core: '#FFFFFF', mid: '#D6B8FF', tip: '#A478FA', tipFade: 'rgba(164, 120, 250, 0)' },
      { halo0: 'rgba(236, 230, 255, 0.46)', halo1: 'rgba(206, 198, 246, 0.15)', core: '#FFFFFF', mid: '#F2EEFF', tip: '#C8C0F4', tipFade: 'rgba(200, 192, 244, 0)' }
    ];
    SPRITE_CACHE.glintsLight = lightGlints.map((cfg) => buildNeedleGlintSprite(cfg, 88));
    SPRITE_CACHE.glintsDark = darkGlints.map((cfg) => buildNeedleGlintSprite(cfg, 88));

    // Petals: 0=pearl-white (65%), 1=lavender-purple (25%), 2=sakura-violet (10%)
    SPRITE_CACHE.petalsLight = [
      buildPetalSprite({ tip: 'rgba(255,255,255,0.94)', mid: 'rgba(245,240,255,0.78)', base: 'rgba(198,176,246,0.48)', edge: 'rgba(176,148,236,0.52)' }, 56),
      buildPetalSprite({ tip: 'rgba(238,224,255,0.92)', mid: 'rgba(188,150,248,0.76)', base: 'rgba(136,96,232,0.52)', edge: 'rgba(128,88,224,0.58)' }, 56),
      buildPetalSprite({ tip: 'rgba(255,244,252,0.90)', mid: 'rgba(242,196,244,0.74)', base: 'rgba(202,134,226,0.48)', edge: 'rgba(190,120,214,0.50)' }, 56)
    ];
    SPRITE_CACHE.petalsDark = [
      buildPetalSprite({ tip: 'rgba(255,255,255,0.92)', mid: 'rgba(234,226,255,0.74)', base: 'rgba(172,152,244,0.38)', edge: 'rgba(236,228,255,0.48)' }, 56),
      buildPetalSprite({ tip: 'rgba(236,216,255,0.90)', mid: 'rgba(188,148,252,0.74)', base: 'rgba(138,100,238,0.42)', edge: 'rgba(208,176,255,0.54)' }, 56),
      buildPetalSprite({ tip: 'rgba(255,238,252,0.88)', mid: 'rgba(244,192,240,0.70)', base: 'rgba(194,126,222,0.38)', edge: 'rgba(246,198,242,0.46)' }, 56)
    ];

    // Authentic optical starfield sprites (Light & Dark x Yellow & White x 3 natural magnitudes)
    const skyPalLightYellow = {
      hot: 'rgba(255, 253, 232, 1)',
      core: 'rgba(255, 246, 198, 0.96)',
      inner: 'rgba(238, 186, 62, 0.72)',
      mid: 'rgba(228, 170, 44, 0.28)',
      rayMid: 'rgba(244, 200, 88, __A__)',
      rayOuter: 'rgba(230, 174, 52, __A__)',
      zero: 'rgba(230, 174, 52, 0)'
    };
    const skyPalLightWhite = {
      hot: 'rgba(255, 255, 255, 1)',
      core: 'rgba(255, 255, 255, 0.98)',
      inner: 'rgba(164, 148, 236, 0.56)',
      mid: 'rgba(156, 138, 234, 0.22)',
      rayMid: 'rgba(255, 255, 255, __A__)',
      rayOuter: 'rgba(168, 152, 240, __A__)',
      zero: 'rgba(168, 152, 240, 0)'
    };
    const skyPalDarkYellow = {
      hot: 'rgba(255, 253, 236, 1)',
      core: 'rgba(255, 244, 194, 0.96)',
      inner: 'rgba(255, 214, 112, 0.56)',
      mid: 'rgba(255, 202, 92, 0.20)',
      rayMid: 'rgba(255, 234, 162, __A__)',
      rayOuter: 'rgba(255, 210, 108, __A__)',
      zero: 'rgba(255, 210, 108, 0)'
    };
    const skyPalDarkWhite = {
      hot: 'rgba(255, 255, 255, 1)',
      core: 'rgba(255, 255, 255, 0.98)',
      inner: 'rgba(216, 232, 255, 0.52)',
      mid: 'rgba(196, 218, 255, 0.18)',
      rayMid: 'rgba(240, 248, 255, __A__)',
      rayOuter: 'rgba(202, 224, 255, __A__)',
      zero: 'rgba(202, 224, 255, 0)'
    };

    SPRITE_CACHE.skyStarsLight.yellow = [0, 1, 2].map((t) => buildOpticalStarSprite(skyPalLightYellow, t, 64));
    SPRITE_CACHE.skyStarsLight.white  = [0, 1, 2].map((t) => buildOpticalStarSprite(skyPalLightWhite,  t, 64));
    SPRITE_CACHE.skyStarsDark.yellow  = [0, 1, 2].map((t) => buildOpticalStarSprite(skyPalDarkYellow,  t, 64));
    SPRITE_CACHE.skyStarsDark.white   = [0, 1, 2].map((t) => buildOpticalStarSprite(skyPalDarkWhite,   t, 64));

    SPRITE_CACHE.ready = true;
  }

  // ---------- Balanced Placement & Flow ----------

  function isOnCharacterFace(x, y) {
    const { isB, followsOriginalArt } = getWallpaperState();
    if (!followsOriginalArt) return false;
    const m = getCoverMetrics();
    const u = (x - m.ox) / m.drawW;
    const v = (y - m.oy) / m.drawH;
    if (isB) {
      return u > 0.67 && u < 0.90 && v > 0.24 && v < 0.64;
    }
    return u > 0.745 && u < 0.895 && v > 0.16 && v < 0.39;
  }

  function pickBalancedPoint(allowRightRatio = 0.26) {
    for (let tries = 0; tries < 8; tries++) {
      let x;
      if (Math.random() < (1 - allowRightRatio)) {
        x = (0.03 + Math.random() * 0.65) * w;
      } else {
        x = (0.66 + Math.random() * 0.32) * w;
      }
      const y = (0.05 + Math.random() * 0.90) * h;
      if (!isOnCharacterFace(x, y)) return { x, y };
    }
    return { x: (0.08 + Math.random() * 0.56) * w, y: (0.08 + Math.random() * 0.84) * h };
  }

  function pickPetalSpriteIdx() {
    const r = Math.random();
    if (r < 0.65) return 0; // 65% pearl-white
    if (r < 0.90) return 1; // 25% lavender-purple
    return 2;               // 10% sakura-violet
  }

  // 4-point star replica distribution: 50% Cold-Violet, 25% Ice-Blue, 25% Champagne Moon-White
  function pick4PointStyle() {
    const r = Math.random();
    if (r < 0.50) return 'violet';
    if (r < 0.75) return 'blue';
    return 'white';
  }

  // Meteor color strict probability: 55% Gold, 25% Violet, 20% Blue
  function pickMeteorColorIdx() {
    const r = Math.random();
    if (r < 0.55) return 1; // Gold (55%)
    if (r < 0.80) return 2; // Violet (25%)
    return 0;               // Blue (20%)
  }

  function isOnCharacterEyes(x, y) {
    const { isB, followsOriginalArt } = getWallpaperState();
    if (!followsOriginalArt) return false;
    const m = getCoverMetrics();
    const u = (x - m.ox) / m.drawW;
    const v = (y - m.oy) / m.drawH;
    if (isB) {
      return u > 0.72 && u < 0.90 && v > 0.28 && v < 0.56;
    }
    return u > 0.76 && u < 0.88 && v > 0.19 && v < 0.34;
  }

  function makeJewelStar(randomPhase) {
    const starburst = prefs.mode === 'starburst';
    const vivid = prefs.mode === 'vivid' || starburst;
    let pt;
    if (starburst) {
      // Starburst mode: strictly ZERO 4-point or 5-point stars on the character side (left sky only!)
      pt = { x: (0.04 + Math.random() * 0.56) * w, y: (0.05 + Math.random() * 0.90) * h };
      for (let tries = 0; tries < 10; tries++) {
        const cx = (0.03 + Math.random() * 0.59) * w;
        const cy = (0.05 + Math.random() * 0.90) * h;
        if (!isOnCharacterBody(cx, cy)) {
          pt = { x: cx, y: cy };
          break;
        }
      }
    } else {
      pt = pickBalancedPoint(vivid ? 0.30 : 0.26);
    }
    const onRight = pt.x > w * 0.66;
    // 5-point star share & cadence lowered by ~10% in BOTH Vivid (39%) and Soft (45%)
    const is5 = Math.random() < (vivid ? 0.39 : 0.45);
    const style4 = pick4PointStyle();
    const themeIdx = Math.floor(Math.random() * 3);

    // 75% graceful downward fall, 25% gentle upward drift
    const goDown = Math.random() < 0.75;
    const baseVy = (vivid ? 0.19 : 0.13) + Math.random() * (vivid ? 0.17 : 0.11);
    const vy = goDown ? baseVy : -baseVy * 0.85;
    const vx = (goDown ? -0.08 : 0.04) + (Math.random() - 0.5) * (vivid ? 0.14 : 0.09);

    const periodBase = (vivid ? 6000 : 7200) + Math.random() * 3400;
    const period = is5 ? periodBase * 1.10 : periodBase;

    return {
      x: pt.x,
      y: randomPhase ? pt.y : (goDown ? (0.04 + Math.random() * 0.52) * h : (0.38 + Math.random() * 0.58) * h),
      is5,
      style4,
      themeIdx,
      size: (onRight ? 17 : 20) + Math.random() * (vivid ? 13 : 10),
      vx,
      vy,
      rot: (Math.random() - 0.5) * 0.34,
      rotSpd: (Math.random() - 0.5) * (vivid ? 0.0042 : 0.0028),
      period,
      bornAt: performance.now() - (randomPhase ? Math.random() * period : 0),
      maxAlpha: onRight ? (vivid ? 0.76 : 0.60) : (vivid ? 0.94 : 0.84)
    };
  }

  function makeNeedleGlint(randomPhase) {
    const vivid = prefs.mode === 'vivid';
    let pt = pickBalancedPoint(vivid ? 0.28 : 0.24);
    for (let tries = 0; tries < 28; tries++) {
      const cand = pickBalancedPoint(vivid ? 0.28 : 0.24);
      if (isNearStaticFocalStar(cand.x, cand.y, 52)) continue;
      let hitFixed = false;
      for (let j = 0; j < fixedStars.length; j++) {
        const fs = fixedStars[j];
        if (fs.tier >= 1) {
          const dx = cand.x - fs.x;
          const dy = cand.y - fs.y;
          if (dx * dx + dy * dy < 38 * 38) {
            hitFixed = true;
            break;
          }
        }
      }
      if (!hitFixed) {
        pt = cand;
        break;
      }
    }
    return {
      x: pt.x,
      y: pt.y,
      colorIdx: Math.floor(Math.random() * 4),
      size: (vivid ? 19 : 16) + Math.random() * (vivid ? 14 : 11),
      period: (vivid ? 2600 : 3400) + Math.random() * 2400,
      bornAt: performance.now() - (randomPhase ? Math.random() * 3600 : 0),
      maxAlpha: (vivid ? 0.92 : 0.78) + Math.random() * 0.05,
      rot: (Math.random() - 0.5) * 0.14
    };
  }

  function makeLilyPetal(randomY, forcedZone = null) {
    const starburst = prefs.mode === 'starburst';
    const vivid = prefs.mode === 'vivid' || starburst;
    if (starburst) {
      // Starburst strict zone partitioning: Character side = exact 60% of Left side (e.g., 6 char : 10 left)
      const zone = forcedZone || (Math.random() < 0.375 ? 'char' : 'left');
      const isChar = zone === 'char';
      const x = isChar
        ? (randomY ? (0.65 + Math.random() * 0.34) * w : (0.70 + Math.random() * 0.34) * w)
        : (randomY ? (0.04 + Math.random() * 0.58) * w : (0.14 + Math.random() * 0.52) * w);
      return {
        x,
        y: randomY ? Math.random() * h : -22 - Math.random() * 52,
        vx: -((isChar ? 0.22 : 0.34) + Math.random() * (isChar ? 0.16 : 0.22)),
        vy: (isChar ? 0.28 : 0.30) + Math.random() * 0.20,
        size: (isChar ? 17 : 18) + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 0.015,
        flipPhase: Math.random() * Math.PI * 2,
        flipFreq: 0.0014 + Math.random() * 0.0012,
        spriteIdx: pickPetalSpriteIdx(),
        alpha: isChar ? 0.64 : 0.78,
        zone,
        allowCharEdge: isChar
      };
    }
    return {
      x: randomY ? (0.12 + Math.random() * 0.86) * w : (0.48 + Math.random() * 0.52) * w,
      y: randomY ? Math.random() * h : -24 - Math.random() * 44,
      vx: -((vivid ? 0.32 : 0.23) + Math.random() * 0.22),
      vy: (vivid ? 0.28 : 0.21) + Math.random() * 0.20,
      size: (vivid ? 18 : 16) + Math.random() * 9,
      rot: Math.random() * Math.PI * 2,
      rotSpd: (Math.random() - 0.5) * 0.014,
      flipPhase: Math.random() * Math.PI * 2,
      flipFreq: 0.0014 + Math.random() * 0.0012,
      spriteIdx: pickPetalSpriteIdx(),
      alpha: vivid ? 0.76 : 0.60,
      zone: null,
      allowCharEdge: false
    };
  }

  function scheduleNextShower(now, isFirst = false) {
    showerActive = false;
    const minMs = 60000;
    const maxMs = isFirst ? 110000 : 180000; // Strictly 1–3 minutes
    nextShowerAt = now + minMs + Math.random() * (maxMs - minMs);
  }

  function startMeteorShower(now) {
    showerActive = true;
    showerStartAt = now;
    const durMs = 12000 + Math.random() * 13000; // Strictly 12–25 seconds
    showerEndAt = now + durMs;
    nextShowerMeteorAt = now + 180;
  }

  function isOnCharacterBody(x, y) {
    const { isB, followsOriginalArt } = getWallpaperState();
    if (!followsOriginalArt) return false;
    const m = getCoverMetrics();
    const u = (x - m.ox) / m.drawW;
    const v = (y - m.oy) / m.drawH;
    if (isB) {
      return u > 0.60 && v > 0.08;
    }
    return u > 0.64 && v > 0.08;
  }

  // Normalized (u, v) coordinates of the 22 static hero stars baked into v0.3.3 built-in A wallpapers
  // Used for cross-layer collision avoidance when displaying original built-in A art!
  const STATIC_FOCAL_STARS_UV = [
    [0.269, 0.807], [0.269, 0.173], [0.293, 0.467],
    [0.080, 0.360], [0.140, 0.190], [0.170, 0.570], [0.110, 0.780], [0.230, 0.730],
    [0.360, 0.170], [0.410, 0.360], [0.470, 0.540], [0.420, 0.730],
    [0.520, 0.240], [0.550, 0.440], [0.510, 0.800], [0.580, 0.630], [0.310, 0.480],
    [0.554, 0.124], [0.242, 0.113], [0.352, 0.274], [0.246, 0.574], [0.525, 0.619]
  ];

  function isNearStaticFocalStar(x, y, guardPx = 44) {
    const { isB, followsOriginalArt } = getWallpaperState();
    if (!followsOriginalArt || isB) return false;
    const cm = getCoverMetrics();
    const gSq = guardPx * guardPx;
    for (let j = 0; j < STATIC_FOCAL_STARS_UV.length; j++) {
      const sx = cm.ox + STATIC_FOCAL_STARS_UV[j][0] * cm.drawW;
      const sy = cm.oy + STATIC_FOCAL_STARS_UV[j][1] * cm.drawH;
      const dx = x - sx;
      const dy = y - sy;
      if (dx * dx + dy * dy < gSq) return true;
    }
    return false;
  }

  // Generate optical fixed-position twinkling starfield:
  // - Exact 61% upper half / 39% lower half asymmetric vertical distribution
  // - Strictly 50% warm yellow & 50% crisp white (balanced in both halves)
  // - Refined magnitude ratio: 72% pinpoint distant stars, 20% mid stars, 8% bright primary stars
  // - Soft mode noticeably calmer, gentler & dimmer; Vivid mode richer & livelier
  function initFixedStarfield() {
    const starburst = prefs.mode === 'starburst';
    const showcase = starburst && recordWhiteout;
    const vivid = prefs.mode === 'vivid' || starburst;
    // Showcase overdrive: +40% then +18% fixed optical stars (108 -> 151 -> 178)
    const count = showcase ? 178 : (starburst ? 108 : (vivid ? 82 : 46));
    const upperCount = Math.round(count * 0.61); // Exact 61% upper half, 39% lower half!
    const minDistSq = (showcase ? 14 : (starburst ? 18 : (vivid ? 20 : 26))) ** 2;
    const { isB, followsOriginalArt } = getWallpaperState();
    const useStaticGuard = followsOriginalArt && !isB;
    const staticGuardSq = 44 * 44;
    const cm = getCoverMetrics();
    const staticPts = useStaticGuard
      ? STATIC_FOCAL_STARS_UV.map(([u, v]) => ({ x: cm.ox + u * cm.drawW, y: cm.oy + v * cm.drawH }))
      : [];
    fixedStars = [];

    for (let i = 0; i < count; i++) {
      const isUpper = i < upperCount;
      let sx = 0;
      let sy = 0;
      let placed = false;

      for (let tries = 0; tries < 44; tries++) {
        const x = (0.02 + Math.random() * 0.66) * w;
        const y = isUpper
          ? (0.025 + Math.random() * 0.47) * h
          : (0.505 + Math.random() * 0.46) * h;

        if (isOnCharacterBody(x, y)) continue;

        let tooClose = false;
        for (let k = 0; k < staticPts.length; k++) {
          const dx = staticPts[k].x - x;
          const dy = staticPts[k].y - y;
          if (dx * dx + dy * dy < staticGuardSq) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        for (let j = 0; j < fixedStars.length; j++) {
          const dx = fixedStars[j].x - x;
          const dy = fixedStars[j].y - y;
          if (dx * dx + dy * dy < minDistSq) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          sx = x;
          sy = y;
          placed = true;
          break;
        }
      }
      if (!placed) continue;

      // Strictly 50% warm starlight yellow, 50% crisp moon-white
      const isYellow = (i % 2 === 0);
      // Reduced mid/large share: 72% tiny distant optical pinpoints, 20% medium, 8% primary bright stars
      const magRoll = Math.random();
      const mag = magRoll < 0.72 ? 0 : (magRoll < 0.92 ? 1 : 2);

      // Clean optical sprite draw sizes (Soft mode delicately smaller & subtler)
      const baseSize = mag === 0
        ? (vivid ? (9.5 + Math.random() * 4.5) : (7.8 + Math.random() * 3.6))
        : (mag === 1
            ? (vivid ? (17.5 + Math.random() * 6.5) : (13.5 + Math.random() * 5.0))
            : (vivid ? (28.0 + Math.random() * 9.0) : (21.0 + Math.random() * 7.0)));

      const freq = vivid
        ? (0.00185 + Math.random() * 0.00220)  // ~1.55–3.4s lively twinkling
        : (0.00072 + Math.random() * 0.00070); // ~4.4–8.7s serene gentle breathing

      // Soft mode strongly toned down so it stays airy and gentle; Vivid stays luminous & clear
      const minAlpha = vivid
        ? (mag === 2 ? 0.20 : 0.11)
        : (mag === 2 ? 0.09 : 0.045);
      const maxAlpha = vivid
        ? (mag === 2 ? 0.96 : (mag === 1 ? 0.88 : 0.82))
        : (mag === 2 ? 0.56 : (mag === 1 ? 0.48 : 0.44));

      fixedStars.push({
        x: sx,
        y: sy,
        isYellow,
        mag,
        size: baseSize,
        freq,
        phase: Math.random() * Math.PI * 2,
        phase2: Math.random() * Math.PI * 2,
        minAlpha,
        maxAlpha
      });
    }
  }

  function drawFixedStarfield(now, isDark, showerIntensity = 0) {
    if (!fixedStars.length) return;
    const bank = isDark ? SPRITE_CACHE.skyStarsDark : SPRITE_CACHE.skyStarsLight;
    const boost = showerIntensity * 0.12;

    for (let i = 0; i < fixedStars.length; i++) {
      const st = fixedStars[i];
      // Organic two-harmonic stellar scintillation
      const wave = 0.5 + 0.5 * Math.sin(
        now * st.freq + st.phase + 0.36 * Math.sin(now * st.freq * 0.53 + st.phase2)
      );
      const sharp = Math.pow(wave, 1.9);
      const alpha = Math.min(1, st.minAlpha + (st.maxAlpha - st.minAlpha) * sharp + boost * sharp);
      if (alpha < 0.015) continue;

      const drawSz = st.size * (0.72 + 0.32 * sharp);
      const sprite = (st.isYellow ? bank.yellow : bank.white)[st.mag];

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, st.x - drawSz / 2, st.y - drawSz / 2, drawSz, drawSz);
      ctx.restore();
    }
  }

  function syncAmbientEntities() {
    if (w <= 0 || h <= 0) return;
    ensureSprites();
    const starburst = prefs.mode === 'starburst';
    const showcase = starburst && recordWhiteout;
    const vivid = prefs.mode === 'vivid' || starburst;

    // 0. Fixed-Position Authentic Twinkling Starfield (Showcase +40%: 151 stars)
    initFixedStarfield();

    // 1. Micro-stardust (Showcase +40% then +18%: 53 floating dust stars)
    const dustCount = showcase ? 53 : (starburst ? 32 : (vivid ? 24 : 15));
    microDust = [];
    for (let i = 0; i < dustCount; i++) {
      const pt = pickBalancedPoint(0.28);
      const goDown = Math.random() < 0.75;
      const spdY = (vivid ? 0.16 : 0.11) + Math.random() * (vivid ? 0.22 : 0.14);
      microDust.push({
        x: pt.x,
        y: pt.y,
        r: 0.85 + Math.random() * (vivid ? 1.1 : 0.9),
        vx: (goDown ? -0.07 : 0.03) + (Math.random() - 0.5) * (vivid ? 0.14 : 0.09),
        vy: goDown ? spdY : -spdY * 0.85,
        goDown,
        phase: Math.random() * Math.PI * 2,
        freq: 0.0015 + Math.random() * 0.0022,
        baseAlpha: (vivid ? 0.68 : 0.52) + Math.random() * 0.20,
        colorIdx: Math.floor(Math.random() * 4)
      });
    }

    // 2. Prismatic Crystal Stars (Showcase +40% then +18%: 18 floating prism stars, strictly left sky!)
    const jewelCount = showcase ? 18 : (starburst ? 11 : (vivid ? 8 : 5));
    jewelStars = [];
    for (let i = 0; i < jewelCount; i++) {
      jewelStars.push(makeJewelStar(true));
    }

    // 3. Legacy white-core 4-point needle glints REMOVED so every 4-point star is strictly our 3 semi-chromatic artist replicas!
    needleGlints = [];

    // 4. Translucent Lily Petals (Starburst: 10 left + 6 char; Showcase +40% then +18%: 17 left + 10 char = ~59% char ratio!)
    lilyPetals = [];
    if (starburst) {
      const leftPetals = showcase ? 17 : 10;
      const charPetals = showcase ? 10 : 6;
      for (let i = 0; i < leftPetals; i++) lilyPetals.push(makeLilyPetal(true, 'left'));
      for (let i = 0; i < charPetals; i++) lilyPetals.push(makeLilyPetal(true, 'char'));
    } else {
      const petalCount = vivid ? 7 : 4;
      for (let i = 0; i < petalCount; i++) {
        lilyPetals.push(makeLilyPetal(true));
      }
    }
  }

  function initEntities() {
    ensureSprites();
    const starburst = prefs.mode === 'starburst';
    const vivid = prefs.mode === 'vivid' || starburst;
    const { profile } = getWallpaperState();
    const now = performance.now();

    syncAmbientEntities();

    // 5. Orbital Prism Stars
    const beadCount = profile.orbits.length ? (vivid ? 2 : 1) : 0;
    orbitBeads = [];
    for (let i = 0; i < beadCount; i++) {
      const orbIdx = i % profile.orbits.length;
      const orb = profile.orbits[orbIdx];
      orbitBeads.push({
        orbIdx,
        deg: orb.minDeg + ((i * 46 + 22) % (orb.maxDeg - orb.minDeg)),
        speed: (vivid ? 0.12 : 0.085) * (i % 2 === 1 ? -1 : 1),
        style4: i === 0 ? 'violet' : 'blue',
        size: vivid ? 20 : 18,
        cooldownUntil: 0
      });
    }

    // 6. Shooting Stars + Gemini Twins + Vivid Meteor Shower + Starburst Grand Comet
    shootingStars = [];
    cometEmbers = [];
    burstShockwaves = [];
    burstShards = [];
    grandComets = [];
    impactGlows = [];
    whiteoutFlash = null;
    nextMeteorAt = now + (vivid ? 2000 : 3000);
    nextShowerMeteorAt = now + 240;
    nextCometAt = starburst ? now + 1800 : 0; // First Grand Comet launches within 1.8s of entering Starburst!
    scheduleNextShower(now, true);
  }

  function pushSingleMeteor(now, opts) {
    const ux = Math.cos(opts.angle);
    const uy = Math.sin(opts.angle);
    const vx = ux * opts.speed;
    const vy = uy * opts.speed;
    const speedPxPerMs = opts.speed / 16.67;
    shootingStars.push({
      x: opts.x,
      y: opts.y,
      startX: opts.x,
      startY: opts.y,
      ux,
      uy,
      nx: -uy, // Unit perpendicular normal vector for helical orbiting
      ny: ux,
      vx,
      vy,
      speedPxPerMs,
      len: opts.len,
      colorIdx: opts.colorIdx, // 1=Gold, 2=Violet, 0=Blue
      fromShower: !!opts.fromShower,
      thickness: opts.thickness,
      bornAt: now,
      lifeMs: opts.lifeMs,
      // Optional 3D Helical Intertwining Orbit (enabled on ALL Gemini Twin & Trio meteors!)
      orbitRadius: opts.orbitRadius || 0,
      orbitOmega: opts.orbitOmega || 0,
      orbitPhase: opts.orbitPhase || 0,
      orbitDir: opts.orbitDir || 1
    });
  }

  // Exact analytical 3D helical position at time offset `tMs` since birth (silk-smooth at any FPS!)
  function evalMeteorPos(m, tMs) {
    const bx = m.startX + m.ux * m.speedPxPerMs * tMs;
    const by = m.startY + m.uy * m.speedPxPerMs * tMs;
    if (!m.orbitRadius) {
      return { x: bx, y: by, depth: 0 };
    }
    const prog = Math.min(1, Math.max(0, tMs / m.lifeMs));
    // Graceful helical envelope: gently blooms into wide intertwining helix, then tapers cleanly
    const envR = 0.42 + 0.58 * Math.sin(prog * Math.PI);
    const r = m.orbitRadius * envR;
    const theta = m.orbitPhase + tMs * m.orbitOmega * m.orbitDir;
    const lateral = Math.sin(theta) * r;
    const depth = Math.cos(theta); // -1 = behind axis, +1 = in front of axis (true 3D orbit illusion)
    const axial = depth * r * 0.28;
    return {
      x: bx + m.nx * lateral + m.ux * axial,
      y: by + m.ny * lateral + m.uy * axial,
      depth
    };
  }

  // Pick a guaranteed different meteor color preserving the 55/25/20 relative weights
  function pickDifferentMeteorColor(excludeIdx) {
    const weights = [
      { idx: 1, w: 55 }, // Gold
      { idx: 2, w: 25 }, // Violet
      { idx: 0, w: 20 }  // Blue
    ].filter((item) => item.idx !== excludeIdx);
    const total = weights.reduce((sum, item) => sum + item.w, 0);
    let r = Math.random() * total;
    for (const item of weights) {
      r -= item.w;
      if (r <= 0) return item.idx;
    }
    return weights[weights.length - 1].idx;
  }

  function spawnShootingStar(now, fromShower = false, allowTwin = true) {
    const starburst = prefs.mode === 'starburst';
    const vivid = prefs.mode === 'vivid' || starburst;
    const startX = fromShower
      ? (0.12 + Math.random() * 0.78) * w
      : (0.16 + Math.random() * 0.56) * w;
    const startY = fromShower
      ? (0.02 + Math.random() * 0.40) * h
      : (0.04 + Math.random() * 0.28) * h;
    const speed = (fromShower ? 12.2 : (vivid ? 10.6 : 8.8)) + Math.random() * (fromShower ? 6.2 : 4.0);
    const angle = fromShower
      ? Math.PI * (0.745 + (Math.random() - 0.5) * 0.036)
      : Math.PI * (0.72 + Math.random() * 0.09);
    const len = (fromShower ? 136 : (vivid ? 124 : 98)) + Math.random() * (fromShower ? 92 : 50);
    const lifeMs = (fromShower ? 690 : 780) + Math.random() * 300;
    const thickness = fromShower ? (0.85 + Math.random() * 0.52) : 1.0;
    const mainColor = pickMeteorColorIdx();

    // Decide formation size upfront:
    // - Showcase mode: exact 50.0% Single / 39.0% Twin / 11.0% Trio (twinChance=0.50, trioCond=0.22)
    // - Regular Starburst: 60.0% Single / 31.2% Twin / 8.8% Trio; Soft & Vivid untouched!
    const showcase = starburst && recordWhiteout;
    const twinChance = showcase ? 0.50 : (starburst ? 0.40 : (fromShower ? 0.35 : (vivid ? 0.32 : 0.18)));
    const trioChance = starburst ? 0.22 : (vivid ? (fromShower ? 0.10 : 0.08) : 0);
    const isTwin = allowTwin && Math.random() < twinChance;
    const isTrio = isTwin && trioChance > 0 && Math.random() < trioChance;

    if (!isTwin) {
      pushSingleMeteor(now, {
        x: startX,
        y: startY,
        angle,
        speed,
        len,
        colorIdx: mainColor,
        fromShower,
        thickness,
        lifeMs
      });
      return;
    }

    const twinColor = Math.random() < 0.86 ? pickDifferentMeteorColor(mainColor) : mainColor;
    const colors = [mainColor, twinColor];
    if (isTrio) {
      let trioColor;
      if (twinColor !== mainColor) {
        if (Math.random() < 0.85) {
          trioColor = [0, 1, 2].find((c) => c !== mainColor && c !== twinColor) ?? pickDifferentMeteorColor(mainColor);
        } else {
          trioColor = Math.random() < 0.5 ? mainColor : twinColor;
        }
      } else {
        trioColor = pickDifferentMeteorColor(mainColor);
      }
      colors.push(trioColor);
    }

    // 70% probability of 3D Helical Intertwining Orbit; 30% classic crisp parallel formation!
    const useHelix = Math.random() < 0.70;
    const count = colors.length;

    if (useHelix) {
      const helixSpeed = speed * 0.88;
      const helixLife = Math.max(980, lifeMs * 1.24);
      const helixLen = len * (isTrio ? 1.18 : 1.12);
      const orbitRadius = (isTrio ? 18 : 16) + Math.random() * 8;
      // Wide, sweeping graceful helical pitch (~1.1–1.6 unhurried orbits across the whole flight, zero tight corkscrew!)
      const orbitOmega = 0.0062 + Math.random() * 0.0030;
      const orbitDir = Math.random() < 0.5 ? 1 : -1;
      const basePhase = Math.random() * Math.PI * 2;

      for (let k = 0; k < count; k++) {
        const phase = basePhase + (k * Math.PI * 2) / count;
        pushSingleMeteor(now, {
          x: startX,
          y: startY,
          angle,
          speed: helixSpeed,
          len: helixLen * (k === 0 ? 1.0 : (k === 1 ? 0.94 : 0.88)),
          colorIdx: colors[k],
          fromShower,
          thickness: thickness * (k === 0 ? 1.04 : (k === 1 ? 0.94 : 0.86)),
          lifeMs: helixLife,
          orbitRadius,
          orbitOmega,
          orbitPhase: phase,
          orbitDir
        });
      }
    } else {
      // Classic parallel Twin / Trio formation (30%)
      const perpAngle = angle + Math.PI / 2;
      const sideSign = Math.random() < 0.5 ? 1 : -1;
      pushSingleMeteor(now, {
        x: startX,
        y: startY,
        angle,
        speed,
        len,
        colorIdx: colors[0],
        fromShower,
        thickness,
        lifeMs
      });
      const gap2 = (18 + Math.random() * 15) * sideSign;
      const delay2 = 65 + Math.random() * 60;
      setTimeout(() => {
        if (destroyed || !shouldAnimate()) return;
        pushSingleMeteor(performance.now(), {
          x: startX + Math.cos(perpAngle) * gap2,
          y: startY + Math.sin(perpAngle) * gap2,
          angle: angle + (Math.random() - 0.5) * 0.015,
          speed: speed * (0.94 + Math.random() * 0.08),
          len: len * (0.76 + Math.random() * 0.14),
          colorIdx: colors[1],
          fromShower,
          thickness: thickness * 0.82,
          lifeMs: lifeMs * 0.94
        });
      }, delay2);
      if (isTrio) {
        const gap3 = (20 + Math.random() * 16) * (-sideSign);
        setTimeout(() => {
          if (destroyed || !shouldAnimate()) return;
          pushSingleMeteor(performance.now(), {
            x: startX + Math.cos(perpAngle) * gap3,
            y: startY + Math.sin(perpAngle) * gap3,
            angle: angle + (Math.random() - 0.5) * 0.016,
            speed: speed * (0.90 + Math.random() * 0.10),
            len: len * (0.66 + Math.random() * 0.14),
            colorIdx: colors[2],
            fromShower,
            thickness: thickness * 0.74,
            lifeMs: lifeMs * 0.90
          });
        }, delay2 + 70 + Math.random() * 70);
      }
    }
  }

  // Rare Starburst Spectacle: 7-Star Sweeping V-Echelon Cascade (Gold leader + interleaved tri-color flanks)
  function spawnSevenStarCascade(now) {
    lastSevenStarAt = now;
    const leadX = (0.44 + Math.random() * 0.24) * w;
    const leadY = (0.04 + Math.random() * 0.14) * h;
    const angle = Math.PI * (0.74 + (Math.random() - 0.5) * 0.024);
    const perp = angle + Math.PI / 2;
    const baseSpeed = 13.8 + Math.random() * 2.4;
    const baseLen = 195 + Math.random() * 45;
    // Center lead (Gold) + 3 symmetric flank pairs (Violet, Blue, Gold)
    const formation = [
      { rank: 0, side: 0,  colorIdx: 1, delay: 0,   scale: 1.24 },
      { rank: 1, side: -1, colorIdx: 2, delay: 52,  scale: 1.02 },
      { rank: 1, side: 1,  colorIdx: 0, delay: 62,  scale: 1.02 },
      { rank: 2, side: -1, colorIdx: 0, delay: 108, scale: 0.90 },
      { rank: 2, side: 1,  colorIdx: 1, delay: 118, scale: 0.90 },
      { rank: 3, side: -1, colorIdx: 1, delay: 165, scale: 0.80 },
      { rank: 3, side: 1,  colorIdx: 2, delay: 175, scale: 0.80 }
    ];
    for (const slot of formation) {
      const offset = slot.rank * 27 * slot.side;
      const sx = leadX + Math.cos(perp) * offset;
      const sy = leadY + Math.sin(perp) * offset;
      const fire = () => {
        if (destroyed || !shouldAnimate() || prefs.mode !== 'starburst') return;
        pushSingleMeteor(performance.now(), {
          x: sx,
          y: sy,
          angle: angle + (Math.random() - 0.5) * 0.012,
          speed: baseSpeed * (1 - slot.rank * 0.03),
          len: baseLen * slot.scale,
          colorIdx: slot.colorIdx,
          fromShower: true,
          thickness: 1.12 * slot.scale,
          lifeMs: 840 + Math.random() * 140
        });
      };
      if (slot.delay === 0) fire();
      else setTimeout(fire, slot.delay);
    }
  }

  // Grand Comet Showcase (Supports concurrent multi-comet launches: clicking again spawns another trailing comet!)
  function spawnGrandComet(now) {
    if (w <= 0 || h <= 0) return;
    // Soft cap at 6 concurrent giant comets so rapid clicks look epic without choking GPU
    if (grandComets.length >= 6) grandComets.shift();
    // Start high upper-right-center sky, arc gracefully down to lower-left open sky!
    // In Showcase mode, lock impact into the clean corridor BETWEEN left sidebar right edge & chat composer left edge!
    let x1;
    let y1;
    let x0;
    if (recordWhiteout) {
      let sbRight = 0.125 * w;
      try {
        for (const sb of document.querySelectorAll('[data-agy-star-sidebar], .bg-sidebar, aside')) {
          if (sb.closest('[data-agy-star-ui]')) continue;
          const r = sb.getBoundingClientRect();
          if (r.left <= 24 && r.width >= 140 && r.width <= 420 && r.height > h * 0.50) {
            sbRight = Math.max(sbRight, r.right + 10);
          }
        }
      } catch (_) {}
      let compLeft = Math.max(sbRight + 110, 0.255 * w);
      try {
        const comp = document.querySelector('.surface-composer');
        if (comp) {
          const cr = comp.getBoundingClientRect();
          if (cr.width > 200 && cr.left > sbRight + 30) {
            compLeft = cr.left - 14;
          }
        }
      } catch (_) {}
      const span = compLeft - sbRight;
      if (span >= 56) {
        // Gently shifted further left inside the corridor (18%–46%) to give generous breathing room from composer!
        x1 = sbRight + span * (0.18 + Math.random() * 0.28);
      } else {
        x1 = (0.15 + Math.random() * 0.04) * w;
      }
      y1 = (0.76 + Math.random() * 0.06) * h;
      x0 = Math.min(0.66 * w, x1 + (0.40 + Math.random() * 0.07) * w);
    } else {
      x0 = (0.62 + Math.random() * 0.11) * w;
      x1 = (0.19 + Math.random() * 0.13) * w;
      y1 = (0.80 + Math.random() * 0.07) * h;
    }
    const y0 = -0.04 * h;
    // Slight celestial curvature bowing gently upward-left
    const cx = (x0 + x1) * 0.5 - (0.045 + Math.random() * 0.025) * w;
    const cy = (y0 + y1) * 0.5 - (0.070 + Math.random() * 0.030) * h;

    grandComets.push({
      x0, y0, cx, cy, x1, y1,
      bornAt: now,
      // Showcase mode (recordWhiteout) uses ultra-punchy ~1.40s dive (-0.05s faster!); regular Starburst uses ~1.94s
      durMs: recordWhiteout ? (1350 + Math.random() * 100) : (1870 + Math.random() * 135),
      trail: [],
      x: x0,
      y: y0,
      vx: -1,
      vy: 1
    });
    nextCometAt = now + 13500 + Math.random() * 4500;
  }

  function triggerCometImpact(ix, iy, now) {
    const refSpan = Math.max(w, h);
    const minSpan = Math.min(w, h);

    // 1. Triple-Layer Epic Starlight Shockwave Rings (Incandescent White Core + High-Energy Violet + Majestic Gold)
    burstShockwaves.push(
      { x: ix, y: iy, bornAt: now,       durMs: 820,  maxR: refSpan * 0.30, color: 'white',  lineW: 7.2 },
      { x: ix, y: iy, bornAt: now + 50,  durMs: 1220, maxR: refSpan * 0.52, color: 'violet', lineW: 5.6 },
      { x: ix, y: iy, bornAt: now + 125, durMs: 1480, maxR: refSpan * 0.68, color: 'gold',   lineW: 3.6 }
    );
    if (burstShockwaves.length > 18) burstShockwaves.splice(0, burstShockwaves.length - 18);

    // 2. Supernova Central Impact Core + 12 Radial Starburst Rays + Subtle Canvas-Only Impact Tremor
    const rays = [];
    for (let r = 0; r < 12; r++) {
      const baseAngle = (r / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
      const isMajor = (r % 3 === 0);
      rays.push({
        angle: baseAngle,
        len: (isMajor ? (0.34 + Math.random() * 0.14) : (0.17 + Math.random() * 0.12)) * minSpan,
        width: isMajor ? (10 + Math.random() * 6) : (4.5 + Math.random() * 3.5),
        isGold: r % 2 === 1
      });
    }
    impactGlows.push({
      x: ix,
      y: iy,
      bornAt: now,
      durMs: 1380,
      maxR: minSpan * 0.58,
      rays
    });
    if (impactGlows.length > 6) impactGlows.shift();

    // 3. Showcase Flash Transition:
    //    - 'full': 100% pure-white full-screen hold (420ms) for Scene A transition cut
    //    - 'soft': gentle short ethereal bloom (~56% peak) for Scene B meteor-shower climax without hiding the star burst!
    if (showcaseMode === 'full') {
      whiteoutFlash = {
        x: ix,
        y: iy,
        bornAt: now,
        riseMs: 150,
        holdMs: 420,
        fadeMs: 760,
        kind: 'full'
      };
    } else if (showcaseMode === 'soft') {
      whiteoutFlash = {
        x: ix,
        y: iy,
        bornAt: now,
        riseMs: 110,
        holdMs: 65,
        fadeMs: 430,
        kind: 'soft'
      };
    }

    // 4. Epic Antigravity Starburst Scatter: 114 shards normal, +20% (137 shards) in Showcase mode!
    const shardCount = recordWhiteout ? 137 : 114;
    const streakQuota = recordWhiteout ? 43 : 36;
    for (let i = 0; i < shardCount; i++) {
      const isStreak = i < streakQuota;
      const sectorRoll = Math.random();
      const goDownFan = sectorRoll < 0.25;                     // 25% downward & bottom-left spherical burst
      const goLowRightGap = !goDownFan && sectorRoll < 0.33;   // Delicate 8% (~9 stars) sealing the low-right horizontal gap (-11 deg to +18 deg)!
      const goRightFan = !goDownFan && !goLowRightGap && sectorRoll < 0.67; // 34% upper-right -> right (50% boost)
      // Remaining 33% -> upward / upper-left (+5% upward boost)

      let fanAngle;
      if (goDownFan) {
        // Covers lower-right (+18 deg) -> straight down (+90 deg) -> lower-left (+174 deg)
        fanAngle = Math.PI * (0.10 + Math.random() * 0.87);
      } else if (goLowRightGap) {
        // Subtle horizontal-rightward fill with minimal vertical component (-11 deg to +18 deg)
        fanAngle = Math.PI * (-0.06 + Math.random() * 0.16);
      } else if (goRightFan) {
        fanAngle = -Math.PI * 0.44 + Math.random() * Math.PI * 0.40;
      } else {
        fanAngle = -Math.PI * 0.90 + Math.random() * Math.PI * 0.48;
      }

      const baseSpd = isStreak
        ? (8.5 + Math.random() * 14.5)
        : (3.9 + Math.random() * 11.3);
      const vxBoost = goLowRightGap ? 0.96 : (goRightFan ? 1.17 : (goDownFan ? 0.82 : 1.0));
      const vyBoost = goLowRightGap ? 0.68 : (goDownFan ? 0.72 : (goRightFan ? 0.99 : 1.05));

      let kind; // 'streak' | 'prism4' | 'prism5' | 'spark'
      if (isStreak) {
        kind = 'streak';
      } else {
        const kRoll = Math.random();
        if (kRoll < 0.45) kind = 'prism4';
        else if (kRoll < 0.66) kind = 'prism5';
        else kind = 'spark';
      }

      const baseDrag = isStreak ? (0.935 + Math.random() * 0.022) : (0.946 + Math.random() * 0.022);
      burstShards.push({
        x: ix + (Math.random() - 0.5) * 20,
        y: iy + (Math.random() - 0.5) * 16,
        vx: Math.cos(fanAngle) * baseSpd * vxBoost,
        vy: Math.sin(fanAngle) * baseSpd * vyBoost,
        dragX: Math.min(0.973, baseDrag + (goRightFan ? 0.0075 : (goLowRightGap ? 0.004 : 0.0015))),
        dragY: goDownFan ? Math.max(0.92, baseDrag - 0.012) : baseDrag,
        // +15% faster antigravity & lateral drift velocity!
        antiGravity: (goLowRightGap
          ? (isStreak ? 0.014 : 0.032)
          : (isStreak ? (0.021 + Math.random() * 0.024) : (0.049 + Math.random() * 0.053))) * 1.15,
        driftX: (goRightFan ? (0.011 + Math.random() * 0.018) : (goLowRightGap ? (0.008 + Math.random() * 0.012) : ((Math.random() - 0.50) * 0.024))) * 1.15,
        kind,
        style4: pick4PointStyle(),
        themeIdx: Math.floor(Math.random() * 3),
        colorIdx: pickMeteorColorIdx(),
        size: isStreak
          ? (19 + Math.random() * 29)
          : (kind === 'spark' ? (9 + Math.random() * 15) : (22 + Math.random() * 23)), // +10% initial presence!
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 0.055,
        bornAt: now,
        lifeMs: isStreak ? (1200 + Math.random() * 780) : (2950 + Math.random() * 1650)
      });
    }
    if (burstShards.length > 520) burstShards.splice(0, burstShards.length - 520);
  }

  function renderStarburstEffects(now, dt, isDark) {
    // Subtle Canvas-only micro-tremor during the first 220ms of any active impact (pure visual punch, zero UI jitter!)
    let shakeX = 0;
    let shakeY = 0;
    for (let k = 0; k < impactGlows.length; k++) {
      const shAge = now - impactGlows[k].bornAt;
      if (shAge >= 0 && shAge < 220) {
        const mag = 5.2 * Math.pow(1 - shAge / 220, 1.8);
        shakeX += (Math.random() - 0.5) * 2 * mag;
        shakeY += (Math.random() - 0.5) * 2 * mag;
      }
    }
    shakeX = Math.max(-7, Math.min(7, shakeX));
    shakeY = Math.max(-7, Math.min(7, shakeY));
    ctx.save();
    if (shakeX !== 0 || shakeY !== 0) ctx.translate(shakeX, shakeY);

    // A. Update & draw Comet Embers (dense sparkling golden-violet-blue stardust wake)
    for (let i = cometEmbers.length - 1; i >= 0; i--) {
      const em = cometEmbers[i];
      const age = Math.max(0, now - em.bornAt);
      if (age >= em.lifeMs) {
        cometEmbers.splice(i, 1);
        continue;
      }
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      em.vx *= Math.pow(0.97, dt);
      em.vy = em.vy * Math.pow(0.97, dt) - 0.018 * dt;
      const prog = Math.min(1, age / em.lifeMs);
      const alpha = (1 - prog) * em.maxAlpha * (0.60 + 0.40 * Math.sin(now * 0.018 + em.phase));
      ctx.fillStyle = em.tone === 0
        ? (isDark ? `rgba(255, 228, 156, ${alpha.toFixed(3)})` : `rgba(232, 178, 72, ${alpha.toFixed(3)})`)
        : (em.tone === 1
            ? (isDark ? `rgba(182, 228, 255, ${alpha.toFixed(3)})` : `rgba(116, 178, 250, ${alpha.toFixed(3)})`)
            : (isDark ? `rgba(216, 176, 255, ${alpha.toFixed(3)})` : `rgba(154, 118, 246, ${alpha.toFixed(3)})`));
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.r * (1 - prog * 0.40), 0, Math.PI * 2);
      ctx.fill();
    }

    // B. Update & draw ALL active Grand Comets (Concurrent Multi-Comet Queue! Clamped non-negative elapsed prevents NaN crash!)
    for (let ci = grandComets.length - 1; ci >= 0; ci--) {
      const c = grandComets[ci];
      const elapsed = Math.max(0, now - c.bornAt);
      const rawT = Math.min(1, Math.max(0, elapsed / c.durMs));
      // Dramatic accelerating dive curve into lower-left impact!
      const t = Math.pow(rawT, 1.35);
      const inv = 1 - t;
      const nx = inv * inv * c.x0 + 2 * inv * t * c.cx + t * t * c.x1;
      const ny = inv * inv * c.y0 + 2 * inv * t * c.cy + t * t * c.y1;
      const dvx = nx - c.x;
      const dvy = ny - c.y;
      if (Math.hypot(dvx, dvy) > 0.2) {
        c.vx = dvx;
        c.vy = dvy;
      }
      c.x = nx;
      c.y = ny;
      c.trail.unshift({ x: nx, y: ny });
      if (c.trail.length > 34) c.trail.pop();

      const spd = Math.hypot(c.vx, c.vy) || 1;
      const ux = c.vx / spd;
      const uy = c.vy / spd;
      const px = -uy;
      const py = ux;

      // Shed rich glowing stardust embers along the wide comet wake (throttled smoothly when multiple comets fly!)
      const emberBurst = grandComets.length > 2 ? 4 : 7;
      for (let k = 0; k < emberBurst; k++) {
        const back = 12 + Math.random() * 95;
        const spread = (Math.random() - 0.5) * 42;
        const tr = Math.random();
        cometEmbers.push({
          x: nx - ux * back + px * spread,
          y: ny - uy * back + py * spread,
          vx: -ux * (0.5 + Math.random() * 1.6) + px * (Math.random() - 0.5) * 1.1,
          vy: -uy * (0.5 + Math.random() * 1.6) + py * (Math.random() - 0.5) * 1.1,
          r: 1.5 + Math.random() * 3.1,
          tone: tr < 0.50 ? 0 : (tr < 0.80 ? 1 : 2),
          maxAlpha: 0.92,
          phase: Math.random() * 6.28,
          bornAt: now,
          lifeMs: 650 + Math.random() * 880
        });
      }
      if (cometEmbers.length > 320) cometEmbers.splice(0, cometEmbers.length - 320);

      const fadeIn = Math.min(1, rawT / 0.09);
      const scaleK = Math.min(1.32, Math.max(0.88, w / 1400));
      const tailLen = (460 + 280 * t) * scaleK;
      const headAngle = Math.atan2(uy, ux);

      // Helper: subtle front-wider / back-narrower tapered straight ribbon (no stiff equal-width fluorescent tube!)
      const fillTaperedTail = (x0, y0, x1, y1, rStart, rEnd, style) => {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const nxT = -dy / len;
        const nyT = dx / len;
        const ang = Math.atan2(dy, dx);
        ctx.fillStyle = style;
        ctx.beginPath();
        ctx.arc(x0, y0, rStart, ang + Math.PI / 2, ang + Math.PI * 1.5, false);
        ctx.lineTo(x1 + nxT * rEnd, y1 + nyT * rEnd);
        ctx.arc(x1, y1, rEnd, ang - Math.PI / 2, ang + Math.PI / 2, false);
        ctx.closePath();
        ctx.fill();
      };

      // Helper: subtle front-wider / back-narrower tapered curved ribbon along a quadratic Bezier!
      const fillTaperedQuadTail = (x0, y0, qx, qy, x1, y1, rStart, rEnd, style) => {
        const steps = 14;
        const leftPts = [];
        const rightPts = [];
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const mu = 1 - u;
          const bx = mu * mu * x0 + 2 * mu * u * qx + u * u * x1;
          const by = mu * mu * y0 + 2 * mu * u * qy + u * u * y1;
          const tx = 2 * mu * (qx - x0) + 2 * u * (x1 - qx);
          const ty = 2 * mu * (qy - y0) + 2 * u * (y1 - qy);
          const tLen = Math.hypot(tx, ty) || 1;
          const nxQ = -ty / tLen;
          const nyQ = tx / tLen;
          // Gentle, organic slight taper (front 100% -> back ~41%)
          const rad = rStart + (rEnd - rStart) * Math.pow(u, 0.85);
          leftPts.push([bx + nxQ * rad, by + nyQ * rad]);
          rightPts.push([bx - nxQ * rad, by - nyQ * rad]);
        }
        ctx.fillStyle = style;
        ctx.beginPath();
        ctx.moveTo(leftPts[0][0], leftPts[0][1]);
        for (let s = 1; s <= steps; s++) ctx.lineTo(leftPts[s][0], leftPts[s][1]);
        for (let s = steps; s >= 0; s--) ctx.lineTo(rightPts[s][0], rightPts[s][1]);
        ctx.closePath();
        ctx.fill();
      };

      // 1. Primary Giant Ion Tail (4-layer soft-feathered front-wider -> back-narrower plasma ribbon, ZERO harsh edges!)
      const ionX = nx - ux * tailLen;
      const ionY = ny - uy * tailLen;
      ctx.save();

      // 1a. Outer atmospheric mist veil (feathers the polygon silhouette seamlessly into the night sky)
      const ionMist = ctx.createLinearGradient(nx, ny, ionX, ionY);
      ionMist.addColorStop(0, isDark ? `rgba(154, 206, 255, ${(0.20 * fadeIn).toFixed(3)})` : `rgba(116, 174, 252, ${(0.16 * fadeIn).toFixed(3)})`);
      ionMist.addColorStop(0.40, isDark ? `rgba(170, 122, 255, ${(0.12 * fadeIn).toFixed(3)})` : `rgba(144, 108, 246, ${(0.10 * fadeIn).toFixed(3)})`);
      ionMist.addColorStop(1, 'rgba(146, 112, 246, 0)');
      const mistR0 = (34 + 13 * t) * scaleK;
      fillTaperedTail(nx, ny, ionX, ionY, mistR0, mistR0 * 0.60, ionMist);

      // 1b. Main luminous violet-blue plasma ribbon
      const ionAura = ctx.createLinearGradient(nx, ny, ionX, ionY);
      ionAura.addColorStop(0, isDark ? `rgba(174, 224, 255, ${(0.42 * fadeIn).toFixed(3)})` : `rgba(116, 178, 252, ${(0.36 * fadeIn).toFixed(3)})`);
      ionAura.addColorStop(0.38, isDark ? `rgba(182, 134, 255, ${(0.28 * fadeIn).toFixed(3)})` : `rgba(146, 110, 246, ${(0.23 * fadeIn).toFixed(3)})`);
      ionAura.addColorStop(1, 'rgba(146, 112, 246, 0)');
      const auraR0 = (22.5 + 9.5 * t) * scaleK;
      fillTaperedTail(nx, ny, ionX, ionY, auraR0, auraR0 * 0.56, ionAura);

      // 1c. High-energy inner ion beam
      const ionMid = ctx.createLinearGradient(nx, ny, ionX, ionY);
      ionMid.addColorStop(0, isDark ? `rgba(218, 244, 255, ${(0.78 * fadeIn).toFixed(3)})` : `rgba(154, 206, 255, ${(0.70 * fadeIn).toFixed(3)})`);
      ionMid.addColorStop(0.42, isDark ? `rgba(200, 158, 255, ${(0.46 * fadeIn).toFixed(3)})` : `rgba(164, 130, 248, ${(0.40 * fadeIn).toFixed(3)})`);
      ionMid.addColorStop(1, 'rgba(180, 150, 255, 0)');
      const midR0 = (10.2 + 4.4 * t) * scaleK;
      fillTaperedTail(nx, ny, ionX, ionY, midR0, midR0 * 0.50, ionMid);

      // 1d. Incandescent white spine core
      const ionCore = ctx.createLinearGradient(nx, ny, ionX, ionY);
      ionCore.addColorStop(0, `rgba(255, 255, 255, ${(0.98 * fadeIn).toFixed(3)})`);
      ionCore.addColorStop(0.28, isDark ? `rgba(226, 246, 255, ${(0.86 * fadeIn).toFixed(3)})` : `rgba(192, 226, 255, ${(0.80 * fadeIn).toFixed(3)})`);
      ionCore.addColorStop(0.70, isDark ? `rgba(210, 178, 255, ${(0.32 * fadeIn).toFixed(3)})` : `rgba(176, 144, 250, ${(0.26 * fadeIn).toFixed(3)})`);
      ionCore.addColorStop(1, 'rgba(200, 170, 255, 0)');
      const coreR0 = (4.8 + 2.1 * t) * scaleK;
      fillTaperedTail(nx, ny, ionX, ionY, coreR0, coreR0 * 0.40, ionCore);

      // 2. Secondary Sweeping Dust Tail (2-layer soft-feathered curved champagne-gold veil!)
      const dustAngle = Math.atan2(-uy, -ux) + 0.19;
      const dustLen = tailLen * 0.84;
      const dustX = nx + Math.cos(dustAngle) * dustLen;
      const dustY = ny + Math.sin(dustAngle) * dustLen;
      const dustQx = (nx + dustX) * 0.5 - px * 28;
      const dustQy = (ny + dustY) * 0.5 - py * 28;

      const dustSoft = ctx.createLinearGradient(nx, ny, dustX, dustY);
      dustSoft.addColorStop(0, isDark ? `rgba(255, 232, 172, ${(0.24 * fadeIn).toFixed(3)})` : `rgba(234, 184, 86, ${(0.20 * fadeIn).toFixed(3)})`);
      dustSoft.addColorStop(0.45, isDark ? `rgba(248, 192, 154, ${(0.12 * fadeIn).toFixed(3)})` : `rgba(226, 168, 118, ${(0.10 * fadeIn).toFixed(3)})`);
      dustSoft.addColorStop(1, 'rgba(248, 194, 152, 0)');
      const dustR0 = (9.8 + 4.6 * t) * scaleK;
      fillTaperedQuadTail(nx, ny, dustQx, dustQy, dustX, dustY, dustR0 * 1.65, dustR0 * 0.90, dustSoft);

      const dustGrad = ctx.createLinearGradient(nx, ny, dustX, dustY);
      dustGrad.addColorStop(0, isDark ? `rgba(255, 238, 186, ${(0.56 * fadeIn).toFixed(3)})` : `rgba(234, 184, 86, ${(0.48 * fadeIn).toFixed(3)})`);
      dustGrad.addColorStop(0.42, isDark ? `rgba(250, 196, 158, ${(0.26 * fadeIn).toFixed(3)})` : `rgba(226, 168, 118, ${(0.22 * fadeIn).toFixed(3)})`);
      dustGrad.addColorStop(1, 'rgba(248, 194, 152, 0)');
      fillTaperedQuadTail(nx, ny, dustQx, dustQy, dustX, dustY, dustR0, dustR0 * 0.54, dustGrad);

      // 3. Cinema-Scale +48% Enlarged Teardrop Comet Nucleus + Dedicated Tight Luminous Halo Ring!
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(headAngle);

      // 3a. Broad outer celestial coma haze
      ctx.save();
      ctx.scale(1.32, 0.98);
      const outerComaR = (108 + 46 * t) * scaleK;
      const outerComa = ctx.createRadialGradient(-8 * scaleK, 0, 0, -8 * scaleK, 0, outerComaR);
      outerComa.addColorStop(0, `rgba(255, 255, 255, ${(0.92 * fadeIn).toFixed(3)})`);
      outerComa.addColorStop(0.22, isDark ? `rgba(206, 238, 255, ${(0.64 * fadeIn).toFixed(3)})` : `rgba(168, 212, 255, ${(0.56 * fadeIn).toFixed(3)})`);
      outerComa.addColorStop(0.52, isDark ? `rgba(182, 138, 255, ${(0.28 * fadeIn).toFixed(3)})` : `rgba(150, 112, 246, ${(0.23 * fadeIn).toFixed(3)})`);
      outerComa.addColorStop(1, 'rgba(182, 138, 255, 0)');
      ctx.fillStyle = outerComa;
      ctx.beginPath();
      ctx.arc(-8 * scaleK, 0, outerComaR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3b. Dedicated Tight Optical Halo Ring around the Star Core (delicate glowing atmospheric corona!)
      const haloR = (46 + 18 * t) * scaleK;
      const coreHalo = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
      coreHalo.addColorStop(0, `rgba(255, 255, 255, ${(0.96 * fadeIn).toFixed(3)})`);
      coreHalo.addColorStop(0.36, isDark ? `rgba(222, 246, 255, ${(0.80 * fadeIn).toFixed(3)})` : `rgba(186, 224, 255, ${(0.72 * fadeIn).toFixed(3)})`);
      coreHalo.addColorStop(0.60, isDark ? `rgba(184, 228, 255, ${(0.42 * fadeIn).toFixed(3)})` : `rgba(146, 198, 255, ${(0.36 * fadeIn).toFixed(3)})`);
      // Subtle luminous optical ring shimmer at ~74% radius before fading smoothly to zero
      coreHalo.addColorStop(0.74, isDark ? `rgba(224, 196, 255, ${(0.34 * fadeIn).toFixed(3)})` : `rgba(178, 148, 252, ${(0.28 * fadeIn).toFixed(3)})`);
      coreHalo.addColorStop(0.88, isDark ? `rgba(186, 152, 255, ${(0.12 * fadeIn).toFixed(3)})` : `rgba(156, 122, 248, ${(0.10 * fadeIn).toFixed(3)})`);
      coreHalo.addColorStop(1, 'rgba(186, 152, 255, 0)');
      ctx.fillStyle = coreHalo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 3c. Enlarged (+48%) Streamlined Teardrop Incandescent Star Core (no detached bracket line!)
      const nFront = (22.5 + 9.5 * t) * scaleK;
      const nBack = (74 + 34 * t) * scaleK;
      const nHalfW = (14.2 + 6.0 * t) * scaleK;
      const nucGrad = ctx.createLinearGradient(nFront, 0, -nBack, 0);
      nucGrad.addColorStop(0, `rgba(255, 255, 255, ${(1.0 * fadeIn).toFixed(3)})`);
      nucGrad.addColorStop(0.34, `rgba(244, 252, 255, ${(0.98 * fadeIn).toFixed(3)})`);
      nucGrad.addColorStop(0.70, isDark ? `rgba(202, 232, 255, ${(0.52 * fadeIn).toFixed(3)})` : `rgba(164, 206, 255, ${(0.44 * fadeIn).toFixed(3)})`);
      nucGrad.addColorStop(1, 'rgba(196, 224, 255, 0)');
      ctx.fillStyle = nucGrad;
      ctx.beginPath();
      ctx.moveTo(nFront, 0);
      ctx.quadraticCurveTo(nFront * 0.58, -nHalfW, -nBack, 0);
      ctx.quadraticCurveTo(nFront * 0.58, nHalfW, nFront, 0);
      ctx.closePath();
      ctx.fill();

      // Inner pure-white incandescent core hot-spot
      const hotR = (11.5 + 4.8 * t) * scaleK;
      const hotSpot = ctx.createRadialGradient(3 * scaleK, 0, 0, 3 * scaleK, 0, hotR);
      hotSpot.addColorStop(0, `rgba(255, 255, 255, ${(1.0 * fadeIn).toFixed(3)})`);
      hotSpot.addColorStop(0.55, `rgba(255, 254, 248, ${(0.90 * fadeIn).toFixed(3)})`);
      hotSpot.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = hotSpot;
      ctx.beginPath();
      ctx.arc(3 * scaleK, 0, hotR, 0, Math.PI * 2);
      ctx.fill();

      // 3d. 4 Delicate Fragmenting Companion Micro-Nuclei trailing closely off the enlarged comet flanks
      const companions = [
        { bx: -34, by: -16.5, r: 3.1, p: 0.4 },
        { bx: -50, by: 14.0,  r: 2.6, p: 1.9 },
        { bx: -68, by: -10.5, r: 2.1, p: 3.3 },
        { bx: -26, by: 19.5,  r: 2.3, p: 4.7 }
      ];
      for (let m = 0; m < companions.length; m++) {
        const cp = companions[m];
        const tw = 0.62 + 0.38 * Math.sin(now * 0.022 + cp.p);
        const cxP = cp.bx * scaleK;
        const cyP = cp.by * scaleK;
        const cr = cp.r * (0.9 + 0.35 * t) * scaleK;
        const cg = ctx.createRadialGradient(cxP, cyP, 0, cxP, cyP, cr * 2.4);
        cg.addColorStop(0, `rgba(255, 252, 242, ${(0.96 * tw * fadeIn).toFixed(3)})`);
        cg.addColorStop(0.45, `rgba(220, 238, 255, ${(0.45 * tw * fadeIn).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(220, 238, 255, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cxP, cyP, cr * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. True 2D Radially-Feathered Cinema Anamorphic Lens Flare (left wing 70%, right wing 78%, seamless at core!)
      const flareR = (240 + 135 * t) * scaleK;
      const drawAsymFlare = (radius, yScale, makeGrad) => {
        // Right half (78% reach)
        ctx.save();
        ctx.translate(nx, ny);
        ctx.beginPath();
        ctx.rect(0, -radius * yScale - 2, radius * 0.78 + 4, radius * yScale * 2 + 4);
        ctx.clip();
        ctx.scale(0.78, yScale);
        ctx.fillStyle = makeGrad(radius);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Left half (70% reach -> additional -5% shorter!)
        ctx.save();
        ctx.translate(nx, ny);
        ctx.beginPath();
        ctx.rect(-radius * 0.70 - 4, -radius * yScale - 2, radius * 0.70 + 4, radius * yScale * 2 + 4);
        ctx.clip();
        ctx.scale(0.70, yScale);
        ctx.fillStyle = makeGrad(radius);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // 4a. Soft wide atmospheric horizontal glow bloom
      drawAsymFlare(flareR, 0.075, (r) => {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(255, 255, 255, ${(0.62 * fadeIn).toFixed(3)})`);
        g.addColorStop(0.24, isDark ? `rgba(186, 228, 255, ${(0.42 * fadeIn).toFixed(3)})` : `rgba(144, 198, 252, ${(0.34 * fadeIn).toFixed(3)})`);
        g.addColorStop(0.58, isDark ? `rgba(196, 162, 255, ${(0.16 * fadeIn).toFixed(3)})` : `rgba(160, 126, 248, ${(0.12 * fadeIn).toFixed(3)})`);
        g.addColorStop(1, 'rgba(196, 158, 255, 0)');
        return g;
      });

      // 4b. Silk-fine incandescent optical core filament (also 100% radially feathered!)
      drawAsymFlare(flareR * 0.82, 0.022, (r) => {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(255, 255, 255, ${(0.96 * fadeIn).toFixed(3)})`);
        g.addColorStop(0.32, isDark ? `rgba(218, 242, 255, ${(0.62 * fadeIn).toFixed(3)})` : `rgba(176, 216, 255, ${(0.52 * fadeIn).toFixed(3)})`);
        g.addColorStop(0.72, isDark ? `rgba(202, 174, 255, ${(0.18 * fadeIn).toFixed(3)})` : `rgba(166, 134, 248, ${(0.14 * fadeIn).toFixed(3)})`);
        g.addColorStop(1, 'rgba(202, 174, 255, 0)');
        return g;
      });

      // 5. 8 Silky Radially-Feathered Asymmetric Optical Diffraction Spikes (zero harsh polygon edges!)
      ctx.save();
      ctx.translate(nx, ny);
      const glintTilt = headAngle + 0.36 + Math.sin(now * 0.004) * 0.05;
      const spikes = [
        { ang: glintTilt,                    len: (120 + 56 * t) * scaleK, ratio: 0.032, gold: false, a: 0.86 },
        { ang: glintTilt + Math.PI / 2,      len: (94 + 44 * t) * scaleK,  ratio: 0.030, gold: false, a: 0.76 },
        { ang: glintTilt + Math.PI / 4,      len: (64 + 30 * t) * scaleK,  ratio: 0.034, gold: true,  a: 0.62 },
        { ang: glintTilt + Math.PI * 3 / 4,  len: (56 + 26 * t) * scaleK,  ratio: 0.034, gold: true,  a: 0.56 }
      ];
      for (let si = 0; si < spikes.length; si++) {
        const spk = spikes[si];
        ctx.save();
        ctx.rotate(spk.ang);
        ctx.scale(1.0, spk.ratio);
        const edgeRgb = spk.gold ? '255, 224, 156' : '188, 226, 255';
        const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, spk.len);
        sg.addColorStop(0, `rgba(255, 255, 255, ${(spk.a * fadeIn).toFixed(3)})`);
        sg.addColorStop(0.32, `rgba(${edgeRgb}, ${(spk.a * 0.55 * fadeIn).toFixed(3)})`);
        sg.addColorStop(0.72, `rgba(${edgeRgb}, ${(spk.a * 0.14 * fadeIn).toFixed(3)})`);
        sg.addColorStop(1, `rgba(${edgeRgb}, 0)`);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, spk.len, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.restore();

      if (rawT >= 1) {
        triggerCometImpact(nx, ny, now);
        grandComets.splice(ci, 1);
      }
    }

    // C. Supernova Central Impact Cores + 12 Radial Starburst Light Rays (Concurrent Multi-Impact!)
    for (let gi = impactGlows.length - 1; gi >= 0; gi--) {
      const ig = impactGlows[gi];
      const age = Math.max(0, now - ig.bornAt);
      if (age >= ig.durMs) {
        impactGlows.splice(gi, 1);
        continue;
      }
      const prog = Math.min(1, age / ig.durMs);
      const env = prog < 0.12 ? prog / 0.12 : Math.pow(1 - (prog - 0.12) / 0.88, 1.45);
      const r = Math.max(1, ig.maxR * (0.24 + 0.76 * Math.pow(prog, 0.45)));

      // 1. Massive glowing supernova core sphere
      const g = ctx.createRadialGradient(ig.x, ig.y, 0, ig.x, ig.y, r);
      g.addColorStop(0, `rgba(255, 255, 252, ${(0.98 * env).toFixed(3)})`);
      g.addColorStop(0.18, `rgba(255, 242, 212, ${(0.82 * env).toFixed(3)})`);
      g.addColorStop(0.42, isDark ? `rgba(208, 172, 255, ${(0.54 * env).toFixed(3)})` : `rgba(164, 128, 248, ${(0.46 * env).toFixed(3)})`);
      g.addColorStop(0.72, isDark ? `rgba(136, 206, 255, ${(0.24 * env).toFixed(3)})` : `rgba(110, 176, 250, ${(0.20 * env).toFixed(3)})`);
      g.addColorStop(1, 'rgba(136, 206, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ig.x, ig.y, r, 0, Math.PI * 2);
      ctx.fill();

      // 2. 12 explosive radial starburst light beams shooting out from ground zero!
      if (ig.rays && prog < 0.78) {
        const rayProg = Math.min(1, Math.max(0, prog / 0.78));
        const rayEnv = rayProg < 0.15 ? rayProg / 0.15 : Math.pow(1 - (rayProg - 0.15) / 0.85, 1.6);
        const rayGrow = 0.25 + 0.85 * Math.pow(rayProg, 0.35);
        ctx.save();
        ctx.translate(ig.x, ig.y);
        for (let ri = 0; ri < ig.rays.length; ri++) {
          const ray = ig.rays[ri];
          const rLen = Math.max(1, ray.len * rayGrow);
          const rW = ray.width * (1 - rayProg * 0.55);
          ctx.save();
          ctx.rotate(ray.angle);
          const rg = ctx.createLinearGradient(0, 0, rLen, 0);
          rg.addColorStop(0, `rgba(255, 255, 255, ${(0.92 * rayEnv).toFixed(3)})`);
          rg.addColorStop(0.35, ray.isGold
            ? (isDark ? `rgba(255, 224, 152, ${(0.52 * rayEnv).toFixed(3)})` : `rgba(232, 178, 76, ${(0.44 * rayEnv).toFixed(3)})`)
            : (isDark ? `rgba(198, 178, 255, ${(0.54 * rayEnv).toFixed(3)})` : `rgba(148, 120, 246, ${(0.44 * rayEnv).toFixed(3)})`));
          rg.addColorStop(1, 'rgba(200, 180, 255, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(0, -rW * 0.55);
          ctx.lineTo(rLen, 0);
          ctx.lineTo(0, rW * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    // D. Triple-Layer Concentric Starlight Shockwave Rings
    for (let i = burstShockwaves.length - 1; i >= 0; i--) {
      const sw = burstShockwaves[i];
      const age = now - sw.bornAt;
      if (age < 0) continue;
      if (age >= sw.durMs) {
        burstShockwaves.splice(i, 1);
        continue;
      }
      const prog = age / sw.durMs;
      const easeOut = 1 - Math.pow(1 - prog, 2.9);
      const r = 18 + sw.maxR * easeOut;
      const alpha = Math.pow(1 - prog, 1.55) * (sw.color === 'white' ? 0.92 : (sw.color === 'violet' ? 0.84 : 0.74));
      ctx.save();
      const baseStroke = sw.color === 'white'
        ? `rgba(255, 252, 245, ${alpha.toFixed(3)})`
        : (sw.color === 'gold'
            ? (isDark ? `rgba(255, 224, 148, ${alpha.toFixed(3)})` : `rgba(228, 174, 72, ${alpha.toFixed(3)})`)
            : (isDark ? `rgba(202, 172, 255, ${alpha.toFixed(3)})` : `rgba(142, 108, 242, ${alpha.toFixed(3)})`));

      // Soft outer halo ring
      ctx.strokeStyle = sw.color === 'gold'
        ? `rgba(255, 218, 138, ${(alpha * 0.34).toFixed(3)})`
        : `rgba(196, 174, 255, ${(alpha * 0.36).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.5, sw.lineW * 3.0 * (1 - prog * 0.6));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Crisp main shockwave ring
      ctx.strokeStyle = baseStroke;
      ctx.lineWidth = Math.max(0.9, sw.lineW * (1 - prog * 0.65));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // E. Epic Antigravity Starburst Shards (fast firework spark-streaks + giant prism stars rising in antigravity!)
    const skyBank = isDark ? SPRITE_CACHE.skyStarsDark : SPRITE_CACHE.skyStarsLight;
    for (let i = burstShards.length - 1; i >= 0; i--) {
      const sh = burstShards[i];
      const age = Math.max(0, now - sh.bornAt);
      if (age >= sh.lifeMs) {
        burstShards.splice(i, 1);
        continue;
      }
      const prog = Math.min(1, age / sh.lifeMs);
      const dragPowX = Math.pow(sh.dragX || 0.955, dt);
      const dragPowY = Math.pow(sh.dragY || 0.95, dt);
      sh.vx = sh.vx * dragPowX + sh.driftX * dt;
      const lift = prog > 0.19 ? sh.antiGravity * Math.min(1, (prog - 0.19) / 0.26) : 0;
      sh.vy = sh.vy * dragPowY - lift * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.rot += sh.rotSpd * dt;

      // Starburst strict character purity: keep prism 4/5-point stars & shards strictly off the character body with soft edge feathering!
      if (isOnCharacterBody(sh.x, sh.y) || sh.x >= w * 0.65) continue;
      const rightFeather = sh.x > w * 0.58 ? Math.max(0, (w * 0.65 - sh.x) / (w * 0.07)) : 1;

      // Restore crisp original burst-to-fade duration while keeping +10% brighter initial bloom!
      const fade = prog < 0.06
        ? prog / 0.06
        : Math.pow(1 - (prog - 0.06) / 0.94, 1.32);
      const twinkle = 0.78 + 0.22 * Math.sin(now * 0.014 + i * 1.7);
      const alpha = Math.min(1, fade * twinkle * rightFeather * 1.0);
      if (alpha < 0.015) continue;

      if (sh.kind === 'streak') {
        // Blazing high-velocity firework spark streak with tapered tail!
        const spd = Math.hypot(sh.vx, sh.vy) || 0.01;
        const tailL = Math.min(sh.size * 2.4, spd * 4.4) * (1 - prog * 0.55);
        const tx = sh.x - (sh.vx / spd) * tailL;
        const ty = sh.y - (sh.vy / spd) * tailL;
        const grad = ctx.createLinearGradient(sh.x, sh.y, tx, ty);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.40, sh.colorIdx === 1
          ? (isDark ? `rgba(255, 220, 134, ${(alpha * 0.85).toFixed(3)})` : `rgba(232, 176, 68, ${(alpha * 0.80).toFixed(3)})`)
          : (sh.colorIdx === 2
              ? (isDark ? `rgba(206, 162, 255, ${(alpha * 0.85).toFixed(3)})` : `rgba(148, 112, 246, ${(alpha * 0.80).toFixed(3)})`)
              : (isDark ? `rgba(156, 220, 255, ${(alpha * 0.85).toFixed(3)})` : `rgba(98, 168, 250, ${(alpha * 0.80).toFixed(3)})`)));
        grad.addColorStop(1, 'rgba(200, 180, 255, 0)');
        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1.2, 3.2 * (1 - prog * 0.55));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      const sz = sh.size * (0.82 + 0.36 * (1 - prog * 0.36));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sh.x, sh.y);
      // Subtle luminous halo boost ONLY during initial bloom (+10% initial presence without stretching total fade time!)
      if (prog < 0.24) {
        const haloAlpha = (1 - prog / 0.24) * 0.26 * alpha;
        const haloSp = sh.colorIdx === 1 ? skyBank.yellow[0] : skyBank.white[0];
        ctx.save();
        ctx.globalAlpha = haloAlpha;
        ctx.drawImage(haloSp, -sz * 0.82, -sz * 0.82, sz * 1.64, sz * 1.64);
        ctx.restore();
      }
      if (sh.kind === 'prism4') {
        ctx.rotate(sh.rot);
        const sp = sh.style4 === 'white'
          ? SPRITE_CACHE.prism4White
          : (sh.style4 === 'blue' ? SPRITE_CACHE.prism4Blue : SPRITE_CACHE.prism4Violet);
        ctx.drawImage(sp, -sz / 2, -sz / 2, sz, sz);
      } else if (sh.kind === 'prism5') {
        ctx.rotate(sh.rot);
        const sp = SPRITE_CACHE.prism5[sh.themeIdx % SPRITE_CACHE.prism5.length];
        ctx.drawImage(sp, -sz / 2, -sz / 2, sz, sz);
      } else {
        const sp = sh.colorIdx === 1 ? skyBank.yellow[1] : skyBank.white[1];
        ctx.drawImage(sp, -sz, -sz, sz * 2, sz * 2);
      }
      ctx.restore();
    }

    ctx.restore(); // End impact tremor transform before full-screen whiteout!

    // F. Top-Most Transition Overlay:
    //    - 'full': 100% pure white covering Logo, Slogan, Composer & Pet cleanly
    //    - 'soft': delicate, short ethereal radiance bloom (~56% peak) letting the emerging starburst shards shine through!
    if (whiteoutFlash) {
      const wf = whiteoutFlash;
      const age = Math.max(0, now - wf.bornAt);
      const total = wf.riseMs + wf.holdMs + wf.fadeMs;
      if (age >= total) {
        whiteoutFlash = null;
        hideWhiteoutOverlay();
      } else {
        const el = ensureWhiteoutOverlay();
        if (el) {
          const isSoft = wf.kind === 'soft';
          const ox = Math.round(wf.x);
          const oy = Math.round(wf.y);
          let a = 0;
          if (age < wf.riseMs) {
            const rp = age / wf.riseMs;
            a = Math.pow(rp, isSoft ? 0.65 : 0.58) * (isSoft ? 0.56 : 1.0);
            const pct = Math.round((isSoft ? 18 : 28) + rp * (isSoft ? 62 : 92));
            el.style.background = isSoft
              ? `radial-gradient(circle at ${ox}px ${oy}px, rgba(255,254,250,0.96) 0%, rgba(246,240,255,0.78) ${pct}%, rgba(236,228,255,0.42) 100%)`
              : `radial-gradient(circle at ${ox}px ${oy}px, #ffffff 0%, #ffffff ${pct}%, rgba(255,255,255,${(0.75 + 0.25 * rp).toFixed(3)}) 100%)`;
          } else if (age < wf.riseMs + wf.holdMs) {
            a = isSoft ? 0.56 : 1.0;
            el.style.background = isSoft
              ? `radial-gradient(circle at ${ox}px ${oy}px, rgba(255,254,250,0.95) 0%, rgba(246,240,255,0.76) 55%, rgba(236,228,255,0.44) 100%)`
              : '#ffffff';
          } else {
            const fp = (age - wf.riseMs - wf.holdMs) / wf.fadeMs;
            a = Math.pow(1 - fp, isSoft ? 1.45 : 1.55) * (isSoft ? 0.56 : 1.0);
            el.style.background = isSoft
              ? `radial-gradient(circle at ${ox}px ${oy}px, rgba(255,254,250,0.92) 0%, rgba(246,240,255,0.72) 55%, rgba(236,228,255,0.38) 100%)`
              : '#ffffff';
          }
          el.style.display = 'block';
          el.style.opacity = a.toFixed(3);
        }
      }
    } else if (whiteoutEl && whiteoutEl.style.display !== 'none') {
      hideWhiteoutOverlay();
    }
  }

  // Strictly-contained native jewel surface sheen (soft-light blend directly onto underlying wallpaper!)
  // ZERO external lines, ZERO external cross icons, ZERO hair overlays!
  function drawNativeJewelSheen(now, profile, metrics) {
    if (!sheenCtx) return;
    sheenCtx.clearRect(0, 0, w, h);
    const jewels = profile.nativeJewels;
    if (!jewels || !jewels.length) return;

    const vivid = prefs.mode === 'vivid' || prefs.mode === 'starburst';
    for (let i = 0; i < jewels.length; i++) {
      const j = jewels[i];
      // Very gentle slow breathing sheen contained strictly within the jewel's own radius
      const wave = 0.5 + 0.5 * Math.sin(now * 0.0014 + j.phase);
      const peak = Math.pow(wave, 2.4);
      const alpha = (vivid ? 0.34 : 0.22) * peak;
      if (alpha < 0.02) continue;

      const pt = mapUV(j.u, j.v, metrics);
      const r = j.r * metrics.scale;
      const grad = sheenCtx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r);
      grad.addColorStop(0, `rgba(255, 252, 245, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(220, 232, 255, ${(alpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      sheenCtx.fillStyle = grad;
      sheenCtx.beginPath();
      sheenCtx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      sheenCtx.fill();
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    const nw = window.innerWidth || 1280;
    const nh = window.innerHeight || 800;
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    if (nw === w && nh === h && canvas.width === Math.round(nw * dpr)) return;
    w = nw;
    h = nh;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    canvas.width = pw;
    canvas.height = ph;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (sheenCanvas) {
      sheenCanvas.width = pw;
      sheenCanvas.height = ph;
      if (sheenCtx) sheenCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    initEntities();
  }

  function attachToWallpaperLayer() {
    const wpLayer = standalone ? document.body : document.getElementById('agy-star-wallpaper-v4');
    if (!wpLayer) return false;
    if (!standalone && (!sheenCanvas || !sheenCanvas.isConnected || sheenCanvas.parentElement !== wpLayer)) {
      sheenCanvas?.remove();
      sheenCanvas = document.createElement('canvas');
      sheenCanvas.id = 'agy-star-sheen-canvas';
      sheenCanvas.setAttribute('aria-hidden', 'true');
      sheenCanvas.setAttribute('data-agy-star-ui', '1');
      Object.assign(sheenCanvas.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        display: 'block',
        mixBlendMode: 'soft-light'
      });
      wpLayer.appendChild(sheenCanvas);
      sheenCtx = sheenCanvas.getContext('2d', { alpha: true });
    }
    if (!canvas || !canvas.isConnected || canvas.parentElement !== wpLayer) {
      canvas?.remove();
      canvas = document.createElement('canvas');
      canvas.id = 'agy-star-motion-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.setAttribute('data-agy-star-ui', '1');
      Object.assign(canvas.style, {
        position: standalone ? 'fixed' : 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        display: 'block'
      });
      if (standalone) Object.assign(canvas.style, { zIndex: '40', opacity: '0.45' });
      wpLayer.appendChild(canvas);
      ctx = canvas.getContext('2d', { alpha: true });
      resizeCanvas();
    }
    return true;
  }

  function shouldAnimate() {
    if (destroyed || prefs.mode === 'off' || document.hidden || pausedByBlur) return false;
    if (standalone) return true;
    if (!document.documentElement.classList.contains('agy-star-on')) return false;
    const wpLayer = document.getElementById('agy-star-wallpaper-v4');
    if (!wpLayer || wpLayer.style.display === 'none') return false;
    return true;
  }

  const DUST_LIGHT = [
    [130, 96, 236],   // cold violet
    [224, 174, 72],   // champagne gold
    [94, 156, 240],   // ice blue
    [255, 255, 255]   // moon white
  ];
  const DUST_DARK = [
    [255, 250, 234],  // pearl starlight
    [172, 224, 255],  // ice blue
    [214, 184, 255],  // cold lavender
    [248, 178, 236]   // sakura rose
  ];

  let lastProfile = null;

  function renderFrame(now) {
    if (destroyed) return;
    if (!shouldAnimate()) {
      rafId = null;
      return;
    }

    if (now - lastFrameTs < 32) {
      rafId = requestAnimationFrame(renderFrame);
      return;
    }
    const dt = Math.min(50, now - lastFrameTs || 33) / 16.67;
    lastFrameTs = now;

    if (!attachToWallpaperLayer() || !ctx) {
      rafId = requestAnimationFrame(renderFrame);
      return;
    }
    ensureSprites();

    const { isDark, profile } = getWallpaperState();
    if (lastProfile !== null && lastProfile !== profile) {
      initEntities();
    }
    lastProfile = profile;

    const starburst = prefs.mode === 'starburst';
    const vivid = prefs.mode === 'vivid' || starburst;
    const metrics = getCoverMetrics();
    const glintSprites = isDark ? SPRITE_CACHE.glintsDark : SPRITE_CACHE.glintsLight;
    const petalSprites = isDark ? SPRITE_CACHE.petalsDark : SPRITE_CACHE.petalsLight;
    const dustPal = isDark ? DUST_DARK : DUST_LIGHT;

    // Update Meteor Shower: Starburst = continuous shower; Vivid = random 1–3 min shower (12–25s)
    let showerIntensity = 0;
    if (starburst) {
      showerIntensity = 1.0;
    } else if (vivid) {
      if (!showerActive && now >= nextShowerAt) {
        startMeteorShower(now);
      }
      if (showerActive) {
        if (now >= showerEndAt) {
          scheduleNextShower(now, false);
        } else {
          const elapsed = now - showerStartAt;
          const remain = showerEndAt - now;
          const inEnv = Math.min(1, elapsed / 2500);
          const outEnv = Math.min(1, remain / 3000);
          showerIntensity = Math.min(inEnv, outEnv);
        }
      }
    } else if (showerActive) {
      showerActive = false;
    }

    // Strictly-contained native jewel surface sheen (zero external graphics)
    drawNativeJewelSheen(now, profile, metrics);

    ctx.clearRect(0, 0, w, h);

    // 1. Subtle breathing aurora atmosphere
    const sBoost = showerIntensity * 0.05;
    const veils = isDark
      ? [
          { cx: 0.28 + 0.06 * Math.sin(now * 0.00042), cy: 0.36 + 0.05 * Math.cos(now * 0.00038), r: 0.34, rgb: [128, 86, 246], a: (vivid ? 0.13 : 0.075) + sBoost },
          { cx: 0.50 + 0.06 * Math.cos(now * 0.00036), cy: 0.64 + 0.06 * Math.sin(now * 0.00045), r: 0.30, rgb: [82, 146, 248], a: (vivid ? 0.10 : 0.055) + sBoost * 0.7 }
        ]
      : [
          { cx: 0.28 + 0.06 * Math.sin(now * 0.00042), cy: 0.38 + 0.05 * Math.cos(now * 0.00038), r: 0.34, rgb: [164, 134, 248], a: (vivid ? 0.11 : 0.065) + sBoost },
          { cx: 0.52 + 0.06 * Math.cos(now * 0.00036), cy: 0.66 + 0.06 * Math.sin(now * 0.00045), r: 0.28, rgb: [236, 178, 244], a: (vivid ? 0.09 : 0.05) + sBoost * 0.7 }
        ];
    for (const v of veils) {
      const gx = w * v.cx;
      const gy = h * v.cy;
      const gr = Math.max(w, h) * v.r;
      const pulse = 0.78 + 0.22 * Math.sin(now * 0.0007 + v.cx * 4);
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      grad.addColorStop(0, `rgba(${v.rgb[0]},${v.rgb[1]},${v.rgb[2]},${(v.a * pulse).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${v.rgb[0]},${v.rgb[1]},${v.rgb[2]},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // 1.5 Authentic Fixed-Position Twinkling Starfield (50% Yellow, 50% White)
    drawFixedStarfield(now, isDark, showerIntensity);

    // 2. Sparse Micro-Stardust (-60% reduced, clean & airy)
    for (let i = 0; i < microDust.length; i++) {
      const p = microDust[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.goDown && p.y > h + 10) {
        const np = pickBalancedPoint(0.28);
        p.x = np.x;
        p.y = -6;
      } else if (!p.goDown && p.y < -10) {
        const np = pickBalancedPoint(0.28);
        p.x = np.x;
        p.y = h + 6;
      }
      if (p.x < -10) p.x = w + 6;
      else if (p.x > w + 10) p.x = -6;
      if (isOnCharacterFace(p.x, p.y)) continue;

      const tw = 0.36 + 0.64 * Math.sin(now * p.freq + p.phase);
      const alpha = p.baseAlpha * tw;
      const rgb = dustPal[p.colorIdx % dustPal.length];
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Orbital Crystal Star gliding smoothly on the curved star-ring (smooth silk arc tail, NO dotted-beads clutter!)
    for (let i = 0; i < orbitBeads.length; i++) {
      const ob = orbitBeads[i];
      if (now < ob.cooldownUntil) continue;
      const orb = profile.orbits[ob.orbIdx % profile.orbits.length];
      ob.deg += ob.speed * dt;
      if (ob.deg > orb.maxDeg) {
        ob.deg = orb.minDeg;
        ob.cooldownUntil = now + (vivid ? 4500 : 9000); // Rest between orbits (-60% frequency!)
        continue;
      }
      if (ob.deg < orb.minDeg) {
        ob.deg = orb.maxDeg;
        ob.cooldownUntil = now + (vivid ? 4500 : 9000);
        continue;
      }

      const rad = ob.deg * (Math.PI / 180);
      const imgX = orb.cx + Math.cos(rad) * orb.r;
      const imgY = orb.cy + Math.sin(rad) * orb.r;
      const bx = metrics.ox + imgX * metrics.scale;
      const by = metrics.oy + imgY * metrics.scale;

      const edgeDist = Math.min(ob.deg - orb.minDeg, orb.maxDeg - ob.deg);
      const edgeAlpha = Math.min(1, edgeDist / 12);

      // Smooth continuous silk-light arc wake (no choppy row of dots!)
      const dir = ob.speed > 0 ? -1 : 1;
      const tailSpan = 5.5 * (Math.PI / 180);
      const tailEndRad = rad + dir * tailSpan;
      const tx = metrics.ox + (orb.cx + Math.cos(tailEndRad) * orb.r) * metrics.scale;
      const ty = metrics.oy + (orb.cy + Math.sin(tailEndRad) * orb.r) * metrics.scale;
      const arcGrad = ctx.createLinearGradient(bx, by, tx, ty);
      arcGrad.addColorStop(0, isDark
        ? `rgba(218, 204, 255, ${(0.52 * edgeAlpha).toFixed(3)})`
        : `rgba(148, 122, 242, ${(0.44 * edgeAlpha).toFixed(3)})`);
      arcGrad.addColorStop(1, 'rgba(180, 160, 255, 0)');
      ctx.save();
      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = 1.6 * metrics.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(
        metrics.ox + orb.cx * metrics.scale,
        metrics.oy + orb.cy * metrics.scale,
        orb.r * metrics.scale,
        Math.min(rad, tailEndRad),
        Math.max(rad, tailEndRad)
      );
      ctx.stroke();
      ctx.restore();

      const sprite = ob.style4 === 'blue' ? SPRITE_CACHE.prism4Blue : SPRITE_CACHE.prism4Violet;
      const drawSz = ob.size * metrics.scale;
      ctx.save();
      ctx.globalAlpha = (vivid ? 0.94 : 0.84) * edgeAlpha;
      ctx.translate(bx, by);
      ctx.rotate(Math.sin(now * 0.0011 + i) * 0.14);
      ctx.drawImage(sprite, -drawSz / 2, -drawSz / 2, drawSz, drawSz);
      ctx.restore();
    }

    // 4. Floating Artist-Replica Semi-Chromatic Crystal Stars (75% downward, 25% upward)
    for (let i = 0; i < jewelStars.length; i++) {
      const js = jewelStars[i];
      const elapsed = now - js.bornAt;
      if (elapsed >= js.period) {
        jewelStars[i] = makeJewelStar(false);
        continue;
      }
      js.x += js.vx * dt;
      js.y += js.vy * dt;
      js.rot += js.rotSpd * dt;
      if (starburst ? (isOnCharacterBody(js.x, js.y) || js.x >= w * 0.64) : isOnCharacterFace(js.x, js.y)) continue;

      const prog = elapsed / js.period;
      const env = Math.sin(prog * Math.PI);
      const alpha = js.maxAlpha * Math.pow(env, 1.2);
      const scale = 0.80 + 0.20 * env;
      const drawSz = js.size * scale;

      let sprite;
      if (js.is5) {
        sprite = SPRITE_CACHE.prism5[js.themeIdx % SPRITE_CACHE.prism5.length];
      } else if (js.style4 === 'white') {
        sprite = SPRITE_CACHE.prism4White;
      } else if (js.style4 === 'blue') {
        sprite = SPRITE_CACHE.prism4Blue;
      } else {
        sprite = SPRITE_CACHE.prism4Violet;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(js.x, js.y);
      ctx.rotate(js.rot);
      ctx.drawImage(sprite, -drawSz / 2, -drawSz / 2, drawSz, drawSz);
      ctx.restore();
    }

    // 5. Calligraphic Needle-Glint Sparkles
    for (let i = 0; i < needleGlints.length; i++) {
      const gl = needleGlints[i];
      const elapsed = now - gl.bornAt;
      if (elapsed >= gl.period) {
        needleGlints[i] = makeNeedleGlint(false);
        continue;
      }
      const prog = elapsed / gl.period;
      const env = Math.sin(prog * Math.PI);
      const alpha = gl.maxAlpha * Math.pow(env, 1.65);
      const scale = 0.50 + 0.50 * env;
      const drawSz = gl.size * scale;
      const sprite = glintSprites[gl.colorIdx % glintSprites.length];

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(gl.x, gl.y);
      ctx.rotate(gl.rot);
      ctx.drawImage(sprite, -drawSz / 2, -drawSz / 2, drawSz, drawSz);
      ctx.restore();
    }

    // 6. Translucent Pearl-White & Lavender-Purple Lily Petals
    for (let i = 0; i < lilyPetals.length; i++) {
      const lp = lilyPetals[i];
      lp.x += lp.vx * dt;
      lp.y += lp.vy * dt;
      lp.rot += lp.rotSpd * dt;
      if (lp.zone === 'char') {
        if (lp.y > h + 30 || lp.x < w * 0.60) {
          lilyPetals[i] = makeLilyPetal(false, 'char');
          continue;
        }
      } else if (lp.zone === 'left') {
        if (lp.y > h + 30 || lp.x < -30) {
          lilyPetals[i] = makeLilyPetal(false, 'left');
          continue;
        }
      } else if (lp.y > h + 30 || lp.x < -30) {
        lilyPetals[i] = makeLilyPetal(false);
        continue;
      }
      if (lp.zone === 'char' ? isOnCharacterEyes(lp.x, lp.y) : isOnCharacterFace(lp.x, lp.y)) continue;

      let zoneFade = 1;
      if (lp.zone === 'char' && lp.x < w * 0.66) {
        zoneFade = Math.max(0, (lp.x - w * 0.60) / (w * 0.06));
      } else if (lp.zone === 'left' && lp.x > w * 0.61) {
        zoneFade = Math.max(0, (w * 0.66 - lp.x) / (w * 0.05));
      }
      if (zoneFade < 0.02) continue;

      const flip = 0.44 + 0.56 * Math.abs(Math.cos(now * lp.flipFreq + lp.flipPhase));
      const sprite = petalSprites[lp.spriteIdx % petalSprites.length];
      ctx.save();
      ctx.globalAlpha = lp.alpha * zoneFade;
      ctx.translate(lp.x, lp.y);
      ctx.rotate(lp.rot);
      ctx.scale(flip, 1);
      ctx.drawImage(sprite, -lp.size / 2, -lp.size / 2, lp.size, lp.size);
      ctx.restore();
    }

    // 7. Shooting Stars (55% Gold / 25% Violet / 20% Blue + Gemini Twins + Trio + Starburst 7-Star Cascade!)
    if (starburst) {
      if (now >= nextShowerMeteorAt) {
        const sevenCooldown = recordWhiteout ? 14000 : 18000;
        if (now - lastSevenStarAt > sevenCooldown && Math.random() < 0.045) {
          spawnSevenStarCascade(now);
          nextShowerMeteorAt = now + (recordWhiteout ? 620 : 900);
        } else {
          spawnShootingStar(now, true, true);
          // Showcase overdrive: +80% then +18% meteor density (interval -> 101–197ms!)
          nextShowerMeteorAt = now + (recordWhiteout ? (101 + Math.random() * 96) : (215 + Math.random() * 205));
        }
      }
      if (grandComets.length === 0 && now >= nextCometAt) {
        spawnGrandComet(now);
      }
    } else if (vivid && showerActive && showerIntensity > 0.05) {
      if (now >= nextShowerMeteorAt) {
        spawnShootingStar(now, true, true);
        const baseGap = 235 + Math.random() * 295;
        nextShowerMeteorAt = now + baseGap / Math.max(0.35, showerIntensity);
      }
    } else if (now >= nextMeteorAt) {
      spawnShootingStar(now, false, true);
      nextMeteorAt = now + (vivid ? 2520 + Math.random() * 1870 : 5400 + Math.random() * 3400);
    }

    const skyBank = isDark ? SPRITE_CACHE.skyStarsDark : SPRITE_CACHE.skyStarsLight;
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const m = shootingStars[i];
      const age = Math.max(0, now - m.bornAt);
      if (age >= m.lifeMs) {
        shootingStars.splice(i, 1);
        continue;
      }

      const prog = Math.min(1, age / m.lifeMs);
      const env = prog < 0.14 ? prog / 0.14 : Math.max(0, 1 - (prog - 0.14) / 0.86);
      const alpha = env * (m.fromShower ? 0.96 : (vivid ? 0.92 : 0.82));

      let midColor;
      let endColor;
      if (m.colorIdx === 1) {
        // 55% Champagne Starlight Gold
        midColor = isDark ? 'rgba(255, 214, 122, ' : 'rgba(226, 170, 62, ';
        endColor = isDark ? 'rgba(248, 186, 112, ' : 'rgba(236, 192, 114, ';
      } else if (m.colorIdx === 2) {
        // 25% Starlight Violet
        midColor = isDark ? 'rgba(198, 154, 255, ' : 'rgba(136, 96, 242, ';
        endColor = isDark ? 'rgba(168, 120, 248, ' : 'rgba(192, 146, 246, ';
      } else {
        // 20% Crystal Ice Blue
        midColor = isDark ? 'rgba(148, 214, 255, ' : 'rgba(84, 156, 246, ';
        endColor = isDark ? 'rgba(128, 184, 255, ' : 'rgba(146, 196, 255, ';
      }

      if (m.orbitRadius > 0) {
        // 3D Helical Intertwining Ribbon Trail (analytical high-resolution sampling -> silky DNA/braid helix!)
        const head = evalMeteorPos(m, age);
        m.x = head.x;
        m.y = head.y;
        const tailSpanMs = Math.min(age, m.len / Math.max(0.25, m.speedPxPerMs) * 1.18);
        const segs = 18;
        if (tailSpanMs > 4) {
          const pts = [];
          for (let s = 0; s <= segs; s++) {
            const frac = s / segs;
            pts.push(evalMeteorPos(m, Math.max(0, age - frac * tailSpanMs)));
          }
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          // Draw tail from far end toward bright head so front loops layer cleanly
          for (let s = segs - 1; s >= 0; s--) {
            const p0 = pts[s];
            const p1 = pts[s + 1];
            const frac = s / segs; // 0 = head, 1 = tail end
            const taper = Math.pow(1 - frac, 1.45);
            const depthFactor = 0.80 + 0.24 * p0.depth; // Brighter/bolder when orbiting in front!
            const segAlpha = alpha * taper * depthFactor;
            if (segAlpha < 0.015) continue;

            // Soft luminous outer helical veil
            ctx.strokeStyle = `${midColor}${(segAlpha * 0.46).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.6, (vivid ? 4.4 : 3.4) * m.thickness * (0.35 + 0.65 * taper) * (0.88 + 0.16 * p0.depth));
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();

            // Crisp incandescent inner helix core
            ctx.strokeStyle = frac < 0.36
              ? `rgba(255, 255, 255, ${(segAlpha * 0.96).toFixed(3)})`
              : `${midColor}${(segAlpha * 0.78).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.4, (vivid ? 1.8 : 1.4) * m.thickness * (0.30 + 0.70 * taper));
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
          ctx.restore();
        }

        const headSprite = m.colorIdx === 1 ? skyBank.yellow[2] : skyBank.white[2];
        const depthScale = 0.86 + 0.22 * head.depth;
        const headSz = (vivid ? 29 : 23) * m.thickness * depthScale;
        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha * (0.82 + 0.20 * head.depth));
        ctx.translate(m.x, m.y);
        ctx.drawImage(headSprite, -headSz / 2, -headSz / 2, headSz, headSz);
        ctx.restore();
      } else {
        // Classic straight shooting star (single meteors & 7-Star V-echelon)
        const cur = evalMeteorPos(m, age);
        m.x = cur.x;
        m.y = cur.y;
        const tx = m.x - m.ux * m.len;
        const ty = m.y - m.uy * m.len;

        const mgGlow = ctx.createLinearGradient(m.x, m.y, tx, ty);
        mgGlow.addColorStop(0, `${midColor}${(alpha * 0.48).toFixed(3)})`);
        mgGlow.addColorStop(0.55, `${endColor}${(alpha * 0.18).toFixed(3)})`);
        mgGlow.addColorStop(1, `${endColor}0)`);
        ctx.strokeStyle = mgGlow;
        ctx.lineWidth = (vivid ? 4.0 : 3.0) * m.thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        const mgCore = ctx.createLinearGradient(m.x, m.y, tx, ty);
        mgCore.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        mgCore.addColorStop(0.42, `${midColor}${(alpha * 0.72).toFixed(3)})`);
        mgCore.addColorStop(1, `${endColor}0)`);
        ctx.strokeStyle = mgCore;
        ctx.lineWidth = (vivid ? 1.6 : 1.25) * m.thickness;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        const headSprite = m.colorIdx === 1 ? skyBank.yellow[2] : skyBank.white[2];
        const headSz = (vivid ? 28 : 22) * m.thickness;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(m.x, m.y);
        ctx.drawImage(headSprite, -headSz / 2, -headSz / 2, headSz, headSz);
        ctx.restore();
      }
    }

    // 8. Starburst Showcase Layer: Concurrent Grand Comets + Embers + Shockwaves + Antigravity Shards + Optional Recording Whiteout
    if (starburst || grandComets.length || burstShards.length || burstShockwaves.length || cometEmbers.length || impactGlows.length || whiteoutFlash) {
      try {
        renderStarburstEffects(now, dt, isDark);
      } catch (_) {
        try { ctx.restore(); } catch (__) {}
      }
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function syncState() {
    if (destroyed) return;
    if (prefs.mode === 'off') {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (ctx && canvas) ctx.clearRect(0, 0, w, h);
      if (sheenCtx && sheenCanvas) sheenCtx.clearRect(0, 0, w, h);
      if (canvas) canvas.style.display = 'none';
      if (sheenCanvas) sheenCanvas.style.display = 'none';
      return;
    }
    if (attachToWallpaperLayer()) {
      if (canvas) canvas.style.display = 'block';
      if (sheenCanvas) sheenCanvas.style.display = 'block';
      if (shouldAnimate() && !rafId) {
        lastFrameTs = 0;
        rafId = requestAnimationFrame(renderFrame);
      }
    }
  }

  function setMode(nextMode) {
    if (!['soft', 'vivid', 'starburst', 'off'].includes(nextMode)) return;
    prefs.mode = nextMode;
    if (nextMode !== 'starburst') {
      showcaseMode = 'off';
      recordWhiteout = false;
      grandComets = [];
      cometEmbers = [];
      burstShockwaves = [];
      burstShards = [];
      impactGlows = [];
      whiteoutFlash = null;
      hideWhiteoutOverlay();
    }
    savePrefs(prefs);
    if (prefs.mode !== 'off' && w > 0 && h > 0) initEntities();
    syncState();
  }

  function setShowcaseMode(nextMode) {
    const normalized = ['off', 'full', 'soft'].includes(nextMode)
      ? nextMode
      : (nextMode ? 'full' : 'off');
    const prevActive = recordWhiteout;
    showcaseMode = normalized;
    recordWhiteout = showcaseMode !== 'off';
    if (!recordWhiteout) {
      whiteoutFlash = null;
      hideWhiteoutOverlay();
    }
    // Seamlessly boost/restore global star & petal counts when entering/leaving Showcase without interrupting comets!
    if (prevActive !== recordWhiteout && prefs.mode === 'starburst' && w > 0 && h > 0) {
      syncAmbientEntities();
    }
    broadcastState();
  }

  function setRecordWhiteout(enabled) {
    setShowcaseMode(enabled ? 'full' : 'off');
  }

  function triggerCometNow() {
    if (prefs.mode !== 'starburst') {
      setMode('starburst');
    }
    spawnGrandComet(performance.now());
  }

  function triggerSevenStarNow() {
    if (prefs.mode !== 'starburst') {
      setMode('starburst');
    }
    spawnSevenStarCascade(performance.now());
  }

  function onVisibility() {
    if (!document.hidden) pausedByBlur = false;
    syncState();
  }

  function onBlur() {
    pausedByBlur = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function onFocus() {
    pausedByBlur = false;
    syncState();
  }

  function onResize() {
    resizeCanvas();
  }

  function onStandaloneShortcut(e) {
    if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.altKey || e.repeat || e.code !== 'KeyJ') return;
    e.preventDefault();
    setMode({ soft: 'vivid', vivid: 'starburst', starburst: 'off', off: 'soft' }[prefs.mode] || 'soft');
  }

  function onCommand(e) {
    const d = e?.detail;
    if (!d) return;
    if (d.action === 'set-mode' && d.mode) {
      setMode(d.mode);
    } else if (d.action === 'query') {
      broadcastState();
    } else if (d.action === 'sync') {
      syncState();
    } else if (d.action === 'trigger-shower' && prefs.mode === 'vivid') {
      startMeteorShower(performance.now());
    } else if (d.action === 'trigger-comet') {
      triggerCometNow();
    } else if (d.action === 'trigger-seven') {
      triggerSevenStarNow();
    } else if (d.action === 'set-showcase') {
      setShowcaseMode(d.mode);
    } else if (d.action === 'set-whiteout') {
      setRecordWhiteout(d.enabled);
    }
  }

  function destroy() {
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    clearInterval(retryTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('focus', onFocus);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onStandaloneShortcut);
    window.removeEventListener('agy-star-motion-command', onCommand);
    canvas?.remove();
    sheenCanvas?.remove();
    whiteoutEl?.remove();
    delete window[STATE_KEY];
  }

  function boot() {
    if (!document.body) {
      setTimeout(boot, 350);
      return;
    }
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('resize', onResize);
    if (standalone) window.addEventListener('keydown', onStandaloneShortcut);
    window.addEventListener('agy-star-motion-command', onCommand);

    syncState();
    retryTimer = setInterval(syncState, 1600);
    broadcastState();
  }

  window[STATE_KEY] = {
    installed: true,
    doc: document,
    destroy,
    setMode,
    getMode: () => prefs.mode,
    setRecordWhiteout,
    triggerComet: triggerCometNow,
    triggerSevenStar: triggerSevenStarNow,
    triggerMeteorShower: () => {
      if (prefs.mode === 'vivid') startMeteorShower(performance.now());
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(/*__AGY_STAR_MOTION_STANDALONE__*/);
