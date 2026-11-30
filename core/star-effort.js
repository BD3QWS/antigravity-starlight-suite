/* Bootstrapper for LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider (v1.4.0, MIT) */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (location.protocol === 'plugin:') return;

  // Clean up any legacy custom slider instance
  try { window.__agyStarEffortRuntimeV1?.destroy?.(); } catch (_) {}

  function bootOfficialSlider() {
    const mod = window.AntigravityCodexEffortSlider;
    if (!mod || typeof mod.installCodexEffortSlider !== 'function') return;
    if (!document.body) {
      setTimeout(bootOfficialSlider, 250);
      return;
    }
    try {
      if (window.__agCodexEffortSliderInstance && typeof window.__agCodexEffortSliderInstance.stop === 'function') {
        window.__agCodexEffortSliderInstance.stop();
      }
    } catch (_) {}
    try {
      mod.installCodexEffortSlider({ document, window });
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootOfficialSlider, { once: true });
  } else {
    bootOfficialSlider();
  }
})();
