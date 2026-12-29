// B6O6 STUDIO — مرحّل البث (V37): يمنع «التعليق ثم التسارع» نهائياً
//
// السبب الجذري الذي يعالجه هذا الملف:
//  - قبل V37 كان FFmpeg يرسل للمنصة مباشرة. لما الشبكة تعلق، FFmpeg كله يتوقف عند الإرسال وتتكدس الإطارات داخله،
//    ثم تنرسل دفعة وحدة بتوقيت متصل ⇒ البث يصير متأخراً عن الوقت الحقيقي ومشغّل المنصة يسرّع التشغيل ليلحق (تسارع الصوت والثواني).
//  - ولما المرمّز يتأخر كان البرنامج يتخطى إطارات بدون ما يعرف FFmpeg (يحسب الوقت بعدد الإطارات) ⇒ نفس النتيجة.
//
// الحل (مثل OBS):
//  1) المرمّز يكتب البث المرمّز إلى البرنامج (TCP محلي) ولا يتوقف أبداً بسبب الشبكة.
//  2) لكل منصة مرحّل مستقل (FFmpeg -c copy) — منصة بطيئة ما تأثر على الثانية.
//  3) إذا تراكم أكثر من dropMs بسبب الشبكة: نرمي إطارات الصورة القديمة ونبدأ من أقرب إطار مفتاحي (الصوت يكمل)،
//     فالتأخير ما يتراكم أبداً، والمشاهد يشوف قفزة صغيرة بدل تسارع.
//  4) التوقيت يتبع الساعة الحقيقية: أي تخطٍ في المرمّز يصير فجوة في الطوابع الزمنية بدل ما «ينضغط» الوقت.
//  5) انقطاع المنصة: إعادة اتصال للمرحّل فقط بدون إعادة تشغيل المرمّز أو الكاميرا.
"use strict";
const { spawn } = require("child_process");
const net = require("net");

/* ---------- قراءة/كتابة FLV ---------- */
class FlvReader {
  constructor(onTag, onHeader) { this.buf = Buffer.alloc(0); this.hdr = false; this.onTag = onTag; this.onHeader = onHeader; }
  push(d) { this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d; let o = 0; const b = this.buf;
    if (!this.hdr) { if (b.length < 13) return; if (b.toString("latin1", 0, 3) !== "FLV") throw new Error("not flv"); const hl = b.readUInt32BE(5); if (b.length < hl + 4) return; this.header = Buffer.from(b.subarray(0, hl)); this.hdr = true; o = hl + 4; if (this.onHeader) this.onHeader(this.header); }
    while (b.length - o >= 11) { const type = b[o], size = b.readUIntBE(o + 1, 3); if (b.length - o < 15 + size) break;
      const ts = ((b[o + 7] << 24) | b.readUIntBE(o + 4, 3)) >>> 0; this.onTag(tagInfo(type, ts, Buffer.from(b.subarray(o + 11, o + 11 + size)))); o += 15 + size; }
    this.buf = o ? b.subarray(o) : b; }
}
/** نوع الوسم: صورة/صوت/بيانات، إطار مفتاحي، إعدادات الترميز (يدعم FLV العادي والمطوّر Enhanced RTMP لـ HEVC/AV1) */
function tagInfo(type, ts, data) { const t = { type, ts, data, video: type === 9, audio: type === 8, meta: type === 18, key: false, config: false };
  if (t.video && data.length) { const b0 = data[0], ex = (b0 & 0x80) !== 0, ft = ex ? (b0 >> 4) & 7 : b0 >> 4; t.key = ft === 1; t.config = ex ? (b0 & 0x0f) === 0 : data.length > 1 && [7, 12, 13].includes(b0 & 0x0f) && data[1] === 0; }
  if (t.audio && data.length > 1) t.config = (data[0] >> 4) === 10 && data[1] === 0;
  if (t.meta) t.config = true; return t; }
function writeTag(t, ts) { const n = t.data.length, b = Buffer.allocUnsafe(15 + n); b[0] = t.type; b.writeUIntBE(n, 1, 3); b.writeUIntBE(ts & 0xffffff, 4, 3); b[7] = (ts >>> 24) & 0xff; b.writeUIntBE(0, 8, 3); t.data.copy(b, 11); b.writeUInt32BE(11 + n, 11 + n); return b; }
const FLV_HEADER = Buffer.from([0x46, 0x4c, 0x56, 1, 5, 0, 0, 0, 9, 0, 0, 0, 0]);

/* ---------- تصحيح التوقيت: التخطي في المرمّز يصير فجوة حقيقية ---------- */
class Retimer {
  constructor() { this.gaps = []; this.total = 0; }
  /** at: موقع التخطي على خط المرمّز (ms)، add: مدة التخطي */
  addGap(atMs, addMs) { if (!(addMs > 0)) return; this.total += addMs; this.gaps.push({ at: atMs, cum: this.total }); if (this.gaps.length > 4000) this.gaps.splice(0, 2000); }
  map(ts) { let off = 0; for (let i = this.gaps.length - 1; i >= 0; i--) if (ts >= this.gaps[i].at) { off = this.gaps[i].cum; break; } return ts + Math.round(off); }
}

/* ---------- مرحّل منصة واحدة ---------- */
// مخزن الإرسال: يكفي سرعة الإنترنت (≈0.4 ثانية من البث، 256KB على الأقل) — بدونه نظام التشغيل يكبّره لعدة ميقا
// فيبلع التعليق ثواني ثم يرسلها دفعة وحدة (سبب التسارع عند المشاهد). مثل OBS.
const sndBuf = (kbps) => Math.max(262144, Math.round((+kbps || 6000) * 1000 / 8 * 0.4));
class FlvRelay {
  constructor(o) { this.o = { dropMs: 700, maxAudioMs: 1500, rwTimeoutS: 15, ...o }; this.cfg = { meta: null, video: null, audio: null }; this.q = []; this.proc = null; this.state = "idle"; this.retry = 0; this.stopped = false;
    this.st = { sent: 0, bytes: 0, dropped: 0, droppedBurst: 0, reconnects: 0, lastErr: "", backlogMs: 0, maxBacklogMs: 0, startedAt: 0, connectedAt: 0, lastOutTs: 0 }; this.needKey = true; }
  setConfig(t) { if (t.meta) this.cfg.meta = t; else if (t.video) this.cfg.video = t; else if (t.audio) this.cfg.audio = t; if (this.proc && this.state !== "idle") this._write(t); }
  start() { if (this.stopped) return; const o = this.o, a = ["-hide_banner", "-loglevel", "warning", "-probesize", "65536", "-analyzeduration", "0", "-f", "flv", "-i", "pipe:0", "-map", "0", "-c", "copy",
      ...(/^rtmps?:/i.test(o.url) ? ["-rw_timeout", String(o.rwTimeoutS * 1e6), "-send_buffer_size", String(sndBuf(o.kbps))] : []), "-flvflags", "no_duration_filesize", "-f", o.format || "flv", o.url];
    const p = spawn(o.ffmpeg, a, { stdio: ["pipe", "ignore", "pipe"], windowsHide: true }); this.proc = p; this.state = "connecting"; this.st.startedAt = Date.now(); this.needKey = true; this.q = []; let err = "";
    p.stdin.on("error", () => {}); p.stderr.on("data", (d) => { err = (err + d).slice(-2000); });
    p.stdin.on("drain", () => this._flush());
    p.stdin.write(FLV_HEADER); for (const k of ["meta", "video", "audio"]) if (this.cfg[k]) this._write(this.cfg[k]);
    p.on("close", (code) => { if (this.proc !== p) return; this.proc = null; this.st.lastErr = (err.split("\n").filter(Boolean).pop() || ("exit " + code)).slice(0, 200); if (this.stopped) { this.state = "idle"; return; }
      const wait = Math.min(30000, 2000 * Math.pow(2, this.retry++)); this.state = "reconnecting"; this.st.reconnects++; this._emit("reconnecting", { wait });
      this.rt = setTimeout(() => { if (!this.stopped) this.start(); }, wait); });
    this.okT = setTimeout(() => { if (this.proc === p) { this.retry = 0; } }, 15000); }
  /** وسم من المرمّز (بعد تصحيح التوقيت) */
  push(t, ts) { if (t.config) return this.setConfig({ ...t, ts }); if (!this.proc) { if (t.video) this.st.dropped++; return; }
    if (t.video && this.needKey) { if (!t.key) { this.st.dropped++; return; } this.needKey = false; }
    this.q.push({ t, ts, at: Date.now() }); this._flush(); this._guard(); }
  _write(t, ts) { const b = writeTag(t, ts == null ? t.ts : ts); this.st.bytes += b.length; return this.proc.stdin.write(b); }
  _flush() { const p = this.proc; if (!p) return; while (this.q.length && !p.stdin.writableNeedDrain) { const x = this.q.shift(); this._write(x.t, x.ts); this.st.sent++; this.st.lastOutTs = x.ts; if (this.state === "connecting" && this.st.sent > 30) { this.state = "live"; this.st.connectedAt = Date.now(); this._emit("live"); } } this._measure(); }
  _measure() { const q = this.q; this.st.backlogMs = q.length ? Math.max(0, q[q.length - 1].ts - q[0].ts) : 0; if (this.st.backlogMs > this.st.maxBacklogMs) this.st.maxBacklogMs = this.st.backlogMs; }
  /** سياسة الإطارات المتأخرة: تراكم بسبب الشبكة أكثر من dropMs ⇒ نرمي الصورة المتراكمة وننتظر إطاراً مفتاحياً (الصوت يكمل) */
  _guard() { this._measure(); const lim = this.state === "connecting" ? Math.max(this.o.dropMs, 3000) : this.o.dropMs; /* أول اتصال بالمنصة (المصافحة) ياخذ وقت — ما نرمي بداية البث */ if (this.st.backlogMs <= lim) return; const before = this.q.length;
    this.q = this.q.filter((x) => !x.t.video); const n = before - this.q.length; if (n) { this.st.dropped += n; this.st.droppedBurst++; this.needKey = true; this._emit("drop", { frames: n }); }
    const aq = this.q; if (aq.length && aq[aq.length - 1].ts - aq[0].ts > this.o.maxAudioMs) { const lim = aq[aq.length - 1].ts - this.o.maxAudioMs / 2; this.q = aq.filter((x) => x.ts >= lim); }
    this._measure(); }
  _emit(ev, d) { if (this.o.onEvent) try { this.o.onEvent(ev, { name: this.o.name, ...(d || {}) }); } catch {} }
  stop() { this.stopped = true; clearTimeout(this.rt); clearTimeout(this.okT); const p = this.proc; this.state = "idle"; if (p) { this._flush(); try { p.stdin.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 4000); } }
  info() { return { name: this.o.name, state: this.state, dropped: this.st.dropped, bursts: this.st.droppedBurst, reconnects: this.st.reconnects, backlogMs: this.st.backlogMs, maxBacklogMs: this.st.maxBacklogMs, bytes: this.st.bytes, lastErr: this.st.lastErr }; }
}

/* ---------- خادم محلي يستقبل البث المرمّز ويوزعه على المرحّلات ---------- */
/** يرجع { port, url, close(), relays, retimer } — المرمّز يكتب FLV إلى url (tcp://127.0.0.1:port) */
function createHub(opts) { const retimer = new Retimer(), relays = (opts.targets || []).map((t) => new FlvRelay({ ffmpeg: opts.ffmpeg, url: t.url, name: t.name, onEvent: opts.onEvent, dropMs: opts.dropMs, format: t.format, kbps: (+opts.kbps || 6000) + 160 }));
  const hub = { retimer, relays, bytesIn: 0, lastIn: 0, server: null, port: 0, sock: null, started: false };
  const reader = new FlvReader((t) => { const ts = retimer.map(t.ts); for (const r of relays) r.push(t, ts); });
  return new Promise((res, rej) => { const srv = net.createServer((s) => { if (hub.sock) { s.destroy(); return; } hub.sock = s; s.setNoDelay(true);
      if (!hub.started) { hub.started = true; for (const r of relays) r.start(); }
      s.on("data", (d) => { hub.bytesIn += d.length; hub.lastIn = Date.now(); try { reader.push(d); } catch (e) { s.destroy(); } }); s.on("error", () => {}); s.on("close", () => { hub.sock = null; }); });
    srv.on("error", rej); srv.listen(0, "127.0.0.1", () => { hub.server = srv; hub.port = srv.address().port; hub.url = `tcp://127.0.0.1:${hub.port}?tcp_nodelay=1`;
      hub.close = () => { for (const r of relays) r.stop(); try { srv.close(); } catch {} if (hub.sock) try { hub.sock.destroy(); } catch {} };
      res(hub); }); }); }


/** نسخة متزامنة (للمحرك): FFmpeg يستمع على المنفذ (?listen=1) والبرنامج يتصل به — نفس طريقة مدخل الصوت المجرّبة على ويندوز */
function hubFor(opts) { const retimer = new Retimer(), relays = (opts.targets || []).map((t) => new FlvRelay({ ffmpeg: opts.ffmpeg, url: t.url, name: t.name, onEvent: opts.onEvent, dropMs: opts.dropMs, format: t.format, kbps: (+opts.kbps || 6000) + 160 }));
  const hub = { retimer, relays, bytesIn: 0, lastIn: 0, sock: null, started: false, closed: false };
  const reader = new FlvReader((t) => { const ts = retimer.map(t.ts); for (const r of relays) r.push(t, ts); });
  hub.url = (port) => `tcp://127.0.0.1:${port}?listen=1&tcp_nodelay=1`;
  hub.attach = (port, tries) => { tries = tries == null ? 600 : tries; const go = (n) => { if (hub.closed) return; const s = net.connect(port, "127.0.0.1");
      s.once("connect", () => { if (hub.closed) { s.destroy(); return; } hub.sock = s; s.setNoDelay(true); if (!hub.started) { hub.started = true; for (const r of relays) r.start(); }
        s.on("data", (d) => { hub.bytesIn += d.length; hub.lastIn = Date.now(); try { reader.push(d); } catch (e) { s.destroy(); } }); s.on("close", () => { hub.sock = null; }); });
      s.once("error", () => { s.destroy(); if (n > 0 && !hub.started) setTimeout(() => go(n - 1), 50); }); }; go(tries); };
  hub.close = () => { if (hub.closed) return; hub.closed = true; for (const r of relays) r.stop(); if (hub.sock) try { hub.sock.destroy(); } catch {} };
  hub.info = () => relays.map((r) => r.info());
  return hub; }

module.exports = { hubFor, sndBuf, FlvReader, tagInfo, writeTag, Retimer, FlvRelay, createHub, FLV_HEADER };
