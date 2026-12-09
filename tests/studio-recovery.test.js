// B6O6 STUDIO V31.1 — Smart Camera Recovery: الكاميرا ترجع بعد الفصل/التعليق/التجمد، بدون جلسات مكررة، وبدون تشغيل كاميرا أخفاها المستخدم
// الخادم: (cd /tmp/stv && python3 -m http.server 8799) و /tmp/stv/studio → arsh-live/public/studio
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STV || 'http://127.0.0.1:8799';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  // محرك البث (offscreen) = window.b6stage — نفس اللي داخل البرنامج
  await p.addInitScript(() => { window.__msgs = []; let cb = null; window.b6stage = { send: (t, d) => { if (t !== 'pcm' && t !== 'meters') window.__msgs.push({ t, d, at: Date.now() }); }, on: (f) => { cb = f; } }; window.__deliver = (t, d) => cb && cb(t, d);
    const G = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__tracks = []; window.__gum = 0; window.__failNext = 0;
    navigator.mediaDevices.getUserMedia = async (c) => { window.__gum++; if (window.__failNext > 0) { window.__failNext--; const e = new Error('Could not start video source'); e.name = 'NotReadableError'; throw e; } const ms = await G(c); ms.getTracks().forEach((t) => window.__tracks.push(t)); return ms; }; });
  await p.goto(B + '/studio/stage.html?canvas=h&role=program&audio=0'); await p.waitForTimeout(400);
  const live = () => p.evaluate(() => __tracks.filter((t) => t.readyState === 'live' && t.kind === 'video').length);
  const vidOk = () => p.evaluate(() => { const v = document.querySelector('.item[data-id="ic"] video'); return !!(v && v.srcObject && v.srcObject.getVideoTracks()[0] && v.srcObject.getVideoTracks()[0].readyState === 'live' && v.videoWidth > 0); });
  const notes = (s) => p.evaluate((s) => __msgs.filter((m) => m.t === 'recover' && m.d.state === s).length, s);
  const st = (hidden, withCam = true) => ({ sources: { cam: { id: 'cam', type: 'camera', name: 'ZV-E10', settings: { res: '1280x720' } }, bg: { id: 'bg', type: 'bg', name: 'خلفية', settings: {} } }, scenes: [{ id: 's1', name: 'م', items: { h: [{ id: 'ib', src: 'bg', x: 0, y: 0, w: 1920, h: 1080 }, ...(withCam ? [{ id: 'ic', src: 'cam', x: 100, y: 100, w: 640, h: 360, hidden }] : [])], v: [] } }], program: 's1' });
  const send = (s) => p.evaluate((s) => __deliver('state', { state: s, program: 's1' }), s);
  await send(st(false)); await p.waitForTimeout(2000);
  ok(await vidOk(), 'camera shows in the output'); ok(await live() === 1, 'exactly one capture session for the camera');
  // 1) فصل/تعطل الكاميرا: الجهاز ينهي البث (ended) — قبل الإصلاح كان البث الميت يبقى محفوظ وما ترجع الكاميرا
  await p.evaluate(() => { const t = document.querySelector('.item[data-id="ic"] video').srcObject.getVideoTracks()[0]; t.stop(); t.dispatchEvent(new Event('ended')); }); await p.waitForTimeout(2500);
  ok(await notes('lost') >= 1, 'creator warned: «الكاميرا فقدت الاتصال، جاري الاستعادة»'); ok(await vidOk() && await notes('ok') >= 1, 'camera recovered automatically, without restarting the app or the stream');
  ok(await live() === 1, 'still one capture session after recovery (old one released)');
  // 2) الكاميرا مشغولة/معلّقة عند الفتح: محاولات متدرجة ثم ترجع
  await p.evaluate(() => { window.__failNext = 2; }); const g0 = await p.evaluate(() => __gum);
  await p.evaluate(() => { const t = document.querySelector('.item[data-id="ic"] video').srcObject.getVideoTracks()[0]; t.stop(); t.dispatchEvent(new Event('ended')); }); await p.waitForTimeout(6000);
  const g1 = await p.evaluate(() => __gum); ok(g1 - g0 === 3 && await vidOk(), `busy camera: gradual retries (${g1 - g0} attempts: fail, fail, success) then back`);
  // 3) الكاميرا مخفية من المستخدم وتعطلت: ما نشغلها لين يظهرها
  await send(st(true)); await p.waitForTimeout(500); const g2 = await p.evaluate(() => __gum);
  await p.evaluate(() => { const t = document.querySelector('.item[data-id="ic"] video').srcObject.getVideoTracks()[0]; t.stop(); t.dispatchEvent(new Event('ended')); }); await p.waitForTimeout(3000);
  ok(await p.evaluate(() => __gum) === g2 && await live() === 0, 'hidden camera that failed is NOT reopened (privacy) — camera light stays off');
  await send(st(false)); await p.waitForTimeout(2500); ok(await vidOk(), 'showing it again brings the camera back');
  // 4) إخفاء/إظهار + إيقاف/تشغيل 50 مرة: بدون جلسات مكررة أو تسرب
  for (let i = 0; i < 100; i++) { await send(st(i % 2 === 0)); await p.waitForTimeout(60); } await send(st(false)); await p.waitForTimeout(1500);
  ok(await vidOk() && await live() === 1, `100× hide/show: camera works, ${await live()} capture session`);
  for (let i = 0; i < 100; i++) { await p.evaluate(() => __deliver('restartSource', { id: 'cam' })); await p.waitForTimeout(80); } await p.waitForTimeout(2500);
  ok(await vidOk() && await live() === 1, `100× «إعادة تشغيل الكاميرا»: works, ${await live()} capture session (old ones released)`);
  // 5) تجمّد الصورة (البث حي لكن ما يوصل إطارات) → استعادة
  const ok0 = await notes('ok'); await p.evaluate(() => { const v = document.querySelector('.item[data-id="ic"] video'); v.pause(); }); await p.waitForTimeout(11500);
  ok(await notes('ok') > ok0 && await vidOk(), 'frozen camera (no frames 8 s) detected and recovered');
  // 6) فصل السلك وفشل كل المحاولات → تنبيه + ترجع لحالها أول ما ينوصل جهاز (devicechange)
  await p.evaluate(() => { window.__failNext = 99; const t = document.querySelector('.item[data-id="ic"] video').srcObject.getVideoTracks()[0]; t.stop(); t.dispatchEvent(new Event('ended')); });
  await p.waitForTimeout(1000); const gA = await p.evaluate(() => __gum); await p.waitForTimeout(3000); const gB = await p.evaluate(() => __gum);
  ok(gB - gA <= 2, `retries are spaced out (${gB - gA} in 3 s), no restart loop`);
  await p.evaluate(() => { window.__failNext = 0; navigator.mediaDevices.dispatchEvent(new Event('devicechange')); }); await p.waitForTimeout(2000);
  ok(await vidOk(), 'camera plugged back in (devicechange) → immediate recovery');
  // 7) حذف المصدر = تحرير الكاميرا فعلياً
  await send(st(false, false)); await p.waitForTimeout(4500); ok(await live() === 0, 'deleting the camera source releases the device (light off)');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
