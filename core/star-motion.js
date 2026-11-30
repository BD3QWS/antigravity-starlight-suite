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
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (location.protocol === 'plugin:') return;

  const STATE_KEY = '__agyStarMotionRuntimeV10_1';
  const PREF_KEY = 'agyStarMotionPrefsV1';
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
    STATE_KEY
  ]) {
    try { window[oldKey]?.destroy?.(); } catch (_) {}
  }

  const DEFAULT_PREFS = {
    mode: 'soft' // 'soft' | 'vivid' | 'off'
  };

  function loadPrefs() {
    try {
      const raw = window.localStorage?.getItem(PREF_KEY);
      if (!raw) return { ...DEFAULT_PREFS };
      const p = JSON.parse(raw);
      return {
        mode: ['soft', 'vivid', 'off'].includes(p.mode) ? p.mode : DEFAULT_PREFS.mode
      };
    } catch (_) {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs(p) {
    try { window.localStorage?.setItem(PREF_KEY, JSON.stringify(p)); } catch (_) {}
    window.dispatchEvent(new CustomEvent('agy-star-motion-state', { detail: { mode: p.mode } }));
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
    let wpId = 'auto';
    try {
      const raw = window.localStorage?.getItem('agyStarSkinPrefsV4');
      if (raw) {
        const sp = JSON.parse(raw);
        if (sp.wallpaperId) wpId = sp.wallpaperId;
      }
    } catch (_) {}

    let isDark = false;
    if (wpId === 'a-light' || wpId === 'b-light') {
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
    return { isDark, isB, profile: isB ? CHAR_B : CHAR_A };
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

    const diagR = size * 0.15;
    const diagW = size * 0.014;
    g.save();
    g.rotate(Math.PI / 4);
    const diagGrad = g.createRadialGradient(0, 0, 0, 0, 0, diagR);
    diagGrad.addColorStop(0, cfg.core);
    diagGrad.addColorStop(0.55, cfg.tip);
    diagGrad.addColorStop(1, cfg.tipFade);
    g.fillStyle = diagGrad;
    g.beginPath();
    g.moveTo(0, -diagR);
    g.quadraticCurveTo(diagW * 0.38, -diagW * 0.38, diagR, 0);
    g.quadraticCurveTo(diagW * 0.38, diagW * 0.38, 0, diagR);
    g.quadraticCurveTo(-diagW * 0.38, diagW * 0.38, -diagR, 0);
    g.quadraticCurveTo(-diagW * 0.38, -diagW * 0.38, 0, -diagR);
    g.closePath();
    g.fill();
    g.restore();

    const mainGrad = g.createRadialGradient(0, 0, 0, 0, 0, Ry);
    mainGrad.addColorStop(0, cfg.core);
    mainGrad.addColorStop(0.32, cfg.mid);
    mainGrad.addColorStop(0.76, cfg.tip);
    mainGrad.addColorStop(1, cfg.tipFade);
    g.fillStyle = mainGrad;
    g.beginPath();
    g.moveTo(0, -Ry);
    g.quadraticCurveTo(waist * 0.45, -waist * 0.45, Rx, 0);
    g.quadraticCurveTo(waist * 0.45, waist * 0.45, 0, Ry);
    g.quadraticCurveTo(-waist * 0.45, waist * 0.45, -Rx, 0);
    g.quadraticCurveTo(-waist * 0.45, -waist * 0.45, 0, -Ry);
    g.closePath();
    g.fill();

    const sw = waist * 0.54;
    g.fillStyle = 'rgba(255, 255, 255, 0.94)';
    g.beginPath();
    g.moveTo(0, -Ry * 0.62);
    g.quadraticCurveTo(sw * 0.4, -sw * 0.4, Rx * 0.62, 0);
    g.quadraticCurveTo(sw * 0.4, sw * 0.4, 0, Ry * 0.62);
    g.quadraticCurveTo(-sw * 0.4, sw * 0.4, -Rx * 0.62, 0);
    g.quadraticCurveTo(-sw * 0.4, -sw * 0.4, 0, -Ry * 0.62);
    g.closePath();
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

    // 1. Soft atmospheric optical Airy halo (smooth exponential-like falloff)
    const haloR = size * (tier === 2 ? 0.34 : (tier === 1 ? 0.30 : 0.28));
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, haloR);
    halo.addColorStop(0, pal.core);
    halo.addColorStop(0.20, pal.inner);
    halo.addColorStop(0.50, pal.mid);
    halo.addColorStop(1, pal.zero);
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, haloR, 0, Math.PI * 2);
    g.fill();

    // 2. For mid (tier 1) & bright primary stars (tier 2): seamless squashed radial lens-flare diffraction rays
    //    (Naturally tapered to razor tips & fading smoothly to zero — NEVER a hard '+' stick!)
    if (tier >= 1) {
      const rayV = size * (tier === 2 ? 0.48 : 0.34);
      const rayH = rayV * 0.80;
      const thin = tier === 2 ? 0.068 : 0.082;
      const flareAlpha = tier === 2 ? 0.92 : 0.56;

      // Vertical soft optical diffraction flare
      g.save();
      g.scale(thin, 1);
      const fv = g.createRadialGradient(0, 0, 0, 0, 0, rayV);
      fv.addColorStop(0, pal.core);
      fv.addColorStop(0.28, pal.rayMid.replace('__A__', (flareAlpha * 0.85).toFixed(3)));
      fv.addColorStop(0.65, pal.rayOuter.replace('__A__', (flareAlpha * 0.32).toFixed(3)));
      fv.addColorStop(1, pal.zero);
      g.fillStyle = fv;
      g.beginPath();
      g.arc(0, 0, rayV, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Horizontal soft optical diffraction flare
      g.save();
      g.scale(1, thin);
      const fh = g.createRadialGradient(0, 0, 0, 0, 0, rayH);
      fh.addColorStop(0, pal.core);
      fh.addColorStop(0.28, pal.rayMid.replace('__A__', (flareAlpha * 0.80).toFixed(3)));
      fh.addColorStop(0.65, pal.rayOuter.replace('__A__', (flareAlpha * 0.28).toFixed(3)));
      fh.addColorStop(1, pal.zero);
      g.fillStyle = fh;
      g.beginPath();
      g.arc(0, 0, rayH, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Subtle diagonal whisper bloom on bright primary stars
      if (tier === 2) {
        const dR = size * 0.21;
        for (const ang of [Math.PI / 4, -Math.PI / 4]) {
          g.save();
          g.rotate(ang);
          g.scale(0.085, 1);
          const fd = g.createRadialGradient(0, 0, 0, 0, 0, dR);
          fd.addColorStop(0, pal.rayMid.replace('__A__', '0.45'));
          fd.addColorStop(0.6, pal.rayOuter.replace('__A__', '0.14'));
          fd.addColorStop(1, pal.zero);
          g.fillStyle = fd;
          g.beginPath();
          g.arc(0, 0, dR, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      }
    }

    // 3. Seamless luminous stellar nucleus (soft-edged, melts directly into halo & flares!)
    const nucR = size * (tier === 2 ? 0.105 : (tier === 1 ? 0.115 : 0.135));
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
    const m = getCoverMetrics();
    const u = (x - m.ox) / m.drawW;
    const v = (y - m.oy) / m.drawH;
    const { isB } = getWallpaperState();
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

  function makeJewelStar(randomPhase) {
    const vivid = prefs.mode === 'vivid';
    const pt = pickBalancedPoint(vivid ? 0.30 : 0.26);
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
    const pt = pickBalancedPoint(vivid ? 0.28 : 0.24);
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

  function makeLilyPetal(randomY) {
    const vivid = prefs.mode === 'vivid';
    const startX = (0.48 + Math.random() * 0.52) * w;
    return {
      x: randomY ? (0.12 + Math.random() * 0.86) * w : startX,
      y: randomY ? Math.random() * h : -24 - Math.random() * 44,
      vx: -((vivid ? 0.32 : 0.23) + Math.random() * 0.22),
      vy: (vivid ? 0.28 : 0.21) + Math.random() * 0.20,
      size: (vivid ? 18 : 16) + Math.random() * 9,
      rot: Math.random() * Math.PI * 2,
      rotSpd: (Math.random() - 0.5) * 0.014,
      flipPhase: Math.random() * Math.PI * 2,
      flipFreq: 0.0014 + Math.random() * 0.0012,
      spriteIdx: pickPetalSpriteIdx(),
      alpha: vivid ? 0.76 : 0.60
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
    const m = getCoverMetrics();
    const u = (x - m.ox) / m.drawW;
    const v = (y - m.oy) / m.drawH;
    const { isB } = getWallpaperState();
    if (isB) {
      return u > 0.60 && v > 0.08;
    }
    return u > 0.64 && v > 0.08;
  }

  // Generate optical fixed-position twinkling starfield:
  // - Exact 61% upper half / 39% lower half asymmetric vertical distribution
  // - Strictly 50% warm yellow & 50% crisp white (balanced in both halves)
  // - Refined magnitude ratio: 72% pinpoint distant stars, 20% mid stars, 8% bright primary stars
  // - Soft mode noticeably calmer, gentler & dimmer; Vivid mode richer & livelier
  function initFixedStarfield() {
    const vivid = prefs.mode === 'vivid';
    const count = vivid ? 82 : 46;
    const upperCount = Math.round(count * 0.61); // Exact 61% upper half, 39% lower half!
    const minDistSq = (vivid ? 27 : 38) * (vivid ? 27 : 38);
    fixedStars = [];

    for (let i = 0; i < count; i++) {
      const isUpper = i < upperCount;
      let sx = 0;
      let sy = 0;
      let placed = false;

      for (let tries = 0; tries < 28; tries++) {
        const x = (0.02 + Math.random() * 0.66) * w;
        const y = isUpper
          ? (0.025 + Math.random() * 0.47) * h
          : (0.505 + Math.random() * 0.46) * h;

        if (isOnCharacterBody(x, y)) continue;

        let tooClose = false;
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
      if (!placed) {
        sx = (0.025 + Math.random() * 0.60) * w;
        sy = isUpper
          ? (0.035 + Math.random() * 0.45) * h
          : (0.515 + Math.random() * 0.44) * h;
      }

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

  function initEntities() {
    ensureSprites();
    const vivid = prefs.mode === 'vivid';
    const { profile } = getWallpaperState();
    const now = performance.now();

    // 0. Fixed-Position Authentic Twinkling Starfield (50% Yellow, 50% White)
    initFixedStarfield();

    // 1. Micro-stardust reduced by 60% (super clean, zero clutter!)
    const dustCount = vivid ? 24 : 15;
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

    // 2. Prismatic Crystal Stars (4-pt stars cut by Soft -35%, Vivid -32%)
    const jewelCount = vivid ? 8 : 5;
    jewelStars = [];
    for (let i = 0; i < jewelCount; i++) {
      jewelStars.push(makeJewelStar(true));
    }

    // 3. Legacy white-core 4-point needle glints REMOVED so every 4-point star is strictly our 3 semi-chromatic artist replicas!
    needleGlints = [];

    // 4. Translucent Lily Petals (Soft -25%: 5->4, Vivid -15%: 8->7)
    const petalCount = vivid ? 7 : 4;
    lilyPetals = [];
    for (let i = 0; i < petalCount; i++) {
      lilyPetals.push(makeLilyPetal(true));
    }

    // 5. Orbital Prism Stars (reduced frequency by ~60% & replaced dotted trails with a single silk micro-arc!)
    const beadCount = vivid ? 2 : 1;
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

    // 6. Shooting Stars + Gemini Twins + Vivid Meteor Shower
    shootingStars = [];
    nextMeteorAt = now + (vivid ? 2000 : 3000);
    scheduleNextShower(now, true);
  }

  function pushSingleMeteor(now, opts) {
    shootingStars.push({
      x: opts.x,
      y: opts.y,
      vx: Math.cos(opts.angle) * opts.speed,
      vy: Math.sin(opts.angle) * opts.speed,
      len: opts.len,
      colorIdx: opts.colorIdx, // 1=Gold, 2=Violet, 0=Blue
      fromShower: !!opts.fromShower,
      thickness: opts.thickness,
      bornAt: now,
      lifeMs: opts.lifeMs
    });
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
    const vivid = prefs.mode === 'vivid';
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

    // True Gemini Twin Meteors (Soft 18%, Vivid normal 32%, Vivid shower 35%)
    // 82% guaranteed heterochromatic (different colors), 18% same color!
    const twinChance = fromShower ? 0.35 : (vivid ? 0.32 : 0.18);
    if (allowTwin && Math.random() < twinChance) {
      const perpAngle = angle + Math.PI / 2;
      const sideSign = Math.random() < 0.5 ? 1 : -1;
      const gap = (18 + Math.random() * 16) * sideSign;
      const twinColor = Math.random() < 0.82 ? pickDifferentMeteorColor(mainColor) : mainColor;
      const delayMs = 70 + Math.random() * 65;

      setTimeout(() => {
        if (destroyed || !shouldAnimate()) return;
        pushSingleMeteor(performance.now(), {
          x: startX + Math.cos(perpAngle) * gap,
          y: startY + Math.sin(perpAngle) * gap,
          angle: angle + (Math.random() - 0.5) * 0.016,
          speed: speed * (0.94 + Math.random() * 0.08),
          len: len * (0.74 + Math.random() * 0.16),
          colorIdx: twinColor,
          fromShower,
          thickness: thickness * 0.80,
          lifeMs: lifeMs * 0.94
        });
      }, delayMs);

      // Rare Vivid Trio Evolution! (6% of normal Vivid twins, 8% of Meteor Shower twins)
      const trioChance = vivid ? (fromShower ? 0.08 : 0.06) : 0;
      if (trioChance > 0 && Math.random() < trioChance) {
        // Place the 3rd companion symmetrically on the opposite flank to form a graceful V-echelon!
        const gap3 = (20 + Math.random() * 18) * (-sideSign);
        // Guarantee >= 2 colors (0% monochrome) and ~67.2% (>= 50%) full tri-color (Gold + Violet + Blue)!
        let trioColor;
        if (twinColor !== mainColor) {
          if (Math.random() < 0.82) {
            trioColor = [0, 1, 2].find((c) => c !== mainColor && c !== twinColor) ?? pickDifferentMeteorColor(mainColor);
          } else {
            trioColor = Math.random() < 0.5 ? mainColor : twinColor;
          }
        } else {
          // First two matched — force a different 3rd color so Trio ALWAYS has at least 2 colors!
          trioColor = pickDifferentMeteorColor(mainColor);
        }
        const delayMs3 = delayMs + 75 + Math.random() * 75;
        setTimeout(() => {
          if (destroyed || !shouldAnimate()) return;
          pushSingleMeteor(performance.now(), {
            x: startX + Math.cos(perpAngle) * gap3,
            y: startY + Math.sin(perpAngle) * gap3,
            angle: angle + (Math.random() - 0.5) * 0.018,
            speed: speed * (0.90 + Math.random() * 0.10),
            len: len * (0.64 + Math.random() * 0.16),
            colorIdx: trioColor,
            fromShower,
            thickness: thickness * 0.72,
            lifeMs: lifeMs * 0.90
          });
        }, delayMs3);
      }
    }
  }

  // Strictly-contained native jewel surface sheen (soft-light blend directly onto underlying wallpaper!)
  // ZERO external lines, ZERO external cross icons, ZERO hair overlays!
  function drawNativeJewelSheen(now, profile, metrics) {
    if (!sheenCtx) return;
    sheenCtx.clearRect(0, 0, w, h);
    const jewels = profile.nativeJewels;
    if (!jewels || !jewels.length) return;

    const vivid = prefs.mode === 'vivid';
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
    const wpLayer = document.getElementById('agy-star-wallpaper-v4');
    if (!wpLayer) return false;
    if (!sheenCanvas || !sheenCanvas.isConnected || sheenCanvas.parentElement !== wpLayer) {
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
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        display: 'block'
      });
      wpLayer.appendChild(canvas);
      ctx = canvas.getContext('2d', { alpha: true });
      resizeCanvas();
    }
    return true;
  }

  function shouldAnimate() {
    if (destroyed || prefs.mode === 'off' || document.hidden || pausedByBlur) return false;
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

  let lastIsB = null;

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

    const { isDark, isB, profile } = getWallpaperState();
    if (lastIsB !== null && lastIsB !== isB) {
      initEntities();
    }
    lastIsB = isB;

    const vivid = prefs.mode === 'vivid';
    const metrics = getCoverMetrics();
    const glintSprites = isDark ? SPRITE_CACHE.glintsDark : SPRITE_CACHE.glintsLight;
    const petalSprites = isDark ? SPRITE_CACHE.petalsDark : SPRITE_CACHE.petalsLight;
    const dustPal = isDark ? DUST_DARK : DUST_LIGHT;

    // Update Vivid-mode random Meteor Shower (1–3 min interval, 12–25s duration)
    let showerIntensity = 0;
    if (vivid) {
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
      if (isOnCharacterFace(js.x, js.y)) continue;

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
      if (lp.y > h + 30 || lp.x < -30) {
        lilyPetals[i] = makeLilyPetal(false);
        continue;
      }
      if (isOnCharacterFace(lp.x, lp.y)) continue;

      const flip = 0.44 + 0.56 * Math.abs(Math.cos(now * lp.flipFreq + lp.flipPhase));
      const sprite = petalSprites[lp.spriteIdx % petalSprites.length];
      ctx.save();
      ctx.globalAlpha = lp.alpha;
      ctx.translate(lp.x, lp.y);
      ctx.rotate(lp.rot);
      ctx.scale(flip, 1);
      ctx.drawImage(sprite, -lp.size / 2, -lp.size / 2, lp.size, lp.size);
      ctx.restore();
    }

    // 7. Shooting Stars (55% Gold / 25% Violet / 20% Blue + Gemini Twins + Vivid +15% faster + 1–3 min Shower!)
    if (vivid && showerActive && showerIntensity > 0.05) {
      if (now >= nextShowerMeteorAt) {
        spawnShootingStar(now, true, true);
        const baseGap = 235 + Math.random() * 295;
        nextShowerMeteorAt = now + baseGap / Math.max(0.35, showerIntensity);
      }
    } else if (now >= nextMeteorAt) {
      spawnShootingStar(now, false, true);
      nextMeteorAt = now + (vivid ? 2520 + Math.random() * 1870 : 5400 + Math.random() * 3400);
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const m = shootingStars[i];
      const age = now - m.bornAt;
      if (age >= m.lifeMs) {
        shootingStars.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const prog = age / m.lifeMs;
      const env = prog < 0.16 ? prog / 0.16 : Math.max(0, 1 - (prog - 0.16) / 0.84);
      const alpha = env * (m.fromShower ? 0.96 : (vivid ? 0.92 : 0.82));
      const spd = Math.hypot(m.vx, m.vy) || 1;
      const tx = m.x - (m.vx / spd) * m.len;
      const ty = m.y - (m.vy / spd) * m.len;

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

      const skyBank = isDark ? SPRITE_CACHE.skyStarsDark : SPRITE_CACHE.skyStarsLight;
      const headSprite = m.colorIdx === 1 ? skyBank.yellow[2] : skyBank.white[2];
      const headSz = (vivid ? 28 : 22) * m.thickness;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(m.x, m.y);
      ctx.drawImage(headSprite, -headSz / 2, -headSz / 2, headSz, headSz);
      ctx.restore();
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
    if (!['soft', 'vivid', 'off'].includes(nextMode)) return;
    prefs.mode = nextMode;
    savePrefs(prefs);
    if (prefs.mode !== 'off' && w > 0 && h > 0) initEntities();
    syncState();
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

  function onCommand(e) {
    const d = e?.detail;
    if (!d) return;
    if (d.action === 'set-mode' && d.mode) {
      setMode(d.mode);
    } else if (d.action === 'query') {
      window.dispatchEvent(new CustomEvent('agy-star-motion-state', { detail: { mode: prefs.mode } }));
    } else if (d.action === 'sync') {
      syncState();
    } else if (d.action === 'trigger-shower' && prefs.mode === 'vivid') {
      startMeteorShower(performance.now());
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
    window.removeEventListener('agy-star-motion-command', onCommand);
    canvas?.remove();
    sheenCanvas?.remove();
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
    window.addEventListener('agy-star-motion-command', onCommand);

    syncState();
    retryTimer = setInterval(syncState, 1600);
    window.dispatchEvent(new CustomEvent('agy-star-motion-state', { detail: { mode: prefs.mode } }));
  }

  window[STATE_KEY] = {
    installed: true,
    doc: document,
    destroy,
    setMode,
    getMode: () => prefs.mode,
    triggerMeteorShower: () => {
      if (prefs.mode === 'vivid') startMeteorShower(performance.now());
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
