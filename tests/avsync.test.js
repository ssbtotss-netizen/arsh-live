// B6O6 STUDIO V30.3 — محرك توقيت الصوت والصورة: الصوت بت ببت بدون تشويش + لا تراكم تأخير
// محاكاة: مؤقّت ويندوز 15.6ms، مرمّز تحت ضغط (يرفض الكتابة أحياناً للصوت والصورة)، اختلاف ساعة كرت الصوت ±80ppm، بث 1/6/24/72 ساعة
const { Timeline, RATE, BPS } = require("../studio/avsync.js");
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? "PASS " : "FAIL ") + m); };

function sim({ hours, fps, busy, drift, legacy, delay, checkBits, speed }) {
  const T = new Timeline(fps, { delayMs: delay || 0 }), tick = 15.625, chunk = 960; let now = 0, nextChunk = 0, seq = 0, vF = 0, aOut = 0, gaps = 0, bad = 0, ph = 0, ph2 = 0, lt0 = 0, ldue = 0, vTok = 0, aTok = 0, vOff = 0;
  const end = hours * 3600e3, skews = [], every = end / 12; let nextS = every, inSamples = 0;
  while (now < end) { now += tick;
    while (nextChunk <= now) { const b = Buffer.allocUnsafe(chunk * BPS); if (checkBits) for (let i = 0; i < chunk; i++) { b.writeInt16LE((seq + i) & 0x7fff, i * 4); b.writeInt16LE(0, i * 4 + 2); } seq += chunk; inSamples += chunk;
      if (legacy) { if (!((ph2 = (ph2 + busy) % 1) < busy)) aOut += chunk; else gaps++; } else T.pushPCM(b, now); nextChunk += chunk / RATE * 1000 * (1 + drift / 1e6); }
    const encBusy = busy > 0 && ((ph = (ph + busy) % 1) < busy);
    if (legacy) { if (!lt0) lt0 = now; const tgt = Math.floor((now - lt0) / (1000 / fps)); const n = tgt - ldue; if (n > 0) { if (!encBusy) vF += n; ldue += n; } }
    else { T.overflow(); if (!encBusy) { let a; while ((a = T.audioOut(19200))) { if (checkBits) for (let i = 0; i < a.length / BPS; i++) { if (a.readInt16LE(i * 4) !== ((aOut + i) & 0x7fff)) { bad++; break; } } aOut += a.length / BPS; } }
      // speed<1: المرمّز ما يلحق الوقت الحقيقي (يستقبل إطارات أقل) — نفس الكود في main.js بالضبط
      let n = T.videoDue(now); if (n > fps / 2) { const k = T.skipVideo(n - 1); n -= k; }
      if (speed) vTok = Math.min(vTok + tick / 1000 * fps * speed, 4); else vTok = 4;
      if (n > 0 && !encBusy && vTok >= 1) { const k = Math.min(n, 4, Math.floor(vTok)); vTok -= k; T.videoWrote(k); vF += k; vOff = now - (vF - 1) * 1000 / fps; } }
    if (now >= nextS) { nextS += every; // الفرق في ملف البث بين صوت وصورة نفس اللحظة
      if (legacy) { const audioMs = aOut / RATE * 1000, videoMs = vF * 1000 / fps; skews.push(Math.round(audioMs - (delay || 0) - videoMs)); }
      else { // الفرق الفعلي بالملف: (وقت التقاط محتوى آخر إطار − توقيته بالملف) مقابل نفس الشي لآخر عينة صوت مكتوبة
        const src = aOut + T.st.aOverflow - T.st.aSilence, aOffMs = src / RATE * 1000 * (1 + drift / 1e6) - aOut / RATE * 1000; skews.push(Math.round(vOff - aOffMs - (delay || 0))); } } }
  return { skews, st: T.st, bad, gaps, aOut, inSamples, q: T.queueMs() };
}
const fmt = (a) => a.map((x) => (x > 0 ? "+" : "") + x).join(" ");
const L = sim({ hours: 1, fps: 30, busy: .25, drift: 40, legacy: true }); console.log("0.1.12 (before) 1h:", fmt(L.skews), "dropped audio chunks:", L.gaps);
ok(L.gaps > 1000 && Math.abs(L.skews[L.skews.length - 1]) > 1000, `before (0.1.12, 25% encoder pressure): ${L.gaps} dropped audio chunks (= crackle) and A/V gap reaches ${Math.round(L.skews[L.skews.length - 1] / 1000)} s in 1 hour`);
const B = sim({ hours: .25, fps: 30, busy: .25, drift: 80, checkBits: true });
ok(B.bad === 0 && B.st.aSilence === 0 && B.aOut > 0, `after: audio written bit-exact (0 altered, 0 inserted, 0 dropped samples) under 25% pressure + 80 ppm drift`);
for (const [h, busy, drift] of (process.env.QUICK ? [[1, .25, 60]] : [[1, 0, 0], [6, .05, 40], [24, .25, -80], [72, .1, 80]])) {
  const R = sim({ hours: h, fps: 30, busy, drift }); const mx = Math.max(...R.skews.map(Math.abs));
  console.log(`after ${h}h pressure ${busy * 100}% drift ${drift}ppm:`, fmt(R.skews), JSON.stringify(R.st), "queue", R.q + "ms");
  ok(mx <= 40 && R.q < 300, `after: ${h}h, ${busy * 100}% pressure, drift ${drift} ppm → A/V within ±40 ms (max ${mx} ms), audio queue ${R.q} ms, nothing accumulates`); }
{ const R = sim({ hours: 1, fps: 30, busy: .25, drift: 60, speed: 1.1 }); const mx = Math.max(...R.skews.map(Math.abs));
  console.log("encoder near limit (capacity 1.1x, 25% stalls) 1h:", fmt(R.skews), JSON.stringify(R.st));
  ok(mx <= 40 && R.st.vSkip === 0 && R.st.aOverflow === 0, `encoder near its limit (like your PC, 29/30): missed frames caught up by repeats → within ±40 ms (max ${mx}), 0 audio skipped`); }
{ const R = sim({ hours: .5, fps: 30, busy: .05, drift: 40, speed: .887 }); const mx = Math.max(...R.skews.map(Math.abs));
  console.log("overloaded encoder (speed 0.887x) 30min:", fmt(R.skews), JSON.stringify(R.st), "queue", R.q + "ms");
  const half = R.skews.slice(6), grow = Math.max(...half) - Math.max(...R.skews.slice(0, 6));
  ok(mx <= 600 && grow < 100 && R.q < 1500, `overloaded encoder (0.887x, can't keep up with real time): gap stays bounded ≤ ${mx} ms and does not grow (Δ ${grow} ms) — picture and the same audio skipped together`); }
const T = new Timeline(30, { delayMs: 0 }); let now = 0, vF = 0, inS = 0; const run = (ms) => { for (let t = 0; t < ms; t += 15.625) { now += 15.625; T.pushPCM(Buffer.alloc(750 * BPS), now); inS += 750; while (T.audioOut(1e9)); const n = T.videoDue(now); if (n > 0) { T.videoWrote(n); vF += n; } } };
run(4000); const k0 = inS / 48 - vF * 1000 / 30; T.setDelay(120); run(3000); const k1 = inS / 48 - vF * 1000 / 30; T.setDelay(40); run(3000); const k2 = inS / 48 - vF * 1000 / 30;
ok(Math.abs(k0) < 40 && Math.abs(k1 - 120) < 40 && Math.abs(k2 - 40) < 40, `live offset change (no restart): audio after picture ${Math.round(k0)} → ${Math.round(k1)} → ${Math.round(k2)} ms (targets 0/120/40), audio untouched`);

// V33: المسرح يعلّق (ما توصل قطع صوت) ثم يرسل المتراكم دفعة وحدة — قبل: الصوت ينضاف بعد الصمت → البث أطول من الواقع → «تجمد ثم تسارع»
{ const { Timeline: TL } = require("../studio/avsync.js");
  function stall(useFrames) { const T = new TL(30), tick = 15.625, chunk = 960; let now = 0, nextChunk = 0, frame = 0, held = [], maxAhead = 0, vW = 0;
    for (let i = 0; i < 60 * 64; i++) { now += tick; const stalled = (now % 20000) > 17000; // كل 20 ث: تعليق 3 ث
      while (nextChunk <= now) { frame += chunk; held.push([Buffer.alloc(chunk * BPS, 1), frame]); nextChunk += chunk / RATE * 1000; }
      if (!stalled) { for (const [b, f] of held) T.pushPCM(b, now, useFrames ? f : undefined); held = []; }
      let a; while ((a = T.audioOut(19200))) {} let n = T.videoDue(now); if (n > 15) n -= T.skipVideo(n - 1); if (n > 0) { const k = Math.min(n, 4); T.videoWrote(k); vW += k; }
      maxAhead = Math.max(maxAhead, T.aheadMs(now)); }
    return { maxAhead, ahead: T.aheadMs(now), late: T.st.aLate, videoAheadMs: Math.round(vW * 1000 / 30 - now) }; }
  const before = stall(false), after = stall(true);
  console.log("stall test before:", JSON.stringify(before), "after:", JSON.stringify(after));
  ok(after.maxAhead < 120 && Math.abs(after.ahead) < 120, `renderer stalls 3s every 20s: audio never runs ahead of real time (max ${after.maxAhead}ms, was ${before.maxAhead}ms) → no catch-up speed-up`);
  ok(after.videoAheadMs < 150, `video stays on real time after stalls (${after.videoAheadMs}ms)`);
  ok(after.late > 0, `late audio from the stall is trimmed (${after.late} samples), not appended after the silence`);
  console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0); }
