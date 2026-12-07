#!/usr/bin/env node
/**
 * antigravity-starlight-suite — Zero-dependency single-file overlay builder
 * Packs 4 wallpapers, cat-girl pet frames & open SFX, dynamic starlight canvas,
 * reasoning effort slider, and optional zh-CN UI pack into one injectable JS file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    out: path.join(ROOT, 'dist', 'starlight-bundle.js'),
    withZh: false,
    includePet: true,
    includeMotion: true,
    includeEffort: true,
    check: true,
    base: null
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) {
      opts.out = path.resolve(argv[++i]);
    } else if (a === '--base' && argv[i + 1]) {
      opts.base = path.resolve(argv[++i]);
    } else if (a === '--with-zh') {
      opts.withZh = true;
    } else if (a === '--no-pet') {
      opts.includePet = false;
    } else if (a === '--no-motion') {
      opts.includeMotion = false;
    } else if (a === '--no-effort') {
      opts.includeEffort = false;
    } else if (a === '--no-check') {
      opts.check = false;
    } else if (a === '-h' || a === '--help') {
      console.log(`Usage: node scripts/build-bundle.mjs [options]

Options:
  --out <file>    Output bundle path (default: dist/starlight-bundle.js)
  --with-zh       Include optional zh-CN UI localization overlay
  --no-pet        Exclude desktop cat-girl pet widget
  --no-motion     Exclude dynamic starlight canvas engine
  --no-effort     Exclude reasoning effort slider
  --base <file>   Append layers on top of an existing overlay JS file
  --no-check      Skip node --check syntax validation
  -h, --help      Show this help message`);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  return opts;
}

function readUtf8(relPath) {
  const full = path.isAbsolute(relPath) ? relPath : path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required file: ${full}`);
  }
  return fs.readFileSync(full, 'utf8');
}

function toDataUri(relPath, mime) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing asset: ${full}`);
  }
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:${mime};base64,${b64}`;
}

function asciiJson(obj) {
  return JSON.stringify(obj).replace(/[\u007f-\uffff]/g, (ch) =>
    '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')
  );
}

function buildZhLayer() {
  const tpl = readUtf8('packs/zh-CN/overlay.js');
  const locale = JSON.parse(readUtf8('packs/zh-CN/zh-CN.json'));
  return tpl.replace('/*__AGY_LOCALE__*/', () => asciiJson(locale));
}

function buildSkinLayer() {
  const specs = [
    { id: 'a-light', label: '浅紫星海（推荐）', short: '浅紫星海', tone: 'light', file: 'assets/wallpapers/starcat_A_light.webp' },
    { id: 'a-dark',  label: '暗紫星海（推荐）', short: '暗紫星海', tone: 'dark',  file: 'assets/wallpapers/starcat_A_dark.webp' },
    { id: 'b-light', label: '浅紫特写',             short: '浅紫特写', tone: 'light', file: 'assets/wallpapers/starcat_B_light.webp' },
    { id: 'b-dark',  label: '暗紫特写',             short: '暗紫特写', tone: 'dark',  file: 'assets/wallpapers/starcat_B_dark.webp' }
  ];
  const wallpapers = specs.map((s) => ({
    id: s.id,
    label: s.label,
    short: s.short,
    tone: s.tone,
    dataUri: toDataUri(s.file, 'image/webp')
  }));
  const tpl = readUtf8('core/star-skin.js');
  const config = {
    taskUiCss: ['core/star-task-popovers.css', 'core/star-workspace-tree.css'].map(readUtf8).join('\n')
  };
  return tpl.replace('/*__AGY_STAR_WALLPAPERS__*/', () => asciiJson(wallpapers) + ', ' + asciiJson(config));
}

function buildPetLayer() {
  const spriteNames = ['bust_idle', 'bust_blink', 'bust_sad', 'coding_idle', 'coding_happy'];
  const assets = {};
  for (const name of spriteNames) {
    assets[name] = toDataUri(`assets/pet/${name}.webp`, 'image/webp');
  }
  assets.sfx = {
    star_bubble_press:   toDataUri('assets/pet/sfx/star_bubble_press.wav', 'audio/wav'),
    star_bubble_release: toDataUri('assets/pet/sfx/star_bubble_release.wav', 'audio/wav'),
    star_wood_press:     toDataUri('assets/pet/sfx/star_wood_press.wav', 'audio/wav'),
    star_wood_release:   toDataUri('assets/pet/sfx/star_wood_release.wav', 'audio/wav')
  };
  const tpl = readUtf8('core/star-pet.js');
  return tpl.replace('/*__AGY_STAR_PET_ASSETS__*/', () => asciiJson(assets));
}

function buildEffortLayer() {
  return [
    readUtf8('core/codex-effort-slider.js'),
    readUtf8('core/star-effort.js')
  ].join('\n');
}

function buildMotionLayer() {
  return readUtf8('core/star-motion.js');
}

function appendLayer(script, marker, content) {
  if (!content) return script;
  const base = script.includes(marker) ? script.split(marker)[0] : script;
  return `${base.trimEnd()}\n${marker}\n${content}\n`;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const banner = [
    '/*',
    ' * antigravity-starlight-suite v0.1.0 — Non-invasive runtime overlay bundle',
    ' * Built with zero third-party dependencies. Never modifies official app files.',
    ' */'
  ].join('\n');

  let script = opts.base && fs.existsSync(opts.base)
    ? fs.readFileSync(opts.base, 'utf8')
    : banner;

  if (opts.withZh) {
    script = appendLayer(script, '/*__AGY_ZH_I18N_LAYER__*/', buildZhLayer());
  }
  script = appendLayer(script, '/*__AGY_STAR_SKIN_LAYER__*/', buildSkinLayer());
  if (opts.includePet) {
    script = appendLayer(script, '/*__AGY_STAR_PET_LAYER__*/', buildPetLayer());
  }
  if (opts.includeEffort) {
    script = appendLayer(script, '/*__AGY_STAR_EFFORT_LAYER__*/', buildEffortLayer());
  }
  if (opts.includeMotion) {
    script = appendLayer(script, '/*__AGY_STAR_MOTION_LAYER__*/', buildMotionLayer());
  }

  fs.mkdirSync(path.dirname(opts.out), { recursive: true });
  fs.writeFileSync(opts.out, script, 'utf8');

  if (opts.check) {
    execFileSync(process.execPath, ['--check', opts.out], { stdio: 'inherit' });
  }

  const sizeKb = (Buffer.byteLength(script, 'utf8') / 1024).toFixed(1);
  const features = [
    'skin(4-wallpapers)',
    opts.includeMotion ? 'motion' : null,
    opts.includePet ? 'pet' : null,
    opts.includeEffort ? 'effort' : null,
    opts.withZh ? 'zh-CN' : null
  ].filter(Boolean).join(', ');
  console.log(`[starlight] Built ${opts.out} (${sizeKb} KB) [${features}]`);
}

try {
  main();
} catch (err) {
  console.error(`[starlight] Build failed: ${err?.message || err}`);
  process.exit(1);
}
