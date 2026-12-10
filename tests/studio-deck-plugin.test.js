// إضافة Stream Deck (B6O6 Studio Control): نشغّل plugin.html داخل متصفح مع «برنامج Stream Deck وهمي» وخادم البرنامج الحقيقي (deck.js)
// ملاحظة صريحة: هذا محاكاة لبروتوكول Stream Deck — ما جُرّب على جهاز Stream Deck حقيقي.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const http = require('http'), crypto = require('crypto'), path = require('path');
const { createDeckServer, frame, parse } = require('../studio/deck.js');
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) }; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function fakeSD(port) { const msgs = []; let sock = null; const s = http.createServer(); s.on('upgrade', (req, so) => { const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64'); so.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`); sock = so; let buf = Buffer.alloc(0); so.on('data', (d) => { buf = Buffer.concat([buf, d]); const r = parse(buf); buf = r.rest; for (const m of r.msgs) if (m.text) msgs.push(JSON.parse(m.text)); }); so.on('error', () => {}); });
  s.listen(port, '127.0.0.1'); return { msgs, send: (m) => sock.write(frame(JSON.stringify(m))), close: () => { try { sock && sock.destroy(); } catch {} s.close(); }, get up() { return !!sock; } }; }
(async () => { const acts = [], TOK = 'tok-abcdef123456'; const srv = createDeckServer({ port: 47898, token: TOK, onAct: (a) => acts.push(a) }); await srv.start();
  srv.state({ streaming: false, recording: false, program: 'sc1', scenes: [{ id: 'sc1', name: 'البداية' }, { id: 'sc2', name: 'اللعب' }], sources: [{ id: 's1', name: 'الكاميرا', on: true }], mic: { mute: false } });
  const SDp = fakeSD(47897); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../studio/streamdeck/com.b6o6.studio.sdPlugin/plugin.html'));
  await p.evaluate(() => connectElgatoStreamDeckSocket(47897, 'PLUG', 'registerPlugin', '{}')); await wait(400);
  ok(SDp.msgs.some((m) => m.event === 'registerPlugin'), 'plugin registers with Stream Deck');
  SDp.send({ event: 'willAppear', action: 'com.b6o6.studio.stream', context: 'K1', payload: { settings: {} } }); SDp.send({ event: 'willAppear', action: 'com.b6o6.studio.scene', context: 'K2', payload: { settings: { sceneId: 'sc2' } } }); await wait(200);
  ok(SDp.msgs.some((m) => m.event === 'setTitle' && m.context === 'K1' && m.payload.title === 'أدخل الرمز'), 'asks for the token before connecting (no fake "connected")');
  SDp.send({ event: 'keyDown', action: 'com.b6o6.studio.stream', context: 'K1', payload: { settings: {} } }); await wait(150); ok(acts.length === 0 && SDp.msgs.some((m) => m.event === 'showAlert' && m.context === 'K1'), 'pressing while disconnected shows ⚠ and does nothing');
  SDp.send({ event: 'didReceiveGlobalSettings', payload: { settings: { token: TOK, port: 47898 } } }); await wait(700);
  ok(SDp.msgs.some((m) => m.event === 'setTitle' && m.context === 'K2' && m.payload.title === 'اللعب'), 'connected: scene key shows the real scene name');
  SDp.send({ event: 'keyDown', action: 'com.b6o6.studio.stream', context: 'K1', payload: { settings: {} } }); SDp.send({ event: 'keyDown', action: 'com.b6o6.studio.scene', context: 'K2', payload: { settings: { sceneId: 'sc2' } } });
  SDp.send({ event: 'keyDown', action: 'com.b6o6.studio.subathon', context: 'K3', payload: { settings: { op: 'sa_add5' } } }); SDp.send({ event: 'keyDown', action: 'com.b6o6.studio.micvol', context: 'K4', payload: { settings: { step: '-3' } } }); await wait(300);
  ok(JSON.stringify(acts) === JSON.stringify(['stream', 'scene:sc2', 'sa_add5', 'micVol:-3']), `key presses reach the studio (${acts.join(', ')})`);
  const n0 = SDp.msgs.length; srv.state({ streaming: true, program: 'sc2', scenes: [{ id: 'sc1', name: 'البداية' }, { id: 'sc2', name: 'اللعب' }], sources: [], mic: { mute: true } }); await wait(300); const later = SDp.msgs.slice(n0);
  ok(later.some((m) => m.event === 'setState' && m.context === 'K1' && m.payload.state === 1) && later.some((m) => m.event === 'setTitle' && m.context === 'K1' && m.payload.title === 'مباشر'), 'live feedback: stream key turns red "مباشر"');
  ok(later.some((m) => m.event === 'setState' && m.context === 'K2' && m.payload.state === 1), 'active scene key lights up');
  srv.stop(); await wait(600); ok(SDp.msgs.slice(-6).some((m) => m.event === 'setTitle' && m.payload.title === 'غير متصل'), 'studio closed → keys show "غير متصل"');
  ok(!errs.length, 'no plugin errors ' + errs.join('|')); await b.close(); SDp.close(); console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0); })();
