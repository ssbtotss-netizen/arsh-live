// AUDIO CONTROL HOTFIX — خادم حقيقي + اتصال TikTok تجريبي + رابط OBS حقيقي: نقيس مخرج الصوت الفعلي (كل استدعاء play في رابط البث)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { spawn } = require('child_process');
const PORT = 39700 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = spawn('npx', ['tsx', '/home/claude/najd/tests/explore-e2e-server.mts'], { cwd: '/home/claude/najd/arsh-live', detached: true, env: { ...process.env, PORT: String(PORT) } });
  let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
  for (let i = 0; i < 80 && !/READY/.test(slog); i++) await W(250);
  const stop = () => { try { process.kill(-srv.pid) } catch (e) { srv.kill() } };
  try {
    const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
    const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } }); const dash = await ctx.newPage(); dash.on('pageerror', e => errs.push('dash:' + e.message));
    await dash.goto(B + '/dash'); await dash.evaluate(() => localStorage.clear()); await dash.reload(); await dash.waitForTimeout(600);
    await dash.evaluate(() => { const T = window.B6O6_TEST_WS; S.settings.wsUrl = T.ws; S.settings.room = T.room; S.settings.key = T.key; startWS() });
    await dash.waitForFunction(() => wsReady === true);
    await dash.evaluate(() => { S.page = "sounds"; renderPage() }); await dash.waitForTimeout(800);
    await dash.evaluate((B) => { const c = SC(); c.rules.push(sndRule({ ev: "follow", sounds: [{ src: "lib:follow-01" }], mode: "fixed", cool: 0 })); c.rules.push(sndRule({ ev: "gift", cond: { any: true }, sounds: [{ src: "lib:applause-small" }] })); sndEnsurePlayer();
      addWidget("falert", { sound: B + "/sounds/lib/follow-02.mp3", soundVol: .8 }); sndSave(); }, B);
    await dash.evaluate(() => ws.send(JSON.stringify({ t: "tiktok", room: S.settings.room, username: "e2e_streamer" }))); await dash.waitForTimeout(700);
    const mkUrl = () => dash.evaluate(() => { const l = window.__arsh.L(); const ids = l.widgets.filter(w => w.type === 'sndplayer' || w.type === 'falert').map(w => w.id); const q = new URLSearchParams(); q.set("d", b64e({ ...l, widgets: l.widgets.filter(w => ids.includes(w.id)), bots: { sounds: S.bots.sounds } })); q.set("ws", S.settings.wsUrl); q.set("room", S.settings.room); return location.origin + location.pathname + "#/overlay?" + q });
    const octx = await b.newContext(); const ov = await octx.newPage(); ov.on('pageerror', e => errs.push('ov:' + e.message));
    await ov.addInitScript(() => { window.__plays = []; window.__els = []; const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push(this.src.split('/').pop()); window.__els.push(this); return P.call(this) }; });
    await ov.goto(await mkUrl()); await ov.waitForTimeout(1500);
    const plays = () => ov.evaluate(() => window.__plays.slice());
    const follows = async (n, gap) => { await fetch(B + `/test/follows?n=${n}&gap=${gap}`); await W(n * gap + 2500); };
    // 1) الصوت شغّال: كل فولو ← صوت المكتبة + صوت أليرت الفولو
    await follows(3, 2200); let p = await plays();
    ok(p.filter(x => x === 'follow-01.mp3').length === 3 && p.filter(x => x === 'follow-02.mp3').length >= 1, `ON: 3 follows → library sound ×3 + follow-alert widget sound (${p.join(',')})`);
    // 2) إطفاء من مفتاح التحكم الرئيسي في الواجهة
    await dash.evaluate(() => { S.page = "sounds"; renderPage() }); await dash.waitForTimeout(500);
    await dash.click('[data-sndf="ctl.follow.sound"]'); await dash.waitForTimeout(800);
    ok(await dash.evaluate(() => S.bots.sounds.ctl.follow.sound === false && SC().rules.find(r => r.ev === "follow").on === false), 'UI switch: follow sound OFF saved (and the library follow switch shows off)');
    let n0 = (await plays()).length; await follows(20, 250); p = await plays();
    ok(p.length === n0, `OFF: 20 consecutive follows → 0 sounds in the OBS link (${p.slice(n0).join(',') || 'silence'})`);
    const st = await (await fetch(B + '/test/state')).json(); ok(st.tot.follows >= 23, `…all follows still counted (${st.tot.follows})`);
    // 3) بقية الأصوات مستقلة
    await dash.evaluate(() => window.__arsh.send({ t: "sim", ev: { id: "G1", type: "gift", user: { id: "q", name: "q" }, gift: "وردة", giftId: 5655, count: 1, value: 1, repeatEnd: true } })); await W(2500);
    ok((await plays()).includes('applause-small.mp3'), 'gift sound still plays while follow is off');
    // 4) إعادة تشغيل OBS (إعادة فتح الرابط) والصوت مطفأ
    await ov.reload(); await ov.waitForTimeout(1500); n0 = 0; await follows(5, 300);
    ok((await plays()).filter(x => /^follow/.test(x)).length === 0, 'OBS restarted → still silent for follows');
    // 5) إعادة التشغيل: صوت واحد لكل حدث
    await dash.click('[data-sndf="ctl.follow.sound"]'); await dash.waitForTimeout(800); n0 = (await plays()).length;
    await follows(20, 2100); p = (await plays()).slice(n0);
    ok(p.filter(x => x === 'follow-01.mp3').length === 20, `ON again: 20 follows → exactly 20 library sounds (${p.filter(x => x === 'follow-01.mp3').length})`);
    ok(p.filter(x => x === 'follow-02.mp3').length >= 3, `…and the follow-alert widget sound is back (${p.filter(x => x === 'follow-02.mp3').length} alerts shown)`);
    // 6) تغيير الصوت
    await dash.evaluate(() => { const r = SC().rules.find(r => r.ev === "follow"); r.sounds = [sndRef({ src: "lib:drumroll-long" })]; sndSave() }); await dash.waitForTimeout(600); n0 = (await plays()).length;
    await follows(1, 100); p = (await plays()).slice(n0); ok(p.includes('drumroll-long.mp3') && !p.includes('follow-01.mp3'), 'changed sound → only the new sound plays');
    // 7) إطفاء أثناء التشغيل: الصوت الجاري يتوقف فوراً والمنتظر يُحذف
    n0 = (await plays()).length; await fetch(B + `/test/follows?n=4&gap=80`); await W(900);
    const playingBefore = await ov.evaluate(() => window.__els.filter(a => !a.paused && /drumroll/.test(a.src)).length);
    await dash.click('[data-sndf="ctl.follow.sound"]'); await W(700);
    const playingAfter = await ov.evaluate(() => window.__els.filter(a => !a.paused && /drumroll|follow-0/.test(a.src)).length);
    await W(4000); const after = (await plays()).slice(n0).filter(x => x === 'drumroll-long.mp3').length;
    ok(playingBefore >= 1 && playingAfter === 0, `turning OFF during playback stops the current follow sound at once (${playingBefore}→${playingAfter})`);
    ok(after <= 1, `queued follow sounds are dropped (${after} started of 4)`);
    ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
    await dash.screenshot({ path: '/tmp/aud/01_sounds_page.png' });
    await b.close();
  } catch (e) { fail++; console.log('FAIL exception ' + e.message + '\n' + slog.slice(-600)) }
  stop(); console.log(`audio-ctl-e2e: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
