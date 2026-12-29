// B6O6 STUDIO — برنامج البث (Electron + FFmpeg). الواجهة والمسرح صفحات من المنصة نفسها (نفس الحساب والجلسة)،
// والبرنامج يضيف القدرات المحلية: التقاط الشاشة/النوافذ/الكاميرا/الصوت، تركيب المشهد خارج الشاشة (Offscreen)،
// الترميز بـ NVENC/AMF/QuickSync/x264 والبث لعدة منصات والتسجيل، مراقبة الأداء، الاختصارات العامة، والتحديث الآمن.
"use strict";
const { app, BrowserWindow, ipcMain, desktopCapturer, session, protocol, net, dialog, shell, globalShortcut, Menu, powerSaveBlocker, screen } = require("electron");
const path = require("path"), fs = require("fs"), os = require("os"), { spawn } = require("child_process"), { pathToFileURL } = require("url");
const F = require("./ffargs.js");
const PRIV = require("./privacy.js");
const DECK = require("./deck.js");
const { Timeline } = require("./avsync.js");
const RELAY = require("./relay.js"); // V37: مرحّل البث — يمنع التعليق ثم التسارع
const cfg = require("./config.json");
// B6O6_URL يُستخدم فقط في الفحص الذاتي (B6O6_SELFTEST) لتشغيل البرنامج على خادم اختبار محلي
const SELFTEST = process.env.B6O6_SELFTEST || "";
const BASE = String((SELFTEST && process.env.B6O6_URL) || cfg.url || "").replace(/\/$/, "");
const PART = "persist:b6o6studio";
app.setAppUserModelId("com.b6o6.studio");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
// تسريع الرسم بكرت الشاشة (المعاينة والإضافات المتحركة) بدل المعالج
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.commandLine.appendSwitch("enable-zero-copy");
if (!app.requestSingleInstanceLock()) { app.quit(); }
protocol.registerSchemesAsPrivileged([{ scheme: "b6o6file", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true, bypassCSP: true } }]);

let ui = null, stages = {}, previews = {}, live = { streaming: false, recording: false, procs: [], recProc: null, startedAt: 0, recAt: 0, retry: 0 };
let ST = { canvases: { h: { on: true, w: 1920, h: 1080 }, v: { on: false, w: 1080, h: 1920 } }, outputs: [], rec: {}, fps: 30 };
let encoders = ["x264"], encCaps = { x264: { h264: true, hq: true } }, blocker = null, frames = { h: null, v: null }, keys = {};
const sameOrigin = (u) => { try { return new URL(u).origin === new URL(BASE).origin; } catch { return false; } };
let toUI = (ch, d) => { if (ui && !ui.isDestroyed()) ui.webContents.send(ch, d); };
const ffmpegPath = () => { const p = path.join(process.resourcesPath || "", "ffmpeg", "ffmpeg.exe"); return fs.existsSync(p) ? p : "ffmpeg"; };
const KEYS_FILE = () => path.join(app.getPath("userData"), "outputs.json");
// مفاتيح البث تُحفظ على هذا الجهاز فقط (مشفّرة بحساب ويندوز عبر safeStorage) — لا تُرسل للخادم أبداً
function loadKeys() { try { const { safeStorage } = require("electron"); const raw = fs.readFileSync(KEYS_FILE()); keys = JSON.parse(safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(raw) : raw.toString()); } catch { keys = {}; } }
function saveKeys() { try { const { safeStorage } = require("electron"); const s = JSON.stringify(keys); fs.writeFileSync(KEYS_FILE(), safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(s) : s); } catch {} }

/* ---------------- النوافذ ---------------- */
function createUI() {
  ui = new BrowserWindow({ width: 1560, height: 940, minWidth: 720, minHeight: 600, title: "B6O6 STUDIO — بطوط ستوديو", backgroundColor: "#070b14", icon: path.join(__dirname, "icon.png"),
    webPreferences: { partition: PART, preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  Menu.setApplicationMenu(null);
  ui.loadURL(BASE + "/studio/app.html");
  // شات صانع المحتوى في نافذة مستقلة (نفس الحساب) — أي رابط آخر يفتح في المتصفح
  ui.webContents.setWindowOpenHandler(({ url }) => { if (sameOrigin(url) && /[?&]b6pop=1/.test(url)) return { action: "allow", overrideBrowserWindowOptions: { width: 420, height: 720, minWidth: 260, minHeight: 300, autoHideMenuBar: true, backgroundColor: "#070b14", title: "شات بطوط ستوديو", webPreferences: { partition: PART, contextIsolation: true, sandbox: true } } };
    shell.openExternal(url); return { action: "deny" }; });
  ui.webContents.on("will-navigate", (e, u) => { if (!sameOrigin(u)) { e.preventDefault(); shell.openExternal(u); } });
  ui.webContents.on("did-create-window", (w, d) => { if (!/[?&]b6pop=1/.test((d && d.url) || "")) return; chatWin = w; applyChatWin(); w.on("closed", () => { if (chatWin === w) chatWin = null; toUI("chatwin", { open: false }); }); toUI("chatwin", { open: true }); });
  ui.on("close", (e) => { if ((live.streaming || live.recording) && !app.isQuitting) { const r = dialog.showMessageBoxSync(ui, { type: "warning", buttons: ["إيقاف البث والخروج", "رجوع"], defaultId: 1, cancelId: 1, message: "البث أو التسجيل شغّال الحين", detail: "الخروج يوقف البث والتسجيل." }); if (r !== 0) { e.preventDefault(); return; } stopAll(); } });
  // SMART ADAPTIVE WORKSPACE: نبلّغ الواجهة بالشاشة الحالية (الاتجاه، الدقة، تكبير ويندوز) ونجبر إعادة الرسم بعد النقل بين شاشات بدقات مختلفة.
  // هذا يخص نافذة الواجهة فقط — نوافذ البث (OUTPUT) مستقلة وما تتأثر.
  let dispT = 0; const dispNow = () => { clearTimeout(dispT); dispT = setTimeout(() => { if (!ui || ui.isDestroyed()) return; try { const b = ui.getContentBounds(), d = screen.getDisplayMatching(ui.getBounds()), all = screen.getAllDisplays();
      toUI("display", { w: b.width, h: b.height, scale: d.scaleFactor, rotation: d.rotation, dw: d.size.width, dh: d.size.height, portraitScreen: d.size.height > d.size.width, id: d.id, count: all.length });
      ui.webContents.invalidate(); } catch (e) {} }, 120); };
  for (const ev of ["moved", "resize", "maximize", "unmaximize", "enter-full-screen", "leave-full-screen", "restore"]) ui.on(ev, dispNow);
  for (const ev of ["display-metrics-changed", "display-added", "display-removed"]) screen.on(ev, dispNow);
  ui.webContents.on("did-finish-load", dispNow);
  ui.webContents.once("did-finish-load", () => setTimeout(updCheckMark, 2500));
  ui.webContents.on("did-finish-load", () => { uiReady = true; if (pendingLink) setTimeout(() => { if (pendingLink) { toUI("deeplink", pendingLink); pendingLink = null; } }, 2500); });
  ui.on("closed", () => { ui = null; for (const k of Object.keys(stages)) closeStage(k); for (const k of Object.keys(previews)) closePreview(k); app.quit(); });
}
function stageUrl(cv, role, audio) { return `${BASE}/studio/stage.html?canvas=${cv}&role=${role}&audio=${audio ? 1 : 0}&pcmv=2`; }
/* V33.2: قراءة آمنة لقطع الصوت القادمة من المسرح — تقبل الصيغتين (ArrayBuffer القديمة و {b,f} الجديدة) وأي TypedArray،
   وترفض أي شي ثاني بدون ما يطيح البرنامج (كان Buffer.from(Object) يرمي استثناء في العملية الرئيسية). */
const PCM_MAX = 48000 * 4; // ثانية كاملة كحد أقصى للقطعة (القطع الطبيعية 20ms = 3840 بايت)
function pcmOf(d) { let raw = d, ef;
  if (d && typeof d === "object" && !ArrayBuffer.isView(d) && !(d instanceof ArrayBuffer) && "b" in d) { raw = d.b; ef = Number(d.f); if (!Number.isFinite(ef) || ef < 0) ef = undefined; }
  let b = null; if (raw instanceof ArrayBuffer) b = Buffer.from(raw); else if (ArrayBuffer.isView(raw)) b = Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength);
  if (!b || !b.length || b.length > PCM_MAX || b.length % 4) return null; return { b, ef }; }
const ipcLog = { n: 0, last: {} }; function ipcBad(where, e) { ipcLog.n++; const k = where + ":" + (e && e.message || e); const now = Date.now(); if (now - (ipcLog.last[k] || 0) < 60000) return; ipcLog.last[k] = now;
  try { fs.appendFileSync(path.join(app.getPath("userData"), "b6o6-errors.log"), JSON.stringify({ t: new Date().toISOString(), where, err: String(e && e.stack || e).slice(0, 800), v: app.getVersion() }) + "\n"); } catch {} }
function openStage(cv) {
  if (stages[cv] && !stages[cv].isDestroyed()) return stages[cv];
  const c = ST.canvases[cv], audioHost = cv === audioCanvas();
  const w = new BrowserWindow({ show: false, width: c.w, height: c.h, useContentSize: true, frame: false, transparent: false, backgroundColor: "#000000", enableLargerThanScreen: true,
    webPreferences: { offscreen: true, partition: PART, preload: path.join(__dirname, "preload-stage.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  w.setContentSize(c.w, c.h);
  w.webContents.setFrameRate(Math.min(60, ST.fps || 30));
  w.webContents.setAudioMuted(false);
  w.webContents.on("paint", (_e, _dirty, image) => {
    image = fitImage(cv, image, c);
    frames[cv] = image; sendPreview(cv, "program", image);
  });
  w.loadURL(stageUrl(cv, "program", audioHost));
  stages[cv] = w; return w;
}
function closeStage(cv) { const w = stages[cv]; if (w && !w.isDestroyed()) w.destroy(); delete stages[cv]; frames[cv] = null; }
/** وضع الاستوديو: مسرح معاينة منفصل (بدون صوت) يعرض المشهد التالي قبل نقله للبث */
function openPreview(cv) {
  if (previews[cv] && !previews[cv].isDestroyed()) return previews[cv]; const c = ST.canvases[cv];
  const w = new BrowserWindow({ show: false, width: c.w, height: c.h, useContentSize: true, frame: false, enableLargerThanScreen: true, webPreferences: { offscreen: true, partition: PART, preload: path.join(__dirname, "preload-stage.js"), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  w.setContentSize(c.w, c.h);
  w.webContents.setFrameRate(Math.max(10, Math.min(60, PVC.fps || 30))); w.webContents.setAudioMuted(true);
  w.webContents.on("paint", (_e, _d, image) => { sendPreview(cv, "preview", fitImage(cv + "p", image, c)); });
  w.loadURL(stageUrl(cv, "preview", false) + "&edit=1" + (PVC.demo ? "&demo=1" : "")); previews[cv] = w; return w;
}
/* ---------------- صور المعاينة: فقط لما تحتاجها الواجهة (وضع «من محرك البث» أو شاشة Program) وبمعدل وجودة الإعداد ---------------- */
// المعاينة الحية الافتراضية تُرسم داخل الواجهة نفسها بكرت الشاشة؛ هنا لا نضغط JPEG إلا عند الطلب — كان ضغط JPEG لكل إطار على الخيط الرئيسي يسبب تقطيع الواجهة.
let PVC = { mode: "live", fps: 30, q: "full", progFps: 15, paused: false, studio: false, demo: false, want: [] };
const pvLast = {};
function wantOf(cv, role) { return (PVC.want || []).find((x) => x.cv === cv && x.role === role); }
function sendPreview(cv, role, image) { const w = wantOf(cv, role); if (!w || !ui) return; const now = Date.now(), k = cv + role, fps = Math.max(1, Math.min(60, +w.fps || 15));
  if (now - (pvLast[k] || 0) < 1000 / fps - 4) return; pvLast[k] = now;
  const low = w.tiny ? 96 : PVC.q === "low" ? 640 : 960, q = w.tiny ? 40 : PVC.q === "low" ? 55 : 72;
  const pv = image.resize(cv === "v" ? { height: low } : { width: low }, "good").toJPEG(q); toUI("preview", { canvas: cv, role, jpg: pv, tiny: !!w.tiny }); }
/** لو قيّد النظام حجم نافذة المسرح (أكبر من الشاشة) يصغّر المسرح نفسه بنفس النسبة ونقص الجزء الصحيح ثم نكبّره — بدون تمدد أو إزاحة */
const fitK = {};
function fitImage(key, image, c) { const sz = image.getSize(); if (sz.width === c.w && sz.height === c.h) return image; const f = fitK[key];
  if (f && f.k < 1 && f.vw) { const dsf = sz.width / f.vw; const cw = Math.min(sz.width, Math.round(c.w * f.k * dsf)), ch = Math.min(sz.height, Math.round(c.h * f.k * dsf)); image = image.crop({ x: 0, y: 0, width: cw, height: ch }); }
  return image.resize({ width: c.w, height: c.h, quality: "good" }); }
function applyPreviewCfg(c) { PVC = { ...PVC, ...(c || {}) }; for (const cv of ["h", "v"]) { const need = ST.canvases[cv].on && !!wantOf(cv, "preview");
    if (need) { const w = previews[cv]; if (w && !w.isDestroyed()) { if (w.__demo !== !!PVC.demo) { closePreview(cv); openPreview(cv).__demo = !!PVC.demo; } else w.webContents.setFrameRate(Math.max(10, Math.min(60, PVC.fps || 30))); } else openPreview(cv).__demo = !!PVC.demo; }
    else closePreview(cv); } }
function closePreview(cv) { const w = previews[cv]; if (w && !w.isDestroyed()) w.destroy(); delete previews[cv]; }
const audioCanvas = () => (ST.canvases.h.on ? "h" : "v");
function syncStages() { for (const cv of ["h", "v"]) { if (ST.canvases[cv].on) { const w = stages[cv]; if (w && !w.isDestroyed()) { const [cw, ch] = w.getContentSize(); if (cw !== ST.canvases[cv].w || ch !== ST.canvases[cv].h) { closeStage(cv); } } openStage(cv); } else closeStage(cv); } }

/* ---------------- البث والتسجيل (FFmpeg) ---------------- */
let portSeq = 0;
/* ---------------- مزامنة الصوت والصورة ---------------- */
// AS: إعدادات المستخدم (تلقائي + فرق يدوي + أقل فرق لمصدر)، LAT: زمن الكاميرا/المايك المقاس فعلياً من المسرح
let AS = { auto: true, offset: 0, minSrc: 0 }, LAT = { cam: null, mic: null, at: 0 }, SYNC_LEGACY = false;
// التلقائي يأخّر الصوت فقط لما الكاميرا فعلاً أبطأ من المايك (قياس معقول 10–300ms)، وبحد 200ms — ولا يضيف شي لو الصوت أصلاً متأخر
function autoDelay() { if (!AS.auto || AS.raw || LAT.cam == null || Date.now() - LAT.at > 15000 || LAT.cam < 10 || LAT.cam > 300) return 0; return Math.max(0, Math.min(200, Math.round(LAT.cam - (LAT.mic || 0)))); }
function syncDelay() { if (AS.raw) return 0; return Math.max(0, Math.min(3000, autoDelay() + (+AS.offset || 0) + (+AS.minSrc || 0))); }
function applySync() { const d = syncDelay(); for (const p of live.procs) if (p.tl) p.tl.setDelay(d); }
function spawnGroup(cv, g, kind) {
  // منفذ صوت محلي لكل عملية (TCP على 127.0.0.1 فقط)
  const port = 47100 + ((process.pid + portSeq++) % 800);
  const cap = encCaps[g.enc] || {}; g = { ...g, hq: g.hq !== false && cap.hq !== false, codec: g.codec && g.codec !== "h264" && cap[g.codec] ? g.codec : "h264" };
  // V37: البث يمر عبر مرحّل لكل منصة (relay.js) — المرمّز ما يتوقف أبداً بسبب الشبكة، والإطارات القديمة تنرمى بدل ما تنرسل دفعة وحدة
  let hub = null, oport = 0; if (kind === "stream" && !g.directOut && g.targets.every((t) => !t.file)) { oport = 48100 + ((process.pid + portSeq++) % 800);
    hub = RELAY.hubFor({ ffmpeg: ffmpegPath(), kbps: +g.bitrate || 6000, dropMs: +ST.netDropMs || 700, targets: g.targets.map((t) => ({ url: F.rtmpTarget(t.url, t.key), name: t.name || t.platform || "RTMP" })), onEvent: relayEvent }); }
  const c = ST.canvases[cv], args = F.buildArgs(g, { inW: c.w, inH: c.h, inFps: g.fps || 30, audioIn: `tcp://127.0.0.1:${port}?listen=1`, cores: os.cpus().length, flvOut: hub ? hub.url(oport) : null });
  const p = spawn(ffmpegPath(), args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true }); if (hub) { p.hub = hub; hub.attach(oport); }
  p.cv = cv; p.kind = kind; p.g = g; p.st = { at: Date.now(), drop0: 0, myDrop: 0, sent: 0 }; p.err = ""; p.audio = null;
  F.connectAudio(port).then((sock) => { if (p.exitCode != null) { sock.destroy(); return; } p.audio = sock; sock.on("error", () => {}); }).catch(() => { p.err += "\naudio input not connected"; });
  p.stdin.on("error", () => {});
  p.stdout.on("data", (d) => F.parseProgress(d, p.st)); p.stderr.on("data", (d) => { p.err = (p.err + d).slice(-4000); });
  // الصوت هو الساعة (avsync.js): يُكتب كما هو بدون رمي ولا تعديل، والفيديو يتبعه بتكرار/تخطي إطار — لا تشويش ولا تراكم تأخير
  const fps = +g.fps || 30, period = 1000 / fps; p.tl = new Timeline(fps, { delayMs: syncDelay() }); p.legacy = SYNC_LEGACY; let t0 = 0, due = 0;
  p.timer = setInterval(() => { const img = frames[cv]; if (!img || !p.stdin.writable) return; const now = performance.now();
    if (p.legacy) { // سلوك 0.1.12 للمقارنة في الفحص الذاتي فقط: إسقاط إطارات بدون تعويض + رمي قطع الصوت عند الضغط (في معالج pcm)
      if (!t0) t0 = now - period; const target = Math.floor((now - t0) / period); let n = target - due; if (n <= 0) return; if (p.stdin.writableNeedDrain) { p.st.myDrop += n; due += n; return; } const b = img.toBitmap(); for (let i = 0; i < n; i++) { p.stdin.write(b); p.st.sent++; } due += n; return; }
    { const at = p.st.sent * period, dms = p.tl.overflow(); if (dms && p.hub) p.hub.retimer.addGap(at, Math.round(dms / period) * period); } // التخطي يصير فجوة حقيقية في التوقيت (ما «ينضغط» الوقت)
    if (p.audio && p.audio.writable) { while (!p.audio.writableNeedDrain) { const a = p.tl.audioOut(19200); if (!a) break; p.audio.write(a); } }
    let n = p.tl.videoDue(now); if (n > fps / 2) { const at = p.st.sent * period, k = p.tl.skipVideo(n - 1); p.st.myDrop += k; n -= k; if (k && p.hub) p.hub.retimer.addGap(at, k * period); } // المرمّز متأخر ثانيتين: الصورة تقفز للحاضر، الصوت ما يتأثر
    if (n > 0 && !p.stdin.writableNeedDrain) { const k = Math.min(n, 4); if (p.__img !== img) { p.__img = img; p.__bmp = img.toBitmap(); ENG.tot.written++; } else ENG.tot.stale++; const b = p.__bmp; for (let i = 0; i < k; i++) { p.stdin.write(b); p.st.sent++; } p.tl.videoWrote(k); if (k > 1) p.tl.st.vDup += k - 1; } }, Math.max(4, Math.floor(period / 3)));
  p.on("close", (code) => { clearInterval(p.timer); if (p.hub) { const h = p.hub; setTimeout(() => h.close(), 300); } if (p.audio) { try { p.audio.destroy(); } catch {} } live.procs = live.procs.filter((x) => x !== p); if (live.recProc === p) live.recProc = null;
    if (kind === "stream" && live.streaming && !p.stopping) { // انقطاع: إعادة اتصال تلقائية بتأخير متزايد
      const wait = Math.min(30000, 2000 * Math.pow(2, live.retry++)); toUI("live", { ...pubLive(), warn: `انقطع البث (${(p.err.split("\n").filter(Boolean).pop() || "").slice(0, 160).replace(/rtmps?:\/\/\S+/g, F.redact)}) — إعادة المحاولة بعد ${Math.round(wait / 1000)} ث` });
      setTimeout(() => { if (live.streaming) { const np = spawnGroup(cv, g, "stream"); live.procs.push(np); toUI("live", pubLive()); } }, wait); }
    else if (kind === "rec" && live.recording && !p.stopping) { live.recording = false; toUI("live", { ...pubLive(), warn: "توقف التسجيل: " + (p.err.split("\n").filter(Boolean).pop() || code) }); }
    toUI("live", pubLive()); });
  setTimeout(() => { if (p.exitCode == null) live.retry = 0; }, 15000);
  return p;
}
/** أحداث المرحّل: إعادة اتصال منصة / تخطي إطارات بسبب الشبكة — تظهر للمستخدم بلغة بسيطة */
const relayWarnAt = {};
function relayEvent(ev, d) { const now = Date.now(), k = ev + "|" + d.name; if (ev === "drop") { ENG.netDrop = (ENG.netDrop || 0) + (d.frames || 0); if (now - (relayWarnAt[k] || 0) < 15000) return; relayWarnAt[k] = now;
    toUI("live", { ...pubLive(), warn: `الإنترنت بطيء مع ${d.name}: تخطينا ${d.frames} إطار قديم عشان يبقى البث مباشر بدون تسارع` }); return; }
  if (ev === "reconnecting") { toUI("live", { ...pubLive(), warn: `انقطع الاتصال مع ${d.name} — إعادة الاتصال بعد ${Math.round((d.wait || 0) / 1000)} ث (البث والكاميرا مستمرين)` }); return; }
  if (ev === "live") toUI("live", pubLive()); }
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
  const g = { enc: F.pickEncoder(r.enc || "auto", encoders), bitrate: r.bitrate || 12000, fps: r.fps || 30, res: F.resOf(r.res), codec: r.codec || "h264", rc: r.rc || "cbr", cq: r.cq || 18, preset: r.preset || "", scaler: r.scaler || "lanczos", color: r.color || "", keyint: 2, targets: [{ file, fileFmt: ext === "mp4" ? "mp4" : "matroska" }] };
  const p = spawnGroup(cv, g, "rec"); live.recProc = p; live.procs.push(p); live.recording = true; live.recAt = Date.now(); live.recFile = file;
  blocker = blocker == null ? powerSaveBlocker.start("prevent-display-sleep") : blocker; toUI("live", pubLive()); return { ok: true, file };
}
function stopRec() { live.recording = false; const p = live.recProc; if (p) { p.stopping = true; try { p.stdin.end(); if (p.audio) p.audio.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 8000); } relBlock(); toUI("live", pubLive()); return { ok: true, file: live.recFile }; }
function stopAll() { stopStream(); stopRec(); }
function relBlock() { if (!live.streaming && !live.recording && blocker != null) { try { powerSaveBlocker.stop(blocker); } catch {} blocker = null; } }
const pubLive = () => ({ streaming: live.streaming, recording: live.recording, startedAt: live.startedAt, recAt: live.recAt, recFile: live.recFile || "", procs: live.procs.map((p) => ({ relays: p.hub ? p.hub.info() : null, kind: p.kind, cv: p.cv, enc: p.g.enc, targets: p.g.targets.map((t) => t.file ? "تسجيل" : (t.name || t.platform || "RTMP")) })) });

/* ================= V33 HYPER ENGINE: قياس كل نوع دروب لحاله + أولوية المحرك =================
   render  = المسرح (الرسم) علّق أو أبطأ من المعدل → نفس الإطار يتكرر (تجمد)
   capture = الكاميرا/اللعبة توصل إطارات أقل من المتوقع
   encode  = المرمّز ما يلحق (speed<1 أو المدخل مسدود) → نتخطى إطارات
   network = الإنترنت/المنصة ما تستقبل بالسرعة المطلوبة
   pacing  = عدم انتظام وصول الإطارات للمرمّز
   ahead   = الوسائط سبقت الوقت الحقيقي (سبب «التجمد ثم التسارع») — لازم صفر */
const ENG = { stage: {}, pcm: { last: 0, maxGap: 0 }, win: [], tot: { render: 0, capture: 0, encode: 0, network: 0, written: 0, stale: 0 }, prio: null,
  pcmIn(now) { if (this.pcm.last) this.pcm.maxGap = Math.max(this.pcm.maxGap, now - this.pcm.last); this.pcm.last = now; },
  perf(cv, d) { this.stage[cv] = { ...d, at: Date.now() }; } };
function engTick(outs, gpu, appCpu) { const now = Date.now(), tFps = +ST.fps || 30, issues = [], m = {};
  const st = Object.entries(ENG.stage).filter(([cv]) => ST.canvases[cv] && ST.canvases[cv].on);
  m.renderFps = st.length ? Math.min(...st.map(([, d]) => d.fps || 0)) : null; m.renderStallMs = st.length ? Math.max(...st.map(([, d]) => d.lagMax || 0)) : 0; m.audioGapMs = Math.round(ENG.pcm.maxGap); ENG.pcm.maxGap = 0;
  const caps = []; for (const [cv, d] of st) for (const c of d.cams || []) caps.push({ ...c, cv }); m.capture = caps;
  let encLag = 0, netLag = 0, ahead = 0; for (const p of live.procs) { const k = p.__eng || (p.__eng = { skip0: 0, w0: 0, s0: 0 }), vs = p.tl ? p.tl.st.vSkip : 0, my = p.st.myDrop || 0;
    const newSkip = (vs + my) - k.skip0; k.skip0 = vs + my; const isNet = p.kind === "stream" && /Connection|Broken pipe|timed out|fifo.*(drop|overflow)|Error writing|I\/O error/i.test(p.err.slice(-600)) && (p.__errLen !== p.err.length);
    p.__errLen = p.err.length; if (newSkip > 0) { if (isNet || (p.kind === "stream" && p.g.enc !== "x264" && (gpu == null || gpu < 85) && appCpu < 85 && (p.st.speed || 1) < .97)) { netLag += newSkip; ENG.tot.network += newSkip; } else { encLag += newSkip; ENG.tot.encode += newSkip; } }
    if (p.tl) ahead = Math.max(ahead, p.tl.aheadMs(performance.now())); }
  { const nd = (ENG.netDrop || 0) - (ENG.netDrop0 || 0); ENG.netDrop0 = ENG.netDrop || 0; if (nd > 0) { netLag += nd; ENG.tot.network = (ENG.tot.network || 0) + nd; } } // V37: إطارات تخطاها المرحّل بسبب الشبكة
  m.encodeSkips = encLag; m.networkSkips = netLag; m.aheadMs = ahead;
  const renderBad = m.renderStallMs > 150 || (m.renderFps != null && m.renderFps < tFps * .7 && live.procs.length);
  if (renderBad) { ENG.tot.render++; issues.push({ k: "render", sev: m.renderStallMs > 500 ? 2 : 1, msg: gpu != null && gpu > 90 ? "يا عسل، كرت الشاشة عليه ضغط مرتفع، وهذا يخلي رسم المشهد يتأخر ويتكرر الإطار." : "رسم المشهد تأخر لحظة (المسرح علّق " + m.renderStallMs + "ms) — الإطار يتكرر بدل ما يتسارع البث.", fix: "خفّف الإضافات المتحركة غير الظاهرة، أو حدّد إطارات اللعبة (FPS Cap) أقل من شاشتك بـ 10%، وخلّ «أولوية المحرك» مفعّلة." }); }
  for (const c of caps) { const exp = c.type === "camera" ? 24 : tFps * .8; if (c.fps && c.fps < exp * .6) { ENG.tot.capture++; issues.push({ k: "capture", sev: 1, msg: `${c.name || (c.type === "camera" ? "الكاميرا" : "الالتقاط")} توصل ${c.fps} إطار فقط بالثانية.`, fix: c.type === "camera" ? "جرّب منفذ USB ثاني أو دقة أقل للكاميرا، أو سكّر أي برنامج ثاني يستخدمها." : "استخدم التقاط النافذة بدل الشاشة كاملة، وشغّل اللعبة بوضع Borderless." }); } }
  if (encLag) issues.push({ k: "encode", sev: encLag > tFps ? 2 : 1, msg: "محرك الترميز ما يقدر يعالج الإطارات بالسرعة المطلوبة (" + encLag + " إطار انتخطى).", fix: "استخدم ترميز كرت الشاشة (NVENC/AMF/QSV)، أو Preset أسرع، أو قلّل الدقة/الإطارات لهذا المخرج فقط." });
  if (netLag) issues.push({ k: "network", sev: netLag > tFps ? 2 : 1, msg: "اتصال الإنترنت غير مستقر، وهذا يؤثر على جودة البث (" + netLag + " إطار).", fix: "استخدم كيبل بدل الواي فاي، أو قلّل Bitrate لهذي المنصة، أو أوقف التحميلات بالخلفية." });
  if (ahead > 250) issues.push({ k: "ahead", sev: 2, msg: "البث سبق الوقت الحقيقي بـ " + ahead + "ms — المحرك يصححه تلقائياً.", fix: "" });
  ENG.win.push({ at: now, ...m, issues: issues.map((x) => x.k) }); if (ENG.win.length > 60) ENG.win.shift();
  // سجل المحرك أثناء البث/التسجيل (سطر بالثانية، محلي فقط، بدون مفاتيح أو روابط) — للتشخيص الدقيق بعد البث
  if (live.procs.length && !SELFTEST) { try { const dir = path.join(app.getPath("userData"), "engine-log"); if (!ENG.logF) { fs.mkdirSync(dir, { recursive: true }); ENG.logF = path.join(dir, new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".jsonl"); }
    if (!ENG.logBytes || ENG.logBytes < 50e6) { const line = JSON.stringify({ t: now, m, iss: issues.map((x) => x.k), gpu, appCpu, outs: (outs || []).map((o) => ({ k: o.kind, cv: o.cv, enc: o.encKey, fps: o.fps, speed: o.speed, kb: o.kbpsNow, tkb: o.tKbps, drop: o.drop, dup: o.dup })), sync: live.procs.filter((p) => p.tl).map((p) => ({ ahead: p.tl.aheadMs(performance.now()), q: p.tl.queueMs(), late: p.tl.st.aLate, skip: p.tl.st.vSkip })) }) + "\n"; ENG.logBytes = (ENG.logBytes || 0) + line.length; fs.appendFile(ENG.logF, line, () => {}); } } catch {} }
  else if (!live.procs.length) { ENG.logF = null; ENG.logBytes = 0; }
  const w = ENG.win.slice(-10), cnt = (k) => w.filter((x) => x.issues.includes(k)).length; const worst = issues.reduce((a, x) => Math.max(a, x.sev), 0);
  const level = !live.procs.length ? "idle" : worst >= 2 || cnt("render") + cnt("encode") + cnt("network") > 3 ? (issues.find((x) => x.k === "network") ? "net" : issues.find((x) => x.k === "encode") ? "enc" : "busy") : issues.length ? "ok" : "great";
  return { level, issues, m, tot: ENG.tot, prio: ENG.prio }; }
// أولوية المحرك: المسارح + عملية كرت الشاشة في Chromium + FFmpeg (فوق العادي للمعالج، وعالية لجدولة كرت الشاشة) — زي ما يسوي OBS لما اللعبة تاخذ كرت الشاشة 100%
const PRIO_PS = `Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public static class B6G{[DllImport("gdi32.dll")]public static extern int D3DKMTSetProcessSchedulingPriorityClass(IntPtr h,int c);[DllImport("kernel32.dll")]public static extern IntPtr OpenProcess(int a,bool i,int p);[DllImport("kernel32.dll")]public static extern bool CloseHandle(IntPtr h);}'; foreach($x in $args){$h=[B6G]::OpenProcess(0x0600,$false,[int]$x); if($h -eq [IntPtr]::Zero){"$x=open-fail";continue}; $r=[B6G]::D3DKMTSetProcessSchedulingPriorityClass($h,4); [void][B6G]::CloseHandle($h); "$x=$r"}`;
const prioDone = new Set();
function boostEngine() { if (process.platform !== "win32" || ST.engPrio === false) return; const pids = [];
  try { for (const m of app.getAppMetrics()) if (m.type === "GPU") pids.push(m.pid); } catch {}
  for (const w of Object.values(stages)) try { if (w && !w.isDestroyed()) pids.push(w.webContents.getOSProcessId()); } catch {}
  for (const p of live.procs) if (p.pid) pids.push(p.pid);
  const fresh = pids.filter((x) => x && !prioDone.has(x)); if (!fresh.length) return; const res = { cpu: {}, gpu: {} };
  for (const pid of fresh) { prioDone.add(pid); try { os.setPriority(pid, os.constants.priority.PRIORITY_ABOVE_NORMAL); res.cpu[pid] = "above_normal"; } catch (e) { res.cpu[pid] = "fail"; } }
  const psf = path.join(app.getPath("temp"), "b6o6-prio.ps1"); try { fs.writeFileSync(psf, PRIO_PS); } catch {}
  const ps = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", psf, ...fresh.map(String)], { windowsHide: true }); let out = "", perr = "";
  ps.stdout.on("data", (d) => { out += d; }); ps.stderr.on("data", (d) => { perr += d; }); ps.on("error", (e) => { ENG.prio = { ...(ENG.prio || {}), err: String(e.message) }; }); ps.on("close", () => { if (perr) res.err = perr.slice(0, 300); for (const l of out.split(/\r?\n/)) { const m2 = /^(\d+)=(.+)$/.exec(l.trim()); if (m2) res.gpu[m2[1]] = m2[2] === "0" ? "high" : m2[2]; } const o = ENG.prio || {}; ENG.prio = { cpu: { ...(o.cpu || {}), ...res.cpu }, gpu: { ...(o.gpu || {}), ...res.gpu }, err: res.err || o.err, at: Date.now() }; }); }
setInterval(boostEngine, 5000);

/* ---------------- مراقبة الأداء والاتصال ---------------- */
let cpuPrev = os.cpus();
function cpuPct() { const now = os.cpus(); let idle = 0, tot = 0; now.forEach((c, i) => { const p = cpuPrev[i] || c; for (const k of Object.keys(c.times)) tot += c.times[k] - p.times[k]; idle += c.times.idle - p.times.idle; }); cpuPrev = now; return tot ? Math.round(100 * (1 - idle / tot)) : 0; }
let gpuName = "", gpuPct = null, mainLag = { max: 0, sum: 0, n: 0 }, mainLagPub = { max: 0, avg: 0 };
const winBuild = () => { const m = /^\d+\.\d+\.(\d+)/.exec(os.release()); return m ? +m[1] : 0; };
// تأخير الخيط الرئيسي (يقيس تعليق البرنامج فعلياً)
{ let last = Date.now(); setInterval(() => { const now = Date.now(), lag = Math.max(0, now - last - 50); last = now; mainLag.sum += lag; mainLag.n++; if (lag > mainLag.max) mainLag.max = lag; }, 50); }
// استهلاك كرت الشاشة الفعلي من عدادات ويندوز (GPU Engine 3D) — إذا ما توفر القياس يبقى «غير متاح» بدل رقم ثابت
function sampleGpu() { if (process.platform !== "win32") return; const p = spawn("typeperf", ["\\GPU Engine(*engtype_3D)\\Utilization Percentage", "-sc", "1"], { windowsHide: true }); let out = "";
  p.stdout.on("data", (d) => { out += d; }); p.on("error", () => { gpuPct = null; }); p.on("close", () => { const L = out.split(/\r?\n/).filter((l) => /^"\d/.test(l)); if (!L.length) return; const v = L[L.length - 1].split('","').slice(1).map((x) => parseFloat(x.replace(/"/g, ""))).filter((x) => isFinite(x)); gpuPct = v.length ? Math.min(100, Math.round(v.reduce((a, b) => a + b, 0))) : null; });
  setTimeout(() => { try { p.kill(); } catch {} }, 5000); }
setInterval(sampleGpu, 4000);
setInterval(() => { if (!ui) return; const outs = live.procs.map((p) => { const el = (Date.now() - p.st.at) / 1000; const kbps = p.st.bytes && el > 1 ? Math.round((p.st.bytes * 8 / 1000) / el) : p.st.kbps || 0;
    // معدل الإرسال الآني (آخر ثانية) بدل المتوسط من البداية — لفحص جودة البث
    const nowB = p.st.bytes || 0, kNow = p.__lb != null ? Math.max(0, Math.round((nowB - p.__lb) * 8 / 1000)) : kbps; p.__lb = nowB;
    const cvs = ST.canvases[p.cv] || {}; return { kind: p.kind, cv: p.cv, enc: F.ENCODERS[p.g.enc].label, encKey: p.g.enc, codec: (p.g.codec || "h264").toUpperCase(), outRes: p.g.res ? p.g.res.w + "×" + p.g.res.h : (cvs.w || "?") + "×" + (cvs.h || "?"), colorPath: F.colorPath(p.g, cvs.w, cvs.h), hq: p.g.hq !== false, hw: p.g.enc !== "x264", fps: p.st.fps || 0, tFps: +p.g.fps || +ST.fps || 30, speed: p.st.speed || 0, kbps, kbpsNow: kNow, tKbps: +p.g.bitrate || 0, dup: p.st.dup || 0, drop: (p.st.drop || 0) + p.st.myDrop, ffDrop: p.st.drop || 0, appDrop: p.st.myDrop || 0, frames: p.st.frame || 0, ok: (p.st.speed || 0) > .92, retry: live.retry, upSec: Math.round(el), targets: p.kind === "stream" ? (p.g.targets || []).map((t) => t.platform || t.name || "") : [] }; });
  const m = app.getAppMetrics(); const appCpu = Math.round(m.reduce((a, x) => a + (x.cpu ? x.cpu.percentCPUUsage : 0), 0));
  mainLagPub = { max: Math.round(mainLag.max), avg: Math.round(mainLag.sum / Math.max(1, mainLag.n)) }; mainLag = { max: 0, sum: 0, n: 0 };
  const sp = live.procs.find((p) => p.tl); const sync = { raw: !!AS.raw, auto: AS.auto, autoMs: autoDelay(), offset: AS.offset, minSrc: AS.minSrc, applied: syncDelay(), cam: LAT.cam, mic: LAT.mic, skew: sp ? sp.tl.skewMs() : null, queue: sp ? sp.tl.queueMs() : null, silence: sp ? Math.round(sp.tl.st.aSilence / 48) : 0, overflow: sp ? Math.round(sp.tl.st.aOverflow / 48) : 0, vDup: sp ? sp.tl.st.vDup : 0, vSkip: sp ? sp.tl.st.vSkip : 0 };
  let eng = null; try { eng = engTick(outs, gpuPct, appCpu); } catch (e) {}
  toUI("stats", { eng, sync, mainLag: mainLagPub, gpuPct, cpu: cpuPct(), appCpu, ramUsed: Math.round((os.totalmem() - os.freemem()) / 1048576), ramTot: Math.round(os.totalmem() / 1048576), appRam: Math.round(m.reduce((a, x) => a + (x.memory ? x.memory.workingSetSize : 0), 0) / 1024), gpu: gpuName, outs, live: pubLive() }); }, 1000);

/* ---------------- اختبار مزامنة الصوت والصورة (قياس حقيقي من ملف مسجّل) ----------------
   المسرح يعرض وميض أبيض ويصدر نغمة في نفس اللحظة، نسجّل بنفس محرك البث، ثم FFmpeg يقيس توقيت الوميض (showinfo)
   والنغمة (astats) في الملف نفسه. النتيجة = فرق الصوت عن الصورة كما سيصل للمشاهد (بدون زمن الكاميرا/المايك نفسها). */
let SYNCT = null;
function analyzeSync(file, fps) { return new Promise((res) => {
  const a = ["-hide_banner", "-nostats", "-i", file, "-vf", "scale=32:32,showinfo", "-af", "asetnsamples=n=480:p=0,astats=metadata=1:reset=1,ametadata=mode=print:key=lavfi.astats.Overall.RMS_level", "-f", "null", "-"];
  const p = spawn(ffmpegPath(), a, { windowsHide: true }); let err = ""; p.stderr.on("data", (d) => { err += d; }); p.on("error", () => res(null)); setTimeout(() => { try { p.kill(); } catch {} }, 90000);
  p.on("close", () => { const flashes = [], beeps = []; let prevY = 0, prevA = -99, lastT = null, durV = 0, durA = 0;
    for (const line of err.split(/\r?\n/)) {
      let m = /showinfo.*pts_time:([\d.]+).*mean:\[(\d+)/.exec(line); if (m) { const t = +m[1], y = +m[2]; durV = t; if (y > 170 && prevY < 120) flashes.push(t * 1000); prevY = y; continue; }
      m = /ametadata.*pts_time:([\d.]+)/.exec(line); if (m) { lastT = +m[1]; durA = lastT + .01; continue; }
      m = /RMS_level=(-?[\d.]+|-inf)/.exec(line); if (m && lastT != null) { const v = m[1] === "-inf" ? -99 : +m[1]; if (v > -14 && prevA <= -14) beeps.push(lastT * 1000); prevA = v; } }
    const offs = []; for (const f of flashes) { let best = null; for (const b of beeps) if (Math.abs(b - f) < 450 && (best == null || Math.abs(b - f) < Math.abs(best - f))) best = b; if (best != null) offs.push(Math.round(best - f)); }
    const srt = offs.slice().sort((x, y) => x - y); res({ durV: Math.round(durV * 1000), durA: Math.round(durA * 1000), flashes: flashes.length, beeps: beeps.length, offsets: offs, median: srt.length ? srt[srt.length >> 1] : null, first: offs[0] ?? null, last: offs.length ? offs[offs.length - 1] : null, resMs: Math.round(1000 / fps) }); }); }); }
async function runSyncTest(opt) { opt = opt || {}; if (live.streaming) return { ok: false, error: "أوقف البث أول — الاختبار يظهر وميض ونغمة في الصورة" }; if (SYNCT) return { ok: false, error: "فيه اختبار شغّال" };
  const cv = ST.canvases.h.on ? "h" : "v", w = stages[cv]; if (!w || w.isDestroyed()) return { ok: false, error: "محرك البث غير جاهز" };
  const n = Math.max(3, Math.min(60, +opt.n || 6)), every = Math.max(800, Math.min(5000, +opt.every || 1000)), fps = Math.min(60, +ST.fps || 30);
  const file = path.join(os.tmpdir(), `B6O6-sync-test-${Date.now()}.mkv`); SYNCT = {};
  const prev = SYNC_LEGACY; SYNC_LEGACY = !!opt.legacy; const g = { enc: F.pickEncoder("auto", encoders), bitrate: 8000, fps, targets: [{ file, fileFmt: "matroska" }] }; const p = spawnGroup(cv, g, "sync"); SYNC_LEGACY = prev; live.procs.push(p);
  const closed = Promise.race([new Promise((r) => p.on("close", r)), new Promise((r) => setTimeout(r, 15000))]); const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const applied = syncDelay();
  await sleep(1800); try { w.webContents.send("b6", "synctest", { n, every }); } catch {} await sleep(n * every + 1200);
  p.stopping = true; try { p.stdin.end(); if (p.audio) p.audio.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 6000); await closed;
  const r = await analyzeSync(file, fps); SYNCT = null; if (!r || !r.offsets.length) return { ok: false, error: "ما قدرنا نقيس — ما انلقط الوميض أو النغمة في الملف", file, raw: r };
  return { ok: true, file, applied, engine: r.median - applied, ...r }; }

/* ---------------- الاختصارات العامة ---------------- */
function setHotkeys(list) { globalShortcut.unregisterAll(); const failed = [];
  for (const h of Array.isArray(list) ? list : []) { if (!h || !h.accel) continue; try { if (!globalShortcut.register(h.accel, () => toUI("hotkey", { id: h.id, act: h.act, arg: h.arg }))) failed.push(h.accel); } catch { failed.push(h.accel); } }
  return { ok: true, failed }; }

/* ---------------- IPC ---------------- */
/* V31.1 أمان: ملفات الجهاز (صور/فيديو المصادر) تنعرض فقط لو صانع المحتوى اختارها كمصدر، وبامتداد وسائط فقط.
   قبلها: أي صفحة داخل البرنامج (مثل مصدر «رابط متصفح» خارجي) تقدر تقرأ أي ملف في الجهاز عبر b6o6file:// */
const MEDIA_EXT = /\.(png|jpe?g|webp|gif|bmp|svg|avif|mp4|webm|mov|mkv|m4v|mp3|wav|ogg|m4a|aac|flac)$/i, ALLOWED = new Set();
const normP = (p) => path.resolve(String(p || "")).replace(/\\/g, "/").toLowerCase();
function serveLocal(req) { let p = decodeURIComponent(req.url.replace(/^b6o6file:\/+/, "")); p = /^[a-zA-Z]:/.test(p) ? p : "/" + p; const n = normP(p);
  if (!MEDIA_EXT.test(n) || !ALLOWED.has(n)) return new Response("forbidden", { status: 403 }); return net.fetch(pathToFileURL(p).toString()); }
function guardIpc(e) { const u = e.senderFrame && e.senderFrame.url || ""; return sameOrigin(u); }
/* ---------------- V31: الخصوصية — قراءة نص الشاشة محلياً (Windows OCR) وتغبيش أرقام الجوال والمعلومات الشخصية ----------------
   الصورة تنكتب ملف مؤقت على نفس الجهاز وتنقرأ بقارئ ويندوز المدمج وتنحذف فوراً. ما يطلع شي من الجهاز. */
let PCFG = {}, ocrP = null, ocrQ = [], ocrInfo = { state: "off" }; const pmem = new PRIV.BoxMemory(4000), ocrDir = path.join(os.tmpdir(), "b6o6-ocr");
function ocrStart() { if (ocrP) return; if (process.platform !== "win32") { ocrInfo = { state: "unsupported" }; return; }
  try { fs.mkdirSync(ocrDir, { recursive: true }); const ps1 = path.join(ocrDir, "ocr.ps1"); fs.writeFileSync(ps1, "\ufeff" + PRIV.OCR_PS, "utf8");
    ocrP = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", ps1], { windowsHide: true }); ocrInfo = { state: "starting" }; let buf = "";
    ocrP.stdout.on("data", (c) => { buf += c.toString("utf8"); let i; while ((i = buf.indexOf("\n")) >= 0) { const ln = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!ln) continue; let j; try { j = JSON.parse(ln.replace(/^\ufeff/, "")); } catch { continue; }
      if (j.ready) { ocrInfo = { state: "ready", langs: j.langs || [] }; continue; } const q = ocrQ.shift(); if (!q) continue; try { fs.unlinkSync(q.file); } catch {} if (j.error) { ocrInfo.lastError = j.error; pboxSend(q.src); continue; } ocrDone(q, j); } });
    ocrP.stderr.on("data", (c) => { ocrInfo.lastError = String(c).slice(0, 300); }); ocrP.on("exit", () => { ocrP = null; ocrQ.forEach((q) => { try { fs.unlinkSync(q.file); } catch {} }); ocrQ = []; if (ocrInfo.state !== "unsupported") ocrInfo = { state: "stopped", lastError: ocrInfo.lastError }; });
  } catch (e) { ocrInfo = { state: "error", lastError: String(e.message || e) }; ocrP = null; } }
function ocrStop() { if (ocrP) try { ocrP.kill(); } catch {} ocrP = null; }
function ocrFrame(d) { if (!d || !d.png || !(PCFG.auto && PCFG.auto.on)) return pboxSend(d && d.src); ocrStart(); if (!ocrP || ocrQ.length > 2) return pboxSend(d.src);
  const file = path.join(ocrDir, "f" + Date.now() + "-" + Math.random().toString(36).slice(2, 7) + ".png"); try { fs.writeFileSync(file, Buffer.from(d.png)); } catch { return pboxSend(d.src); }
  ocrQ.push({ file, src: d.src, at: Date.now() }); ocrP.stdin.write(file + "\n"); }
let ocrDone = function (q, j) { const a = PCFG.auto || {}, r = PRIV.findPrivate(j, { phone: a.phone !== false, email: a.email !== false, iban: a.iban !== false, words: a.words || [] });
  ocrInfo.lastMs = Date.now() - q.at; ocrInfo.reads = (ocrInfo.reads || 0) + 1; if (r.boxes.length) { ocrInfo.found = (ocrInfo.found || 0) + r.boxes.length; toUI("privacy", { hits: r.hits.map((h) => h.kind), src: q.src }); }
  pmem.update(q.src, r.boxes, Date.now()); pboxSend(q.src); }
function pboxSend(src) { const boxes = PCFG.auto && PCFG.auto.on ? pmem.all(Date.now()) : {}, d = { boxes, src };
  for (const w of [...Object.values(stages), ...Object.values(previews)]) if (w && !w.isDestroyed()) try { w.webContents.send("b6", "pbox", d); } catch {} toUI("stage", { canvas: "h", role: "program", t: "pbox", d }); }

/* ---------------- Stream Deck: B6O6 Studio Control (خادم محلي 127.0.0.1 + رمز سري) ---------------- */
const DECK_FILE = () => path.join(app.getPath("userData"), "streamdeck.json");
let deckCfg = null, deckSrv = null;
function deckLoad() { if (deckCfg) return deckCfg; try { deckCfg = JSON.parse(fs.readFileSync(DECK_FILE(), "utf8")); } catch { deckCfg = {}; } if (!deckCfg.token) deckCfg.token = require("crypto").randomBytes(24).toString("base64url"); deckCfg.port = +deckCfg.port || 47821; try { fs.writeFileSync(DECK_FILE(), JSON.stringify(deckCfg)); } catch {} return deckCfg; }
function deckSave() { try { fs.writeFileSync(DECK_FILE(), JSON.stringify(deckCfg)); } catch {} }
async function deckApply() { const c = deckLoad(); if (!c.on) { if (deckSrv) deckSrv.stop(); return { on: false, port: c.port, clients: 0 }; }
  if (!deckSrv) deckSrv = DECK.createDeckServer({ port: c.port, token: c.token, onAct: (a) => toUI("deck", a) });
  try { await deckSrv.start(); return { on: true, port: c.port, clients: deckSrv.clients }; } catch (e) { return { on: true, port: c.port, error: e.code === "EADDRINUSE" ? "المنفذ مستخدم من برنامج ثاني" : String(e.message || e) }; } }


/* ---------------- B6O6 AVATARS: مدخلات الكيبورد والماوس للشخصيات التفاعلية ----------------
   خصوصية: ما نسجّل ولا نرسل أي حرف أو نص — فقط «عدد الضغطات» و«نوعها» (اتجاه WASD / مسافة) ومكان الماوس، ومحلياً داخل البرنامج فقط.
   بدون حقن داخل الألعاب: خطّاف إدخال عام من ويندوز (uiohook) مثل برامج Push-to-talk، والماوس من موقع المؤشر في النظام. */
let AVIN = { on: false, keys: 0, dir: null, space: 0, hook: null, poll: null, mode: "" };
function avSend(d) { for (const w of [...Object.values(stages), ...Object.values(previews)]) if (w && !w.isDestroyed()) try { w.webContents.send("b6", "avin", d); } catch {} toUI("avin", d); }
function avInput(on) { if (on === AVIN.on) return AVIN.mode; AVIN.on = on;
  if (!on) { clearInterval(AVIN.poll); AVIN.poll = null; try { AVIN.hook && AVIN.hook.stop(); } catch {} AVIN.hook = null; return "off"; }
  try { const { uIOhook, UiohookKey: K } = require("uiohook-napi"), DIR = { [K.W]: "w", [K.A]: "a", [K.S]: "s", [K.D]: "d" };
    uIOhook.on("keydown", (e) => { AVIN.keys++; if (e.keycode === K.Space) AVIN.space = 1; if (DIR[e.keycode]) AVIN.dir = DIR[e.keycode]; });
    uIOhook.on("keyup", (e) => { if (DIR[e.keycode] && AVIN.dir === DIR[e.keycode]) AVIN.dir = null; }); uIOhook.start(); AVIN.hook = uIOhook; AVIN.mode = "keyboard+mouse"; } catch (e) { AVIN.mode = "mouse"; }
  let last = ""; AVIN.poll = setInterval(() => { let mx = 0, my = 0; try { const p = screen.getCursorScreenPoint(), D = screen.getDisplayNearestPoint(p).bounds; mx = ((p.x - D.x) / D.width - .5) * 2; my = ((p.y - D.y) / D.height - .5) * 2; } catch {}
    const d = { keys: AVIN.keys, space: AVIN.space, dir: AVIN.dir, mx: Math.round(mx * 100) / 100, my: Math.round(my * 100) / 100 }; AVIN.keys = 0; AVIN.space = 0; const k = JSON.stringify(d); if (k === last && !d.keys) return; last = k; avSend(d); }, 40);
  return AVIN.mode; }

/* ---------------- V31: الشات العائم فوق الألعاب (Always On Top) + Click Through — إمكانيات ويندوز الرسمية فقط ---------------- */
let chatWin = null, CW = {};
function applyChatWin() { const w = chatWin; if (!w || w.isDestroyed()) return; const c = CW;
  try { w.setAlwaysOnTop(!!c.top, "screen-saver"); w.setVisibleOnAllWorkspaces(!!c.top, { visibleOnFullScreen: true }); w.setIgnoreMouseEvents(!!c.click, { forward: true }); w.setOpacity(Math.max(.2, Math.min(1, +c.opacity || 1))); w.setMovable(!c.lockPos && !c.click); w.setResizable(!c.lockSize && !c.click); w.setFocusable(!c.click); w.setSkipTaskbar(!!c.click);
    if (c.display != null && c.display !== "") { const D = screen.getAllDisplays().find((x) => String(x.id) === String(c.display)); if (D) { const b = w.getBounds(), wa = D.workArea; if (b.x < wa.x || b.y < wa.y || b.x >= wa.x + wa.width || b.y >= wa.y + wa.height) w.setBounds({ x: wa.x + wa.width - b.width - 24, y: wa.y + 80, width: b.width, height: b.height }); } } } catch {} }
const handle = (ch, fn) => ipcMain.handle(ch, async (e, ...a) => { if (!guardIpc(e)) throw new Error("denied"); return fn(...a); });
handle("studio:synctest", (o) => runSyncTest(o));
handle("studio:privacy", (c) => { PCFG = c && typeof c === "object" ? c : {}; if (PCFG.auto && PCFG.auto.on) ocrStart(); else { ocrStop(); pmem.m = {}; pboxSend(); } return ocrInfo; });
handle("studio:privacyInfo", () => ocrInfo);
handle("studio:chatwin", (c) => { if (c && typeof c === "object") { CW = { ...CW, ...c }; applyChatWin(); } return { open: !!(chatWin && !chatWin.isDestroyed()), cfg: CW }; });
handle("studio:avinput", (on) => avInput(!!on));
handle("studio:deck", async (q) => { const c = deckLoad(); q = q || {};
  if (q.on != null) { c.on = !!q.on; deckSave(); }
  if (q.regen) { c.token = require("crypto").randomBytes(24).toString("base64url"); deckSave(); if (deckSrv) deckSrv.setToken(c.token); }
  const st = await deckApply(); return { ...st, token: q.reveal ? c.token : c.token.slice(0, 4) + "••••••••", running: !!(deckSrv && deckSrv.running), clients: deckSrv ? deckSrv.clients : 0 }; });
handle("studio:deckState", (s) => { if (deckSrv) deckSrv.state(s); return true; });
app.whenReady().then(() => { if (deckLoad().on) deckApply(); });
handle("studio:displays", () => { try { const P = screen.getPrimaryDisplay().id; return screen.getAllDisplays().map((d, i) => ({ id: String(d.id), name: "شاشة " + (i + 1) + (d.id === P ? " (الرئيسية)" : "") + " — " + d.size.width + "×" + d.size.height })); } catch { return []; } });
/* V31.1 فحص صحة البرنامج — قياسات حقيقية من الجهاز (المساحة، الوصول لخوادم البث، المرمّز، الإصدار) */
handle("studio:health", async () => { const out = { version: app.getVersion(), os: os.release(), platform: process.platform, cores: os.cpus().length, ramFreeMB: Math.round(os.freemem() / 1048576), ramTotMB: Math.round(os.totalmem() / 1048576) };
  const r = ST.rec || {}, dir = r.dir || path.join(app.getPath("videos"), "B6O6 Studio"); try { fs.mkdirSync(dir, { recursive: true }); const st = fs.statfsSync(dir); out.disk = { dir, freeGB: +(st.bavail * st.bsize / 1073741824).toFixed(1), totGB: +(st.blocks * st.bsize / 1073741824).toFixed(1) }; } catch (e) { out.disk = { dir, error: String(e.message || e) }; }
  const ff = ffmpegPath(); out.ffmpeg = { path: ff === "ffmpeg" ? "PATH" : "bundled", ok: ff !== "ffmpeg" || process.platform !== "win32" }; out.encoders = encoders;
  const net = require("net"), hosts = [...new Set((ST.outputs || []).filter((o) => o.on !== false && /^rtmps?:\/\//i.test(o.url || "")).map((o) => { try { const u = new URL(o.url); return u.hostname + ":" + (u.port || (u.protocol === "rtmps:" ? 443 : 1935)); } catch { return null; } }).filter(Boolean))].slice(0, 6);
  out.rtmp = await Promise.all(hosts.map((h) => new Promise((res) => { const [host, port] = h.split(":"), t0 = Date.now(), sk = net.connect({ host, port: +port, timeout: 5000 }); const end = (ok, err) => { try { sk.destroy(); } catch {} res({ host: h, ok, ms: ok ? Date.now() - t0 : null, err }); };
    sk.once("connect", () => end(true)); sk.once("timeout", () => end(false, "timeout")); sk.once("error", (e) => end(false, e.code || e.message)); })));
  out.update = updInfo; out.live = pubLive(); return out; });
handle("studio:showfile", (f) => { if (typeof f === "string" && /B6O6-sync-test-\d+\.mkv$/.test(f)) shell.showItemInFolder(f); return true; });
handle("studio:info", () => ({ version: app.getVersion(), encoders, encCaps, encLabels: Object.fromEntries(encoders.map((k) => [k, F.ENCODERS[k].label])), platform: process.platform, gpu: gpuName, cores: os.cpus().length, memGB: Math.round(os.totalmem() / 1073741824), winBuild: winBuild(), ffmpeg: ffmpegPath() !== "ffmpeg", live: pubLive() }));
handle("studio:config", (c) => { if (c && typeof c === "object") { if (c.canvases) ST.canvases = c.canvases; if (Array.isArray(c.outputs)) ST.outputs = c.outputs; if (c.rec) ST.rec = c.rec; if (c.audioSync && typeof c.audioSync === "object") { AS = { raw: !!c.audioSync.raw, auto: c.audioSync.auto !== false, offset: Math.max(-1000, Math.min(2000, +c.audioSync.offset || 0)), minSrc: Math.max(-2000, Math.min(0, +c.audioSync.minSrc || 0)) }; applySync(); } ST.fps = Math.max(...[30, ...(ST.outputs || []).map((o) => +o.fps || 30)]); syncStages(); } return { ok: true }; });
handle("studio:stage", (cv, role, t, d) => { const w = role === "preview" ? previews[cv] : stages[cv]; if (w && !w.isDestroyed()) w.webContents.send("b6", t, d); return true; });
handle("studio:studioMode", (on) => { PVC.studio = !!on; return true; }); // النسخ القديمة من الواجهة — المعاينة الآن من studio:previewCfg
handle("studio:previewCfg", (c) => { applyPreviewCfg(c); return { ok: true }; });
// منع التقاط البرنامج لنفسه: يستبعد نافذة بطوط ستوديو من التقاط الشاشة (Windows 10 2004+ يزيلها تماماً، الأقدم تظهر سوداء)
handle("studio:protect", (on) => { if (ui && !ui.isDestroyed()) ui.setContentProtection(!!on); return { ok: true, full: process.platform === "win32" ? winBuild() >= 19041 : process.platform === "darwin" }; });
handle("studio:sources", async () => { const own = ui && !ui.isDestroyed() ? ui.getMediaSourceId() : ""; return (await desktopCapturer.getSources({ types: ["screen", "window"], thumbnailSize: { width: 320, height: 180 }, fetchWindowIcons: true })).filter((s) => s.id !== own && !/B6O6 STUDIO/i.test(s.name)).map((s) => ({ id: s.id, name: s.name, kind: s.id.startsWith("screen") ? "screen" : "window", thumb: s.thumbnail.isEmpty() ? "" : s.thumbnail.toDataURL(), icon: s.appIcon && !s.appIcon.isEmpty() ? s.appIcon.toDataURL() : "" })); });
handle("studio:allowFiles", (list) => { for (const f of Array.isArray(list) ? list.slice(0, 500) : []) if (typeof f === "string" && MEDIA_EXT.test(f)) ALLOWED.add(normP(f)); return ALLOWED.size; });
handle("studio:pickFile", async (kind) => { const f = kind === "video" ? [{ name: "Video", extensions: ["mp4", "webm", "mov", "mkv", "m4v"] }] : kind === "gif" ? [{ name: "GIF", extensions: ["gif"] }] : [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp", "svg"] }];
  const r = await dialog.showOpenDialog(ui, { properties: ["openFile"], filters: f }); if (r.canceled) return null; ALLOWED.add(normP(r.filePaths[0])); return r.filePaths[0]; });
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
// عزل أخطاء IPC: رسالة غير صالحة من المسرح تنسجّل وتنرفض، وما توصل لنافذة خطأ أو تطيّح العملية الرئيسية وسط البث
ipcMain.on("stage:msg", (e, cv, role, t, d) => { try { stageMsg(e, cv, role, t, d); } catch (err) { ipcBad("stage:" + t, err); } });
function stageMsg(e, cv, role, t, d) {
  if (t === "fit") { fitK[role === "preview" ? cv + "p" : cv] = d; }
  if (t === "perf" && role === "program") ENG.perf(cv, d);
  if (t === "pcm") { const P = pcmOf(d); if (!P) { ipcBad("pcm", "invalid pcm chunk " + Object.prototype.toString.call(d)); return; } const b = P.b, ef = P.ef, now = performance.now(); ENG.pcmIn(now); for (const p of live.procs) { if (p.legacy) { if (p.audio && p.audio.writable && !p.audio.writableNeedDrain) p.audio.write(b); } else if (p.tl) p.tl.pushPCM(b, now, ef); } return; }
  if (t === "lat" && role === "program") { LAT = { cam: d && d.cam != null ? +d.cam : null, mic: d && d.mic != null ? +d.mic : null, at: Date.now() }; applySync(); }
  if (t === "synctest-done" && SYNCT) SYNCT.shown = d;
  if (t === "ocr") { if (role === "program") ocrFrame(d); return; }
  toUI("stage", { canvas: cv, role, t, d }); }

/* ---------------- التحديث التلقائي الآمن ---------------- */
/* علامة التحديث: نعرف بعد التشغيل التالي إذا اكتمل التحديث أو لا (ونخبر صانع المحتوى بدل ما يختفي البرنامج بصمت) */
const UPD_MARK = () => path.join(app.getPath("userData"), "update-pending.json");
function updLog(m) { try { fs.appendFileSync(path.join(app.getPath("userData"), "b6o6-errors.log"), new Date().toISOString() + " [update] " + m + "\n"); } catch {} }
function updMark(o) { try { fs.writeFileSync(UPD_MARK(), JSON.stringify(o)); } catch {} }
function updCheckMark() { let m = null; try { m = JSON.parse(fs.readFileSync(UPD_MARK(), "utf8")); } catch { return; } try { fs.unlinkSync(UPD_MARK()); } catch {}
  if (!m || !m.to) return; const cur = app.getVersion();
  if (cur === m.to) { updLog("installed " + cur); toUI("update", { done: true, version: cur }); }
  else { updLog("NOT installed: still " + cur + " (wanted " + m.to + ")"); toUI("update", { failed: true, version: m.to, cur }); } }

let upd = null, updInfo = null;
function updater(op) {
  if (!upd) { try { upd = require("electron-updater").autoUpdater; } catch { return { ok: false }; }
    // V43.1: لا تثبيت مخفي عند الإغلاق — التثبيت فقط بزر «تحديث»، صامت، والبرنامج يفتح لحاله بعده
    if (cfg.feed) upd.setFeedURL({ provider: "generic", url: cfg.feed }); upd.autoDownload = true; upd.autoInstallOnAppQuit = false;
    upd.on("error", (e) => { updLog("updater error: " + (e && e.message || e)); });
    upd.on("update-downloaded", (i) => { updInfo = { version: i.version, notes: typeof i.releaseNotes === "string" ? i.releaseNotes : "" }; toUI("update", { ...updInfo, live: live.streaming || live.recording }); }); }
  if (op === "check") { upd.checkForUpdates().catch(() => {}); return { ok: true }; }
  if (op === "install") { if (live.streaming || live.recording) return { ok: false, error: "أوقف البث والتسجيل أولاً" }; if (!updInfo) return { ok: false, error: "التحديث ما اكتمل تنزيله بعد" };
    updMark({ from: app.getVersion(), to: updInfo.version, at: Date.now() }); updLog("install " + app.getVersion() + " → " + updInfo.version);
    // نقفل كل شي يمسك ملفات البرنامج قبل ما يبدأ المثبّت (FFmpeg، المسارح، الإدخال، OCR، ستريم ديك) حتى ما يفشل بصمت
    app.isQuitting = true; try { stopAll(); } catch {} try { ocrStop(); } catch {} try { avInput(false); } catch {} try { if (deckSrv) deckSrv.stop(); } catch {} try { globalShortcut.unregisterAll(); } catch {}
    setTimeout(() => { try { upd.quitAndInstall(true, true); } catch (e) { updLog("quitAndInstall: " + (e && e.message || e)); app.isQuitting = false; toUI("update", { ...updInfo, failed: true }); } }, 600);
    return { ok: true }; }
  return { ok: true, info: updInfo };
}

/* ---------------- التشغيل ---------------- */
app.whenReady().then(async () => {
  loadKeys();
  protocol.handle("b6o6file", serveLocal);
  const ses = session.fromPartition(PART);
  ses.protocol.handle("b6o6file", serveLocal);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(sameOrigin(wc.getURL()) && ["media", "display-capture", "fullscreen", "clipboard-sanitized-write"].includes(perm)));
  ses.setPermissionCheckHandler((wc, perm) => !!wc && sameOrigin(wc.getURL()) && ["media", "display-capture"].includes(perm));
  // صوت الكمبيوتر (Loopback) للمكسر
  ses.setDisplayMediaRequestHandler((req, cb) => { desktopCapturer.getSources({ types: ["screen"] }).then((s) => cb({ video: s[0], audio: "loopback" })).catch(() => cb({})); });
  // فحص المرمّزات المتاحة فعلياً على الجهاز
  const probe = (k, codec, hq) => new Promise((r) => { const p = spawn(ffmpegPath(), F.probeArgs(k, codec, hq), { windowsHide: true }); p.on("error", () => r(false)); p.on("close", (c) => r(c === 0)); setTimeout(() => { try { p.kill(); } catch {} r(false); }, 10000); });
  Promise.all(F.ORDER.map(async (k) => [k, await probe(k)])).then(async (r) => { encoders = r.filter((x) => x[1]).map((x) => x[0]); if (!encoders.length) encoders = ["x264"]; toUI("encoders", encoders);
    // V32: الصيغ المدعومة فعلاً + إعدادات الجودة العالية لكل مرمّز (فحص حقيقي بنفس الخيارات — اللي يفشل ما ينعرض ولا يُستخدم)
    const caps = { x264: { h264: true, hq: true } }; for (const k of encoders.filter((e) => e !== "x264")) { const hq = await probe(k, "h264", true); caps[k] = { h264: true, hq, hevc: await probe(k, "hevc", hq), av1: await probe(k, "av1", hq) }; }
    encCaps = caps; toUI("enccaps", encCaps); });
  app.getGPUInfo("basic").then((g) => { gpuName = (g.gpuDevice || []).map((d) => d.deviceString || d.vendorId).filter(Boolean).join(" / "); }).catch(() => {});
  createUI(); syncStages();
  if (!SELFTEST) { setTimeout(() => updater("check"), 8000); setInterval(() => updater("check"), 3 * 3600e3); }
});
/* روابط b6o6studio:// من المنصة (مثل «إضافة إلى بطوط ستوديو») — تصل للواجهة بعد تحميلها */
let pendingLink = null, uiReady = false;
function onLink(u) { u = String(u || ""); if (!/^b6o6studio:\/\//i.test(u) || u.length > 2000) return; pendingLink = u; if (ui && !ui.isDestroyed() && uiReady) { toUI("deeplink", u); pendingLink = null; } }
onLink((process.argv || []).find((a) => /^b6o6studio:\/\//i.test(String(a))));
app.on("open-url", (e, u) => { e.preventDefault(); onLink(u); });
app.on("second-instance", (_e, argv) => { if (ui) { if (ui.isMinimized()) ui.restore(); ui.focus(); } onLink((argv || []).find((a) => /^b6o6studio:\/\//i.test(String(a)))); });
app.on("before-quit", () => { app.isQuitting = true; stopAll(); globalShortcut.unregisterAll(); ocrStop(); avInput(false); if (deckSrv) deckSrv.stop(); });
app.on("window-all-closed", () => app.quit());
if (process.defaultApp) app.setAsDefaultProtocolClient("b6o6studio", process.execPath, [path.resolve(process.argv[1] || ".")]); else app.setAsDefaultProtocolClient("b6o6studio");

// V31: فحص قارئ النصوص المحلي على ويندوز حقيقي: صورة فيها رقم جوال وبريد ونص عادي → لازم يكتشف الرقم والبريد فقط
async function ocrPhase(sleep) { const w = new BrowserWindow({ width: 900, height: 300, show: false, webPreferences: { offscreen: true } });
  await w.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(`<body style="margin:0;background:#fff;font:56px Segoe UI,Arial;color:#000;padding:20px">Call 0551234567 now<br>mail abdo.test@gmail.com<br>FPS 144 Ping 32</body>`)); await sleep(800);
  const img = await w.webContents.capturePage(); w.destroy(); fs.mkdirSync(ocrDir, { recursive: true }); const f = path.join(ocrDir, "selftest.png"); fs.writeFileSync(f, img.toPNG());
  PCFG = { auto: { on: true, phone: true, email: true, iban: true } }; ocrStart(); for (let i = 0; i < 60 && ocrInfo.state !== "ready"; i++) await sleep(500);
  if (ocrInfo.state !== "ready") return { error: "ocr not ready", info: ocrInfo }; const t0 = Date.now(); let res = null; const orig = ocrDone; ocrDone = (q, j) => { res = { lines: (j.lines || []).map((l) => l.words.map((x) => x.t).join(" ")), found: PRIV.findPrivate(j, PCFG.auto) }; orig(q, j); };
  ocrQ.push({ file: f + ".tmp.png", src: "selftest", at: Date.now() }); fs.copyFileSync(f, f + ".tmp.png"); ocrP.stdin.write(f + ".tmp.png\n"); for (let i = 0; i < 40 && !res; i++) await sleep(250); ocrDone = orig;
  PCFG = {}; ocrStop(); return res ? { ms: Date.now() - t0, langs: ocrInfo.langs, text: res.lines, kinds: res.found.hits.map((h) => h.kind), boxes: res.found.boxes.length } : { error: "no result", info: ocrInfo }; }
async function colorPhase(js, sleep, step) { const C = require("./color.js"), R = {};
  // لوحة الألوان في زاوية الشاشة (0,0) فوق كل شي، ونلتقط الشاشة الحقيقية ونقص منطقة اللوحة (نفس مسار «التقاط الشاشة» عند صانع المحتوى)
  const chart = new BrowserWindow({ x: 0, y: 0, width: 960, height: 540, useContentSize: true, frame: false, resizable: false, show: true, focusable: false, skipTaskbar: true, title: "B6O6 Color Chart", webPreferences: { backgroundThrottling: false } });
  chart.setAlwaysOnTop(true, "screen-saver"); chart.setPosition(0, 0); await chart.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(C.chartHtml())); await sleep(1500);
  const D = screen.getPrimaryDisplay(), W = D.size.width, H = D.size.height, scr = (await desktopCapturer.getSources({ types: ["screen"] }))[0]; if (!scr) return { error: "no screen source" };
  const crop = { l: 0, t: 0, r: Math.max(0, 1 - 960 / W), b: Math.max(0, 1 - 540 / H) }; const R0 = { screen: W + "x" + H + "@" + D.scaleFactor, crop };
  await js(`(async () => { const S = B6Studio, st = S.state; st.sources.colsrc = { id: 'colsrc', type: 'display', name: 'لوحة الألوان', settings: { sourceId: ${JSON.stringify(scr.id)}, fps: 30 } }; const sc = st.scenes.find((x) => x.id === st.program) || st.scenes[0]; sc.items.h = [{ id: 'colit', src: 'colsrc', x: 0, y: 0, w: 1920, h: 1080, fit: 'fill', crop: ${JSON.stringify(crop)} }]; S.state = st; await S.save(); return true; })()`); Object.assign(R, R0);
  await sleep(5000);
  // 1) الإطار اللي يوصل لـFFmpeg بالضبط (بعد الالتقاط والدمج في المسرح، قبل الترميز)
  const img = frames.h; if (img) { const sz = img.getSize(); R.capture = C.measure(img.toBitmap(), sz.width, sz.height, 4, true); R.capture.size = sz; try { fs.writeFileSync(path.join(SELFTEST, "color-1-engine-input.png"), img.toPNG()); } catch {} }
  try { const t = (await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: W, height: H } }))[0]; if (t) fs.writeFileSync(path.join(SELFTEST, "color-0-screen.png"), t.thumbnail.toPNG()); } catch {}
  // 2) تسجيلين متوازيين 5 ثواني: المحرك الجديد (Rec.709 موسوم) والقديم (BT.601 بدون وسم)
  const enc = F.pickEncoder("auto", encoders), files = { newEngine: path.join(SELFTEST, "color-new.mkv"), legacy: path.join(SELFTEST, "color-legacy.mkv") }, ps = [];
  for (const [k, f] of Object.entries(files)) ps.push([k, f, spawnGroup("h", { enc, bitrate: 8000, fps: 30, color: k === "legacy" ? "legacy601" : "", targets: [{ file: f, fileFmt: "matroska" }] }, "color")]);
  for (const [, , p] of ps) live.procs.push(p); await sleep(6000);
  for (const [, , p] of ps) { p.stopping = true; try { p.stdin.end(); if (p.audio) p.audio.end(); } catch {} }
  await Promise.all(ps.map(([, , p]) => new Promise((r) => { if (p.exitCode != null) return r(); p.once("close", r); setTimeout(r, 15000); }))); live.procs = live.procs.filter((p) => !ps.some((x) => x[2] === p));
  // 3) فك الترميز مثل مشغّل حقيقي: يحترم وسم المصفوفة، ولو ما فيه وسم يفترض BT.709 لفيديو HD (سلوك المتصفحات والمشغلات)
  for (const [k, f] of Object.entries(files)) { const info = await new Promise((r) => { let e = ""; const p = spawn(ffmpegPath(), ["-hide_banner", "-i", f], { windowsHide: true }); p.stderr.on("data", (c) => e += c); p.on("close", () => r(e)); });
    const m = /Video: [^\n]*?(?:yuv|nv)\w*\(([^)]*)\)/.exec(info), tags = m ? m[1] : "", mat = /bt470bg|smpte170m|bt601/.test(tags) ? "bt601" : "bt709";
    spawn(ffmpegPath(), ["-hide_banner", "-loglevel", "error", "-y", "-ss", "2", "-i", f, "-frames:v", "1", "-vf", `scale=in_color_matrix=${mat}:in_range=tv:out_range=pc`, path.join(SELFTEST, `color-2-${k}.png`)], { windowsHide: true });
    let derr = ""; const raw = await new Promise((r) => { const ch = []; const p = spawn(ffmpegPath(), ["-hide_banner", "-loglevel", "error", "-ss", "2", "-i", f, "-frames:v", "1", "-vf", `scale=in_color_matrix=${mat}:in_range=tv:out_range=pc,format=rgb24`, "-f", "rawvideo", "-"], { windowsHide: true }); p.stdout.on("data", (c) => ch.push(c)); p.stderr.on("data", (c) => derr += c); p.on("close", () => r(Buffer.concat(ch))); });
    if (raw.length >= 1920 * 1080 * 3) { R[k] = C.measure(raw, 1920, 1080, 3, false); R[k].tags = tags; R[k].decodeMatrix = mat; } else R[k] = { error: "decode " + raw.length, tags, derr: derr.slice(0, 400), info: info.slice(-600) }; }
  chart.destroy(); return R; }
/* ---------------- الفحص الذاتي على ويندوز (CI فقط: B6O6_SELFTEST=مجلد النتائج) ----------------
   يشغّل البرنامج الحقيقي على خادم اختبار محلي: مشهد فيه خلفية متحركة + إضافات + نص + التقاط الشاشة، تسجيل فعلي بـ FFmpeg،
   سحب مستمر للعنصر، ويقيس: تأخير الخيط الرئيسي، إطارات الواجهة والمعاينة، زمن ظهور التعديل في المعاينة، إطارات التسجيل والمفقود، المعالج.
   المرحلة «legacy» تعيد مسار V30 القديم (JPEG لكل إطار + المشهد كاملاً مع كل حركة) للمقارنة. */
if (SELFTEST) app.whenReady().then(() => setTimeout(() => runSelftest().catch((e) => { try { fs.writeFileSync(path.join(SELFTEST, "selftest-error.txt"), String(e && e.stack || e)); } catch {} app.exit(3); }), 1500));
async function runSelftest() {
  fs.mkdirSync(SELFTEST, { recursive: true }); const out = { at: new Date().toISOString(), version: app.getVersion(), os: os.release(), cpus: os.cpus().length, cpuModel: (os.cpus()[0] || {}).model, gpu: "", phases: [] };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const js = (c) => ui.webContents.executeJavaScript(c, true);
  const step = (m) => { try { fs.appendFileSync(path.join(SELFTEST, "progress.txt"), new Date().toISOString() + " " + m + "\n"); } catch {} }; step("start");
  for (let i = 0; i < 120; i++) { try { if (await js("!!(window.B6Studio && !document.querySelector('#app').hidden)")) break; } catch {} await sleep(500); }
  await sleep(2500);
  const scr = (await desktopCapturer.getSources({ types: ["screen"] }).catch(() => []))[0];
  await js(`(async () => { const m = document.querySelector('#modal'); if (m) m.hidden = true; const S = B6Studio;
    S.addSource('bg', 'خلفية متحركة', { preset: 'neon' }, null, { full: true, bottom: true });
    ${scr ? `S.addSource('display', 'التقاط الشاشة', { sourceId: ${JSON.stringify(scr.id)}, fps: 30 }, [1280, 720]);` : ""}
    const at = (x, y) => { const L = S.items(), it = L[L.length - 1]; it.x = x; it.y = y; };
    ${scr ? "at(600, 300);" : ""}
    S.addSource('plugin', 'أعلى المكبسين', { lid: 'l_main', wid: 'w_likes', bw: 520, bh: 620 }, [520, 620]); at(40, 260);
    S.addSource('plugin', 'أعلى الداعمين', { lid: 'l_main', wid: 'w_gifts', bw: 520, bh: 620 }, [520, 620]); at(1360, 260);
    S.addSource('plugin', 'مؤقت السابثون', { lid: 'l_main', wid: 'w_timer', bw: 1000, bh: 230 }, [900, 207]); at(510, 30);
    S.addSource('plugin', 'شات المشاهدين', { lid: 'l_main', wid: 'w_chat', bw: 520, bh: 760 }, [380, 555]); at(1500, 480);
    S.addSource('text', 'عنوان', { text: 'ارحبوا مليون', size: 80, color: '#ffd166', stroke: '#000000', strokeW: 4, glow: true }, [800, 120]); at(560, 920);
    S.state.outputs = []; S.state.rec = { format: 'mkv', canvas: 'h', enc: 'auto', bitrate: 6000, fps: 30, dir: ${JSON.stringify(SELFTEST)} }; S.state = S.state; await S.save(); return true; })()`);
  await sleep(6000);
  out.gpu = gpuName; out.encoders = encoders;
  const shot = async (name) => { try { const img = await ui.webContents.capturePage(); fs.writeFileSync(path.join(SELFTEST, name + ".png"), img.toPNG()); } catch (e) { out["shotErr_" + name] = String(e.message || e); } };
  await shot("01-open-before-stream"); step("scene ready");
  const rec = await js("B6Studio.metrics().live"); startRec(); await sleep(2500);
  await js("B6Studio.setDemo(false); true");
  for (const [name, cfg] of [["legacy-v30", { legacy: true, profile: "high", paused: false }], ["new-live", { legacy: false, profile: "high", paused: false }], ["new-low", { legacy: false, profile: "low", paused: false }], ["paused", { legacy: false, profile: "high", paused: true }]]) {
    step("phase " + name); await js(`B6Studio.perfCfg = ${JSON.stringify(cfg)}; true`); await sleep(3500);
    const ph = { name, samples: [], probes: [] }; let dir = 1; const t0 = Date.now(); let lastProbe = 0;
    const drag = setInterval(() => { js(`B6Studio.dragTick(${dir * 6})`).catch(() => {}); dir = -dir; }, 33);
    while (Date.now() - t0 < 12000) { await sleep(250);
      if (Date.now() - lastProbe > 700 && !cfg.paused) { lastProbe = Date.now(); const ms = await js(`B6Studio.probe(${dir * 3})`).catch(() => null); if (ms != null) ph.probes.push(ms); }
      if ((Date.now() - t0) % 1000 < 260) { const m = await js("B6Studio.metrics()").catch(() => null); const appCpu = Math.round(app.getAppMetrics().reduce((a, x) => a + (x.cpu ? x.cpu.percentCPUUsage : 0), 0)); if (m) ph.samples.push({ uiFps: m.uiFps, pvFps: m.pv && m.pv.fps, plugLag: m.pg && m.pg.lagMax, mainLag: mainLagPub, appCpu, gpuPct, rec: (live.procs.find((p) => p.kind === "rec") || {}).st }); } }
    clearInterval(drag); await shot("phase-" + name);
    const S = ph.samples.slice(2), avg = (f) => { const v = S.map(f).filter((x) => x != null && isFinite(x)); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; }, mx = (f) => { const v = S.map(f).filter((x) => x != null && isFinite(x)); return v.length ? Math.max(...v) : null; };
    const pr = ph.probes.slice().sort((a, b) => a - b);
    ph.summary = { uiFpsAvg: avg((x) => x.uiFps), previewFpsAvg: avg((x) => x.pvFps), editToPreviewMsMedian: pr.length ? pr[pr.length >> 1] : null, editToPreviewMsP90: pr.length ? pr[Math.floor(pr.length * .9)] : null, mainThreadLagMaxMs: mx((x) => x.mainLag && x.mainLag.max), mainThreadLagAvgMs: avg((x) => x.mainLag && x.mainLag.avg), appCpuAvg: avg((x) => x.appCpu), gpuPctAvg: avg((x) => x.gpuPct), plugLagMaxMs: mx((x) => x.plugLag) };
    delete ph.samples; out.phases.push(ph); }
  // مزامنة الصوت والصورة: نفس الجهاز ونفس الضغط (تسجيل شغّال بالخلفية) — مسار V30 القديم مقابل الساعة الموحدة، 20 وميض على 30 ثانية
  await js("B6Studio.perfCfg = { legacy: false, profile: 'high', paused: false }; true"); await sleep(2000);
  const strip = (r) => r ? { ok: r.ok, error: r.error, durV: r.raw ? r.raw.durV : r.durV, durA: r.raw ? r.raw.durA : r.durA, engine: r.engine, median: r.median, first: r.first, last: r.last, offsets: r.offsets, applied: r.applied, flashes: r.flashes, beeps: r.beeps, resMs: r.resMs } : null;
  step("sync legacy"); const sl = strip(await runSyncTest({ n: 20, every: 1500, legacy: true }).catch((e) => ({ ok: false, error: String(e) }))); step("sync unified " + JSON.stringify(sl));
  const su = strip(await runSyncTest({ n: 20, every: 1500 }).catch((e) => ({ ok: false, error: String(e) }))); step("sync done " + JSON.stringify(su)); out.sync = { legacy: sl, unified: su };
  // V33: «التجمد ثم التسارع» — نعلّق المسرح فعلياً 2.5 ث مرتين أثناء تسجيل 20 ث، ونقيس طول الملف مقابل الوقت الحقيقي (قديم مقابل جديد)
  // V33.2: رسائل صوت بكل الصيغ (القديمة/الجديدة/غلط) — البرنامج ما يطيح ولا تطلع نافذة خطأ
  { const errs0 = ipcLog.n; let threw = null; try { const ab = new Int16Array(1920).buffer; for (const d of [ab, { b: ab, f: 1000 }, { foo: 1 }, "x", null, { b: { x: 1 } }, new ArrayBuffer(3)]) stageMsg(null, "h", "program", "pcm", d); } catch (e) { threw = String(e && e.message || e); }
    out.ipc = { threw, rejected: ipcLog.n - errs0, log: (() => { try { return fs.readFileSync(path.join(app.getPath("userData"), "b6o6-errors.log"), "utf8").split("\n").filter(Boolean).length; } catch { return 0; } })() }; step("ipc " + JSON.stringify(out.ipc)); }
  const fileDur = (f) => new Promise((r) => { const q = spawn(ffmpegPath(), ["-hide_banner", "-i", f], { windowsHide: true }); let e = ""; q.stderr.on("data", (d) => { e += d; }); q.on("close", () => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(e); r(m ? Math.round((+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000) : null); }); q.on("error", () => r(null)); });
  // V37: البث الحقيقي عبر المرحّل على ويندوز ← خادم RTMP محلي — يتأكد إن الاتصال والترحيل يشتغلون فعلاً
  step("relay"); try { const port = 19350 + (process.pid % 400), f = path.join(SELFTEST, "relay-received.flv"), cv = live.recProc ? live.recProc.cv : "h";
    const rx = spawn(ffmpegPath(), ["-hide_banner", "-loglevel", "error", "-y", "-listen", "1", "-timeout", "30", "-f", "flv", "-i", `rtmp://127.0.0.1:${port}/live/k`, "-c", "copy", "-f", "flv", f], { windowsHide: true }); await sleep(800);
    const g = { enc: F.pickEncoder("auto", encoders), bitrate: 3000, fps: 30, codec: "h264", rc: "cbr", keyint: 2, targets: [{ url: `rtmp://127.0.0.1:${port}/live`, key: "k", name: "selftest" }] };
    const sp = spawnGroup(cv, g, "stream"); live.procs.push(sp); await sleep(9000); const info = sp.hub ? sp.hub.info() : null, inBytes = sp.hub ? sp.hub.bytesIn : 0;
    sp.stopping = true; try { sp.stdin.end(); sp.audio && sp.audio.end(); } catch {} await sleep(3000); try { sp.kill(); } catch {} try { rx.kill(); } catch {} await sleep(800);
    const ms = await fileDur(f); out.relay = { ok: !!(info && info[0] && info[0].bytes > 100000 && ms > 5000), hub: !!sp.hub, inBytes, relays: info, receivedMs: ms }; } catch (e) { out.relay = { ok: false, error: String(e && e.message || e) }; } step("relay " + JSON.stringify(out.relay));
  step("stall"); out.stall = {};
  for (const mode of ["before-v33", "v33"]) { try { const cv = live.recProc ? live.recProc.cv : "h", f = path.join(SELFTEST, `stall-${mode}.mkv`); const g = { enc: F.pickEncoder("auto", encoders), bitrate: 6000, fps: 30, codec: "h264", rc: "cbr", keyint: 2, targets: [{ file: f, fileFmt: "matroska" }] };
      const sp = spawnGroup(cv, g, "rec"); sp.tl.oldMode = mode === "before-v33"; live.procs.push(sp); const t0 = Date.now(); let maxAhead = 0, issues = new Set(); const mon = setInterval(() => { maxAhead = Math.max(maxAhead, sp.tl.aheadMs(performance.now())); }, 100);
      const stallStage = () => stages[cv] && stages[cv].webContents.executeJavaScript("(() => { const e = performance.now() + 2500; while (performance.now() < e) {} return 1; })()").catch(() => {});
      await sleep(5000); await stallStage(); await sleep(5000); await stallStage(); await sleep(6000);
      const wall = Date.now() - t0; clearInterval(mon); const late = sp.tl.st.aLate, skips = sp.tl.st.vSkip; sp.stopping = true; try { sp.stdin.end(); sp.audio && sp.audio.end(); } catch {} await sleep(3500); try { sp.kill(); } catch {}
      for (const w of ENG.win.slice(-25)) for (const k of w.issues) issues.add(k);
      out.stall[mode] = { wallMs: wall, fileMs: await fileDur(f), extraMs: null, maxAheadMs: maxAhead, lateTrimmedMs: Math.round(late / 48), videoSkipped: skips, detected: [...issues] }; out.stall[mode].extraMs = out.stall[mode].fileMs != null ? out.stall[mode].fileMs - wall : null;
    } catch (e) { out.stall[mode] = { error: String(e && e.message || e) }; } }
  out.engine = { prio: ENG.prio, tot: ENG.tot }; step("stall " + JSON.stringify(out.stall) + " prio " + JSON.stringify(ENG.prio));
  const rp = live.procs.find((p) => p.kind === "rec"); out.recording = rp ? { frames: rp.st.frame, fps: rp.st.fps, speed: rp.st.speed, ffmpegDrop: rp.st.drop || 0, appDrop: rp.st.myDrop, sent: rp.st.sent, file: live.recFile } : null;
  await js("B6Studio.perfCfg = { legacy: false, profile: 'high', paused: false }; B6Studio.setDemo(true); true"); await sleep(4000); await shot("02-preview-demo-data");
  await js("B6Studio.openTests(); true"); await sleep(600); await js("B6Studio.runTest('likes'); B6Studio.runTest('chat'); true"); await sleep(2500); await shot("03-plugin-tests");
  await js("document.querySelector('[data-close]') && document.querySelector('[data-close]').click(); B6Studio.state.scenes; true");
  // V32: دقة الألوان للمسار الكامل — نافذة لوحة ألوان حقيقية ← التقاط النافذة ← الدمج ← الترميز (الجديد مقابل القديم) ← فك الترميز كمشغّل
  step("ocr"); try { out.ocr = await ocrPhase(sleep); } catch (e) { out.ocr = { error: String(e && e.stack || e) }; } step("ocr done " + JSON.stringify(out.ocr));
  step("avatars+deck"); try { const mode = avInput(true); await sleep(300); avInput(false); const tok = "selftest-" + Date.now(), got = []; const D = DECK.createDeckServer({ port: 47830, token: tok, onAct: (x) => got.push(x) }); await D.start(); D.stop(); out.avdeck = { avin: mode, deck: "ok" }; } catch (e) { out.avdeck = { error: String(e && e.message || e) }; } step("avdeck " + JSON.stringify(out.avdeck));
  step("adaptive"); try { const was = ui.getContentSize(), wasMax = ui.isMaximized(); if (wasMax) ui.unmaximize(); const look = () => js(`(() => { const st = document.querySelector('#status').getBoundingClientRect(); return { layout: document.body.dataset.layout, w: innerWidth, h: innerHeight, statusBottom: Math.round(st.bottom), cv: Math.round(document.querySelector('#canvases').getBoundingClientRect().height) }; })()`);
    ui.setContentSize(760, 1250); await sleep(1500); const p = await look(); await shot("adaptive-portrait"); ui.setContentSize(was[0], was[1]); if (wasMax) ui.maximize(); await sleep(1500); const l = await look(); await shot("adaptive-landscape");
    out.adaptive = { portrait: p, landscape: l, displays: screen.getAllDisplays().map((d) => ({ size: d.size, scale: d.scaleFactor, rotation: d.rotation })) }; } catch (e) { out.adaptive = { error: String(e && e.message || e) }; } step("adaptive " + JSON.stringify(out.adaptive));
  step("color"); try { out.color = await colorPhase(js, sleep, step); } catch (e) { out.color = { error: String(e && e.stack || e) }; } step("color done " + JSON.stringify(out.color && { cap: out.color.capture && out.color.capture.mean, nw: out.color.newEngine && out.color.newEngine.mean, old: out.color.legacy && out.color.legacy.mean, err: out.color.error }));
  stopRec(); await sleep(4000);
  try { out.recFileBytes = fs.statSync(live.recFile).size; } catch { out.recFileBytes = 0; }
  // علامة التحديث: نفس النسخة = نجح، نسخة ثانية = فشل ويُبلَّغ — والعلامة تنمسح بالحالتين
  try { const got = []; const o = toUI; toUI = (ch, d) => { if (ch === "update") got.push(d); };
    updMark({ to: app.getVersion() }); updCheckMark(); const a = !fs.existsSync(UPD_MARK()) && got[0] && got[0].done === true;
    updMark({ to: "9.9.9" }); updCheckMark(); const b = !fs.existsSync(UPD_MARK()) && got[1] && got[1].failed === true; toUI = o;
    out.upd = { ok: !!(a && b), done: !!a, failed: !!b }; } catch (e) { out.upd = { ok: false, error: String(e && e.message || e) }; }
  fs.writeFileSync(path.join(SELFTEST, "selftest.json"), JSON.stringify(out, null, 1)); app.isQuitting = true; app.exit(0);
}
