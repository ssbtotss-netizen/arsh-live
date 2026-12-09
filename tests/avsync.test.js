// B6O6 STUDIO — اختبار الساعة الموحدة للصوت والصورة (محاكاة بث طويل: مؤقّت ويندوز 15.6ms، ضغط على المرمّز، انحراف ساعة كرت الصوت)
const { Timeline, RATE, BPS } = require("../studio/avsync.js");
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? "PASS " : "FAIL ") + m); };

/** محاكاة: الخط القديم (V30) مقابل الجديد. يرجع فرق التوقيت بين الصوت والصورة في ملف البث (ms) عبر الزمن */
function sim({ hours, fps, drop, drift, legacy, delayMs }) {
  const T = new Timeline(fps, { delayMs: delayMs || 0 }); const tick = 15.625, chunkMs = 20; let now = 0, nextChunk = 0, vFrames = 0, aSamples = 0, pressure = 0; const out = [];
  const end = hours * 3600e3, sampleEvery = end / 12;
  let nextSample = sampleEvery, legacyDue = 0, legacyNext = 0;
  while (now < end) { now += tick;
    // كرت الصوت ينتج عينات بساعته الخاصة (انحراف drift ppm)
    while (nextChunk <= now) { const n = Math.round(chunkMs / 1000 * RATE); if (legacy) aSamples += n; else T.pushPCM(Buffer.alloc(n * BPS)); nextChunk += chunkMs * (1 + drift / 1e6); }
    // المرمّز تحت ضغط: نسبة من النبضات ما يقبل فيها إطارات
    const busy = drop > 0 && ((pressure = (pressure + drop) % 1) < drop);
    if (legacy) { // V30: setInterval(1000/fps) يدور على 15.6ms + إسقاط بدون تعويض
      if (now >= legacyNext) { legacyNext = now + Math.ceil(1000 / fps / tick) * tick; if (!busy) vFrames++; } }
    else { let n = T.videoDue(now); if (n > T.maxBacklog) { T.skip(n - 1); n = 1; } if (!busy) { T.videoWrote(n); vFrames += n; }
      const a = T.audioDue(now); if (a) aSamples += a.length / BPS; }
    if (now >= nextSample) { nextSample += sampleEvery; // الفرق في الملف: لحظة حقيقية t → توقيت الصوت مقابل توقيت الفيديو
      const vt = vFrames / fps * 1000, at = aSamples / RATE * 1000 + (legacy ? 0 : T.delayMs); out.push(Math.round(at - vt)); } }
  return { skew: out, st: T.st };
}
const fmt = (a) => a.map((x) => (x > 0 ? "+" : "") + x).join(" ");
// قبل: V30 (30 إطار، مؤقّت ويندوز، 5% ضغط) — بعد ساعة
const L = sim({ hours: 1, fps: 30, drop: .05, drift: 40, legacy: true }); console.log("V30   1h skew ms:", fmt(L.skew));
ok(Math.abs(L.skew[L.skew.length - 1]) > 60000, `before (V30): audio/video drift grows to ${Math.round(L.skew[L.skew.length - 1] / 1000)} s within 1 hour (reproduces “الصوت متأخر”)`);
for (const [h, drop, drift] of (process.env.QUICK ? [[1, .25, 60]] : [[1, 0, 0], [6, .05, 40], [24, .25, -60], [72, .1, 80]])) {
  const R = sim({ hours: h, fps: 30, drop, drift, legacy: false }); const mx = Math.max(...R.skew.map(Math.abs));
  console.log(`new ${h}h drop ${drop * 100}% drift ${drift}ppm skew ms:`, fmt(R.skew), JSON.stringify(R.st));
  ok(mx <= 40, `after: ${h}h, ${drop * 100}% encoder pressure, sound-card drift ${drift} ppm → skew stays ≤ 40 ms (max ${mx} ms), no accumulation`); }
// تأخير يدوي/تلقائي يتغير أثناء البث
const T = new Timeline(30, { delayMs: 0 }); let now = 0, aS = 0, vF = 0; const feed = (ms) => { for (let t = 0; t < ms; t += 15.625) { now += 15.625; T.pushPCM(Buffer.alloc(Math.round(15.625 / 1000 * RATE) * BPS)); const n = T.videoDue(now); T.videoWrote(n); vF += n; const a = T.audioDue(now); if (a) aS += a.length / BPS; } };
feed(5000); const s0 = aS / RATE * 1000 - vF / 30 * 1000; T.setDelay(120); feed(3000); const s1 = aS / RATE * 1000 - vF / 30 * 1000; T.setDelay(40); feed(3000); const s2 = aS / RATE * 1000 - vF / 30 * 1000;
ok(Math.abs(s0) < 40 && Math.abs(s1 - s0 + 120) < 40 && Math.abs(s2 - s0 + 40) < 40, `live delay change without restarting: 0 → 120 → 40 ms (audio timeline ${Math.round(s0)} / ${Math.round(s1)} / ${Math.round(s2)} ms)`);
console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0);
