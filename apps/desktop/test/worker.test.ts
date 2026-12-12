import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { build } from 'esbuild';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';

const PORT = 47900 + Math.floor(Math.random() * 50);
const data = mkdtempSync(join(tmpdir(), 'bg-desk-'));
let w: Worker;
let id = 0;
const call = (type: string, args?: unknown) =>
  new Promise<any>((res, rej) => {
    const myId = ++id;
    const h = (m: any) => {
      if (m.type === 'reply' && m.id === myId) {
        w.off('message', h);
        m.error ? rej(new Error(m.error)) : res(m.result);
      }
    };
    w.on('message', h);
    w.postMessage({ id: myId, type, args });
  });

function client(role: string, token: string, origin?: string) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, origin ? { headers: { Origin: origin } } : undefined);
  const msgs: any[] = [];
  ws.on('message', (d) => msgs.push(JSON.parse(String(d))));
  const ready = new Promise<void>((res, rej) => {
    ws.on('open', () => (ws.send(JSON.stringify({ t: 'hello', role, token })), setTimeout(res, 120)));
    ws.on('error', rej);
    ws.on('unexpected-response', () => rej(new Error('rejected')));
  });
  return { ws, msgs, ready, send: (m: unknown) => ws.send(JSON.stringify(m)) };
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const scratch = mkdtempSync(join(tmpdir(), 'bg-desk-build-'));

beforeAll(async () => {
  // الاختبار مستقل عن البناء: نبني العامل من المصدر الحالي، ونستخدم نسخة الموقع إن وُجدت وإلا موقعاً مصغراً
  const workerFile = join(scratch, 'hub-worker.cjs');
  await build({
    entryPoints: [resolve('src/hub-worker.ts')],
    outfile: workerFile,
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    logLevel: 'error',
    external: ['electron', 'electron-updater', 'bufferutil', 'utf-8-validate'],
  });
  let webDir = resolve('web-dist');
  if (!existsSync(join(webDir, 'ar', 'overlay', 'index.html'))) {
    webDir = join(scratch, 'web');
    mkdirSync(join(webDir, 'ar', 'overlay'), { recursive: true });
    writeFileSync(join(webDir, 'index.html'), '<!DOCTYPE html><html lang="ar"><body>test</body></html>');
    writeFileSync(join(webDir, 'ar', 'overlay', 'index.html'), '<!DOCTYPE html><html lang="ar"><body>overlay</body></html>');
  }
  w = new Worker(workerFile, { workerData: { port: PORT, webDir, dataDir: data, controlToken: 'CONTROL-TOKEN-123456', sourceToken: 'SOURCE-TOKEN-1234', lan: false, settings: {} } });
  await new Promise<void>((res) => w.on('message', (m: any) => m.type === 'ready' && res()));
}, 60_000);
afterAll(async () => {
  await w?.terminate();
  rmSync(data, { recursive: true, force: true });
  rmSync(scratch, { recursive: true, force: true });
});

describe('خادم المصادر المحلي', () => {
  it('يقدم صفحات الموقع ويمنع الخروج من مجلده', async () => {
    const r = await fetch(`http://127.0.0.1:${PORT}/ar/overlay/`);
    expect(r.status).toBe(200);
    expect(await r.text()).toContain('<html');
    const bad = await fetch(`http://127.0.0.1:${PORT}/..%2F..%2F..%2Fetc%2Fpasswd`);
    expect([403, 404]).toContain(bad.status);
  });

  it('يرفض WebSocket من مواقع أخرى ومن رموز خاطئة', async () => {
    await expect(client('control', 'CONTROL-TOKEN-123456', 'https://evil.example').ready).rejects.toThrow();
    const c = client('control', 'wrong');
    await c.ready;
    await wait(100);
    expect(c.msgs[0]).toMatchObject({ t: 'error', message: 'unauthorized' });
    // رمز المصادر لا يمنح صلاحية التحكم
    const s = client('control', 'SOURCE-TOKEN-1234');
    await s.ready;
    await wait(100);
    expect(s.msgs[0]?.t).toBe('error');
  });
});

describe('المحور: من الهدية إلى اللعبة والأوفرلاي', () => {
  it('هدية من المحاكي ← تأثير يصل للعبة المتصلة ← حالة تصل للأوفرلاي', async () => {
    const ctl = client('control', 'CONTROL-TOKEN-123456');
    const game = client('game', 'SOURCE-TOKEN-1234');
    const ov = client('overlay', 'SOURCE-TOKEN-1234');
    await Promise.all([ctl.ready, game.ready, ov.ready]);
    ctl.send({ t: 'cmd', c: 'setRules', rules: [{ id: 'r1', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'obstacle' } }] });
    await wait(100);
    ctl.send({ t: 'cmd', c: 'sim', action: 'gift', args: { gift: 'Rose', count: 1, name: 'نوره' } });
    await wait(400);
    const fx = game.msgs.find((m) => m.t === 'effect');
    expect(fx?.c).toMatchObject({ effect: 'obstacle', test: true });
    expect(fx.c.by[0].name).toBe('نوره');
    game.send({ t: 'ack', id: fx.c.id, ok: true });
    const st = ov.msgs.filter((m) => m.t === 'state').at(-1);
    expect(st.s.test.totals.gifts).toBe(1);
    expect(st.s.live.totals.gifts).toBe(0);
    // المصدر لا يستطيع إرسال أوامر تحكم
    ov.send({ t: 'control', a: 'panic' });
    await wait(150);
    expect(ov.msgs.some((m) => m.t === 'control' && m.a === 'panic')).toBe(false);
    [ctl, game, ov].forEach((c) => c.ws.close());
  });
});

describe('اقتران الجوال', () => {
  it('رمز مؤقت لاستخدام واحد ← جلسة الجوال ← إيقاف طوارئ يصل للعبة', async () => {
    const { code } = await call('pairing.create');
    const pair = (c: string) => fetch(`http://127.0.0.1:${PORT}/pair`, { method: 'POST', body: JSON.stringify({ code: c }) });
    const r = await pair(code);
    expect(r.status).toBe(200);
    const { token } = (await r.json()) as { token: string };
    expect((await pair(code)).status).toBe(401);
    const game = client('game', 'SOURCE-TOKEN-1234');
    const phone = client('remote', token);
    await Promise.all([game.ready, phone.ready]);
    expect(phone.msgs[0]).toMatchObject({ t: 'welcome', role: 'remote' });
    phone.send({ t: 'control', a: 'panic' });
    await wait(200);
    expect(game.msgs.some((m) => m.t === 'control' && m.a === 'panic')).toBe(true);
    phone.send({ t: 'control', a: 'resume' });
    [game, phone].forEach((c) => c.ws.close());
  });
});

describe('المودات من خلال البرنامج', () => {
  it('تثبيت جسر Minecraft ثم إزالته يعيد server.properties الأصلي', async () => {
    const server = mkdtempSync(join(tmpdir(), 'bg-mc-'));
    writeFileSync(join(server, 'server.properties'), 'motd=Test\n');
    await call('mods.installBridge', { serverDir: server, version: '1.21.4', port: 25599 });
    expect(readFileSync(join(server, 'server.properties'), 'utf8')).toContain('enable-rcon=true');
    expect(existsSync(join(server, 'world/datapacks/batoot-gaming/pack.mcmeta'))).toBe(true);
    const list = await call('mods.list');
    expect(list.installed[0].id).toBe('gg.batoot.minecraft-bridge');
    expect(list.bridge.password).toBeUndefined();
    await call('mods.uninstallBridge');
    expect(readFileSync(join(server, 'server.properties'), 'utf8')).toBe('motd=Test\n');
    rmSync(server, { recursive: true, force: true });
  });
});
