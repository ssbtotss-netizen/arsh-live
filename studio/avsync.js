// B6O6 STUDIO — محرك توقيت الصوت والصورة (V30.3: الصوت هو الساعة الأساسية، مثل OBS)
//
// الأسباب الحقيقية:
//  1) الكهرباء/التقطيع: لما المرمّز يتأخر كان البرنامج يرمي قطعة صوت كاملة (100ms) بدل ما ينتظر → فجوات في الصوت.
//     (ونسخة V30.2 التجريبية كانت تحذف عينات منفردة لتصحيح الانحراف → تشويش؛ أُوقفت قبل ما توصل للمستخدمين.)
//  2) تأخر الصوت: FFmpeg يوقّت الفيديو بعدد الإطارات والصوت بعدد العينات؛ أي إطار يسقط يقصّر خط الفيديو فيبان الصوت متأخر ويزيد.
//
// الحل: الصوت يُكتب كما هو بالضبط (بت ببت) بدون حذف ولا إضافة ولا تسريع — إلا صمت فقط لو ما فيه صوت يصل أصلاً.
// الفيديو يتبع ساعة الصوت: عدد الإطارات المكتوبة = زمن الصوت × المعدل (تكرار أو تخطي إطار — غير ملحوظ)،
// فاختلاف ساعة كرت الصوت أو بطء الجهاز ما يتراكم أبداً، والتأخير اليدوي/التلقائي يتطبق على الفيديو مو على الصوت.
"use strict";

const RATE = 48000, CH = 2, BPS = 2 * CH; // PCM s16le ستيريو 48kHz

class Timeline {
  constructor(fps, opts) { opts = opts || {}; this.fps = +fps || 30; this.period = 1000 / this.fps; this.t0 = 0; this.vSent = 0;
    this.q = []; this.qBytes = 0; this.aRecv = 0; this.aWritten = 0; this.lastPcm = 0; this.delayMs = Math.max(0, +opts.delayMs || 0);
    this.maxQueueMs = opts.maxQueueMs || 3000; this.silenceAfterMs = opts.silenceAfterMs || 250;
    this.st = { vDup: 0, vSkip: 0, aSilence: 0, aOverflow: 0, aLate: 0, aGap: 0, aRebase: 0 }; this.base = null; this.wallTolMs = opts.wallTolMs || 400; }
  start(now) { if (!this.t0) this.t0 = now; }
  /** قطعة صوت من المكسر: تُحفظ كما هي */
  // V33: كل قطعة تحمل موقعها على ساعة كرت الصوت (endFrame). نحطها في مكانها الصحيح بدل «آخر الطابور»:
  //  - لو جت متأخرة (الواجهة/المسرح علّق ثم أرسل المتراكم دفعة وحدة) والمكان انملأ صمت → نقص الجزء المتأخر بدل ما نضيفه بعد الصمت.
  //    هذا كان سبب «التجمد ثم التسارع»: الصوت المتراكم ينضاف فوق الوقت الحقيقي، فالفيديو يلحقه، فالبث يصير أطول من الواقع ومشغّل المنصة يسرّع.
  //  - ولا نسمح أبداً للصوت يسبق الساعة الحقيقية بأكثر من wallTolMs.
  pushPCM(buf, now, endFrame) { if (!buf || !buf.length) return; if (this.oldMode) { endFrame = undefined; now = null; } /* oldMode: سلوك ما قبل V33 للمقارنة في الفحص الذاتي فقط */ let b = buf.length % BPS ? buf.subarray(0, buf.length - (buf.length % BPS)) : buf; const n = b.length / BPS;
    if (endFrame != null && isFinite(endFrame)) { const start = endFrame - n; let pos = this.base == null ? null : start - this.base;
      if (pos == null || endFrame < (this.lastEnd || 0) || pos - this.aRecv > 10 * RATE) { if (this.base != null) this.st.aRebase++; this.base = start - this.aRecv; pos = this.aRecv; } // أول قطعة، أو المسرح انعاد تشغيله (الساعة رجعت لورا)
      this.lastEnd = endFrame;
      if (pos > this.aRecv + RATE / 100) { const gap = Math.floor(pos - this.aRecv); this.q.push(Buffer.alloc(gap * BPS)); this.qBytes += gap * BPS; this.aRecv += gap; this.st.aGap += gap; }
      else if (pos < this.aRecv) { const cut = Math.min(n, Math.ceil(this.aRecv - pos)); this.st.aLate += cut; b = b.subarray(cut * BPS); } }
    if (endFrame == null && now != null && this.t0) { const wallS = Math.floor((now - this.t0 + this.wallTolMs) / 1000 * RATE), over = this.aRecv + b.length / BPS - wallS; if (over > 0) { const cut = Math.min(b.length / BPS, over); this.st.aLate += cut; b = b.subarray(cut * BPS); } }
    if (now != null) this.lastPcm = now; if (!b.length) return; this.q.push(b); this.qBytes += b.length; this.aRecv += b.length / BPS; }
  /** كم الصوت سابق الساعة الحقيقية (ms) — لازم يبقى قريب من صفر */
  aheadMs(now) { return this.t0 ? Math.round(this.aRecv / RATE * 1000 - (now - this.t0)) : 0; }
  /** ساعة البث (ms): زمن الصوت المستلم — وإذا الصوت ما يوصل (المكسر متوقف) نكمل بساعة الجهاز ونكتب صمت */
  clockMs(now) { this.start(now); const wall = now - this.t0, a = this.aRecv / RATE * 1000;
    if (this.lastPcm && now - this.lastPcm < this.silenceAfterMs) return a;
    if (wall - a > this.silenceAfterMs) { const n = Math.floor((wall - a - this.silenceAfterMs / 2) / 1000 * RATE); if (n > 0) { this.q.push(Buffer.alloc(n * BPS)); this.qBytes += n * BPS; this.aRecv += n; this.st.aSilence += n; } }
    return this.aRecv / RATE * 1000; }
  /** الصوت الجاهز للكتابة (يُكتب إذا المرمّز يستقبل، وإلا يبقى بالطابور — ما يُرمى) */
  // تداخل مثل OBS: الصوت ما يسبق الصورة المكتوبة بأكثر من 200ms — لو المرمّز ما يلحق، الصوت يبقى بالطابور
  // فنقدر نتخطى نفس المدة من الاثنين (بدل ما تتأخر الصورة ويتراكم الفرق)
  audioOut(maxBytes) { if (!this.q.length) return null; const lim = Math.floor(((this.vSent * this.period) + this.delayMs + 200) / 1000 * RATE) - this.aWritten; if (lim <= 0) return null;
    let bytes = Math.min(this.qBytes, maxBytes || this.qBytes, lim * BPS); bytes -= bytes % BPS; if (!bytes) return null;
    const out = Buffer.allocUnsafe(bytes); let o = 0; while (o < bytes) { const b = this.q[0], n = Math.min(b.length, bytes - o); b.copy(out, o, 0, n); o += n; if (n === b.length) this.q.shift(); else this.q[0] = b.subarray(n); }
    this.qBytes -= bytes; this.aWritten += bytes / BPS; return out; }
  /** المرمّز متوقف ثواني (ضغط شديد): حماية الذاكرة — نتخطى أقدم صوت ونفس المدة من الفيديو، فتبقى المزامنة */
  overflow() { const ms = this.qBytes / BPS / RATE * 1000; if (ms <= this.maxQueueMs) return 0; const dropMs = ms - this.maxQueueMs / 2; let left = Math.floor(dropMs / 1000 * RATE) * BPS;
    while (left > 0 && this.q.length) { const b = this.q[0]; if (b.length <= left) { this.q.shift(); this.qBytes -= b.length; left -= b.length; } else { this.q[0] = b.subarray(left); this.qBytes -= left; left = 0; } }
    const n = Math.floor(dropMs / 1000 * RATE); this.aWritten += n; this.st.aOverflow += n; const vf = Math.round(dropMs / this.period); this.vSent += vf; this.st.vSkip += vf; this._fadeHead(); return dropMs; }
  /** كم إطار لازم ينكتب الحين حسب ساعة الصوت. التأخير D: صورة اللحظة t تاخذ توقيت t−D، فيتأخر الصوت D عن الصورة */
  videoDue(now) { const c = this.clockMs(now) - this.delayMs; if (c < 0) return 0; return Math.floor(c / this.period) + 1 - this.vSent; }
  videoWrote(n) { this.vSent += n; }
  /** بعد أي تخطي: دخول ناعم 10ms بدل قفزة (تكّة) */
  _fadeHead() { if (!this.q.length) return; const n = Math.min(480, Math.floor(this.q[0].length / BPS)); const b = Buffer.from(this.q[0]); for (let i = 0; i < n; i++) for (let c = 0; c < CH; c++) { const o = i * BPS + c * 2; b.writeInt16LE(Math.round(b.readInt16LE(o) * i / n), o); } this.q[0] = b; }
  /** المرمّز متأخر كثير (ما يلحق الوقت الحقيقي): نتخطى k إطار — بشرط نتخطى نفس المدة من الصوت اللي بالطابور،
   *  وإلا FFmpeg (يعدّ الإطارات) يقصّر خط الصورة ويتأخر الصوت. يرجع عدد الإطارات المتخطاة فعلاً. */
  skipVideo(k) { const bytesPer = Math.floor(this.period / 1000 * RATE) * BPS; k = Math.min(k, Math.floor(this.qBytes / bytesPer)); if (k <= 0) return 0;
    let left = k * bytesPer; while (left > 0 && this.q.length) { const b = this.q[0]; if (b.length <= left) { this.q.shift(); this.qBytes -= b.length; left -= b.length; } else { this.q[0] = b.subarray(left); this.qBytes -= left; left = 0; } }
    this.aWritten += k * bytesPer / BPS; this.st.aOverflow += k * bytesPer / BPS; this.vSent += k; this.st.vSkip += k; this._fadeHead(); return k; }
  /** زيادة التأخير = الصورة توقف لحظة مرة وحدة، النقص = تكرار إطارات — الصوت ما يتغير أبداً */
  setDelay(ms) { this.delayMs = Math.max(0, Math.min(3000, +ms || 0)); }
  /** فرق الخطين في الملف (ms): الصوت المكتوب مقابل الفيديو المكتوب ناقص التأخير المقصود */
  skewMs() { return Math.round(this.aRecv / RATE * 1000 - this.delayMs - this.vSent * this.period); }
  queueMs() { return Math.round(this.qBytes / BPS / RATE * 1000); }
}
module.exports = { Timeline, RATE, CH, BPS };
