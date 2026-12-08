// B6O6 STUDIO — برنامج البث (Electron + FFmpeg). الواجهة والمسرح صفحات من المنصة نفسها (نفس الحساب والجلسة)،
// والبرنامج يضيف القدرات المحلية: التقاط الشاشة/النوافذ/الكاميرا/الصوت، تركيب المشهد خارج الشاشة (Offscreen)،
// الترميز بـ NVENC/AMF/QuickSync/x264 والبث لعدة منصات والتسجيل، مراقبة الأداء، الاختصارات العامة، والتحديث الآمن.
"use strict";
const { app, BrowserWindow, ipcMain, desktopCapturer, session, protocol, net, dialog, shell, globalShortcut, Menu, powerSaveBlocker } = require("electron");
const path = require("path"), fs = require("fs"), os = require("os"), { spawn } = require("child_process"), { pathToFileURL } = require("url");
const F = require("./ffargs.js");
const cfg = require("./config.json");
const BASE = String(cfg.url || "").replace(/\/$/, "");
const PART = "persist:b6o6studio";
app.setAppUserModelId("com.b6o6.studio");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
if (!app.requestSingleInstanceLock()) { app.quit(); }
protocol.registerSchemesAsPrivileged([{ scheme: "b6o6file", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true, bypassCSP: true } }]);

let ui = null, stages = {}, previews = {}, live = { streaming: false, recording: false, procs: [], recProc: null, startedAt: 0, recAt: 0, retry: 0 };
let ST = { canvases: { h: { on: true, w: 1920, h: 1080 }, v: { on: false, w: 1080, h: 1920 } }, outputs: [], rec: {}, fps: 30 };
let encoders = ["x264"], blocker = null, frames = { h: null, v: null }, keys = {};
const sameOrigin = (u) => { try { return new URL(u).origin === new URL(BASE).origin; } catch { return false; } };
const toUI = (ch, d) => { if (ui && !ui.isDestroyed()) ui.webContents.send(ch, d); };
const ffmpegPath = () => { const p = path.join(process.resourcesPath || "", "ffmpeg", "ffmpeg.exe"); return fs.existsSync(p) ? p : "ffmpeg"; };
const KEYS_FILE = () => path.join(app.getPath("userData"), "outputs.json");
// مفاتيح البث تُحفظ على هذا الجهاز فقط (مشفّرة بحساب ويندوز عبر safeStorage) — لا تُرسل للخادم أبداً
function loadKeys() { try { const { safeStorage } = require("electron"); const raw = fs.readFileSync(KEYS_FILE()); keys = JSON.parse(safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(raw) : raw.toString()); } catch { keys = {}; } }
function saveKeys() { try { const { safeStorage } = require("electron"); const s = JSON.stringify(keys); fs.writeFileSync(KEYS_FILE(), safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(s) : s); } catch {} }

/* ---------------- النوافذ ---------------- */
function createUI() {
  ui = new BrowserWindow({ width: 1560, height: 940, minWidth: 1100, minHeight: 680, title: "B6O6 STUDIO — بطوط ستوديو", backgroundColor: "#070b14", icon: path.join(__dirname, "icon.png"),
    webPreferences: { partition: PART, preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  Menu.setApplicationMenu(null);
  ui.loadURL(BASE + "/studio/app.html");
  ui.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: "deny" }; });
  ui.webContents.on("will-navigate", (e, u) => { if (!sameOrigin(u)) { e.preventDefault(); shell.openExternal(u); } });
  ui.on("close", (e) => { if ((live.streaming || live.recording) && !app.isQuitting) { const r = dialog.showMessageBoxSync(ui, { type: "warning", buttons: ["إيقاف البث والخروج", "رجوع"], defaultId: 1, cancelId: 1, message: "البث أو التسجيل شغّال الحين", detail: "الخروج يوقف البث والتسجيل." }); if (r !== 0) { e.preventDefault(); return; } stopAll(); } });
  ui.on("closed", () => { ui = null; for (const k of Object.keys(stages)) closeStage(k); for (const k of Object.keys(previews)) closePreview(k); app.quit(); });
}
function stageUrl(cv, role, audio) { return `${BASE}/studio/stage.html?canvas=${cv}&role=${role}&audio=${audio ? 1 : 0}`; }
function openStage(cv) {
  if (stages[cv] && !stages[cv].isDestroyed()) return stages[cv];
  const c = ST.canvases[cv], audioHost = cv === audioCanvas();
  const w = new BrowserWindow({ show: false, width: c.w, height: c.h, useContentSize: true, frame: false, transparent: false, backgroundColor: "#000000",
    webPreferences: { offscreen: true, partition: PART, preload: path.join(__dirname, "preload-stage.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  w.webContents.setFrameRate(Math.min(60, ST.fps || 30));
  w.webContents.setAudioMuted(false);
  let lastPv = 0;
  w.webContents.on("paint", (_e, _dirty, image) => {
    const sz = image.getSize(); if (sz.width !== c.w || sz.height !== c.h) image = image.resize({ width: c.w, height: c.h, quality: "good" });
    frames[cv] = image; const now = Date.now();
    if (now - lastPv > 55) { lastPv = now; const pv = image.resize(cv === "v" ? { height: 640 } : { width: 960 }, "good").toJPEG(72); toUI("preview", { canvas: cv, role: "program", jpg: pv }); }
  });
  w.loadURL(stageUrl(cv, "program", audioHost));
  stages[cv] = w; return w;
}
function closeStage(cv) { const w = stages[cv]; if (w && !w.isDestroyed()) w.destroy(); delete stages[cv]; frames[cv] = null; }
/** وضع الاستوديو: مسرح معاينة منفصل (بدون صوت) يعرض المشهد التالي قبل نقله للبث */
function openPreview(cv) {
  if (previews[cv] && !previews[cv].isDestroyed()) return previews[cv]; const c = ST.canvases[cv];
  const w = new BrowserWindow({ show: false, width: c.w, height: c.h, useContentSize: true, frame: false, webPreferences: { offscreen: true, partition: PART, preload: path.join(__dirname, "preload-stage.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  w.webContents.setFrameRate(15); w.webContents.setAudioMuted(true);
  w.webContents.on("paint", (_e, _d, image) => { toUI("preview", { canvas: cv, role: "preview", jpg: image.resize(cv === "v" ? { height: 640 } : { width: 960 }, "good").toJPEG(70) }); });
  w.loadURL(stageUrl(cv, "preview", false)); previews[cv] = w; return w;
}
function closePreview(cv) { const w = previews[cv]; if (w && !w.isDestroyed()) w.destroy(); delete previews[cv]; }
const audioCanvas = () => (ST.canvases.h.on ? "h" : "v");
function syncStages() { for (const cv of ["h", "v"]) { if (ST.canvases[cv].on) { const w = stages[cv]; if (w && !w.isDestroyed()) { const [cw, ch] = w.getContentSize(); if (cw !== ST.canvases[cv].w || ch !== ST.canvases[cv].h) { closeStage(cv); } } openStage(cv); } else closeStage(cv); } }

/* ---------------- البث والتسجيل (FFmpeg) ---------------- */
let portSeq = 0;
function spawnGroup(cv, g, kind) {
  // منفذ صوت محلي لكل عملية (TCP على 127.0.0.1 فقط)
  const port = 47100 + ((process.pid + portSeq++) % 800);
  const c = ST.canvases[cv], args = F.buildArgs(g, { inW: c.w, inH: c.h, inFps: g.fps || 30, audioIn: `tcp://127.0.0.1:${port}?listen=1` });
  const p = spawn(ffmpegPath(), args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
  p.cv = cv; p.kind = kind; p.g = g; p.st = { at: Date.now(), drop0: 0, myDrop: 0, sent: 0 }; p.err = ""; p.audio = null;
  F.connectAudio(port).then((sock) => { if (p.exitCode != null) { sock.destroy(); return; } p.audio = sock; sock.on("error", () => {}); }).catch(() => { p.err += "\naudio input not connected"; });
  p.stdin.on("error", () => {});
  p.stdout.on("data", (d) => F.parseProgress(d, p.st)); p.stderr.on("data", (d) => { p.err = (p.err + d).slice(-4000); });
  const period = 1000 / (g.fps || 30); let next = Date.now();
  p.timer = setInterval(() => { const img = frames[cv]; if (!img || !p.stdin.writable) return; next += period;
    if (p.stdin.writableNeedDrain) { p.st.myDrop++; return; } // الجهاز ما لحق — نسقط الإطار بدل تأخير البث
    p.stdin.write(img.toBitmap()); p.st.sent++; }, period);
  p.on("close", (code) => { clearInterval(p.timer); if (p.audio) { try { p.audio.destroy(); } catch {} } live.procs = live.procs.filter((x) => x !== p); if (live.recProc === p) live.recProc = null;
    if (kind === "stream" && live.streaming && !p.stopping) { // انقطاع: إعادة اتصال تلقائية بتأخير متزايد
      const wait = Math.min(30000, 2000 * Math.pow(2, live.retry++)); toUI("live", { ...pubLive(), warn: `انقطع البث (${(p.err.split("\n").filter(Boolean).pop() || "").slice(0, 160).replace(/rtmps?:\/\/\S+/g, F.redact)}) — إعادة المحاولة بعد ${Math.round(wait / 1000)} ث` });
      setTimeout(() => { if (live.streaming) { const np = spawnGroup(cv, g, "stream"); live.procs.push(np); toUI("live", pubLive()); } }, wait); }
    else if (kind === "rec" && live.recording && !p.stopping) { live.recording = false; toUI("live", { ...pubLive(), warn: "توقف التسجيل: " + (p.err.split("\n").filter(Boolean).pop() || code) }); }
    toUI("live", pubLive()); });
  setTimeout(() => { if (p.exitCode == null) live.retry = 0; }, 15000);
  return p;
}
function startStream() {
  const outs = (ST.outputs || []).filter((o) => o.on && o.url).map((o) => ({ ...o, key: (keys[o.id] || {}).key || "" }));
  if (!outs.length) return { ok: false, error: "أضف منصة واحدة على الأقل (الرابط والمفتاح) من إعدادات البث" };
  live.streaming = true; live.startedAt = Date.now(); live.retry = 0;
  for (const cv of ["h", "v"]) { const list = outs.filter((o) => o.canvas === cv); if (!list.length) continue; if (!ST.canvases[cv].on) { ST.canvases[cv].on = true; syncStages(); }
    for (const g of F.groupOutputs(list, encoders)) live.procs.push(spawnGroup(cv, g, "stream")); }
  blocker = blocker == null ? powerSaveBlocker.start("prevent-display-sleep") : blocker; toUI("live", pubLive()); return { ok: true };
}
function stopStream() { live.streaming = false; for (const p of live.procs.filter((x) => x.kind === "stream")) { p.stopping = true; try { p.stdin.end(); if (p.audio) p.audio.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 4000); } relBlock(); toUI("live", pubLive()); return { ok: true }; }
function startRec() {
  const r = ST.rec || {}, cv = r.canvas === "v" ? "v" : "h"; const dir = r.dir || path.join(app.getPath("videos"), "B6O6 Studio"); fs.mkdirSync(dir, { recursive: true });
  const d = new Date(), stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "_" + String(d.getHours()).padStart(2, "0") + "-" + String(d.getMinutes()).padStart(2, "0") + "-" + String(d.getSeconds()).padStart(2, "0");
  const ext = r.format === "mp4" ? "mp4" : "mkv", file = path.join(dir, `B6O6_${stamp}.${ext}`);
  if (!ST.canvases[cv].on) { ST.canvases[cv].on = true; syncStages(); }
  const g = { enc: F.pickEncoder(r.enc || "auto", encoders), bitrate: r.bitrate || 12000, fps: r.fps || 30, res: F.resOf(r.res), targets: [{ file, fileFmt: ext === "mp4" ? "mp4" : "matroska" }] };
  const p = spawnGroup(cv, g, "rec"); live.recProc = p; live.procs.push(p); live.recording = true; live.recAt = Date.now(); live.recFile = file;
  blocker = blocker == null ? powerSaveBlocker.start("prevent-display-sleep") : blocker; toUI("live", pubLive()); return { ok: true, file };
}
function stopRec() { live.recording = false; const p = live.recProc; if (p) { p.stopping = true; try { p.stdin.end(); if (p.audio) p.audio.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 8000); } relBlock(); toUI("live", pubLive()); return { ok: true, file: live.recFile }; }
function stopAll() { stopStream(); stopRec(); }
function relBlock() { if (!live.streaming && !live.recording && blocker != null) { try { powerSaveBlocker.stop(blocker); } catch {} blocker = null; } }
const pubLive = () => ({ streaming: live.streaming, recording: live.recording, startedAt: live.startedAt, recAt: live.recAt, recFile: live.recFile || "", procs: live.procs.map((p) => ({ kind: p.kind, cv: p.cv, enc: p.g.enc, targets: p.g.targets.map((t) => t.file ? "تسجيل" : (t.name || t.platform || "RTMP")) })) });

/* ---------------- مراقبة الأداء والاتصال ---------------- */
let cpuPrev = os.cpus();
function cpuPct() { const now = os.cpus(); let idle = 0, tot = 0; now.forEach((c, i) => { const p = cpuPrev[i] || c; for (const k of Object.keys(c.times)) tot += c.times[k] - p.times[k]; idle += c.times.idle - p.times.idle; }); cpuPrev = now; return tot ? Math.round(100 * (1 - idle / tot)) : 0; }
let gpuName = "";
setInterval(() => { if (!ui) return; const outs = live.procs.map((p) => { const el = (Date.now() - p.st.at) / 1000; const kbps = p.st.bytes && el > 1 ? Math.round((p.st.bytes * 8 / 1000) / el) : p.st.kbps || 0;
    return { kind: p.kind, cv: p.cv, enc: F.ENCODERS[p.g.enc].label, fps: p.st.fps || 0, speed: p.st.speed || 0, kbps, drop: (p.st.drop || 0) + p.st.myDrop, frames: p.st.frame || 0, ok: (p.st.speed || 0) > .92 }; });
  const m = app.getAppMetrics(); const appCpu = Math.round(m.reduce((a, x) => a + (x.cpu ? x.cpu.percentCPUUsage : 0), 0));
  toUI("stats", { cpu: cpuPct(), appCpu, ramUsed: Math.round((os.totalmem() - os.freemem()) / 1048576), ramTot: Math.round(os.totalmem() / 1048576), appRam: Math.round(m.reduce((a, x) => a + (x.memory ? x.memory.workingSetSize : 0), 0) / 1024), gpu: gpuName, outs, live: pubLive() }); }, 1000);

/* ---------------- الاختصارات العامة ---------------- */
function setHotkeys(list) { globalShortcut.unregisterAll(); const failed = [];
  for (const h of Array.isArray(list) ? list : []) { if (!h || !h.accel) continue; try { if (!globalShortcut.register(h.accel, () => toUI("hotkey", { id: h.id, act: h.act, arg: h.arg }))) failed.push(h.accel); } catch { failed.push(h.accel); } }
  return { ok: true, failed }; }

/* ---------------- IPC ---------------- */
function guardIpc(e) { const u = e.senderFrame && e.senderFrame.url || ""; return sameOrigin(u); }
const handle = (ch, fn) => ipcMain.handle(ch, async (e, ...a) => { if (!guardIpc(e)) throw new Error("denied"); return fn(...a); });
handle("studio:info", () => ({ version: app.getVersion(), encoders, encLabels: Object.fromEntries(encoders.map((k) => [k, F.ENCODERS[k].label])), platform: process.platform, gpu: gpuName, ffmpeg: ffmpegPath() !== "ffmpeg", live: pubLive() }));
handle("studio:config", (c) => { if (c && typeof c === "object") { if (c.canvases) ST.canvases = c.canvases; if (Array.isArray(c.outputs)) ST.outputs = c.outputs; if (c.rec) ST.rec = c.rec; ST.fps = Math.max(...[30, ...(ST.outputs || []).map((o) => +o.fps || 30)]); syncStages(); } return { ok: true }; });
handle("studio:stage", (cv, role, t, d) => { const w = role === "preview" ? previews[cv] : stages[cv]; if (w && !w.isDestroyed()) w.webContents.send("b6", t, d); return true; });
handle("studio:studioMode", (on) => { for (const cv of ["h", "v"]) { if (on && ST.canvases[cv].on) openPreview(cv); else closePreview(cv); } return true; });
handle("studio:sources", async () => (await desktopCapturer.getSources({ types: ["screen", "window"], thumbnailSize: { width: 320, height: 180 }, fetchWindowIcons: true })).map((s) => ({ id: s.id, name: s.name, kind: s.id.startsWith("screen") ? "screen" : "window", thumb: s.thumbnail.isEmpty() ? "" : s.thumbnail.toDataURL(), icon: s.appIcon && !s.appIcon.isEmpty() ? s.appIcon.toDataURL() : "" })));
handle("studio:pickFile", async (kind) => { const f = kind === "video" ? [{ name: "Video", extensions: ["mp4", "webm", "mov", "mkv", "m4v"] }] : kind === "gif" ? [{ name: "GIF", extensions: ["gif"] }] : [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"] }];
  const r = await dialog.showOpenDialog(ui, { properties: ["openFile"], filters: f }); return r.canceled ? null : r.filePaths[0]; });
handle("studio:pickDir", async () => { const r = await dialog.showOpenDialog(ui, { properties: ["openDirectory", "createDirectory"] }); return r.canceled ? null : r.filePaths[0]; });
handle("studio:keys", (op, id, key) => { if (op === "set") { keys[id] = { key: String(key || "").slice(0, 400) }; saveKeys(); return { ok: true }; } if (op === "del") { delete keys[id]; saveKeys(); return { ok: true }; } return Object.fromEntries(Object.keys(keys).map((k) => [k, !!(keys[k] && keys[k].key)])); });
handle("studio:stream", (on) => (on ? startStream() : stopStream()));
handle("studio:record", (on) => (on ? startRec() : stopRec()));
handle("studio:openRec", () => { const f = live.recFile; if (f) shell.showItemInFolder(f); return true; });
handle("studio:hotkeys", (list) => setHotkeys(list));
handle("studio:obs", () => { // استيراد من OBS: قراءة فقط — لا يُعدَّل أي ملف من ملفات OBS
  const dir = path.join(app.getPath("appData"), "obs-studio", "basic", "scenes"); const out = [];
  try { for (const f of fs.readdirSync(dir)) if (/\.json$/i.test(f) && !/\.bak$/i.test(f)) { try { out.push({ file: f, data: JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) }); } catch {} } } catch {}
  return out; });
handle("studio:update", (op) => updater(op));
ipcMain.on("stage:msg", (e, cv, role, t, d) => {
  if (t === "pcm") { const b = Buffer.from(d); for (const p of live.procs) if (p.audio && p.audio.writable && !p.audio.writableNeedDrain) p.audio.write(b); return; }
  toUI("stage", { canvas: cv, role, t, d }); });

/* ---------------- التحديث التلقائي الآمن ---------------- */
let upd = null, updInfo = null;
function updater(op) {
  if (!upd) { try { upd = require("electron-updater").autoUpdater; } catch { return { ok: false }; }
    if (cfg.feed) upd.setFeedURL({ provider: "generic", url: cfg.feed }); upd.autoDownload = true; upd.autoInstallOnAppQuit = !live.streaming;
    upd.on("update-downloaded", (i) => { updInfo = { version: i.version, notes: typeof i.releaseNotes === "string" ? i.releaseNotes : "" }; toUI("update", { ...updInfo, live: live.streaming || live.recording }); }); }
  if (op === "check") { upd.checkForUpdates().catch(() => {}); return { ok: true }; }
  if (op === "install") { if (live.streaming || live.recording) return { ok: false, error: "أوقف البث والتسجيل أولاً" }; app.isQuitting = true; upd.quitAndInstall(false, true); return { ok: true }; }
  return { ok: true, info: updInfo };
}

/* ---------------- التشغيل ---------------- */
app.whenReady().then(async () => {
  loadKeys();
  protocol.handle("b6o6file", (req) => { const p = decodeURIComponent(req.url.replace(/^b6o6file:\/+/, "")); return net.fetch(pathToFileURL(/^[a-zA-Z]:/.test(p) ? p : "/" + p).toString()); });
  const ses = session.fromPartition(PART);
  ses.protocol.handle("b6o6file", (req) => { const p = decodeURIComponent(req.url.replace(/^b6o6file:\/+/, "")); return net.fetch(pathToFileURL(/^[a-zA-Z]:/.test(p) ? p : "/" + p).toString()); });
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(sameOrigin(wc.getURL()) && ["media", "display-capture", "fullscreen", "clipboard-sanitized-write"].includes(perm)));
  ses.setPermissionCheckHandler((wc, perm) => !!wc && sameOrigin(wc.getURL()) && ["media", "display-capture"].includes(perm));
  // صوت الكمبيوتر (Loopback) للمكسر
  ses.setDisplayMediaRequestHandler((req, cb) => { desktopCapturer.getSources({ types: ["screen"] }).then((s) => cb({ video: s[0], audio: "loopback" })).catch(() => cb({})); });
  // فحص المرمّزات المتاحة فعلياً على الجهاز
  const probe = (k) => new Promise((r) => { const p = spawn(ffmpegPath(), F.probeArgs(k), { windowsHide: true }); p.on("error", () => r(false)); p.on("close", (c) => r(c === 0)); setTimeout(() => { try { p.kill(); } catch {} r(false); }, 8000); });
  Promise.all(F.ORDER.map(async (k) => [k, await probe(k)])).then((r) => { encoders = r.filter((x) => x[1]).map((x) => x[0]); if (!encoders.length) encoders = ["x264"]; toUI("encoders", encoders); });
  app.getGPUInfo("basic").then((g) => { gpuName = (g.gpuDevice || []).map((d) => d.deviceString || d.vendorId).filter(Boolean).join(" / "); }).catch(() => {});
  createUI(); syncStages();
  setTimeout(() => updater("check"), 8000); setInterval(() => updater("check"), 3 * 3600e3);
});
app.on("second-instance", () => { if (ui) { if (ui.isMinimized()) ui.restore(); ui.focus(); } });
app.on("before-quit", () => { app.isQuitting = true; stopAll(); globalShortcut.unregisterAll(); });
app.on("window-all-closed", () => app.quit());
if (process.defaultApp) app.setAsDefaultProtocolClient("b6o6studio", process.execPath, [path.resolve(process.argv[1] || ".")]); else app.setAsDefaultProtocolClient("b6o6studio");
