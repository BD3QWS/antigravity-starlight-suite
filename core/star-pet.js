/* Antigravity Star Cat Pet Widget v4 (1:1 DSH manga oval thought bubble with bold line-art + real squish SFX + A3 :3 & HD coding chibi) */
(function (ASSETS, withZh) {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!ASSETS || typeof ASSETS !== 'object') return;
  if (location.protocol === 'plugin:') return;

  const t = (zh, en) => withZh === false ? en : zh;
  const SIZE_MIN = 72;
  const SIZE_MAX = 225;
  const STATE_KEY = '__agyStarPetRuntimeV5_8';
  const PREF_KEY = 'agyStarPetPrefsV3';
  for (const oldKey of ['__agyStarPetRuntimeV1', '__agyStarPetRuntimeV2', '__agyStarPetRuntimeV3', '__agyStarPetRuntimeV4', '__agyStarPetRuntimeV5', '__agyStarPetRuntimeV5_1', '__agyStarPetRuntimeV5_2', '__agyStarPetRuntimeV5_3', '__agyStarPetRuntimeV5_4', '__agyStarPetRuntimeV5_5', '__agyStarPetRuntimeV5_6', '__agyStarPetRuntimeV5_7', STATE_KEY]) {
    try { window[oldKey]?.destroy?.(); } catch (_) {}
  }

  const DEFAULT_PREFS = {
    visible: true,
    pack: 'bust',       // 'bust' (A3 cool-porcelain :3) | 'coding' (HD coding chibi)
    size: 108,          // 72..225 (continuous slider)
    bubbles: true,      // Manga oval thought bubble
    sfx: 'bubble',      // 'bubble' | 'wood' | 'off'
    volume: 50,         // 0..100
    dock: 'right',      // 'right' | 'left' | 'free'
    xRatio: 0.92,
    yRatio: 0.42
  };

  const SFX_MAP = {
    'bubble': { press: 'star_bubble_press', release: 'star_bubble_release', gain: 0.45 },
    'wood':   { press: 'star_wood_press',   release: 'star_wood_release',   gain: 0.45 }
  };

  const PET_LINES = [
    t("哦喵喵...", "Meow..."),
    t("终于上当了！", "Got you!"),
    t("写代码让我意识到时间是可以被浪费的...", "Coding is a very efficient way to lose track of time."),
    t("星语猫正在默默盯着你的每一行代码...", "I am quietly watching every line of code."),
    t("只要不运行测试，Bug 就处于量子叠加态。", "Until you run the tests, the bug is in superposition."),
    t("摸摸头，今天代码一次跑通喵 :3", "One head pat for a clean first run :3"),
    t("喝口水吧，屏幕都要被你盯穿了...", "Time for a sip of water and a screen break."),
    t("和隔壁鲸鱼娘一起在线监工中...", "My whale friend and I are keeping an eye on things."),
    t("捏起来手感不错吧，还想再捏一下？", "That felt squishy. Another squeeze?"),
    t("你知道吗，宇宙垃圾只增不减，这是内存泄漏。", "Space junk keeps piling up. Sounds like a memory leak.")
  ];

  const SAD_LINES = [
    t("别戳啦！呆毛要被戳歪了...", "Hey, mind the hair!"),
    t("呜...再戳我就躲起来了哦", "One more poke and I am hiding."),
    t("轻一点嘛，头都晕了...", "Gently, please. I am getting dizzy.")
  ];

  const DONE_LINES = [
    t("搞定啦喵 :3", "All done, meow :3"),
    t("写好啦，快来看看！", "Ready for you to review!"),
    t("任务完成，快夸夸我！", "Task complete. Did I do well?")
  ];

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
      const candidates = [
        window.localStorage?.getItem(PREF_KEY),
        readCookie(PREF_KEY),
        window.localStorage?.getItem('agyStarPetPrefsV2'),
        window.localStorage?.getItem('agyStarPetPrefsV1')
      ];
      for (const raw of candidates) {
        if (!raw) continue;
        try {
          const obj = JSON.parse(raw);
          if (!obj || typeof obj !== 'object') continue;
          if (!best || (Number(obj._ts) || 0) >= (Number(best._ts) || 0)) best = obj;
        } catch (_) {}
      }
      if (!best) return { ...DEFAULT_PREFS };
      return {
        visible: typeof best.visible === 'boolean' ? best.visible : DEFAULT_PREFS.visible,
        pack: best.pack === 'coding' ? 'coding' : 'bust',
        size: Number.isFinite(Number(best.size)) ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(Number(best.size)))) : DEFAULT_PREFS.size,
        bubbles: typeof best.bubbles === 'boolean' ? best.bubbles : DEFAULT_PREFS.bubbles,
        sfx: ['bubble', 'wood', 'off'].includes(best.sfx) ? best.sfx : DEFAULT_PREFS.sfx,
        volume: Number.isFinite(Number(best.volume)) ? Math.min(100, Math.max(0, Number(best.volume))) : DEFAULT_PREFS.volume,
        dock: ['right', 'left', 'free'].includes(best.dock) ? best.dock : DEFAULT_PREFS.dock,
        xRatio: Number.isFinite(Number(best.xRatio)) ? Math.min(1, Math.max(0, Number(best.xRatio))) : DEFAULT_PREFS.xRatio,
        yRatio: Number.isFinite(Number(best.yRatio)) ? Math.min(1, Math.max(0, Number(best.yRatio))) : DEFAULT_PREFS.yRatio
      };
    } catch (_) {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs(p) {
    const payload = JSON.stringify({ ...p, _ts: Date.now() });
    try { window.localStorage?.setItem(PREF_KEY, payload); } catch (_) {}
    writeCookie(PREF_KEY, payload);
    window.dispatchEvent(new CustomEvent('agy-star-pet-state', { detail: { visible: p.visible, pack: p.pack } }));
  }

  function detectDark() {
    const html = document.documentElement;
    const cls = (html.className || '').toLowerCase();
    const dt = (html.getAttribute('data-theme') || '').toLowerCase();
    if (dt === 'dark' || /\bdark\b/.test(cls)) return true;
    if (dt === 'light' || /\blight\b/.test(cls)) return false;
    const sample = document.querySelector('#root') || document.body;
    if (sample) {
      const col = getComputedStyle(sample).color || '';
      const m = col.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
      if (m) return (Number(m[1]) * 0.299 + Number(m[2]) * 0.587 + Number(m[3]) * 0.114) > 140;
    }
    return false;
  }

  // --- Real Recorded Audio Engine ---
  const audioPool = new Map();
  function playRealClip(assetKey, volume = 0.45) {
    const uri = ASSETS.sfx?.[assetKey];
    if (!uri) return;
    try {
      let slot = audioPool.get(assetKey);
      if (!slot) {
        slot = [new Audio(uri), new Audio(uri)];
        slot.idx = 0;
        audioPool.set(assetKey, slot);
      }
      const el = slot[slot.idx % slot.length];
      slot.idx = (slot.idx + 1) % slot.length;
      el.volume = Math.max(0, Math.min(1, volume));
      el.currentTime = 0;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (_) {}
  }

  function playSfx(phase) {
    if (prefs.sfx === 'off' || prefs.volume <= 0) return;
    const spec = SFX_MAP[prefs.sfx] || SFX_MAP['bubble'];
    if (!spec) return;
    // Calibrated gentle volume curve: new 50% exactly matches legacy 30% (1.9 * 0.6 = 1.14)
    const volScale = (prefs.volume / 100) * 1.14;
    const vol = Math.min(1, spec.gain * volScale);
    if (phase === 'press') {
      playRealClip(spec.press, vol);
    } else if (phase === 'release' || phase === 'done') {
      playRealClip(spec.release, vol);
    } else if (phase === 'sad') {
      playRealClip(spec.press, vol * 0.85);
    }
  }

  let prefs = loadPrefs();
  let styleEl = null;
  let hostEl = null;
  let spriteBox = null;
  let bubbleEl = null;
  let bubbleTextEl = null;
  let menuEl = null;
  let gearBtn = null;
  let bustImgs = {};
  let codingImg = null;

  let mood = 'idle';          // 'idle' | 'blink' | 'proud' | 'sad'
  let moodTimer = null;
  let codingPhase = 'idle';   // 'idle' | 'poke' | 'start' | 'busy' | 'think' | 'happy'
  let codingPhaseTimer = null;
  let workCycleTimer = null;
  let idleConfirmStreak = 0;
  let lastChatTextLen = -1;
  let lastChatChangeAt = 0;
  let blinkTimer = null;
  let blinkSubTimer = null;
  let bubbleTimer = null;
  let aiPollTimer = null;
  let wasGenerating = false;
  let menuOpen = false;
  let pokeTimes = [];
  let lastLineIdx = -1;
  let destroyed = false;

  // Dragging / squish state
  let dragging = false;
  let dragMoved = false;
  let pointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let origLeft = 0;
  let origTop = 0;

  function ensureStyle() {
    if (styleEl && styleEl.isConnected) return;
    styleEl = document.createElement('style');
    styleEl.id = 'agy-star-pet-style';
    styleEl.textContent = `
      #agy-star-pet-host {
        position: fixed !important;
        z-index: 2147482900 !important;
        user-select: none !important;
        -webkit-user-select: none !important;
        touch-action: none !important;
        pointer-events: auto !important;
        transition: opacity 0.22s ease, transform 0.18s ease !important;
      }
      #agy-star-pet-host.hidden {
        opacity: 0 !important;
        pointer-events: none !important;
        transform: scale(0.86) !important;
      }
      #agy-star-pet-host.dragging {
        transition: none !important;
      }
      #agy-star-pet-sprite {
        position: relative !important;
        cursor: grab !important;
        display: block !important;
        transform-origin: center bottom !important;
        filter: drop-shadow(0 6px 14px rgba(72, 46, 138, 0.22)) !important;
        transition: filter 0.18s ease, transform 0.12s cubic-bezier(0.22, 1.2, 0.36, 1) !important;
        animation: agyStarPetBreathe 3.4s ease-in-out infinite !important;
      }
      #agy-star-pet-host.pack-coding #agy-star-pet-sprite {
        animation: none !important;
      }
      #agy-star-pet-host.squished #agy-star-pet-sprite {
        animation: none !important;
        transform: scale(1.10, 0.85) !important;
        filter: drop-shadow(0 3px 8px rgba(96, 62, 185, 0.30)) !important;
      }
      #agy-star-pet-host.dragging #agy-star-pet-sprite {
        cursor: grabbing !important;
        animation: none !important;
        transform: scale(1.04) !important;
        filter: drop-shadow(0 10px 20px rgba(96, 62, 185, 0.34)) !important;
      }
      #agy-star-pet-sprite:hover {
        filter: drop-shadow(0 8px 18px rgba(122, 86, 224, 0.34)) !important;
      }
      #agy-star-pet-host #agy-star-pet-sprite.hop {
        animation: agyStarPetHop 0.44s cubic-bezier(0.22, 1.4, 0.36, 1) !important;
      }
      #agy-star-pet-host #agy-star-pet-sprite.wiggle {
        animation: agyStarPetWiggle 0.45s ease-in-out !important;
      }
      #agy-star-pet-sprite img {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        pointer-events: none !important;
        -webkit-user-drag: none !important;
      }
      #agy-star-pet-sprite .agy-bust-frame {
        position: absolute !important;
        inset: 0 !important;
        opacity: 0 !important;
      }
      #agy-star-pet-sprite .agy-bust-frame:first-child {
        position: relative !important;
      }
      #agy-star-pet-sprite .agy-bust-frame.active {
        opacity: 1 !important;
      }
      #agy-star-pet-gear {
        position: absolute !important;
        top: -6px !important;
        right: 2px !important;
        width: 22px !important;
        height: 22px !important;
        border-radius: 999px !important;
        border: 1px solid rgba(160, 138, 228, 0.38) !important;
        background: rgba(255, 255, 255, 0.80) !important;
        color: #4b3882 !important;
        backdrop-filter: blur(8px) !important;
        -webkit-backdrop-filter: blur(8px) !important;
        font-size: 12px !important;
        line-height: 20px !important;
        text-align: center !important;
        padding: 0 !important;
        cursor: pointer !important;
        opacity: 0 !important;
        transform: scale(0.88) !important;
        transition: opacity 0.18s ease, transform 0.18s ease !important;
        box-shadow: 0 2px 8px rgba(48, 30, 96, 0.16) !important;
      }
      #agy-star-pet-host.dark #agy-star-pet-gear {
        background: rgba(26, 22, 46, 0.82) !important;
        color: #e6dcff !important;
        border-color: rgba(180, 156, 255, 0.34) !important;
      }
      #agy-star-pet-host:hover #agy-star-pet-gear,
      #agy-star-pet-host.menu-open #agy-star-pet-gear {
        opacity: 0.94 !important;
        transform: scale(1) !important;
      }

      /* === 1:1 DSH Manga Oval Thought Cloud Bubble (SVG bold outline + merged bump + 2 oval dots) === */
      #agy-star-pet-bubble {
        position: absolute !important;
        bottom: calc(100% - 4px) !important;
        right: 26px !important;
        width: 176px !important;
        height: 152px !important;
        pointer-events: none !important;
        opacity: 0 !important;
        filter: drop-shadow(0 6px 14px rgba(46, 38, 90, 0.16)) !important;
        transform-origin: 86% 96% !important;
        transform: translateY(8px) scale(0.72) !important;
        transition: opacity 0.20s ease, transform 0.30s cubic-bezier(0.34, 1.48, 0.64, 1) !important;
      }
      #agy-star-pet-bubble.compact {
        width: 152px !important;
        height: 132px !important;
      }
      #agy-star-pet-host.left-side #agy-star-pet-bubble {
        right: auto !important;
        left: 26px !important;
        transform-origin: 14% 96% !important;
      }
      #agy-star-pet-bubble.show {
        opacity: 1 !important;
        transform: translateY(0) scale(1) !important;
      }
      #agy-star-pet-bubble .agy-bubble-svg {
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        display: block !important;
        overflow: visible !important;
      }
      #agy-star-pet-host.left-side #agy-star-pet-bubble .agy-bubble-svg {
        transform: scaleX(-1) !important;
      }
      #agy-star-pet-bubble .agy-pet-bubble-txt {
        position: absolute !important;
        top: 10% !important;
        left: 13% !important;
        right: 13% !important;
        height: 55% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        text-align: center !important;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Helvetica Neue", sans-serif !important;
        font-size: 13px !important;
        font-weight: 500 !important;
        line-height: 1.42 !important;
        color: #464e7a !important;
        word-break: break-word !important;
        overflow: hidden !important;
      }
      #agy-star-pet-bubble.long-text .agy-pet-bubble-txt {
        font-size: 11.5px !important;
        line-height: 1.35 !important;
        left: 11% !important;
        right: 11% !important;
      }
      #agy-star-pet-bubble.compact .agy-pet-bubble-txt {
        font-size: 14px !important;
        font-weight: 600 !important;
      }

      #agy-star-pet-menu {
        position: absolute !important;
        top: 50% !important;
        right: calc(100% + 10px) !important;
        transform: translateY(-50%) scale(0.95) !important;
        width: 232px !important;
        padding: 10px 11px !important;
        border-radius: 14px !important;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif !important;
        font-size: 12px !important;
        color: #2c2248 !important;
        background: rgba(252, 249, 255, 0.90) !important;
        border: 1px solid rgba(154, 132, 224, 0.34) !important;
        backdrop-filter: blur(18px) saturate(150%) !important;
        -webkit-backdrop-filter: blur(18px) saturate(150%) !important;
        box-shadow: 0 12px 30px rgba(56, 36, 114, 0.22) !important;
        opacity: 0 !important;
        pointer-events: none !important;
        transition: opacity 0.16s ease, transform 0.16s ease !important;
      }
      #agy-star-pet-host.left-side #agy-star-pet-menu {
        right: auto !important;
        left: calc(100% + 10px) !important;
      }
      #agy-star-pet-host.dark #agy-star-pet-menu {
        color: #efeaff !important;
        background: rgba(24, 20, 44, 0.92) !important;
        border-color: rgba(176, 152, 255, 0.28) !important;
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.48) !important;
      }
      #agy-star-pet-host.menu-open #agy-star-pet-menu {
        opacity: 1 !important;
        pointer-events: auto !important;
        transform: translateY(-50%) scale(1) !important;
      }
      #agy-star-pet-host.near-bottom #agy-star-pet-menu {
        top: auto !important;
        bottom: 0 !important;
        transform-origin: bottom right !important;
        transform: scale(0.95) !important;
      }
      #agy-star-pet-host.near-bottom.left-side #agy-star-pet-menu {
        transform-origin: bottom left !important;
      }
      #agy-star-pet-host.near-bottom.menu-open #agy-star-pet-menu {
        transform: scale(1) !important;
      }
      #agy-star-pet-host.near-top #agy-star-pet-menu {
        top: 0 !important;
        bottom: auto !important;
        transform-origin: top right !important;
        transform: scale(0.95) !important;
      }
      #agy-star-pet-host.near-top.left-side #agy-star-pet-menu {
        transform-origin: top left !important;
      }
      #agy-star-pet-host.near-top.menu-open #agy-star-pet-menu {
        transform: scale(1) !important;
      }
      .agy-pet-m-title {
        font-weight: 600 !important;
        font-size: 12px !important;
        margin-bottom: 6px !important;
        opacity: 0.94 !important;
      }
      .agy-pet-m-label {
        font-size: 11px !important;
        opacity: 0.72 !important;
        margin: 7px 0 4px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
      }
      .agy-pet-m-slider {
        width: 100% !important;
        height: 4px !important;
        margin: 2px 0 2px !important;
        accent-color: #845ef2 !important;
        cursor: pointer !important;
      }
      .agy-pet-m-row {
        display: flex !important;
        gap: 5px !important;
      }
      .agy-pet-m-grid {
        display: grid !important;
        grid-template-columns: 1fr 1fr !important;
        gap: 5px !important;
      }
      .agy-pet-m-btn {
        flex: 1 1 0 !important;
        padding: 5px 6px !important;
        border-radius: 8px !important;
        border: 1px solid rgba(154, 132, 224, 0.28) !important;
        background: rgba(255, 255, 255, 0.56) !important;
        color: inherit !important;
        font-size: 11px !important;
        cursor: pointer !important;
        text-align: center !important;
        transition: background 0.15s ease, border-color 0.15s ease !important;
      }
      #agy-star-pet-host.dark .agy-pet-m-btn {
        background: rgba(255, 255, 255, 0.08) !important;
        border-color: rgba(180, 156, 255, 0.22) !important;
      }
      .agy-pet-m-btn:hover {
        background: rgba(164, 132, 245, 0.22) !important;
      }
      .agy-pet-m-btn.active {
        background: rgba(132, 94, 242, 0.24) !important;
        border-color: rgba(132, 94, 242, 0.72) !important;
        font-weight: 600 !important;
      }
      .agy-pet-m-hint {
        margin-top: 8px !important;
        font-size: 10.5px !important;
        opacity: 0.62 !important;
        line-height: 1.35 !important;
      }
      @keyframes agyStarPetBreathe {
        0%, 100% { transform: translateY(0px) scaleY(1); }
        50% { transform: translateY(-2.5px) scaleY(1.016); }
      }
      @keyframes agyStarPetHop {
        0% { transform: scale(1.09, 0.86); }
        40% { transform: scale(0.95, 1.08) translateY(-10px); }
        72% { transform: scale(1.03, 0.97) translateY(1px); }
        100% { transform: scale(1, 1) translateY(0); }
      }
      @keyframes agyStarPetWiggle {
        0%, 100% { transform: rotate(0deg); }
        25% { transform: rotate(-6deg); }
        55% { transform: rotate(6deg); }
        80% { transform: rotate(-3deg); }
      }
    `;
    document.head.appendChild(styleEl);
  }

  function pickRandomLine(pool) {
    if (!pool.length) return '';
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === lastLineIdx) idx = (idx + 1) % pool.length;
    lastLineIdx = idx;
    return pool[idx];
  }

  function showBubble(text, durationMs = 3100) {
    if (!prefs.bubbles || !prefs.visible || !bubbleEl || !bubbleTextEl || !text) return;
    clearTimeout(bubbleTimer);
    bubbleTextEl.textContent = text;
    bubbleEl.classList.toggle('compact', text.length <= 8);
    bubbleEl.classList.toggle('long-text', text.length >= 19);
    bubbleEl.classList.add('show');
    bubbleTimer = setTimeout(() => {
      bubbleEl?.classList.remove('show');
    }, durationMs);
  }

  function triggerAnim(cls) {
    if (!spriteBox) return;
    spriteBox.classList.remove('hop', 'wiggle');
    void spriteBox.offsetWidth;
    spriteBox.classList.add(cls);
    setTimeout(() => spriteBox?.classList.remove(cls), 500);
  }

  function applyCodingSprite(phase, forceRestart = false) {
    if (!spriteBox || prefs.pack !== 'coding') return;
    const targetSrc = phase === 'poke'
      ? (ASSETS.coding_poke || ASSETS.coding_idle)
      : phase === 'start'
        ? (ASSETS.coding_start || ASSETS.coding_busy || ASSETS.coding_idle)
        : phase === 'busy'
          ? (ASSETS.coding_busy || ASSETS.coding_idle)
          : phase === 'think'
            ? (ASSETS.coding_think || ASSETS.coding_busy || ASSETS.coding_idle)
            : phase === 'happy'
              ? (ASSETS.coding_happy || ASSETS.coding_idle)
              : ASSETS.coding_idle;
    if (!forceRestart && codingImg && codingImg.getAttribute('data-phase') === phase) return;
    const nextImg = document.createElement('img');
    nextImg.alt = t("星语猫娘", "Starlight cat");
    nextImg.draggable = false;
    nextImg.setAttribute('data-phase', phase);
    nextImg.addEventListener('load', applyPosition, { once: true });
    nextImg.src = targetSrc;
    if (codingImg && codingImg.parentNode === spriteBox) {
      spriteBox.replaceChild(nextImg, codingImg);
    } else {
      spriteBox.innerHTML = '';
      spriteBox.appendChild(nextImg);
    }
    codingImg = nextImg;
  }

  function setCodingPhase(nextPhase, forceRestart = false) {
    codingPhase = nextPhase;
    if (prefs.pack === 'coding') {
      applyCodingSprite(nextPhase, forceRestart);
    }
  }

  function renderFrame() {
    if (!spriteBox) return;
    if (prefs.pack === 'bust') {
      const target = (mood === 'blink' || mood === 'proud') ? 'blink' : mood === 'sad' ? 'sad' : 'idle';
      for (const [k, img] of Object.entries(bustImgs)) {
        img.classList.toggle('active', k === target);
      }
    } else {
      applyCodingSprite(codingPhase, false);
    }
  }

  function setMood(nextMood, holdMs = 0) {
    clearTimeout(moodTimer);
    mood = nextMood;
    renderFrame();
    if (holdMs > 0) {
      moodTimer = setTimeout(() => {
        mood = 'idle';
        renderFrame();
      }, holdMs);
    }
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    clearTimeout(blinkSubTimer);
    if (destroyed) return;
    const wait = 2600 + Math.random() * 3800;
    blinkTimer = setTimeout(() => {
      if (destroyed) return;
      if (prefs.visible && prefs.pack === 'bust' && mood === 'idle') {
        mood = 'blink';
        renderFrame();
        blinkSubTimer = setTimeout(() => {
          if (mood === 'blink') {
            mood = 'idle';
            renderFrame();
          }
          if (Math.random() < 0.22 && prefs.visible && prefs.pack === 'bust' && mood === 'idle') {
            blinkSubTimer = setTimeout(() => {
              if (mood !== 'idle') return;
              mood = 'blink';
              renderFrame();
              blinkSubTimer = setTimeout(() => {
                if (mood === 'blink') {
                  mood = 'idle';
                  renderFrame();
                }
                scheduleBlink();
              }, 115);
            }, 130);
          } else {
            scheduleBlink();
          }
        }, 125);
      } else {
        scheduleBlink();
      }
    }, wait);
  }

  function rebuildSpriteDOM() {
    if (!spriteBox) return;
    if (hostEl) hostEl.classList.toggle('pack-coding', prefs.pack === 'coding');
    spriteBox.innerHTML = '';
    bustImgs = {};
    codingImg = null;
    spriteBox.style.width = `${prefs.size}px`;

    if (prefs.pack === 'bust') {
      for (const key of ['idle', 'blink', 'sad']) {
        const img = document.createElement('img');
        img.className = 'agy-bust-frame' + (key === 'idle' ? ' active' : '');
        img.alt = t("星语猫娘", "Starlight cat");
        img.draggable = false;
        img.addEventListener('load', applyPosition, { once: true });
        img.src = ASSETS['bust_' + key];
        spriteBox.appendChild(img);
        bustImgs[key] = img;
      }
    } else {
      for (const k of ['coding_idle', 'coding_poke', 'coding_start', 'coding_busy', 'coding_think', 'coding_happy']) {
        if (ASSETS[k]) {
          const pre = new Image();
          pre.src = ASSETS[k];
        }
      }
      codingPhase = wasGenerating ? 'busy' : 'idle';
      applyCodingSprite(codingPhase, true);
    }
    renderFrame();
  }

  function getPetMetrics() {
    const w = prefs.size;
    const measuredH = spriteBox?.offsetHeight || hostEl?.offsetHeight || 0;
    const fallbackRatio = prefs.pack === 'bust' ? (267 / 320) : (245 / 208);
    const h = measuredH > 20 ? measuredH : Math.round(w * fallbackRatio);
    return { w, h };
  }

  function applyPosition() {
    if (!hostEl) return;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 800;
    const { w, h } = getPetMetrics();
    const minTop = Math.min(36, Math.max(0, vh - h));
    const maxTop = Math.max(0, vh - h);
    const travelY = Math.max(0, maxTop - minTop);
    const top = prefs.yRatio >= 0.995
      ? maxTop
      : Math.round(Math.min(maxTop, Math.max(minTop, minTop + travelY * prefs.yRatio)));
    const maxLeft = Math.max(0, vw - w);
    let left;
    if (prefs.dock === 'right') {
      left = Math.max(0, vw - w - (prefs.pack === 'bust' ? 0 : 4));
    } else if (prefs.dock === 'left') {
      left = prefs.pack === 'bust' ? 0 : Math.min(4, maxLeft);
    } else {
      left = Math.round(Math.min(maxLeft, Math.max(0, maxLeft * prefs.xRatio)));
    }
    const centerY = top + h / 2;
    const menuHalf = 195;
    hostEl.style.left = `${left}px`;
    hostEl.style.top = `${top}px`;
    hostEl.classList.toggle('left-side', left + w / 2 < vw * 0.45);
    hostEl.classList.toggle('near-bottom', vh - centerY < menuHalf && top > 48);
    hostEl.classList.toggle('near-top', centerY < menuHalf && (vh - (top + h)) > 48);
  }

  function syncThemeAndMenu() {
    if (!hostEl) return;
    hostEl.classList.toggle('dark', detectDark());
    hostEl.classList.toggle('pack-coding', prefs.pack === 'coding');
    hostEl.classList.toggle('hidden', !prefs.visible);
    hostEl.classList.toggle('menu-open', menuOpen);
    if (!menuEl) return;
    for (const b of menuEl.querySelectorAll('[data-pack]')) {
      b.classList.toggle('active', b.getAttribute('data-pack') === prefs.pack);
    }
    const sizeVal = menuEl.querySelector('[data-role="size-val"]');
    const sizeSlider = menuEl.querySelector('[data-role="size-slider"]');
    if (sizeVal) sizeVal.textContent = `${prefs.size}px`;
    if (sizeSlider && Number(sizeSlider.value) !== prefs.size) sizeSlider.value = String(prefs.size);
    for (const b of menuEl.querySelectorAll('[data-sfx]')) {
      b.classList.toggle('active', b.getAttribute('data-sfx') === prefs.sfx);
    }
    for (const b of menuEl.querySelectorAll('[data-bub]')) {
      b.classList.toggle('active', (b.getAttribute('data-bub') === 'on') === prefs.bubbles);
    }
    const volVal = menuEl.querySelector('[data-role="vol-val"]');
    const volSlider = menuEl.querySelector('[data-role="vol-slider"]');
    if (volVal) volVal.textContent = `${prefs.volume}%`;
    if (volSlider && Number(volSlider.value) !== prefs.volume) volSlider.value = String(prefs.volume);
  }

  function handlePoke() {
    const now = Date.now();
    pokeTimes = pokeTimes.filter((t) => now - t < 3400);
    pokeTimes.push(now);

    if (pokeTimes.length >= 4) {
      pokeTimes = [];
      if (prefs.pack === 'bust') setMood('sad', 3200);
      triggerAnim('wiggle');
      playSfx('sad');
      showBubble(pickRandomLine(SAD_LINES), 4500);
    } else {
      if (prefs.pack === 'bust') {
        setMood('proud', 1400);
      } else if (!wasGenerating && (codingPhase === 'idle' || codingPhase === 'poke') && ASSETS.coding_poke) {
        clearTimeout(codingPhaseTimer);
        setCodingPhase('poke', true);
        codingPhaseTimer = setTimeout(() => {
          if (!destroyed && !wasGenerating && codingPhase === 'poke') setCodingPhase('idle', true);
        }, 3580);
      }
      triggerAnim('hop');
      playSfx('release');
      showBubble(pickRandomLine(PET_LINES), 4500);
    }
  }

  function scheduleWorkCycle(nextMode) {
    clearTimeout(workCycleTimer);
    if (destroyed || !wasGenerating || prefs.pack !== 'coding') return;
    if (nextMode === 'busy') {
      if (ASSETS.coding_start && codingPhase !== 'busy') {
        setCodingPhase('start', true);
        clearTimeout(codingPhaseTimer);
        codingPhaseTimer = setTimeout(() => {
          if (!destroyed && wasGenerating && prefs.pack === 'coding') {
            setCodingPhase('busy', true);
            if (ASSETS.coding_think) {
              workCycleTimer = setTimeout(() => scheduleWorkCycle('think'), 75000);
            }
          }
        }, 1320);
      } else {
        setCodingPhase('busy', true);
        if (ASSETS.coding_think) {
          workCycleTimer = setTimeout(() => scheduleWorkCycle('think'), 75000);
        }
      }
    } else if (nextMode === 'think' && ASSETS.coding_think) {
      setCodingPhase('think', true);
      workCycleTimer = setTimeout(() => scheduleWorkCycle('busy'), 6000);
    }
  }

  function getChatContentLength() {
    const scope = document.querySelector('.agy-sheet') || document.querySelector('main');
    return scope ? (scope.textContent || '').length : -1;
  }

  function isVisibleEl(el, minSize = 6, maxW = 240, maxH = 120) {
    if (!el) return false;
    if (el.closest('[role="dialog"], [role="menu"], [role="listbox"], #agy-star-pet-host, [data-agy-star-ui], [data-agy-star-sidebar]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < minSize || r.height < minSize || r.width > maxW || r.height > maxH) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05;
  }

  function isVisibleEnabledBtn(el) {
    if (!el || el.disabled) return false;
    if (el.getAttribute('aria-disabled') === 'true') return false;
    return isVisibleEl(el, 14, 180, 80);
  }

  function parseAlpha(bg) {
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return 0;
    const m = bg.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/);
    return m ? (m[1] === undefined ? 1 : parseFloat(m[1])) : 0;
  }

  function getReactFiber(el) {
    if (!el || typeof el !== 'object') return null;
    for (const k of Object.keys(el)) {
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) return el[k];
    }
    return null;
  }

  function parseOfficialRunStateValue(val) {
    if (typeof val === 'string') {
      const u = val.toUpperCase();
      if (u === 'RUN_STATE_RUNNING' || u === 'RUN_STATE_CANCELLING' || u === 'CASCADE_RUN_STATUS_RUNNING' || u === 'RUNNING' || u === 'STREAMING' || u === 'IN_PROGRESS') {
        return true;
      }
      if (u === 'RUN_STATE_IDLE' || u === 'CASCADE_RUN_STATUS_IDLE' || u === 'IDLE' || u === 'COMPLETED' || u === 'DONE') {
        return false;
      }
    }
    return null;
  }

  function readOfficialRunStateFromFiber() {
    try {
      const anchors = [
        document.querySelector('.surface-composer'),
        document.querySelector('.agy-sheet'),
        document.querySelector('main')
      ].filter(Boolean);
      const visitedFibers = new Set();
      const visitedObjs = new Set();

      const inspectObj = (obj, depth) => {
        if (!obj || typeof obj !== 'object' || depth > 2 || visitedObjs.has(obj)) return null;
        visitedObjs.add(obj);
        for (const k of ['runState', 'cascadeStatus', 'runStatus', 'executionStatus', 'turnStatus']) {
          if (k in obj) {
            const parsed = parseOfficialRunStateValue(obj[k]);
            if (parsed !== null) return { known: true, active: parsed, reason: 'fiber:' + k + '=' + obj[k] };
          }
        }
        for (const k of ['isRunning', 'isStreaming', 'isGenerating', 'isCascadeRunning', 'isExecuting']) {
          if (typeof obj[k] === 'boolean') {
            return { known: true, active: obj[k], reason: 'fiber:' + k + '=' + obj[k] };
          }
        }
        for (const k of ['state', 'conversation', 'activeConversation', 'cascade', 'currentCascade', 'value', 'data']) {
          if (k in obj && obj[k] && typeof obj[k] === 'object') {
            const sub = inspectObj(obj[k], depth + 1);
            if (sub) return sub;
          }
        }
        return null;
      };

      for (const anchor of anchors) {
        let cur = getReactFiber(anchor);
        for (let step = 0; cur && step < 180; step += 1, cur = cur.return) {
          if (visitedFibers.has(cur)) break;
          visitedFibers.add(cur);
          if (cur.memoizedProps) {
            const r = inspectObj(cur.memoizedProps, 0);
            if (r) return r;
          }
          let st = cur.memoizedState;
          for (let hs = 0; st && hs < 20; hs += 1, st = st.next) {
            if (st.memoizedState && typeof st.memoizedState === 'object') {
              const r = inspectObj(st.memoizedState, 0);
              if (r) return r;
            }
          }
        }
      }
    } catch (_) {}
    return { known: false, active: false, reason: 'fiber-miss' };
  }

  function detectAIState() {
    const official = readOfficialRunStateFromFiber();
    if (official.known) {
      return { active: official.active, official: true, reason: official.reason };
    }

    const now = Date.now();
    const curLen = getChatContentLength();
    if (lastChatTextLen >= 0 && curLen !== lastChatTextLen && curLen > 0) {
      lastChatChangeAt = now;
    }
    lastChatTextLen = curLen;

    const explicit = document.querySelectorAll(
      'button[aria-label*="Stop" i], button[aria-label*="Cancel" i], button[aria-label*="停止"], button[aria-label*="取消"], button[aria-label*="中断"], button[title*="Stop" i], button[title*="Cancel" i], button[title*="停止"], [data-testid*="stop"], [data-testid*="cancel-stream"], [data-tooltip-id*="stop" i], [data-tooltip-id*="cancel" i]'
    );
    for (const btn of explicit) {
      if (!isVisibleEnabledBtn(btn)) continue;
      const meta = ((btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '') + ' ' + (btn.getAttribute('data-testid') || '')).toLowerCase();
      if (/debug|调试|record|录制|voice|语音|dictat/.test(meta)) continue;
      return { active: true, official: false, reason: 'explicit-btn:' + meta.slice(0, 40) };
    }

    const composers = document.querySelectorAll('.surface-composer, form');
    for (const comp of composers) {
      const inp = comp.querySelector('textarea, [contenteditable="true"]');
      const inputEmpty = inp ? ((inp.value ?? inp.textContent ?? '').trim().length === 0) : false;
      const compRect = comp.getBoundingClientRect();
      for (const btn of comp.querySelectorAll('button, [role="button"]')) {
        if (!isVisibleEnabledBtn(btn)) continue;
        const label = ((btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '') + ' ' + (btn.textContent || '')).trim();
        if (/send|发送|submit|提交|attach|上传|add|新增|mic|语音|model|模型|mode|模式|plus|添加|voice|image|图片|mention|引用/i.test(label)) continue;
        if (/^(stop|cancel|abort|停止|取消|中断)$/i.test(label)) {
          return { active: true, official: false, reason: 'composer-label:' + label };
        }
        const br = btn.getBoundingClientRect();
        if (br.width >= 20 && br.width <= 48 && br.height >= 20 && br.height <= 48) {
          for (const sq of btn.querySelectorAll('div, span')) {
            const sr = sq.getBoundingClientRect();
            if (sr.width >= 5 && sr.width <= 16 && sr.height >= 5 && sr.height <= 16 && Math.abs(sr.width - sr.height) <= 2.5) {
              const scs = getComputedStyle(sq);
              const rad = parseFloat(scs.borderTopLeftRadius || '0');
              if (rad <= 5 && parseAlpha(scs.backgroundColor) >= 0.45) {
                return { active: true, official: false, reason: 'composer-div-square' };
              }
            }
          }
          const rect = btn.querySelector('svg rect');
          if (rect) {
            const rr = rect.getBoundingClientRect();
            if (rr.width >= 5 && rr.height >= 5 && Math.abs(rr.width - rr.height) <= 2.5) {
              return { active: true, official: false, reason: 'composer-svg-rect' };
            }
          }
          if (inputEmpty && compRect.width > 120 && br.right >= compRect.right - 28 && br.bottom >= compRect.bottom - 28) {
            const bcs = getComputedStyle(btn);
            if (parseAlpha(bcs.backgroundColor) >= 0.6) {
              return { active: true, official: false, reason: 'composer-empty-active-primary' };
            }
          }
        }
      }
    }

    const chatRoots = document.querySelectorAll('.agy-sheet, main, [aria-label="Agent response"], [aria-label="智能体回复"]');
    const LIVE_RE = /^(Thinking|Working|Generating|Running|Analyzing|Searching|Reading|Writing|Editing|Checking|Exploring|Invoking|Starting|Loading|思考中|工作中|正在思考|正在生成|正在运行|正在分析|正在读取|正在编辑|正在检查|正在探索|正在调用|正在搜索|正在加载)(\.{0,3}|…)?$/i;
    for (const scope of chatRoots) {
      if (scope.closest('[data-agy-star-sidebar], [role="dialog"]')) continue;
      for (const sp of scope.querySelectorAll('.animate-spin, [class*="animate-spin"]')) {
        if (isVisibleEl(sp, 8, 44, 44)) {
          return { active: true, official: false, reason: 'chat-spinner' };
        }
      }
      for (const el of scope.querySelectorAll('span, div, p')) {
        if (el.children.length > 0) continue;
        const txt = (el.textContent || '').trim();
        if (txt.length < 2 || txt.length > 26) continue;
        if (LIVE_RE.test(txt) && isVisibleEl(el, 10, 260, 48)) {
          return { active: true, official: false, reason: 'live-status:' + txt };
        }
      }
    }

    if (wasGenerating && lastChatChangeAt > 0 && (now - lastChatChangeAt) < 3000) {
      return { active: true, official: false, reason: 'chat-text-growing' };
    }
    return { active: false, official: false, reason: 'idle' };
  }

  function pollAIState() {
    if (destroyed || !prefs.visible) return;
    const st = detectAIState();
    window.__agyStarPetLastAI = st;
    const generating = st.active;

    if (generating) {
      idleConfirmStreak = 0;
      if (!wasGenerating) {
        wasGenerating = true;
        clearTimeout(codingPhaseTimer);
        clearTimeout(workCycleTimer);
        if (prefs.pack === 'coding') {
          scheduleWorkCycle('busy');
        }
      }
      return;
    }

    const needStreak = st.official ? 1 : 5;
    if (wasGenerating) {
      idleConfirmStreak += 1;
      if (idleConfirmStreak < needStreak) return;
      idleConfirmStreak = 0;
      wasGenerating = false;
      clearTimeout(codingPhaseTimer);
      clearTimeout(workCycleTimer);
      if (prefs.pack === 'coding') {
        setCodingPhase('happy', true);
        codingPhaseTimer = setTimeout(() => {
          if (!destroyed && !wasGenerating && codingPhase === 'happy') setCodingPhase('idle', true);
        }, 1820);
      } else {
        setMood('proud', 1800);
      }
      triggerAnim('hop');
      playSfx('done');
      showBubble(pickRandomLine(DONE_LINES), 5500);
    } else if (prefs.pack === 'coding' && (codingPhase === 'busy' || codingPhase === 'start' || codingPhase === 'think')) {
      clearTimeout(codingPhaseTimer);
      clearTimeout(workCycleTimer);
      setCodingPhase('idle', true);
    }
  }

  function buildDOM() {
    if (hostEl && hostEl.isConnected) return;
    hostEl = document.createElement('div');
    hostEl.id = 'agy-star-pet-host';
    hostEl.setAttribute('data-agy-star-ui', '1');
    hostEl.setAttribute('data-agy-hans-ui', '1');

    // 1:1 DSH Manga Oval Thought Cloud Bubble using crisp layered SVG (no inner seam!)
    bubbleEl = document.createElement('div');
    bubbleEl.id = 'agy-star-pet-bubble';
    bubbleEl.innerHTML = `
      <svg class="agy-bubble-svg" viewBox="0 0 200 172" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g fill="#2e265a" stroke="#2e265a" stroke-width="7.5" stroke-linejoin="round">
          <ellipse cx="96" cy="64" rx="88" ry="54" />
          <ellipse cx="136" cy="114" rx="15" ry="10.5" />
        </g>
        <g fill="#ffffff">
          <ellipse cx="96" cy="64" rx="88" ry="54" />
          <ellipse cx="136" cy="114" rx="15" ry="10.5" />
        </g>
        <ellipse cx="152" cy="138" rx="10.5" ry="6.8" fill="#ffffff" stroke="#2e265a" stroke-width="4.2" />
        <ellipse cx="166" cy="156" rx="6.2" ry="4.2" fill="#ffffff" stroke="#2e265a" stroke-width="3.6" />
      </svg>
      <div class="agy-pet-bubble-txt"></div>
    `;
    bubbleTextEl = bubbleEl.querySelector('.agy-pet-bubble-txt');

    spriteBox = document.createElement('div');
    spriteBox.id = 'agy-star-pet-sprite';
    spriteBox.title = t("捏一捏摸摸头 · 拖动挪位置 · 右键打开设置", "Click to pet · Drag to move · Right-click for settings");

    gearBtn = document.createElement('button');
    gearBtn.id = 'agy-star-pet-gear';
    gearBtn.type = 'button';
    gearBtn.textContent = '⋯';
    gearBtn.title = t("星语猫娘设置", "Starlight pet settings");

    menuEl = document.createElement('div');
    menuEl.id = 'agy-star-pet-menu';
    menuEl.innerHTML = `
      <div class="agy-pet-m-title">✦ ${t("星语猫娘挂件", "Starlight pet")}</div>
      <div class="agy-pet-m-label">${t("外观款式", "Appearance")}</div>
      <div class="agy-pet-m-row">
        <button type="button" class="agy-pet-m-btn" data-pack="bust">${t("冷白大头 :3", "Classic :3")}</button>
        <button type="button" class="agy-pet-m-btn" data-pack="coding">${t("Q版敲代码", "Coding cat")}</button>
      </div>
      <div class="agy-pet-m-label">${t("捏捏乐音效", "Sound effect")}</div>
      <div class="agy-pet-m-row">
        <button type="button" class="agy-pet-m-btn" data-sfx="bubble">${t("气泡轻弹", "Bubble")}</button>
        <button type="button" class="agy-pet-m-btn" data-sfx="wood">${t("木质轻敲", "Wood tap")}</button>
        <button type="button" class="agy-pet-m-btn" data-sfx="off">${t("静音", "Mute")}</button>
      </div>
      <div class="agy-pet-m-label"><span>${t("音效音量", "Sound volume")}</span><span data-role="vol-val">${prefs.volume}%</span></div>
      <input type="range" class="agy-pet-m-slider" data-role="vol-slider" min="0" max="100" step="5" value="${prefs.volume}" />
      <div class="agy-pet-m-label"><span>${t("挂件尺寸", "Size")}</span><span data-role="size-val">${prefs.size}px</span></div>
      <input type="range" class="agy-pet-m-slider" data-role="size-slider" min="72" max="225" step="1" value="${prefs.size}" />
      <div class="agy-pet-m-label">${t("漫画思考气泡", "Comic bubbles")}</div>
      <div class="agy-pet-m-row">
        <button type="button" class="agy-pet-m-btn" data-bub="on">${t("开启", "On")}</button>
        <button type="button" class="agy-pet-m-btn" data-bub="off">${t("关闭", "Off")}</button>
      </div>
      <div class="agy-pet-m-label">${t("位置与显示", "Position and visibility")}</div>
      <div class="agy-pet-m-row">
        <button type="button" class="agy-pet-m-btn" data-act="dock-right">${t("贴回右侧", "Dock right")}</button>
        <button type="button" class="agy-pet-m-btn" data-act="hide">${t("暂时隐藏", "Hide pet")}</button>
      </div>
      <div class="agy-pet-m-hint">${t("按住有捏捏回弹 · ⌘⇧M 随时呼出/隐藏", "Hold to squeeze · Ctrl/Cmd+Shift+M toggles the pet")}</div>
    `;

    hostEl.appendChild(bubbleEl);
    hostEl.appendChild(spriteBox);
    hostEl.appendChild(gearBtn);
    hostEl.appendChild(menuEl);
    document.body.appendChild(hostEl);

    rebuildSpriteDOM();
    applyPosition();
    syncThemeAndMenu();

    spriteBox.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      dragMoved = false;
      pointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      const rect = hostEl.getBoundingClientRect();
      origLeft = rect.left;
      origTop = rect.top;
      try { spriteBox.setPointerCapture(pointerId); } catch (_) {}
      hostEl.classList.add('squished');
      playSfx('press');
    });

    spriteBox.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (!dragMoved && Math.hypot(dx, dy) >= 5) {
        dragMoved = true;
        hostEl.classList.remove('squished');
        hostEl.classList.add('dragging');
        if (menuOpen) {
          menuOpen = false;
          syncThemeAndMenu();
        }
      }
      if (!dragMoved) return;
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const { w, h } = getPetMetrics();
      const minTop = Math.min(36, Math.max(0, vh - h));
      const maxTop = Math.max(0, vh - h);
      const nx = Math.min(Math.max(0, vw - w), Math.max(0, origLeft + dx));
      const ny = Math.min(maxTop, Math.max(minTop, origTop + dy));
      hostEl.style.left = `${nx}px`;
      hostEl.style.top = `${ny}px`;
      hostEl.classList.toggle('left-side', nx + w / 2 < vw * 0.45);
    });

    const endDrag = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      hostEl.classList.remove('dragging', 'squished');
      try { spriteBox.releasePointerCapture(pointerId); } catch (_) {}
      if (!dragMoved) {
        handlePoke();
        return;
      }
      const rect = hostEl.getBoundingClientRect();
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const { w, h } = getPetMetrics();
      const maxLeft = Math.max(0, vw - w);
      const minTop = Math.min(36, Math.max(0, vh - h));
      const maxTop = Math.max(0, vh - h);
      const travelY = Math.max(0, maxTop - minTop);
      if (vw - rect.right <= 28) {
        prefs.dock = 'right';
      } else if (rect.left <= 28) {
        prefs.dock = 'left';
      } else {
        prefs.dock = 'free';
        prefs.xRatio = maxLeft > 0 ? Number((Math.min(maxLeft, Math.max(0, rect.left)) / maxLeft).toFixed(4)) : 0;
      }
      if (maxTop - rect.top <= 16) {
        prefs.yRatio = 1;
      } else {
        prefs.yRatio = travelY > 0 ? Number((Math.min(travelY, Math.max(0, rect.top - minTop)) / travelY).toFixed(4)) : 1;
      }
      savePrefs(prefs);
      applyPosition();
    };

    spriteBox.addEventListener('pointerup', endDrag);
    spriteBox.addEventListener('pointercancel', endDrag);

    spriteBox.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      menuOpen = !menuOpen;
      syncThemeAndMenu();
    });

    gearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menuOpen = !menuOpen;
      syncThemeAndMenu();
    });

    const volSliderEl = menuEl.querySelector('[data-role="vol-slider"]');
    if (volSliderEl) {
      volSliderEl.addEventListener('input', (e) => {
        e.stopPropagation();
        prefs.volume = Number(e.target.value);
        savePrefs(prefs);
        syncThemeAndMenu();
      });
      volSliderEl.addEventListener('change', (e) => {
        e.stopPropagation();
        if (prefs.sfx !== 'off' && prefs.volume > 0) {
          playSfx('release');
        }
      });
    }

    const sizeSliderEl = menuEl.querySelector('[data-role="size-slider"]');
    if (sizeSliderEl) {
      sizeSliderEl.addEventListener('input', (e) => {
        e.stopPropagation();
        const nextSize = Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(Number(e.target.value))));
        if (!Number.isFinite(nextSize)) return;
        prefs.size = nextSize;
        if (spriteBox) spriteBox.style.width = `${prefs.size}px`;
        savePrefs(prefs);
        applyPosition();
        syncThemeAndMenu();
      });
      sizeSliderEl.addEventListener('change', (e) => {
        e.stopPropagation();
        savePrefs(prefs);
      });
    }

    menuEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.hasAttribute('data-pack')) {
        prefs.pack = btn.getAttribute('data-pack');
        savePrefs(prefs);
        rebuildSpriteDOM();
        applyPosition();
        syncThemeAndMenu();
        setMood('proud', 1500);
        triggerAnim('hop');
        playSfx('release');
      } else if (btn.hasAttribute('data-sfx')) {
        prefs.sfx = btn.getAttribute('data-sfx');
        savePrefs(prefs);
        syncThemeAndMenu();
        if (prefs.sfx !== 'off') {
          playSfx('press');
          setTimeout(() => playSfx('release'), 140);
        }
      } else if (btn.hasAttribute('data-bub')) {
        prefs.bubbles = btn.getAttribute('data-bub') === 'on';
        savePrefs(prefs);
        syncThemeAndMenu();
        if (prefs.bubbles) showBubble(t("漫画气泡打开啦 :3", "Comic bubbles are on :3"), 2400);
      } else if (btn.getAttribute('data-act') === 'dock-right') {
        prefs.dock = 'right';
        prefs.yRatio = 0.42;
        savePrefs(prefs);
        applyPosition();
        menuOpen = false;
        syncThemeAndMenu();
      } else if (btn.getAttribute('data-act') === 'hide') {
        prefs.visible = false;
        menuOpen = false;
        savePrefs(prefs);
        syncThemeAndMenu();
      }
    });
  }

  function toggleVisible(forceVal) {
    prefs.visible = typeof forceVal === 'boolean' ? forceVal : !prefs.visible;
    if (!prefs.visible) menuOpen = false;
    savePrefs(prefs);
    syncThemeAndMenu();
    if (prefs.visible) {
      applyPosition();
      setMood('proud', 1500);
      triggerAnim('hop');
      playSfx('release');
      showBubble(t("哦喵喵...回来啦！", "Meow, I am back!"), 2400);
    }
  }

  function onDocClick(e) {
    if (menuOpen && hostEl && !hostEl.contains(e.target)) {
      menuOpen = false;
      syncThemeAndMenu();
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && menuOpen) {
      menuOpen = false;
      syncThemeAndMenu();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleVisible();
    }
  }

  function onResize() {
    applyPosition();
  }

  function onCommand(e) {
    const cmd = e?.detail?.action;
    if (cmd === 'toggle') toggleVisible();
    else if (cmd === 'show') toggleVisible(true);
    else if (cmd === 'hide') toggleVisible(false);
    else if (cmd === 'query') {
      window.dispatchEvent(new CustomEvent('agy-star-pet-state', { detail: { visible: prefs.visible, pack: prefs.pack } }));
    }
  }

  function destroy() {
    destroyed = true;
    clearTimeout(moodTimer);
    clearTimeout(codingPhaseTimer);
    clearTimeout(workCycleTimer);
    clearTimeout(blinkTimer);
    clearTimeout(blinkSubTimer);
    clearTimeout(bubbleTimer);
    clearInterval(aiPollTimer);
    document.removeEventListener('click', onDocClick);
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('agy-star-pet-command', onCommand);
    hostEl?.remove();
    styleEl?.remove();
    delete window[STATE_KEY];
  }

  function boot() {
    if (!document.body) {
      setTimeout(boot, 300);
      return;
    }
    ensureStyle();
    buildDOM();
    scheduleBlink();
    aiPollTimer = setInterval(pollAIState, 650);
    document.addEventListener('click', onDocClick);
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('resize', onResize);
    window.addEventListener('agy-star-pet-command', onCommand);
    setTimeout(syncThemeAndMenu, 600);
    window.dispatchEvent(new CustomEvent('agy-star-pet-state', { detail: { visible: prefs.visible, pack: prefs.pack } }));
  }

  window[STATE_KEY] = {
    installed: true,
    doc: document,
    destroy,
    toggle: toggleVisible,
    isVisible: () => prefs.visible
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(/*__AGY_STAR_PET_ASSETS__*/);
