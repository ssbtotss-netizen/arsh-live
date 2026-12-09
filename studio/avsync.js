// B6O6 STUDIO — ساعة موحدة للصوت والصورة (Smart Audio Sync)
// السبب الحقيقي لتأخر الصوت: FFmpeg يعطي الفيديو توقيتاً حسب عدد الإطارات والصوت حسب عدد العينات.
// أي إطار يسقط (ضغط على المرمّز) أو مؤقّت ويندوز البطيء = خط زمن الفيديو يقصر عن الوقت الحقيقي، فيتقدم الفيديو
// ويبدو الصوت متأخراً، ويزيد التأخير مع الوقت. هنا الاثنين يُكتبون من نفس الساعة (performance.now):
// - الفيديو: عدد الإطارات المكتوبة = الوقت المنقضي × المعدل بالضبط (تكرار آخر إطار بدل الإسقاط).
// - الصوت: طابور، ونكتب بالضبط عدد العينات المستحقة حسب نفس الساعة؛ نقص = صمت قصير، زيادة (اختلاف ساعة كرت الصوت) = تصحيح ناعم.
"use strict";

const RATE = 48000, CH = 2, BPS = 2 * CH; // s16le ستيريو

class Timeline {
  /** fps: إطارات البث، delayMs: تأخير الصوت المطلوب (تعويض الكاميرا + يدوي) */
  constructor(fps, opts) { opts = opts || {}; this.fps = +fps || 30; this.period = 1000 / this.fps; this.t0 = 0; this.vSent = 0;
    this.q = []; this.qBytes = 0; this.aWritten = 0; this.delayMs = Math.max(0, +opts.delayMs || 0); this.maxBacklog = opts.maxBacklog || this.fps * 2;
    this.st = { vDup: 0, vSkip: 0, aPad: 0, aDrop: 0, aCorr: 0 }; this.jitterMs = opts.jitterMs == null ? 40 : opts.jitterMs; }
  start(now) { if (!this.t0) this.t0 = now; }
  /** كم إطار لازم ينكتب الحين (يشمل الإطارات المتأخرة) */
  videoDue(now) { this.start(now); return Math.max(0, Math.floor((now - this.t0) / this.period) + 1 - this.vSent); }
  videoWrote(n) { this.vSent += n; }
  /** تراكم كبير (الجهاز توقف ثواني): نقفز الخط الزمني للاثنين معاً بنفس المقدار — بدون اختلال المزامنة */
  skip(frames) { if (frames <= 0) return; this.vSent += frames; this.st.vSkip += frames; const bytes = Math.round(frames * this.period / 1000 * RATE) * BPS; this.aWritten += bytes / BPS; this.dropHead(bytes); }
  pushPCM(buf) { if (!buf || !buf.length) return; this.q.push(buf); this.qBytes += buf.length; }
  dropHead(bytes) { let left = bytes - (bytes % BPS); while (left > 0 && this.q.length) { const b = this.q[0]; if (b.length <= left) { this.q.shift(); this.qBytes -= b.length; left -= b.length; } else { this.q[0] = b.subarray(left); this.qBytes -= left; left = 0; } } }
  take(bytes) { const out = Buffer.allocUnsafe(bytes); let o = 0; while (o < bytes && this.q.length) { const b = this.q[0], n = Math.min(b.length, bytes - o); b.copy(out, o, 0, n); o += n; if (n === b.length) this.q.shift(); else this.q[0] = b.subarray(n); this.qBytes -= n; }
    if (o < bytes) { out.fill(0, o); this.st.aPad += (bytes - o) / BPS; } return out; }
  /** تغيير التأخير أثناء البث: الزيادة تتراكم طبيعياً، والنقص يتخطى الجزء الزائد من رأس الطابور */
  setDelay(ms) { ms = Math.max(0, Math.min(3000, +ms || 0)); const d = ms - this.delayMs; this.delayMs = ms; if (d < 0) { const b = Math.round(-d / 1000 * RATE) * BPS; const have = Math.min(b, this.qBytes - (this.qBytes % BPS)); this.dropHead(have); } } // نتخطى المحتوى القديم ونكمل الخط الزمني بالأحدث
  /** العينات المستحقة الحين (Buffer) أو null */
  audioDue(now) { this.start(now); const want = Math.floor(Math.max(0, now - this.t0 - this.delayMs) / 1000 * RATE); let n = want - this.aWritten; if (n <= 0) return null;
    // تصحيح انحراف الساعة: الطابور (بعد التأخير المطلوب) ما يتجاوز نطاق الاهتزاز — نحذف عينات منفردة متباعدة (غير مسموعة)
    const levelMs = (this.qBytes / BPS - n) / RATE * 1000 - this.delayMs, band = this.jitterMs;
    if (levelMs > band * 6) { const ex = Math.round((levelMs - band) / 1000 * RATE) * BPS; this.dropHead(ex); this.st.aDrop += ex / BPS; } // توقف طويل: نرجع للنطاق مرة وحدة
    else if (levelMs > band) { const k = Math.max(1, Math.floor(n / 200)); this.dropHead(k * BPS); this.st.aCorr += k; } // انحراف بطيء: 0.5% كحد أقصى
    const buf = this.take(n * BPS); this.aWritten += n; return buf; }
  /** فرق الخطين الزمنيين الحالي (ms) — صفر = متزامن */
  skewMs(now) { const v = this.vSent * this.period, a = this.aWritten / RATE * 1000 + this.delayMs; return Math.round(a - v); }
}
module.exports = { Timeline, RATE, CH, BPS };
