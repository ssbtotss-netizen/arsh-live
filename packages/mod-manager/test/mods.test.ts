import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { BRIDGE_ID, MinecraftBridge, ModError, ModInstaller, Rcon, commandsFor, detectGames, parseVdf, patchProperties, safeName } from '../src';

const dirs: string[] = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'bg-mod-'));
  dirs.push(d);
  return d;
};
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

describe('اكتشاف الألعاب المثبتة', () => {
  it('يقرأ مكتبات Steam المتعددة وملفات appmanifest', () => {
    const steam = tmp();
    const lib2 = tmp();
    mkdirSync(join(steam, 'steamapps'), { recursive: true });
    writeFileSync(join(steam, 'steamapps', 'libraryfolders.vdf'), `"libraryfolders"\n{\n "0" { "path" "${steam.replace(/\\/g, '\\\\')}" }\n "1" { "path" "${lib2.replace(/\\/g, '\\\\')}" "apps" { "284160" "1" } }\n}`);
    mkdirSync(join(lib2, 'steamapps', 'common', 'BeamNG.drive'), { recursive: true });
    writeFileSync(join(lib2, 'steamapps', 'appmanifest_284160.acf'), '"AppState"\n{\n "appid" "284160"\n "installdir" "BeamNG.drive"\n "buildid" "16012345"\n}');
    const appData = tmp();
    mkdirSync(join(appData, '.minecraft', 'versions', '1.21.4'), { recursive: true });
    const server = tmp();
    writeFileSync(join(server, 'server.properties'), 'motd=hi\n');
    writeFileSync(join(server, 'paper-1.21.4.jar'), '');
    const found = detectGames({ steamPath: steam, appData, minecraftServers: [server] });
    expect(found.map((f) => `${f.id}:${f.source}`).sort()).toEqual(['beamng:steam', 'minecraft:launcher', 'minecraft:server']);
    expect(found.find((f) => f.id === 'beamng')?.version).toBe('build 16012345');
    expect(found.find((f) => f.source === 'server')?.version).toBe('1.21.4');
  });
  it('محلل VDF يتعامل مع التعليقات والتداخل', () => {
    expect(parseVdf('// c\n"a" { "b" "1" "c" { "d" "x\\"y" } }')).toEqual({ a: { b: '1', c: { d: 'x"y' } } });
  });
});

describe('المثبت: نسخ احتياطي، إزالة، تحديث، إصلاح، تعارضات', () => {
  it('دورة حياة كاملة مع استعادة الملف الأصلي', () => {
    const data = tmp();
    const game = tmp();
    writeFileSync(join(game, 'config.ini'), 'ORIGINAL');
    const ins = new ModInstaller(data);
    ins.install({ id: 'a', version: '1.0.0', gameId: 'x', files: [{ to: 'config.ini', content: 'MODDED' }, { to: 'mods/a.txt', content: 'A' }] }, game);
    expect(readFileSync(join(game, 'config.ini'), 'utf8')).toBe('MODDED');
    expect(() => ins.install({ id: 'b', version: '1', gameId: 'x', files: [{ to: 'mods/a.txt', content: 'B' }] }, game)).toThrow(ModError);
    expect(() => ins.install({ id: 'c', version: '1', gameId: 'x', files: [{ to: '../escape.txt', content: 'x' }] }, game)).toThrow(/غير آمن/);
    // إصلاح ملف محذوف وآخر معدّل
    rmSync(join(game, 'mods/a.txt'));
    writeFileSync(join(game, 'config.ini'), 'BROKEN');
    expect(ins.verify('a').ok).toBe(false);
    expect(ins.repair('a')).toBe(2);
    expect(ins.verify('a').ok).toBe(true);
    // تحديث ثم إزالة: الأصل يعود
    ins.update({ id: 'a', version: '1.1.0', gameId: 'x', files: [{ to: 'config.ini', content: 'MODDED2' }] }, game);
    expect(existsSync(join(game, 'mods/a.txt'))).toBe(false);
    ins.uninstall('a');
    expect(readFileSync(join(game, 'config.ini'), 'utf8')).toBe('ORIGINAL');
    expect(new ModInstaller(data).list()).toHaveLength(0);
  });
});

describe('Minecraft: أوامر آمنة حسب الإصدار', () => {
  it('يمنع حقن الأوامر عبر أسماء المشاهدين', () => {
    expect(safeName('"},{evil:1}]/op @a\\')).toBe('evil1op a');
    const p = commandsFor({ effect: 'zombies', strength: 1, durationMs: 0, by: [{ id: '1', name: `x"}] run op me` }] }, '1.21.4')!;
    // الاسم الخبيث يبقى محصوراً داخل النص ولا يستطيع إغلاق NBT أو إضافة أمر
    expect(p.now[0]).toContain(`CustomName:'"x run op me"'`);
    expect(p.now[0].match(/\{/g)?.length).toBe(1);
  });
  it('صيغة CustomName والسمات تتغير بين الإصدارات', () => {
    const old = commandsFor({ effect: 'boss', strength: 1, durationMs: 0, by: [{ id: '1', name: 'نوره' }] }, '1.20.6')!;
    const neu = commandsFor({ effect: 'boss', strength: 1, durationMs: 0, by: [{ id: '1', name: 'نوره' }] }, '1.21.5')!;
    expect(old.now[0]).toContain(`CustomName:'"نوره"'`);
    expect(neu.now[0]).toContain('CustomName:"نوره"');
    expect(commandsFor({ effect: 'low-gravity', strength: 1, durationMs: 5000, by: [] }, '1.21.1')!.now[0]).toContain('minecraft:generic.gravity');
    expect(commandsFor({ effect: 'low-gravity', strength: 1, durationMs: 5000, by: [] }, '1.21.4')!.revert?.commands[0]).toContain('minecraft:gravity base set 0.08');
  });
  it('تعديل server.properties يحافظ على التعليقات', () => {
    const out = patchProperties('#Minecraft server properties\nmotd=Hello\nenable-rcon=false\n', { 'enable-rcon': 'true', 'rcon.port': '25575' });
    expect(out).toBe('#Minecraft server properties\nmotd=Hello\nenable-rcon=true\nrcon.port=25575\n');
  });
});

/** خادم RCON وهمي يطبق البروتوكول الحقيقي لاختبار العميل والجسر */
function mockRcon(password: string) {
  const received: string[] = [];
  const srv = createServer((sock) => {
    let buf = Buffer.alloc(0);
    let authed = false;
    sock.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= 4 && buf.length >= buf.readInt32LE(0) + 4) {
        const len = buf.readInt32LE(0);
        const id = buf.readInt32LE(4);
        const type = buf.readInt32LE(8);
        const body = buf.subarray(12, 4 + len - 2).toString('utf8');
        buf = buf.subarray(len + 4);
        if (type === 3) {
          authed = body === password;
          sock.write(Rcon.packet(authed ? id : -1, 2, ''));
        } else if (type === 2 && authed) {
          received.push(body);
          sock.write(Rcon.packet(id, 0, `ok: ${body.split(' ')[0]}`));
        }
      }
    });
  });
  return new Promise<{ port: number; received: string[]; close: () => void }>((res) => srv.listen(0, '127.0.0.1', () => res({ port: (srv.address() as { port: number }).port, received, close: () => srv.close() })));
}

describe('RCON وجسر Minecraft (على محاكي بروتوكول)', () => {
  it('يرفض كلمة المرور الخاطئة وينفذ الأوامر بعد المصادقة', async () => {
    const m = await mockRcon('secret');
    const bad = new Rcon('127.0.0.1', m.port, 'nope', 1000);
    await expect(bad.connect()).rejects.toThrow(/authentication/);
    const r = new Rcon('127.0.0.1', m.port, 'secret');
    await r.connect();
    expect(await r.command('list')).toBe('ok: list');
    r.close();
    m.close();
  });

  it('تثبيت الجسر على خادم ← تطبيق التأثيرات ← طوارئ ← إزالة تعيد الأصل', async () => {
    const server = tmp();
    const original = '#server\nlevel-name=myworld\nenable-rcon=false\nmotd=Batoot\n';
    writeFileSync(join(server, 'server.properties'), original);
    const ins = new ModInstaller(tmp());
    const bridge = new MinecraftBridge(ins);
    const cfg = bridge.install(server, { version: '1.21.4' });
    const props = readFileSync(join(server, 'server.properties'), 'utf8');
    expect(props).toContain('enable-rcon=true');
    expect(props).toContain(`rcon.password=${cfg.password}`);
    expect(existsSync(join(server, 'myworld/datapacks/batoot-gaming/pack.mcmeta'))).toBe(true);
    expect(existsSync(join(server, 'myworld/datapacks/batoot-gaming/data/batoot/function/celebrate.mcfunction'))).toBe(true);
    const m = await mockRcon(cfg.password);
    bridge.cfg = { ...cfg, port: m.port };
    await bridge.connect();
    const ok = await bridge.apply({ id: 'x', effect: 'zombies', strength: 2, durationMs: 0, repeatIndex: 0, repeatTotal: 1, by: [{ id: '1', name: 'سلطان' }], sourceEventIds: [], ruleId: 'r', test: true, issuedAt: 0 });
    expect(ok).toBe(true);
    expect(m.received.filter((c) => c.includes('summon minecraft:zombie'))).toHaveLength(4);
    expect(m.received.some((c) => c.includes('Tags:["batoot"]') && c.includes('سلطان'))).toBe(true);
    await bridge.panic();
    expect(m.received).toContain('kill @e[tag=batoot]');
    bridge.uninstall();
    expect(readFileSync(join(server, 'server.properties'), 'utf8')).toBe(original);
    expect(existsSync(join(server, 'myworld/datapacks/batoot-gaming/pack.mcmeta'))).toBe(false);
    expect(ins.isInstalled(BRIDGE_ID)).toBe(false);
    m.close();
  });
});
