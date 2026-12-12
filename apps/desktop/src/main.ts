/**
 * العملية الرئيسية لبرنامج بطوط قيمنق: نافذة، أيقونة في شريط النظام، تشغيل في الخلفية،
 * حفظ الإعدادات، تحديثات تلقائية موقّعة، مراقبة الأداء، واقتران الجوال.
 */
import { app, BrowserWindow, ipcMain, Menu, nativeImage, safeStorage, shell, Tray } from 'electron';
import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { networkInterfaces, cpus, loadavg, totalmem, freemem } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import QRCode from 'qrcode';

const PORT = Number(process.env.BATOOT_PORT ?? 47821);
const isDev = !app.isPackaged;
const dataDir = app.getPath('userData');
const settingsPath = join(dataDir, 'settings.json');

interface Settings {
  lan: boolean;
  closeToTray: boolean;
  studio: Record<string, unknown>;
  overlays: Record<string, unknown>;
  connectors: string | null; // مشفّر عبر safeStorage
  bridge: unknown;
  updateUrl?: string;
}

function loadSettings(): Settings {
  const def: Settings = { lan: false, closeToTray: true, studio: {}, overlays: {}, connectors: null, bridge: null };
  try {
    return { ...def, ...JSON.parse(readFileSync(settingsPath, 'utf8')) };
  } catch {
    return def;
  }
}
let settings: Settings;
let saveTimer: NodeJS.Timeout | undefined;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    mkdirSync(dataDir, { recursive: true });
    // كتابة ذرية لتجنب فساد الملف عند الإغلاق المفاجئ
    writeFileSync(`${settingsPath}.tmp`, JSON.stringify(settings, null, 2));
    renameSync(`${settingsPath}.tmp`, settingsPath);
  }, 300);
}
const secret = {
  get(): Record<string, unknown> {
    if (!settings.connectors) return {};
    try {
      return JSON.parse(safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(settings.connectors, 'base64')) : Buffer.from(settings.connectors, 'base64').toString());
    } catch {
      return {};
    }
  },
  set(v: Record<string, unknown>) {
    const raw = JSON.stringify(v);
    settings.connectors = (safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(raw) : Buffer.from(raw)).toString('base64');
    saveSettings();
  },
};

const controlToken = randomBytes(24).toString('base64url');
const sourceToken = randomBytes(18).toString('base64url');
let worker: Worker;
let win: BrowserWindow | null = null;
let tray: Tray | null = null;
let quitting = false;
let lastMetrics: Record<string, unknown> = {};
let reqId = 0;
const pending = new Map<number, (r: { result: unknown; error?: string }) => void>();

function call(type: string, args?: unknown): Promise<unknown> {
  const id = ++reqId;
  return new Promise((resolve, reject) => {
    pending.set(id, (r) => (r.error ? reject(new Error(r.error)) : resolve(r.result)));
    worker.postMessage({ id, type, args });
  });
}

function startWorker(): Promise<void> {
  const webDir = isDev ? join(__dirname, '..', 'web-dist') : join(process.resourcesPath, 'web');
  worker = new Worker(join(__dirname, 'hub-worker.cjs'), {
    workerData: { port: PORT, webDir, dataDir, controlToken, sourceToken, lan: settings.lan, settings: { studio: settings.studio, connectors: secret.get(), bridge: settings.bridge } },
  });
  worker.on('message', (m: any) => {
    if (m.type === 'reply') pending.get(m.id)?.(m), pending.delete(m.id);
    else if (m.type === 'metrics') lastMetrics = m;
    else if (m.type === 'persist') {
      if (m.key === 'bridge') settings.bridge = m.value;
      else if (String(m.key).startsWith('overlay:')) settings.overlays[m.key] = m.value;
      else settings.studio[m.key] = m.value;
      saveSettings();
    }
  });
  // إعادة تشغيل العامل تلقائياً إذا تعطل (Crash Recovery)
  worker.on('error', (e) => console.error('[worker] error', e));
  worker.on('exit', (code) => {
    if (!quitting) {
      console.error(`[worker] exited (${code}) — restarting`);
      setTimeout(() => startWorker().then(() => win?.reload()), 1000);
    }
  });
  return new Promise<void>((resolve, reject) => {
    const h = (m: any) => {
      if (m.type === 'ready') resolve();
      if (m.type === 'fatal') reject(new Error(m.error));
    };
    worker.on('message', h);
  }).then(() => call('studio.restore', settings.studio).then(() => undefined));
}

function lanIp(): string {
  for (const list of Object.values(networkInterfaces())) for (const n of list ?? []) if (n.family === 'IPv4' && !n.internal) return n.address;
  return '127.0.0.1';
}

function steamPath(): Promise<string | undefined> {
  if (process.platform !== 'win32') return Promise.resolve(undefined);
  return new Promise((res) =>
    execFile('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'], { windowsHide: true }, (err, out) => res(err ? undefined : /SteamPath\s+REG_SZ\s+(.+)/.exec(out)?.[1]?.trim())),
  );
}

function createWindow() {
  win = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#06070B',
    title: 'Batoot Gaming | بطوط قيمنق',
    icon: join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, additionalArguments: [`--batoot=${JSON.stringify({ hubUrl: `ws://127.0.0.1:${PORT}/ws`, token: controlToken, sourceToken, version: app.getVersion() })}`] },
  });
  win.loadURL(`http://127.0.0.1:${PORT}/ar/studio/`);
  // الروابط الخارجية تفتح في المتصفح الافتراضي؛ لا تنقل داخل النافذة خارج الخادم المحلي
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(`http://127.0.0.1:${PORT}/`)) return { action: 'allow' };
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(`http://127.0.0.1:${PORT}/`) && !/^https:\/\/(id\.twitch\.tv|accounts\.google\.com)\//.test(url)) e.preventDefault();
  });
  win.on('close', (e) => {
    if (!quitting && settings.closeToTray) {
      e.preventDefault();
      win?.hide();
    }
  });
}

function createTray() {
  const icon = nativeImage.createFromPath(join(__dirname, '..', 'build', 'icon.png')).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.setToolTip('Batoot Gaming');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'فتح بطوط قيمنق', click: () => (win?.show(), win?.focus()) },
      { label: '⛔ إيقاف طوارئ لكل التأثيرات', click: () => call('panic') },
      { type: 'separator' },
      { label: 'خروج', click: () => ((quitting = true), app.quit()) },
    ]),
  );
  tray.on('click', () => (win?.isVisible() ? win.focus() : win?.show()));
}

async function setupUpdates() {
  const url = process.env.BATOOT_UPDATE_URL ?? settings.updateUrl;
  if (!url || isDev) return { configured: false };
  const { autoUpdater } = await import('electron-updater');
  // electron-updater يتحقق من بصمة SHA-512 في latest.yml ومن التوقيع الرقمي على Windows عند توفره
  autoUpdater.setFeedURL({ provider: 'generic', url });
  autoUpdater.autoInstallOnAppQuit = true;
  return { configured: true, check: () => autoUpdater.checkForUpdates() };
}

ipcMain.handle('batoot', async (_e, cmd: string, args: any) => {
  switch (cmd) {
    case 'metrics': {
      const procs = app.getAppMetrics().map((p) => ({ type: p.type, cpu: Math.round(p.cpu.percentCPUUsage * 10) / 10, memMB: Math.round(p.memory.workingSetSize / 1024) }));
      return {
        cpuPercentTotal: Math.round(procs.reduce((a, p) => a + p.cpu, 0) * 10) / 10,
        appMemoryMB: procs.reduce((a, p) => a + p.memMB, 0),
        systemMemory: { totalMB: Math.round(totalmem() / 1048576), freeMB: Math.round(freemem() / 1048576) },
        cpuCores: cpus().length,
        loadAvg: loadavg(),
        gpu: app.getGPUFeatureStatus(),
        processes: procs,
        engine: lastMetrics,
      };
    }
    case 'pairing.create': {
      if (!settings.lan) {
        settings.lan = true;
        saveSettings();
        quitting = true;
        await worker.terminate();
        quitting = false;
        await startWorker();
      }
      const { code } = (await call('pairing.create')) as { code: string };
      const url = `http://${lanIp()}:${PORT}/ar/remote/?pair=${code}`;
      return { url, qr: await QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: '#06070B', light: '#FFFFFF' } }), expiresAt: Date.now() + 120_000 };
    }
    case 'connectors.get':
      return Object.fromEntries(Object.entries(secret.get()).map(([k, v]) => [k, v ? { configured: true } : null]));
    case 'connectors.set': {
      const next = { ...secret.get(), ...args };
      secret.set(next);
      return call('connectors.set', next);
    }
    case 'sourceToken':
      return sourceToken;
    case 'mods.detect':
      return call('mods.detect', { steamPath: await steamPath(), appData: app.getPath('appData'), minecraftServers: args?.minecraftServers ?? [] });
    case 'mods.list':
    case 'mods.installBridge':
    case 'mods.uninstallBridge':
    case 'mods.connectBridge':
    case 'mods.verify':
    case 'mods.repair':
      return call(cmd, args);
    case 'updates.check': {
      const u = await setupUpdates();
      if (!u.configured) return { configured: false, message: 'خادم التحديثات غير مضبوط (BATOOT_UPDATE_URL)' };
      return { configured: true, result: await u.check!() };
    }
    case 'settings.get':
      return { lan: settings.lan, closeToTray: settings.closeToTray, dataDir };
    case 'settings.set':
      if (typeof args?.closeToTray === 'boolean') settings.closeToTray = args.closeToTray;
      saveSettings();
      return { ok: true };
    case 'openExternal':
      if (/^https:\/\//.test(String(args))) await shell.openExternal(String(args));
      return { ok: true };
    default:
      throw new Error(`unknown command ${cmd}`);
  }
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => (win?.show(), win?.focus()));
  app.whenReady().then(async () => {
    settings = loadSettings();
    if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
    await startWorker();
    createWindow();
    createTray();
    setupUpdates().then((u) => {
      if (u.configured) u.check?.().catch(() => undefined);
    });
  });
  app.on('before-quit', () => {
    quitting = true;
    worker?.terminate();
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin' && !settings.closeToTray) app.quit();
  });
}
