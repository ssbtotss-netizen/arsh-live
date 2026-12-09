// B6O6 STUDIO V31.2 — استقرار الكاميرا: كاميرا سليمة ما تنفصل أبداً (ولا مرة) خلال تشغيل متواصل، وتحريكها/تكبيرها/التنقل بين المشاهد/التفاعلات ما يعيد تشغيلها
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = process.env.STV || 'http://127.0.0.1:8799', SECS = +(process.env.SECS || 60);
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__msgs = []; let cb = null; window.b6stage = { send: (t, d) => { if (t !== 'pcm' && t !== 'meters' && t !== 'perf') window.__msgs.push({ t, d, at: Date.now() }); }, on: (f) => { cb = f; } }; window.__deliver = (t, d) => cb && cb(t, d);
    const G = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__tracks = []; window.__gum = 0; window.__failNext = 0; navigator.mediaDevices.getUserMedia = async (c) => { window.__gum++; if (window.__failNext > 0) { window.__failNext--; const e = new Error('x'); e.name = 'NotReadableError'; throw e; } const ms = await G(c); ms.getTracks().forEach((t) => window.__tracks.push(t)); return ms; }; });
  await p.goto(B + '/studio/stage.html?canvas=h&role=program&audio=1'); await p.waitForTimeout(400);
  const cam = { id: 'cam', type: 'camera', name: 'ZV-E10', settings: { res: '1280x720', fps: 30 } }, txt = { id: 'tx', type: 'text', name: 'نص', settings: { text: 'مرحبا', size: 60 } }, bg = { id: 'bg', type: 'bg', name: 'خلفية', settings: {} };
  const st = (x, y, w, scene, text) => ({ sources: { cam, bg, tx: { ...txt, settings: { ...txt.settings, text: text || 'مرحبا' } } }, scenes: [{ id: 's1', name: 'لعب', items: { h: [{ id: 'ib', src: 'bg', x: 0, y: 0, w: 1920, h: 1080 }, { id: 'ic', src: 'cam', x, y, w, h: Math.round(w * 9 / 16) }, { id: 'it', src: 'tx', x: 50, y: 900, w: 600, h: 100 }], v: [] } }, { id: 's2', name: 'دردشة', items: { h: [{ id: 'ic2', src: 'cam', x: 0, y: 0, w: 1920, h: 1080 }], v: [] } }, { id: 's3', name: 'استراحة', items: { h: [{ id: 'ib3', src: 'bg', x: 0, y: 0, w: 1920, h: 1080 }], v: [] } }], program: scene || 's1' });
  const send = (s) => p.evaluate((s) => __deliver('state', { state: s, program: s.program }), s);
  await send(st(100, 100, 640)); await p.waitForTimeout(2000);
  const lost = () => p.evaluate(() => __msgs.filter((m) => m.t === 'recover' && m.d.state === 'lost').length), gum = () => p.evaluate(() => __gum), live = () => p.evaluate(() => __tracks.filter((t) => t.readyState === 'live' && t.kind === 'video').length);
  // 1) تشغيل متواصل لكاميرا سليمة
  const t0 = Date.now(); while (Date.now() - t0 < SECS * 1000) await p.waitForTimeout(1000);
  ok(await gum() === 1 && await lost() === 0, `healthy camera running ${SECS}s: opened once, ${await lost()} disconnects (must be 0)`);
  // 2) تحريك وتكبير 200 مرة + تعديل نص + تفاعلات (تحديثات الحالة) → بدون إعادة تشغيل
  for (let i = 0; i < 200; i++) { await p.evaluate(([x, y, w]) => __deliver('xf', { id: 'ic', x, y, w, h: Math.round(w * 9 / 16) }), [100 + i, 100 + i / 2, 640 + i]); if (i % 20 === 0) await send(st(100 + i, 100, 640 + i, 's1', 'هدية رقم ' + i)); await p.waitForTimeout(15); }
  await p.waitForTimeout(1000); ok(await gum() === 1, `200 moves/resizes + text/interaction updates: camera never restarted (opens: ${await gum()})`);
  // 3) التنقل بين المشاهد (نفس الكاميرا، ومشهد بدون كاميرا) 30 مرة
  for (let i = 0; i < 30; i++) { await send(st(100, 100, 640, ['s1', 's2', 's3'][i % 3])); await p.waitForTimeout(150); } await send(st(100, 100, 640, 's1')); await p.waitForTimeout(4000);
  ok(await gum() === 1 && await live() === 1, `30 scene switches (incl. a scene without the camera): same capture session kept (opens: ${await gum()}, sessions: ${await live()})`);
  ok(await p.evaluate(() => { const v = document.querySelector('.item[data-id="ic"] video'); return !!(v && v.videoWidth); }), 'camera picture still in the output');
  const cs = await p.evaluate(() => (__msgs.filter((m) => m.t === 'camstat').pop() || {}).d); ok(cs && cs.cam && cs.cam.state === 'live' && cs.cam.set && cs.cam.set.w > 0, `camera status reported: ${cs && cs.cam && cs.cam.state} ${cs && cs.cam && cs.cam.set ? cs.cam.set.w + 'x' + cs.cam.set.h + '@' + cs.cam.set.fps : ''}`);
  // 4) صورة بديلة وقت الانقطاع (اختيارية) — تختفي أول ما ترجع الكاميرا
  cam.settings.fbPath = 'C:/Users/me/Pictures/brb.png'; await send(st(100, 100, 640)); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__failNext = 2; const t = document.querySelector('.item[data-id="ic"] video').srcObject.getVideoTracks()[0]; t.stop(); t.dispatchEvent(new Event('ended')); }); await p.waitForTimeout(700);
  ok(await p.evaluate(() => !!document.querySelector('.item[data-id="ic"] img.camfb')), 'during the outage the chosen fallback picture covers the camera (no black screen)');
  await p.waitForTimeout(4500); ok(await p.evaluate(() => !document.querySelector('.item[data-id="ic"] img.camfb') && document.querySelector('.item[data-id="ic"] video').videoWidth > 0), 'fallback removed as soon as the camera is back');
  // 5) حماية من الحلقة: تجمّد متكرر 3 مرات → المرة الرابعة ما نعيد التشغيل، ننبه صانع المحتوى بدل الفصل والتشغيل باستمرار
  for (let i = 0; i < 3; i++) { await p.evaluate(() => document.querySelector('.item[data-id="ic"] video').pause()); await p.waitForTimeout(12000); }
  const g4 = await gum(); await p.evaluate(() => document.querySelector('.item[data-id="ic"] video').pause()); await p.waitForTimeout(12000);
  ok(await gum() === g4 && await p.evaluate(() => __msgs.some((m) => m.t === 'recover' && m.d.state === 'unstable')), 'repeated freezes: auto-restart stops after 3 in 10 min (no disconnect/reconnect loop) and the creator is told why');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(`${okN} passed, ${badN} failed`); await b.close(); process.exit(badN ? 1 : 0); })();
