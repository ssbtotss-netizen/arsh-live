// خوادم وهمية للاختبار فقط: مزود TikTok بصيغة {event,data} و Streamlabs Socket.IO (EIO3)
import http from 'node:http';
import { WebSocketServer } from 'ws';

export async function mockTikTok() {
  const server = http.createServer();
  const wss = new WebSocketServer({ server });
  const socks = new Set();
  let connects = 0;
  wss.on('connection', (ws, req) => {
    connects++;
    socks.add(ws);
    ws.reqUrl = req.url;
    ws.on('close', () => socks.delete(ws));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  return {
    port,
    url: `ws://127.0.0.1:${port}/live?user={username}`,
    get connects() {
      return connects;
    },
    get open() {
      return socks.size;
    },
    emit(event, data) {
      for (const s of socks) s.send(JSON.stringify({ event, data }));
    },
    dropAll() {
      for (const s of socks) s.terminate();
    },
    close: () => new Promise((r) => (wss.close(), server.close(() => r()))),
  };
}

export async function mockStreamlabs() {
  const server = http.createServer();
  const wss = new WebSocketServer({ noServer: true });
  const socks = new Set();
  let lastToken = '';
  server.on('upgrade', (req, sock, head) => {
    const u = new URL(req.url, 'http://x');
    if (!u.pathname.startsWith('/socket.io/') || u.searchParams.get('EIO') !== '3') return sock.destroy();
    lastToken = u.searchParams.get('token') || '';
    wss.handleUpgrade(req, sock, head, (ws) => {
      socks.add(ws);
      ws.send('0{"sid":"mock","upgrades":[],"pingInterval":25000,"pingTimeout":5000}');
      ws.send(lastToken === 'bad-token-xxxxxxxxxxxxxxxx' ? '44{"message":"unauthorized"}' : '40');
      ws.on('message', (m) => String(m) === '2' && ws.send('3'));
      ws.on('close', () => socks.delete(ws));
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  return {
    port,
    base: `ws://127.0.0.1:${port}`,
    get token() {
      return lastToken;
    },
    get open() {
      return socks.size;
    },
    donate(m) {
      const payload = `42${JSON.stringify(['event', { type: 'donation', event_id: `ev-${m._id}`, message: [m] }])}`;
      for (const s of socks) s.send(payload);
    },
    close: () => new Promise((r) => (wss.close(), server.close(() => r()))),
  };
}
