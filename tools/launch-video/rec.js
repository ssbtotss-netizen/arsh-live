// تسجيل لقطات حقيقية من واجهة بطوط ستوديو (نسخة الويب على خادم الاختبار المحلي) — CDP screencast + سجل مؤشر الماوس
// node rec.js <clip...>
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const B = 'http://127.0.0.1:8790', OUT = '/tmp/film/rec', W = 1440, H = 900, DPR = 1.5;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function freshServer() { try { execSync('pkill -f studio-mock-server.py'); } catch {} execSync('cd /home/claude/arsh-live && (nohup python3 tests/studio-mock-server.py >/dev/null 2>&1 &)'); execSync('sleep 1'); }
async function clip(name, fn, opt = {}) {
  freshServer(); const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  if (opt.setup) await opt.setup(p);
  await p.goto(B + '/studio/app.html' + (opt.q || '')); if (!opt.noApp) { await p.waitForSelector('#app:not([hidden])', { timeout: 15000 }); await sleep(900); }
  if (opt.prep) await opt.prep(p); await sleep(300);
  const cdp = await ctx.newCDPSession(p); const frames = [], cur = []; let n = 0, mx = W / 2, my = H / 2, down = 0, clickF = 0;
  const FR = 1000 / 30; await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
  const adv = () => new Promise((r) => { const to = setTimeout(() => r('to'), 8000); cdp.once('Emulation.virtualTimeBudgetExpired', () => { clearTimeout(to); r('ok'); }); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: FR }); });
  async function frame() { if ((await adv()) !== 'ok') console.log('adv timeout', n); let r = null; for (let k = 0; k < 6 && !r; k++) { r = await Promise.race([cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 }), new Promise((z) => setTimeout(() => z(null), 2500))]); if (!r) { console.log('shot retry', name, n, k); await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' }); await sleep(30); await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' }); } } if (!r) throw new Error('screenshot stuck'); const fn = `f${String(n).padStart(5, '0')}.jpg`; fs.writeFileSync(path.join(dir, fn), Buffer.from(r.data, 'base64')); frames.push([Math.round(n * FR), fn]); cur.push([Math.round(mx), Math.round(my), down, n - clickF < 8 ? 1 : 0]); n++; }
  const now = () => Math.round(n * FR);
  const M = {
    async sleep(ms) { const k = Math.max(1, Math.round(ms / FR)); for (let i = 0; i < k; i++) await frame(); },
    async move(x, y, ms = 600) { const sx = mx, sy = my, k = Math.max(1, Math.round(ms / FR)); for (let i = 1; i <= k; i++) { const t = i / k, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; mx = sx + (x - sx) * e; my = sy + (y - sy) * e; await p.mouse.move(mx, my); await frame(); } },
    async box(sel) { const bb = await p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, sel); if (!bb) throw new Error('no ' + sel); return bb; },
    async to(sel, ms) { const bb = await M.box(sel); await M.move(bb.x + bb.width / 2, bb.y + bb.height / 2, ms); return bb; },
    async click(sel, ms) { if (sel) await M.to(sel, ms); clickF = n; down = 1; await p.mouse.down(); await frame(); await frame(); down = 0; await p.mouse.up(); await frame(); },
    async select(sel, v) { await p.evaluate(([sel, v]) => { const e = document.querySelector(sel); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]); },
    p, now, set down(v) { down = v; }, get pos() { return [mx, my]; }, frame,
  };
  try { await fn(p, M); } catch (e) { console.log('ERR', name, e.message); }
  await M.sleep(300);
  // تحويل وقت السجل إلى وقت الإطارات: أول إطار ≈ بداية التسجيل
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ w: W, h: H, dpr: DPR, fps: 30, dur: now(), frames, cursor: cur, errs }));
  console.log(name, 'frames', frames.length, 'dur', now(), 'errs', errs.length); await b.close();
}
const NOW = async (p, f) => { await p.evaluate(f); };
const SETUP = (lay, cvs, extra) => async (p) => { await p.evaluate(async ([lay, cvs]) => { localStorage.setItem('b6s_setup_done', '1'); const m = document.querySelector('#modal'); if (m) m.hidden = true; if (lay) { for (const c of cvs) B6Studio.state.canvases[c].on = true; await B6Studio.applyLayout(lay, { cvs }); } }, [lay, cvs]); await p.waitForTimeout(1500); if (extra) await extra(p); };
const C = {
  login: () => clip('login', async (p, M) => { await M.sleep(800); await M.move(720, 520, 900); await M.sleep(2500); await M.move(720, 600, 800); await M.sleep(2000); },
    { noApp: true, setup: async (p) => { await p.route('**/api/studio/session', (r) => r.fulfill({ status: 401, body: '{}' })); }, prep: async (p) => { await p.waitForTimeout(1500); } }),
  wizard: () => clip('wizard', async (p, M) => {
    await M.sleep(2200); await M.click('[data-wz="next"]'); await M.sleep(1500);
    await M.click('[data-ori="dual"]'); await M.sleep(1700); await M.click('[data-cat="gaming"]'); await M.sleep(2000);
    await M.click('[data-lay="g_pro"]'); await M.sleep(1500); await M.click('[data-campos="tr"]'); await M.sleep(800); await M.click('[data-cs="circle"]'); await M.sleep(1200);
    await M.click('[data-wzav="saudi"]'); await M.sleep(1600); await M.click('[data-wzav=""]'); await M.sleep(700);
    await M.click('[data-wz="next"]'); await M.sleep(1300); await M.click('[data-plug="timer"]'); await M.sleep(1200);
    await M.click('[data-wz="next"]'); await M.sleep(1600); await M.click('[data-wz="next"]'); await M.sleep(3000);
    await M.click('[data-wz="next"]'); await M.sleep(3500);
  }, { prep: async (p) => { await p.evaluate(() => localStorage.setItem('b6s_setup_done', '1')); if (!(await p.locator('.wzhello').count())) await p.evaluate(() => B6Studio.openSetup()); await p.waitForTimeout(800); } }),
  safe: () => clip('safe', async (p, M) => {
    await M.sleep(1200); await M.click('#pvSafe'); await M.sleep(2200);
    await p.evaluate(() => { const L = B6Studio.items(); const it = L.find(i => B6Studio.state.sources[i.src].type === 'camera'); B6Studio.sel = it.id; }); await M.sleep(500);
    const sel = await M.box('.edit .sel'), ed = await M.box('.edit[data-cv="v"]');
    await M.move(sel.x + sel.width / 2, sel.y + sel.height / 2, 700); M.down = 1; await p.mouse.down();
    await M.move(ed.x + ed.width * .3, ed.y + ed.height * .76, 1300); await M.sleep(2600); await M.move(ed.x + ed.width * .5, ed.y + ed.height * .3, 1000); await M.sleep(700); await p.mouse.up(); M.down = 0; await M.sleep(1800);
    await M.click('#pvViewer'); await M.sleep(4500);
  }, { prep: SETUP('g_classic', ['v', 'h'], async (p) => { await p.evaluate(() => { B6Studio.cv = 'v'; }); await p.waitForTimeout(800); }) }),
  alerts: () => clip('alerts', async (p, M) => {
    await M.sleep(800); await M.click('#pvTest'); await M.sleep(1400);
    for (const k of ['follow', 'donation', 'gift', 'likes']) { await M.click(`[data-test="${k}"]`); await M.sleep(3800); }
  }, { prep: SETUP('g_classic', ['v', 'h']) }),
  subathon: () => clip('subathon', async (p, M) => { await M.sleep(800); await M.click('#rtabs [data-rt="sa"]'); await M.sleep(2500); await M.move(150, 600, 800); await M.sleep(2500); }, { prep: SETUP('g_subathon', ['v', 'h']) }),
  chat: () => clip('chat', async (p, M) => { await M.sleep(800); await M.click('#rtabs [data-rt="chat"]'); await M.sleep(2000); await M.click('#chatOpts [data-cw="top"]'); await M.sleep(1100); await M.click('#chatOpts [data-cw="click"]'); await M.sleep(1400);
    await M.click('#btnWs'); await M.sleep(1200); await M.click('[data-chpos="below"]'); await M.sleep(3000); }, { prep: SETUP('chat_main', ['v', 'h']) }),
  avatar: () => clip('avatar', async (p, M) => {
    await M.sleep(600); await p.evaluate(() => B6Studio.openAvatars()); await M.sleep(2500); await M.click('[data-av="gamer"]'); await M.sleep(1200);
    const post = (t, d) => p.evaluate(([t, d]) => { for (const f of document.querySelectorAll('iframe.stagefr')) f.contentWindow.postMessage({ b6studio: 1, t, d }, '*'); }, [t, d]);
    await M.move(60, 860, 500); for (let i = 0; i < 36; i++) { await p.keyboard.press(['KeyJ', 'KeyK', 'KeyL', 'KeyF'][i % 4]); await M.sleep(70); }
    for (let i = 0; i < 2; i++) { await M.move(1400, 120, 800); await M.move(60, 860, 800); }
    for (let i = 0; i < 60; i++) { await post('avin', { mic: Math.abs(Math.sin(i / 3)) * .85 + .1 }); await M.frame(); await M.frame(); } await post('avin', { mic: 0 });
    await p.keyboard.down('KeyA'); await M.sleep(700); await p.keyboard.up('KeyA'); await p.keyboard.down('KeyD'); await M.sleep(700); await p.keyboard.up('KeyD'); await p.keyboard.press('Space'); await M.sleep(600);
    await post('avev', { kind: 'gift' }); await M.sleep(3000);
    await p.evaluate(() => { const S = B6Studio.state, src = Object.values(S.sources).find((x) => x.type === 'avatar').id; for (const sc of S.scenes) for (const L of Object.values(sc.items)) for (const it of L) if (it.src === src) return B6Studio.itemCmd('props', it.id); }); await M.sleep(1000);
    await M.to('[data-ps="char"]'); for (const c of ['samurai', 'cyber', 'catgirl', 'gamer']) { await M.select('[data-ps="char"]', c); await M.sleep(1300); }
  }, { prep: SETUP(null, [], async (p) => { await p.evaluate(() => B6Studio.addSource('bg', 'خلفية', { preset: 'aurora' }, null, { full: true, bottom: true })); await p.waitForTimeout(800); }) }),
  hotkeys: () => clip('hotkeys', async (p, M) => { await M.sleep(1200); await M.click('#ruleAdd'); await M.sleep(900); await M.click('[data-rk="0"]'); await p.keyboard.press('F1'); await M.sleep(1500);
    await M.to('#deckBox', 900); await M.sleep(3500); }, { prep: SETUP('g_classic', ['h'], async (p) => { await p.evaluate(() => B6Studio.openSettings('hk')); await p.waitForTimeout(1200); }) }),
  privacy: () => clip('privacy', async (p, M) => { await M.sleep(1500); await M.click('#btnPanic'); await M.sleep(3000); await M.click('#panicPill'); await M.sleep(2000);
    await p.evaluate(() => { B6Studio.openSettings('priv'); }); await M.sleep(1800); await M.click('#pAddBlur'); await M.sleep(3500); }, { prep: SETUP('g_classic', ['h']) }),
  quality: () => clip('quality', async (p, M) => { await M.sleep(1500); await M.move(700, 500, 900); await M.sleep(3000); }, { prep: SETUP('g_classic', ['h'], async (p) => { await p.evaluate(() => B6Studio.openSettings('out')); await p.waitForTimeout(1200); }) }),
  avatars10: () => clip('avatars10', async (p, M) => { await M.sleep(4500); }, { prep: SETUP(null, [], async (p) => { await p.evaluate(() => B6Studio.openAvatars()); await p.waitForTimeout(800); }) }),
};
(async () => { for (const k of process.argv.slice(2)) await C[k](); })();
