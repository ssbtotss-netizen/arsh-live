// Stream Deck — خادم B6O6 Studio Control المحلي: رمز سري، أوامر مسموحة فقط، رفض صفحات الإنترنت، تحديث الحالة
const { createDeckServer, ACT_RE } = require('../studio/deck.js'); const http = require('http');
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => { const acts = []; const PORT = 47899, TOK = 'secret-token-123456';
  const srv = createDeckServer({ port: PORT, token: TOK, onAct: (a) => acts.push(a) }); await srv.start();
  const conn = (tok) => new Promise((res) => { const ws = new WebSocket(`ws://127.0.0.1:${PORT}`), got = []; ws.onmessage = (e) => got.push(JSON.parse(e.data)); ws.onopen = () => { if (tok != null) ws.send(JSON.stringify({ t: 'auth', token: tok })); setTimeout(() => res({ ws, got }), 200); }; ws.onerror = () => res({ ws, got, err: 1 }); });
  let a = await conn('wrong'); await wait(150); ok(a.got[0] && a.got[0].ok === false && a.ws.readyState >= 2, 'wrong token refused and disconnected');
  let b = await conn(null); b.ws.send(JSON.stringify({ t: 'act', act: 'stream' })); await wait(200); ok(acts.length === 0, 'no commands before authentication');
  let c = await conn(TOK); ok(c.got[0] && c.got[0].ok === true, 'correct token → connected');
  for (const x of ['stream', 'scene:sc_abc', 'muteMic', 'panic', 'sa_add5', 'alert:donation', 'micVol:-5', 'src:s_1', 'avatar']) c.ws.send(JSON.stringify({ t: 'act', act: x }));
  for (const x of ['rm -rf', 'scene:../../x', 'eval:1', 'stream; x']) c.ws.send(JSON.stringify({ t: 'act', act: x })); await wait(250);
  ok(acts.length === 9 && acts.includes('scene:sc_abc') && !acts.some((x) => /rm|eval|;|\.\./.test(x)), `only allowed actions are executed (${acts.length}/9)`);
  srv.state({ streaming: true, program: 'sc_abc' }); await wait(150); ok(c.got.some((m) => m.t === 'state' && m.state.streaming === true), 'live state feedback reaches the deck');
  ok(srv.clients === 1, 'connected device count');
  // صفحة إنترنت تحاول الاتصال (Origin https)
  const code = await new Promise((res) => { const q = http.request({ host: '127.0.0.1', port: PORT, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': 13, 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', Origin: 'https://evil.example' } }); q.on('upgrade', () => res(101)); q.on('response', (r) => res(r.statusCode)); q.on('error', () => res('closed')); q.end(); });
  ok(code !== 101, `web pages are blocked (${code})`);
  // حد المعدّل
  acts.length = 0; for (let i = 0; i < 80; i++) c.ws.send(JSON.stringify({ t: 'act', act: 'muteMic' })); await wait(300); ok(acts.length <= 31, `rate limit ${acts.length}/80`);
  srv.setToken('new-token-abcdefghij'); await wait(150); ok(c.ws.readyState >= 2, 'regenerating the token disconnects old devices');
  ok(ACT_RE.test('scene:abc') && !ACT_RE.test('scene:'), 'action whitelist');
  srv.stop(); console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0); })();
