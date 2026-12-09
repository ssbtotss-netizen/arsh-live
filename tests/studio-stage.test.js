// B6O6 STUDIO — المسرح: التركيب، المصادر، الانتقالات، الطبقات، المكسر وإخراج PCM الفعلي، عدم تكرار صوت الإضافة
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const B = 'http://127.0.0.1:8799';
(async () => { let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__msgs = []; window.addEventListener('message', e => { if (e.data && e.data.b6stage) { const m = e.data; if (m.t === 'pcm') { const a = new Int16Array(m.d); let pk = 0; for (let i = 0; i < a.length; i++) pk = Math.max(pk, Math.abs(a[i])); (window.__pcm = window.__pcm || []).push(pk); } else window.__msgs.push(m); } }); });
  await p.goto(B + '/studio/stage.html?canvas=h&role=program&audio=1'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => __msgs.some(m => m.t === 'ready')), 'stage ready message');
  const st = { sources: {
      bg: { id: 'bg', type: 'bg', name: 'خلفية', settings: { preset: 'gold' } },
      vid: { id: 'vid', type: 'video', name: 'فيديو', settings: { url: B + '/tone.mp4' } },
      txt: { id: 'txt', type: 'text', name: 'عنوان', settings: { text: 'بطوط ستوديو', size: 90, color: '#ffd166' } },
      al: { id: 'al', type: 'browser', name: 'أليرت', settings: { url: B + '/plug.html', bw: 800, bh: 300 } },
    }, scenes: [{ id: 's1', name: 'ألعاب', items: { h: [{ id: 'i1', src: 'bg', x: 0, y: 0, w: 1920, h: 1080 }, { id: 'i2', src: 'vid', x: 100, y: 100, w: 960, h: 540, crop: { l: .1 } }, { id: 'i3', src: 'txt', x: 0, y: 820, w: 1920, h: 200 }, { id: 'i4', src: 'al', x: 1100, y: 100, w: 700, h: 262, rot: 3 }], v: [] } },
      { id: 's2', name: 'استراحة', items: { h: [{ id: 'j1', src: 'bg', x: 0, y: 0, w: 1920, h: 1080 }, { id: 'j2', src: 'al', x: 600, y: 400, w: 700, h: 262 }], v: [] } }], program: 's1', transition: { type: 'fade', ms: 300 } };
  await p.evaluate(s => window.postMessage({ b6studio: 1, t: 'state', d: { state: s, program: 's1' } }, '*'), st); await p.waitForTimeout(1500);
  const geo = await p.evaluate(() => { const r = id => document.querySelector(`.item[data-id="${id}"]`).getBoundingClientRect(); return { i2: r('i2'), i3: r('i3'), s2: getComputedStyle(document.querySelector('.scene[data-id="s2"]')).display } });
  ok(Math.round(geo.i2.width) === 960 && Math.round(geo.i2.left) === 100, 'item placed at exact canvas pixels');
  ok(geo.s2 === 'none', 'only the program scene is visible');
  ok(await p.evaluate(() => document.querySelector('.item[data-id="i3"] .txt2').textContent === 'بطوط ستوديو'), 'text source');
  ok(await p.evaluate(() => { const v = document.querySelector('.item[data-id="i2"] video'); return v && !v.paused }), 'video plays in program scene');
  ok(await p.evaluate(() => parseFloat(document.querySelector('.item[data-id="i2"] .inner').style.left) < 0), 'crop applied');
  await p.waitForTimeout(800);
  const pk = await p.evaluate(() => Math.max(...(window.__pcm || [0]).slice(-10)));
  ok(pk > 1000, 'video audio reaches the mixer PCM output (peak ' + pk + ')');
  const m1 = await p.evaluate(() => __msgs.filter(m => m.t === 'meters').slice(-1)[0]);
  ok(m1 && m1.d.vid && m1.d.vid.peak > -30, 'meter for the video channel (' + (m1 && m1.d.vid && m1.d.vid.peak.toFixed(1)) + ' dB)');
  // كتم القناة
  await p.evaluate(() => window.postMessage({ b6studio: 1, t: 'audio', d: { vid: { mute: true } } }, '*')); await p.waitForTimeout(700); await p.evaluate(() => window.__pcm = []); await p.waitForTimeout(400);
  ok(await p.evaluate(() => Math.max(0, ...window.__pcm)) < 50, 'muting a channel silences it in the output');
  await p.evaluate(() => window.postMessage({ b6studio: 1, t: 'audio', d: { vid: { mute: false, vol: .5 } } }, '*'));
  // صوت الإضافة: نسخة واحدة فقط تُسمع (العنصر في المشهد الحالي)
  await p.evaluate(() => window.postMessage({ b6studio: 1, t: 'audio', d: { vid: { mute: true } } }, '*')); await p.waitForTimeout(300);
  await p.evaluate(() => { const f1 = document.querySelector('.item[data-id="i4"] iframe'), f2 = document.querySelector('.item[data-id="j2"] iframe'); f1.contentWindow.playAlert(); f2.contentWindow.playAlert(); }); await p.waitForTimeout(150); await p.evaluate(() => window.__pcm = []); await p.waitForTimeout(600);
  const pk2 = await p.evaluate(() => Math.max(0, ...window.__pcm));
  ok(pk2 > 1000 && pk2 < 26000, 'plugin alert sound captured once, not doubled by the same plugin in another scene (peak ' + pk2 + ')');
  // الانتقال
  await p.evaluate(() => window.postMessage({ b6studio: 1, t: 'program', d: { id: 's2', transition: { type: 'fade', ms: 300 } } }, '*')); await p.waitForTimeout(120);
  const mid = await p.evaluate(() => [getComputedStyle(document.querySelector('.scene[data-id="s2"]')).display, getComputedStyle(document.querySelector('.scene[data-id="s1"]')).display]);
  ok(mid[0] !== 'none' && mid[1] !== 'none', 'during fade both scenes visible');
  await p.waitForTimeout(500); ok(await p.evaluate(() => __msgs.some(m => m.t === 'program' && m.d.id === 's2') && getComputedStyle(document.querySelector('.scene[data-id="s1"]')).display === 'none'), 'transition finished → program s2');
  ok(await p.evaluate(() => document.querySelector('.item[data-id="i2"] video').paused), 'video pauses when its scene leaves program');
  ok(await p.evaluate(() => document.querySelector('.item[data-id="j2"] iframe') !== null && document.querySelectorAll('.item[data-id="i4"] iframe').length === 1), 'browser sources stay alive across scene switches (no reload)');
  // ترتيب الطبقات والإخفاء والقفل
  st.scenes[1].items.h.reverse(); st.scenes[1].items.h[0].hidden = true;
  await p.evaluate(s => window.postMessage({ b6studio: 1, t: 'state', d: { state: s } }, '*'), st); await p.waitForTimeout(300);
  ok(await p.evaluate(() => +document.querySelector('.item[data-id="j1"]').style.zIndex > +document.querySelector('.item[data-id="j2"]').style.zIndex), 'layer order follows the list');
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.item[data-id="j2"]')).display === 'none'), 'hidden item');
  await p.evaluate(s => window.postMessage({ b6studio: 1, t: 'state', d: { state: s } }, '*'), { ...st, scenes: [st.scenes[0]] }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.querySelector('.scene[data-id="s2"]') && !document.querySelector('.item[data-id="j1"]')), 'deleted scene/items removed');
  await p.screenshot({ path: '/tmp/studio_stage.png' });
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(okN + ' passed, ' + badN + ' failed'); process.exit(badN ? 1 : 0) })();
