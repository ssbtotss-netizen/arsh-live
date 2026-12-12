// خوادم وهمية للاختبار فقط: مزود TikTok بصيغة {event,data} و Streamlabs Socket.IO (EIO3)
import http from 'node:http';
import { WebSocketServer } from 'ws';

export async function mockTikTok() {
  // يحاكي بروتوكول مزود الربط (TikTool) محلياً للاختبارات الآلية فقط: WS بـ ?uniqueId=&apiKey= + REST
  const offline = new Set();
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const key = req.headers['x-api-key'];
    if (u.pathname === '/webcast/rate_limits') {
      if (key !== 'good-key') return res.writeHead(401).end('{}');
      return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ tier: 'sandbox' }));
    }
    if (u.pathname === '/api/live/top-channels') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ channels: [{ uniqueId: 'toplive' }] }));
    res.writeHead(404).end();
  });
  const wss = new WebSocketServer({ noServer: true });
  const socks = new Set();
  let connects = 0;
  server.on('upgrade', (req, sock, head) => {
    const u = new URL(req.url, 'http://x');
    if (u.searchParams.get('apiKey') !== 'good-key') {
      sock.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, sock, head, (ws) => {
      connects++;
      const user = u.searchParams.get('uniqueId');
      ws.user = user;
      if (offline.has(user)) {
        ws.send(JSON.stringify({ event: 'error', data: { error: 'User is offline' } }));
        setTimeout(() => ws.close(), 50);
        return;
      }
      socks.add(ws);
      ws.send(JSON.stringify({ event: 'connected', data: { uniqueId: user, roomId: '7400000000000000000' } }));
      ws.on('close', () => socks.delete(ws));
      if (user === 'toplive') {
        let n = 0;
        const t = setInterval(() => {
          if (ws.readyState !== 1) return clearInterval(t);
          n++;
          ws.send(JSON.stringify({ event: 'gift', data: { msgId: `tl${n}`, giftId: 5655, giftName: 'Rose', diamondCount: 1, repeatCount: 1, repeatEnd: true, giftType: 1, groupId: `t${n}`, user: { userId: `v${n}`, nickname: `viewer${n}` } } }));
        }, 300);
      }
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  return {
    port,
    ws: `ws://127.0.0.1:${port}`,
    api: `http://127.0.0.1:${port}`,
    offline,
    get connects() {
      return connects;
    },
    get open() {
      return socks.size;
    },
    emit(event, data, user) {
      for (const s of socks) if (!user || s.user === user) s.send(JSON.stringify({ event, data }));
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
