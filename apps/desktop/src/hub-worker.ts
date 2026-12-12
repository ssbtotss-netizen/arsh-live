/**
 * عامل المحور (worker_threads): استقبال الأحداث، المحرك، خادم مصادر المتصفح المحلي، WebSocket،
 * ربط المنصات، وجسر Minecraft — كلها بعيداً عن واجهة البرنامج حتى لا تتجمد.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { parentPort, workerData } from 'node:worker_threads';
import { WebSocketServer, type WebSocket } from 'ws';
import { CloudRelayConnector, ConnectorManager, TwitchConnector, YouTubeConnector } from '@batoot/connectors';
import { EventHub, Simulator, runStressTest, systemClock } from '@batoot/event-engine';
import { MC_EFFECTS, MinecraftBridge, ModInstaller, detectGames, type BridgeConfig } from '@batoot/mod-manager';
import type { AnyHubMessage, HubRole, LiveEvent } from '@batoot/shared';

interface WorkerInit {
  port: number;
  webDir: string;
  dataDir: string;
  /** رمز النافذة الرئيسية (تحكم كامل) */
  controlToken: string;
  /** رمز روابط OBS (قراءة + نتائج اللعبة) */
  sourceToken: string;
  lan: boolean;
  settings: { studio?: Record<string, unknown>; connectors?: Record<string, any>; bridge?: BridgeConfig };
}

const init = workerData as WorkerInit;
const post = (m: unknown) => parentPort!.postMessage(m);
const hub = new EventHub({ clock: systemClock });
const sim = new Simulator(hub, systemClock);
const installer = new ModInstaller(join(init.dataDir, 'mods'));
const bridge = new MinecraftBridge(installer, init.settings.bridge);
const lag = monitorEventLoopDelay({ resolution: 20 });
lag.enable();

interface Client {
  ws: WebSocket;
  role: HubRole | 'pending';
  ip: string;
  /** نافذة الاستوديو التي تحتوي معاينة لعبة تُحتسب مستهلكاً للتأثيرات */
  previews?: number;
}
const clients = new Set<Client>();
const remoteTokens = new Set<string>();
const pairCodes = new Map<string, number>();
const pairAttempts = new Map<string, { n: number; reset: number }>();
const eq = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function broadcast(m: AnyHubMessage, roles?: HubRole[]) {
  const raw = JSON.stringify(m);
  for (const c of clients) {
    if (c.role === 'pending' || (roles && !roles.includes(c.role))) continue;
    if (c.ws.readyState !== c.ws.OPEN || c.ws.bufferedAmount > 4_000_000) continue;
    c.ws.send(raw);
  }
}

function countConsumers() {
  let n = 0;
  for (const c of clients) if (c.role === 'game') n++;
  else if (c.role === 'control') n += c.previews ?? 0;
  if (bridge.connected) n++;
  hub.setEffectConsumers(n);
}

hub.on('event', (e) => broadcast({ t: 'event', e }, ['game', 'control']));
hub.on('effect', (c) => {
  broadcast({ t: 'effect', c }, ['game', 'control']);
  if (bridge.connected && MC_EFFECTS.some((x) => x.id === c.effect))
    bridge.apply(c).then((ok) => hub.ack(c.id, ok)).catch(() => hub.ack(c.id, false));
});
hub.on('alert', (a) => broadcast({ t: 'alert', a }, ['alerts', 'control']));
hub.on('control', ({ a, v }) => {
  broadcast({ t: 'control', a, v });
  if (a === 'panic') bridge.panic().catch(() => undefined);
});
setInterval(() => hub.tick(), 16);
setInterval(() => {
  const s = hub.snapshot();
  broadcast({ t: 'state', s });
  cloud?.sendState(s);
}, 250);
setInterval(() => post({ type: 'metrics', hub: hub.metrics(), loopLagMs: Math.round(lag.mean / 1e6), clients: clients.size, bridge: bridge.connected }), 1000);

// ربط المنصات — كل منصة معزولة
const connectors = new ConnectorManager((e: LiveEvent) => hub.ingest(e), (s) => hub.setConnection(s));
let cloud: CloudRelayConnector | undefined;
function startConnectors(cfg: Record<string, any> = {}) {
  connectors.stopAll();
  if (cfg.twitch?.clientId && cfg.twitch?.token) connectors.add('twitch', new TwitchConnector({ clientId: cfg.twitch.clientId, accessToken: cfg.twitch.token }, connectors.emit, connectors.status));
  if (cfg.youtube?.token) connectors.add('youtube', new YouTubeConnector({ accessToken: cfg.youtube.token, minIntervalMs: 3000 }, connectors.emit, connectors.status));
  if (cfg.cloud?.apiUrl && cfg.cloud?.token) {
    cloud = new CloudRelayConnector({ url: `${String(cfg.cloud.apiUrl).replace(/^http/, 'ws')}/ws`, token: cfg.cloud.token }, connectors.emit, connectors.status);
    connectors.add('cloud', cloud);
  } else cloud = undefined;
}
startConnectors(init.settings.connectors);

// أوامر الاستوديو
function studio(m: Extract<AnyHubMessage, { t: 'cmd' }>) {
  switch (m.c) {
    case 'setRules':
      hub.setRules(m.rules);
      break;
    case 'setAlertRules':
      hub.setAlertRules(m.rules);
      break;
    case 'setTeams':
      hub.setTeams(m.teams);
      break;
    case 'setSettings':
      hub.setSettings(m.settings);
      break;
    case 'setGame':
      hub.control('game.select', m.gameId);
      hub.setEffectNames(m.effectNames);
      break;
    case 'ingest':
      hub.ingest(m.event);
      break;
    case 'resetTest':
      hub.stats.resetTest();
      break;
    case 'connection':
      hub.setConnection(m.status);
      break;
    case 'audit':
      return { t: 'audit', items: [...hub.audit.list()].slice(-200) } as AnyHubMessage;
    case 'sim': {
      const a = m.args ?? {};
      const user = typeof a.name === 'string' ? { id: `sim-n-${a.name}`, name: a.name } : undefined;
      const n = Number(a.count ?? 1);
      if (m.action === 'gift') sim.gift(String(a.gift ?? 'Rose'), n, user);
      else if (m.action === 'streak') sim.giftStreak(String(a.gift ?? 'Rose'), n, user);
      else if (m.action === 'likes') sim.likes(n, user);
      else if (m.action === 'comment') sim.comment(String(a.text ?? ''), user);
      else if (m.action === 'follow') sim.follow(user);
      else if (m.action === 'share') sim.share(user);
      else if (m.action === 'subscribe') sim.subscribe(user);
      else if (m.action === 'join') sim.join(user);
      else if (m.action === 'donation') sim.donation(Number(a.amount ?? 10), String(a.currency ?? 'SAR'), undefined, user);
      else if (m.action === 'multi') sim.multi([{ gift: 'Rose', count: 5 }, { gift: 'Heart', count: 2 }, { gift: 'Star', count: 1 }, { gift: 'Crown', count: 1 }]);
      else if (m.action === 'disconnect') sim.disconnect();
      else if (m.action === 'reconnect') sim.reconnect(Number(a.delayMs ?? 30000));
      else if (m.action === 'flood') sim.batch(Number(a.count ?? 300));
      return { t: 'sim', offline: sim.isOffline, backlog: sim.backlogSize } as AnyHubMessage;
    }
    case 'stress':
      runStressTest(hub, sim, systemClock, { eventsPerSecond: m.eventsPerSecond, durationMs: m.durationMs }, (p) => broadcast({ t: 'stressProgress', p }, ['control'])).then((report) =>
        broadcast({ t: 'stress', report }, ['control']),
      );
      break;
  }
  if (['setRules', 'setAlertRules', 'setTeams', 'setSettings', 'setGame'].includes(m.c)) post({ type: 'persist', key: m.c, value: m });
  return undefined;
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon', '.txt': 'text/plain', '.mp4': 'video/mp4', '.webm': 'video/webm', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
};

function serveStatic(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://x');
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/ar/';
  const root = resolve(init.webDir);
  let file = resolve(root, normalize(`.${p}`));
  if (file !== root && !file.startsWith(root + sep)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream', 'Cache-Control': /\/_next\/static\//.test(p) ? 'public, max-age=31536000, immutable' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  createReadStream(file).pipe(res);
}

const server = createServer((req, res) => {
  const ip = req.socket.remoteAddress ?? '';
  const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  // اقتران الجوال: رمز مؤقت (دقيقتان) لاستخدام واحد يُستبدل برمز جلسة
  if (req.method === 'POST' && req.url === '/pair') {
    const now = Date.now();
    const at = pairAttempts.get(ip) ?? { n: 0, reset: now + 60_000 };
    if (at.reset < now) Object.assign(at, { n: 0, reset: now + 60_000 });
    if (++at.n > 8) return void res.writeHead(429).end();
    pairAttempts.set(ip, at);
    let body = '';
    req.on('data', (d) => (body += d).length > 1000 && req.destroy());
    req.on('end', () => {
      let code = '';
      try {
        code = String(JSON.parse(body).code ?? '');
      } catch {
        /* فارغ */
      }
      const exp = pairCodes.get(code);
      pairCodes.delete(code);
      if (!exp || exp < Date.now()) return void res.writeHead(401).end();
      const tok = randomBytes(24).toString('base64url');
      remoteTokens.add(tok);
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ token: tok }));
    });
    return;
  }
  // عند تفعيل الجوال يُفتح الخادم على الشبكة المحلية — لكن صفحات الإدارة تبقى للجهاز المحلي فقط
  if (!isLocal && !/^\/(ar|en)\/remote\/|^\/_next\/|^\/favicon|^\/brand\//.test(req.url ?? '')) return void res.writeHead(403).end();
  serveStatic(req, res);
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
server.on('upgrade', (req, socket, head) => {
  const origin = req.headers.origin;
  const host = req.headers.host ?? '';
  // حماية من مواقع الإنترنت التي تحاول الاتصال بالخادم المحلي من متصفح المستخدم
  if (origin && origin !== `http://${host}`) return socket.destroy();
  if (!req.url?.startsWith('/ws')) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => onConnect(ws, req.socket.remoteAddress ?? ''));
});

function onConnect(ws: WebSocket, ip: string) {
  const c: Client = { ws, role: 'pending', ip };
  clients.add(c);
  const t = setTimeout(() => c.role === 'pending' && ws.close(4001), 5000);
  ws.on('message', (data) => {
    let m: AnyHubMessage;
    try {
      m = JSON.parse(String(data));
    } catch {
      return;
    }
    if (c.role === 'pending') {
      if (m.t !== 'hello') return;
      const tok = String(m.token ?? '');
      const local = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
      let role: HubRole | null = null;
      if (local && tok && eq(tok, init.controlToken)) role = m.role;
      else if (local && tok && eq(tok, init.sourceToken) && ['game', 'overlay', 'alerts'].includes(m.role)) role = m.role;
      else if (remoteTokens.has(tok) && m.role === 'remote') role = 'remote';
      if (!role) {
        ws.send(JSON.stringify({ t: 'error', message: 'unauthorized' }));
        return void ws.close(4003);
      }
      clearTimeout(t);
      c.role = role;
      ws.send(JSON.stringify({ t: 'welcome', role, hubVersion: 'desktop-0.1.0' }));
      ws.send(JSON.stringify({ t: 'state', s: hub.snapshot() }));
      countConsumers();
      return;
    }
    switch (m.t) {
      case 'ack':
        if (c.role === 'game' || c.role === 'control') hub.ack(m.id, m.ok);
        break;
      case 'gameState':
        if (c.role === 'game' || c.role === 'control') hub.reportGameState(m.g);
        break;
      case 'control':
        if (c.role === 'control' || c.role === 'remote') hub.control(m.a, m.v);
        break;
      case 'overlayConfig':
        if (c.role === 'control') {
          broadcast(m, ['overlay']);
          post({ type: 'persist', key: `overlay:${m.id}`, value: m });
        }
        break;
      case 'cmd':
        if (c.role === 'control' && m.c === 'consumers') {
          c.previews = Math.max(0, Math.min(4, Number(m.n) || 0));
          countConsumers();
        } else if (c.role === 'control') {
          const reply = studio(m);
          if (reply) ws.send(JSON.stringify(reply));
        }
        break;
    }
  });
  ws.on('close', () => {
    clearTimeout(t);
    clients.delete(c);
    countConsumers();
  });
}

// أوامر من العملية الرئيسية
parentPort!.on('message', async (msg: { id?: number; type: string; args?: any }) => {
  const reply = (result: unknown, error?: string) => msg.id !== undefined && post({ type: 'reply', id: msg.id, result, error });
  try {
    switch (msg.type) {
      case 'pairing.create': {
        const code = randomBytes(16).toString('base64url');
        pairCodes.set(code, Date.now() + 120_000);
        return reply({ code });
      }
      case 'connectors.set':
        startConnectors(msg.args);
        return reply({ ok: true });
      case 'panic':
        hub.control('panic');
        return reply({ ok: true });
      case 'studio.restore':
        for (const v of Object.values(msg.args ?? {})) if (v && typeof v === 'object' && (v as { t?: string }).t === 'cmd') studio(v as never);
        return reply({ ok: true });
      case 'mods.detect':
        return reply(detectGames(msg.args ?? {}));
      case 'mods.list':
        return reply({ installed: installer.list(), bridge: bridge.cfg ? { ...bridge.cfg, password: undefined } : null, connected: bridge.connected, effects: MC_EFFECTS });
      case 'mods.installBridge': {
        const cfg = bridge.install(String(msg.args.serverDir), { version: msg.args.version, port: msg.args.port });
        post({ type: 'persist', key: 'bridge', value: cfg });
        return reply({ ok: true, note: 'أعد تشغيل خادم Minecraft لتفعيل RCON والداتاباك ثم اضغط اتصال' });
      }
      case 'mods.uninstallBridge':
        bridge.uninstall();
        post({ type: 'persist', key: 'bridge', value: null });
        countConsumers();
        return reply({ ok: true });
      case 'mods.connectBridge':
        await bridge.connect();
        countConsumers();
        return reply({ ok: true });
      case 'mods.verify':
        return reply(installer.verify(String(msg.args.id)));
      case 'mods.repair':
        return reply({ repaired: installer.repair(String(msg.args.id)) });
      default:
        return reply(null, `unknown ${msg.type}`);
    }
  } catch (err) {
    reply(null, err instanceof Error ? err.message : String(err));
  }
});

server.listen(init.port, init.lan ? '0.0.0.0' : '127.0.0.1', () => post({ type: 'ready', port: init.port }));
server.on('error', (e) => post({ type: 'fatal', error: String(e) }));
