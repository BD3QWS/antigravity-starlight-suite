#!/usr/bin/env node
/**
 * antigravity-starlight-suite — Zero-dependency Cross-Platform CDP Launcher
 * Supports macOS, Windows (Beta), and Linux without modifying Antigravity binaries.
 * Uses pure Node.js stdlib (net/http/crypto) with a minimal RFC6455 loopback WS client
 * so it works out of the box on Node 18 / 20 / 22+ with zero `npm install`.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    bundle: path.join(ROOT, 'dist', 'starlight-bundle.js'),
    port: Number(process.env.AGY_STARLIGHT_PORT || 9229),
    app: process.env.AGY_STARLIGHT_APP || '',
    attachOnly: false,
    fresh: false,
    readyFile: '',
    logFile: '',
    quiet: false,
    extraArgs: []
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') {
      opts.extraArgs = argv.slice(i + 1);
      break;
    } else if (a === '--bundle' && argv[i + 1]) {
      opts.bundle = path.resolve(argv[++i]);
    } else if (a === '--port' && argv[i + 1]) {
      opts.port = Number(argv[++i]);
    } else if (a === '--app' && argv[i + 1]) {
      opts.app = argv[++i];
    } else if (a === '--attach-only') {
      opts.attachOnly = true;
    } else if (a === '--fresh') {
      opts.fresh = true;
    } else if (a === '--ready-file' && argv[i + 1]) {
      opts.readyFile = path.resolve(argv[++i]);
    } else if (a === '--log-file' && argv[i + 1]) {
      opts.logFile = path.resolve(argv[++i]);
    } else if (a === '--quiet') {
      opts.quiet = true;
    } else if (a === '-h' || a === '--help') {
      console.log(`Usage: node scripts/launch-starlight.mjs [options] [-- <antigravity args>]

Options:
  --bundle <file>  Path to compiled starlight-bundle.js
  --port <num>     Local CDP debugging port (default: 9229)
  --app <path>     Custom path to Antigravity executable
  --attach-only    Do not launch Antigravity; attach to an already running CDP port
  --fresh          Launch in a new debugging session and reject an occupied CDP port
  --ready-file     Write this file after the first successful injection
  --log-file       Append launcher diagnostics to this file
  --quiet          Reduce status log output
  -h, --help       Show this help message`);
      process.exit(0);
    }
  }
  if (!Number.isInteger(opts.port) || opts.port < 1 || opts.port > 65535) throw new Error('Invalid CDP port');
  if (opts.attachOnly && opts.fresh) throw new Error('--attach-only and --fresh cannot be combined');
  return opts;
}

function findAntigravityBinary(customPath) {
  if (customPath && fs.existsSync(customPath)) return customPath;
  const home = os.homedir();
  const candidates = [];

  if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Antigravity.app/Contents/MacOS/Antigravity',
      path.join(home, 'Applications', 'Antigravity.app', 'Contents', 'MacOS', 'Antigravity')
    );
  } else if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    const progFiles = process.env.ProgramFiles || 'C:\\Program Files';
    const progFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    candidates.push(
      path.join(localAppData, 'Programs', 'Antigravity', 'Antigravity.exe'),
      path.join(localAppData, 'Antigravity', 'Antigravity.exe'),
      path.join(progFiles, 'Antigravity', 'Antigravity.exe'),
      path.join(progFilesX86, 'Antigravity', 'Antigravity.exe')
    );
  } else {
    candidates.push(
      '/usr/bin/antigravity',
      '/usr/local/bin/antigravity',
      '/opt/Antigravity/antigravity',
      path.join(home, '.local', 'bin', 'antigravity')
    );
  }

  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

function httpGetJson(url, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('timeout', () => {
      req.destroy(new Error('HTTP timeout'));
    });
    req.on('error', reject);
  });
}

/**
 * Minimal RFC6455 loopback WebSocket client (pure node:net + node:crypto).
 * Handles arbitrary frame sizes (small, 16-bit, 64-bit) & client masking required by RFC6455.
 */
class LocalCdpSocket {
  constructor(wsUrl) {
    this.wsUrl = new URL(wsUrl);
    if (this.wsUrl.protocol !== 'ws:' || !['127.0.0.1', 'localhost', '[::1]'].includes(this.wsUrl.hostname)) {
      throw new Error('CDP WebSocket must use loopback');
    }
    this.socket = null;
    this.buf = Buffer.alloc(0);
    this.nextId = 1;
    this.pending = new Map();
    this.closed = false;
  }

  connect(timeoutMs = 3000) {
    return new Promise((resolve, reject) => {
      const host = this.wsUrl.hostname === '[::1]' ? '::1' : this.wsUrl.hostname;
      const port = Number(this.wsUrl.port || 80);
      const reqPath = `${this.wsUrl.pathname}${this.wsUrl.search}`;
      const key = crypto.randomBytes(16).toString('base64');

      const sock = net.createConnection({ host, port });
      this.socket = sock;

      const timer = setTimeout(() => {
        sock.destroy();
        reject(new Error('WebSocket handshake timeout'));
      }, timeoutMs);

      let handshakeDone = false;
      let headerBuf = Buffer.alloc(0);

      const onData = (chunk) => {
        if (!handshakeDone) {
          headerBuf = Buffer.concat([headerBuf, chunk]);
          const sep = headerBuf.indexOf('\r\n\r\n');
          if (sep === -1) return;
          const headerText = headerBuf.subarray(0, sep).toString('latin1');
          const rest = headerBuf.subarray(sep + 4);
          if (!/^HTTP\/1\.1 101\b/i.test(headerText)) {
            clearTimeout(timer);
            sock.destroy();
            reject(new Error(`WebSocket upgrade failed: ${headerText.split('\r\n')[0]}`));
            return;
          }
          handshakeDone = true;
          clearTimeout(timer);
          if (rest.length > 0) this._consumeFrames(rest);
          resolve();
          return;
        }
        this._consumeFrames(chunk);
      };

      sock.on('connect', () => {
        const req = [
          `GET ${reqPath} HTTP/1.1`,
        `Host: ${this.wsUrl.host}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Key: ${key}`,
          'Sec-WebSocket-Version: 13',
          '\r\n'
        ].join('\r\n');
        sock.write(req);
      });

      sock.on('data', onData);
      sock.on('error', (err) => {
        clearTimeout(timer);
        if (!handshakeDone) reject(err);
        this._failAll(err);
      });
      sock.on('close', () => {
        clearTimeout(timer);
        this.closed = true;
        this._failAll(new Error('WebSocket closed'));
      });
    });
  }

  _failAll(err) {
    for (const [, { reject }] of this.pending) reject(err);
    this.pending.clear();
  }

  _sendFrame(opcode, payloadBuf) {
    if (this.closed || !this.socket || this.socket.destroyed) return;
    const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(payloadBuf, 'utf8');
    const len = payload.length;
    let headerLen = 2 + 4;
    if (len >= 126 && len < 65536) headerLen = 4 + 4;
    else if (len >= 65536) headerLen = 10 + 4;

    const frame = Buffer.allocUnsafe(headerLen + len);
    frame[0] = 0x80 | (opcode & 0x0f);
    let offset = 2;
    if (len < 126) {
      frame[1] = 0x80 | len;
    } else if (len < 65536) {
      frame[1] = 0x80 | 126;
      frame.writeUInt16BE(len, 2);
      offset = 4;
    } else {
      frame[1] = 0x80 | 127;
      frame.writeBigUInt64BE(BigInt(len), 2);
      offset = 10;
    }
    const mask = crypto.randomBytes(4);
    mask.copy(frame, offset);
    offset += 4;
    for (let i = 0; i < len; i++) {
      frame[offset + i] = payload[i] ^ mask[i & 3];
    }
    this.socket.write(frame);
  }

  _consumeFrames(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (this.buf.length < 4) return;
        payloadLen = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.buf.length < 10) return;
        payloadLen = Number(this.buf.readBigUInt64BE(2));
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (this.buf.length < offset + maskLen + payloadLen) return;

      const payload = Buffer.from(this.buf.subarray(offset + maskLen, offset + maskLen + payloadLen));
      if (masked) {
        const mask = this.buf.subarray(offset, offset + 4);
        for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      }
      this.buf = this.buf.subarray(offset + maskLen + payloadLen);

      if (opcode === 0x8) {
        this.close();
        return;
      } else if (opcode === 0x9) {
        this._sendFrame(0xA, payload); // Pong
      } else if (opcode === 0x1) {
        try {
          const msg = JSON.parse(payload.toString('utf8'));
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve, reject } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
            else resolve(msg.result);
          }
        } catch (_) {}
      }
    }
  }

  send(method, params = {}, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); }
      });
      this._sendFrame(0x1, JSON.stringify({ id, method, params }));
    });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    try { this.socket?.end(); } catch (_) {}
    try { this.socket?.destroy(); } catch (_) {}
  }
}

function isInjectableTarget(target) {
  if (!target || target.type !== 'page' || !target.webSocketDebuggerUrl) return false;
  try {
    const url = new URL(target.url);
    if (url.protocol === 'vscode-file:') return url.hostname === 'vscode-app';
    if (url.protocol === 'file:') return /(?:^|\/)antigravity(?:\.app)?\//i.test(url.pathname);
    return ['http:', 'https:'].includes(url.protocol) &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
      /\bAntigravity\b/i.test(target.title || '');
  } catch (_) {
    return false;
  }
}

async function injectTarget(target, bundleSource, fingerprint) {
  const ws = new LocalCdpSocket(target.webSocketDebuggerUrl);
  try {
    await ws.connect(3500);
    await ws.send('Page.enable').catch(() => {});
    await ws.send('Runtime.enable').catch(() => {});

    const guardedSource = `
;(function(){
  if (window !== window.top) return;
  if (window.__agyStarlightBundleFp === ${JSON.stringify(fingerprint)}) return;
${bundleSource}
  window.__agyStarlightBundleFp = ${JSON.stringify(fingerprint)};
})();`;

    const { identifier } = await ws.send('Page.addScriptToEvaluateOnNewDocument', { source: guardedSource });
    try {
      const result = await ws.send('Runtime.evaluate', {
        expression: guardedSource,
        includeCommandLineAPI: false,
        silent: true
      });
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      }
    } catch (error) {
      await ws.send('Page.removeScriptToEvaluateOnNewDocument', { identifier }, 1000).catch(() => {});
      throw error;
    }
  } finally {
    ws.close();
  }
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const log = (message) => {
    if (!opts.quiet) console.log('[starlight]', message);
    if (opts.logFile) {
      try { fs.appendFileSync(opts.logFile, `[starlight] ${message}\n`, 'utf8'); } catch (_) {}
    }
  };
  try {
    await run(opts, log);
  } catch (error) {
    log(`Error: ${error.message}`);
    throw error;
  }
}

async function run(opts, log) {
  if (!fs.existsSync(opts.bundle)) {
    throw new Error(`Bundle not found: ${opts.bundle}. Run node scripts/build-bundle.mjs.`);
  }

  const bundleSource = fs.readFileSync(opts.bundle, 'utf8');
  const fingerprint = crypto.createHash('sha256').update(bundleSource).digest('hex').slice(0, 12);
  const cdpUrl = `http://127.0.0.1:${opts.port}/json/list`;

  let cdpReady = false;
  try {
    await httpGetJson(cdpUrl, 800);
    cdpReady = true;
    log(`Detected existing Antigravity CDP session on 127.0.0.1:${opts.port}`);
  } catch (_) {}
  if (cdpReady && opts.fresh) throw new Error(`CDP port ${opts.port} is already in use`);

  if (!cdpReady && !opts.attachOnly) {
    const bin = findAntigravityBinary(opts.app);
    if (!bin) {
      throw new Error('Could not locate Antigravity. Pass --app or set AGY_STARLIGHT_APP.');
    }
    log(`Launching Antigravity (loopback-only CDP 127.0.0.1:${opts.port}): ${bin}`);
    const child = spawn(
      bin,
      ['--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${opts.port}`, ...opts.extraArgs],
      {
        detached: true,
        stdio: 'ignore'
      }
    );
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
    child.unref();
  }

  // Wait up to 25 seconds for CDP endpoint to open
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    try {
      await httpGetJson(cdpUrl, 1000);
      cdpReady = true;
      break;
    } catch (_) {
      await sleep(350);
    }
  }

  if (!cdpReady) {
    throw new Error(`Timed out waiting for CDP on 127.0.0.1:${opts.port}. Fully quit Antigravity before launching Starlight.`);
  }

  const injectedIds = new Set();
  let consecutiveFailures = 0;
  let reportedReady = false;
  let lastInjectionError = '';

  async function sweep() {
    let targets;
    try {
      targets = await httpGetJson(cdpUrl, 1500);
      consecutiveFailures = 0;
    } catch (_) {
      consecutiveFailures++;
      return false;
    }
    if (!Array.isArray(targets)) return true;

    const liveIds = new Set(targets.map((t) => t.id));
    for (const id of [...injectedIds]) {
      if (!liveIds.has(id)) injectedIds.delete(id);
    }

    for (const target of targets) {
      if (!isInjectableTarget(target) || injectedIds.has(target.id)) continue;
      try {
        await injectTarget(target, bundleSource, fingerprint);
      } catch (error) {
        // Target might still be booting; retry on next poll
        if (error.message !== lastInjectionError) {
          lastInjectionError = error.message;
          log(`Injection pending: ${lastInjectionError}`);
        }
        continue;
      }
      injectedIds.add(target.id);
      log(`Injected Starlight Suite (${fingerprint}) into an Antigravity window`);
      if (opts.readyFile && !reportedReady) {
        fs.writeFileSync(opts.readyFile, fingerprint, 'utf8');
        reportedReady = true;
      }
    }
    return true;
  }

  await sweep();
  log('Watcher active (zero modifications to official app files). Keeping new windows themed...');

  while (true) {
    await sleep(1500);
    if (!fs.existsSync(opts.bundle)) break;
    const ok = await sweep();
    if (!ok && consecutiveFailures >= 5) {
      log('Antigravity closed. Exiting watcher.');
      break;
    }
  }
}

main().catch((err) => {
  console.error(`[starlight] Fatal error: ${err?.message || err}`);
  process.exit(1);
});
