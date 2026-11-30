<div align="center">

# ✦ Antigravity Starlight Suite

**Non-invasive Starlight Theme, Dynamic Celestial Canvas, Cat-Girl Pet, Reasoning Effort Slider & Optional `zh-CN` Localization Suite for Google Antigravity**

> **License Scope**: Code is **MIT** / Character & artwork assets are **non-commercial** (see [`NOTICE.md`](./NOTICE.md)) · **Security**: Local CDP port binds strictly to **`127.0.0.1`** (never exposed to LAN or Internet)

[![License: MIT](https://img.shields.io/badge/License-MIT_(Code)-7c5cff.svg)](./LICENSE)
[![Zero Invasive](https://img.shields.io/badge/Injection-100%25_Zero--Invasive_CDP-38bdf8.svg)](#how-it-works)
[![i18n](https://img.shields.io/badge/Localization-Optional_zh--CN_Pack-f472b6.svg)](#installation)
[![Platform](https://img.shields.io/badge/Platform-macOS_(Stable)_%7C_Windows_(Beta_·_Smoke--Tested)-a855f7.svg)](#installation)

English | [简体中文](./README.md)

</div>

---

## 🖼️ Live Preview · Signature Combos

> **Recommended Combos**: **Twilight Star Sea + Vivid** (dazzling twin meteors & optical sky) & **Lavender Star Sea + Soft** (calm sanctuary for all-day focus)

| 🌌 Twilight Star Sea + Vivid | 🌸 Lavender Star Sea + Soft |
| :---: | :---: |
| ![Twilight Star Sea + Vivid Preview](./docs/preview/starlight-dark-vivid.webp) | ![Lavender Star Sea + Soft Preview](./docs/preview/starlight-light-soft.webp) |

---

## ✨ What's Inside (`v0.1.0`)

One zero-dependency, **100% non-invasive** suite that transforms Google Antigravity's desktop UI via local Chrome DevTools Protocol (CDP) runtime injection — **never touching `Antigravity.app`, `Antigravity.exe`, or `app.asar`**.

### 1. Four-Piece Starlight Wallpaper, Auto Dark-Ink & Live Quota Slogans (`star-skin.js`)
- **4 curated HD WebP presets** in a clean 2×2 switcher:
  - **Lavender Star Sea** (`a-light`, *Recommended Default*)
  - **Twilight Star Sea** (`a-dark`, *Recommended*)
  - **Lavender Close-Up** (`b-light`, edge-guided anime line-art sharpening)
  - **Twilight Close-Up** (`b-dark`, edge-guided anime line-art sharpening)
- **Dual Surface Modes**: switch freely between **Frosted Bubbles** (per-paragraph readability glass) and **Full Transparent** (zero backdrop clutter).
- **Wallpaper-Driven Auto Dark-Ink Engine**: switching to dark wallpapers while Antigravity is in Light Mode automatically shifts glass surfaces to deep translucent violet, adapts neutral dark text/icons while preserving diff greens/reds (`+108` / `-18`), darkens approval modals with real-background luminance guards, and eliminates nested list boxes.
- **Live Quota-Aware Welcome Slogans (5 Dynamic Tiers)**: reads real-time remaining model quota via React Fiber and automatically adapts the welcome greeting across 5 poetic starlight tiers (**hover to see exact remaining percentage**, click to toggle Photo Mode `"星穹无界，逸想成真"`, or preview all 5 tiers from the switcher panel):
  - `80%+` → `星光就绪，今天想构建些什么？`
  - `50%–79%` → `星轨正明，前路皆可驰骋`
  - `20%–49%` → `星河未央，灵感仍在巡航`
  - `1%–19%` → `星辉尚存，尚可逆流而上`
  - `0%` → `长夜无星，唯有静待天明`

### 2. Real-Time Dynamic Starlight Canvas (`star-motion.js`)
- **Anchored Optical Starfield**: 4× supersampled offscreen optical stars (no harsh `+` crosses), 61% upper sky / 39% lower sky, 50% warm starlight gold / 50% moon-white.
- **Artist-Replica Prism Stars & Lily Petals**: cold-violet (50%), ice-blue (25%), and champagne moon-white (25%) concave 4-point prism stars + gold-rimmed 5-point stars + floating lily petals.
- **Shooting Stars, Gemini Twin Meteors & Triple Showers**: 55% gold / 25% violet / 20% blue trails; **Soft** (calm work mode), **Vivid** (with 1–3 min random meteor showers & rare tri-color triple meteors), and **Off**.
- **Battery-Friendly**: 30fps cap, DPR ≤ 1.5, **0% CPU when window loses focus**.

### 3. Interactive Cat-Girl Desktop Pet (`star-pet.js`)
- **Two Switchable Styles**: cool-porcelain `:3` blinking portrait + 120-frame animated coding chibi.
- **Crisp Layered SVG Manga Thought Bubbles**: react to pokes and celebrate when AI finishes generating.
- **Clean Open SFX**: calibrated gentle volume curve with **Bubble Pop**, **Wooden Tap**, or **Mute**; free drag + edge docking.

### 4. Built-in Optional `zh-CN` Localization & Reasoning Effort Slider
- **Optional Simplified Chinese (`zh-CN`) UI Pack (`--with-zh` / `-WithZh`)**: full runtime-only Chinese localization covering menus, settings, permission prompts, relative timestamps, and common labels — zero extra Chinese patches needed and zero modifications to official binaries. Omit the flag to keep the native English UI.
- **Reasoning Effort Slider**: bundles MIT-licensed [`antigravity-Codex-Claude-effort-slider`](https://github.com/LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider) (v1.4.0).

---

## ⌨️ Boss Keys & Shortcuts

| Shortcut (macOS / Windows) | Action |
| --- | --- |
| `Cmd+Shift+B` / `Ctrl+Shift+B` | Cycle wallpapers & instant toggle off |
| `Cmd+Shift+M` / `Ctrl+Shift+M` | Instant hide/show cat-girl pet widget |
| Bottom-right **✦ Pill** | Open skin panel (wallpapers, glass mode, opacity, dynamic starlight, slogans) |
| Right-click pet or **`⋯`** | Open pet settings (style, SFX, volume, size, thought bubble, dock) |

---

## 🚀 Installation

### Prerequisites
- **Node.js >= 18** (zero `npm install` needed — uses only Node.js standard library)
- **Google Antigravity** installed

### macOS (Stable)

```bash
git clone https://github.com/dqliming/antigravity-starlight-suite.git
cd antigravity-starlight-suite

# Standard install (English UI + full Starlight Suite)
./install.sh

# Or include optional Simplified Chinese UI pack + Desktop shortcut:
./install.sh --with-zh --desktop
```

Quit any running Antigravity (`Cmd+Q`), then launch with:
```bash
~/.local/bin/agy-starlight
```

**Uninstall cleanly:**
```bash
./uninstall.sh
```

### Windows (Beta · Smoke-Tested)

Open PowerShell in the cloned folder:
```powershell
git clone https://github.com/dqliming/antigravity-starlight-suite.git
cd antigravity-starlight-suite

# Standard install (creates silent "Antigravity Starlight" Desktop shortcut)
powershell -ExecutionPolicy Bypass -File .\windows\install.ps1

# Or include optional Simplified Chinese UI pack:
powershell -ExecutionPolicy Bypass -File .\windows\install.ps1 -WithZh
```

Quit any running Antigravity completely, then double-click **`Antigravity Starlight`** on your Desktop.

**Uninstall cleanly:**
```powershell
powershell -ExecutionPolicy Bypass -File .\windows\uninstall.ps1
```

### Custom Build Options

You can compile a customized single-file overlay bundle directly:
```bash
node scripts/build-bundle.mjs --with-zh --no-pet --out dist/custom.js
node scripts/launch-starlight.mjs --bundle dist/custom.js
```

---

## 🔒 How It Works (100% Zero-Invasive)

1. `scripts/build-bundle.mjs` packs core JS engines and WebP/WAV assets into one self-contained local JS file (`dist/starlight-bundle.js`) and runs `node --check` verification.
2. `scripts/launch-starlight.mjs` launches your official Antigravity binary with `--remote-debugging-address=127.0.0.1 --remote-debugging-port=9229` (**strictly bound to loopback `127.0.0.1` — never reachable from LAN or public networks**) and injects the runtime overlay via Chrome DevTools Protocol (`Page.addScriptToEvaluateOnNewDocument` + `Runtime.evaluate`).
3. **Official binaries, `app.asar`, and user config files are never touched.** Updating Antigravity or opening the original icon immediately gives you a 100% stock experience.

---

## 🗺️ Roadmap (`v0.2` Preview)

- **3-Tier Dynamic Sky (`Soft` / `Vivid` / `Starburst`)**: grand comet descent with scatter-star burst & 7-star meteor waves.
- **Hybrid Micro-Motion Character Mode**: optional loop-locked subtle hair/eyelash motion overlay.
- **Community Skin Packs**: easy drop-in custom wallpaper/pet manifest support.

---

## 📜 License & Attribution

- Original code & scripts are licensed under the **[MIT License](./LICENSE)**.
- Character fan-art, sprites, and third-party notices are documented in **[`NOTICE.md`](./NOTICE.md)** and **[`ASSETS.md`](./ASSETS.md)**. **Strictly non-commercial.**
