import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { EffectCommand } from '@batoot/shared';
import { ModInstaller, type ModFile } from '../installer';
import { commandsFor, emergencyStop } from './commands';
import { Rcon } from './rcon';

export const BRIDGE_ID = 'gg.batoot.minecraft-bridge';
export const BRIDGE_VERSION = '0.1.0';

/** تعديل server.properties مع الحفاظ على التعليقات وترتيب الأسطر */
export function patchProperties(text: string, set: Record<string, string>): string {
  const lines = text.split(/\r?\n/);
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  const done = new Set<string>();
  const out = lines.map((l) => {
    const m = l.match(/^\s*([^#!=:\s][^=:]*?)\s*[=:]/);
    if (m && m[1] in set) {
      done.add(m[1]);
      return `${m[1]}=${set[m[1]]}`;
    }
    return l;
  });
  for (const [k, v] of Object.entries(set)) if (!done.has(k)) out.push(`${k}=${v}`);
  return out.join('\n').replace(/\n*$/, '\n');
}

export function readProperties(text: string): Record<string, string> {
  const o: Record<string, string> = {};
  for (const l of text.split(/\r?\n/)) {
    const m = l.match(/^\s*([^#!=:\s][^=:]*?)\s*[=:]\s*(.*)$/);
    if (m) o[m[1]] = m[2];
  }
  return o;
}

/** داتاباك رسمي (آلية التعديل التي توفرها Mojang) — دوال ثابتة مثل الاحتفال والتنظيف */
export function datapackFiles(): ModFile[] {
  const mcmeta = JSON.stringify(
    {
      pack: {
        description: 'Batoot Gaming bridge — بطوط قيمنق',
        pack_format: 48,
        supported_formats: { min_inclusive: 41, max_inclusive: 120 },
        min_format: 41,
        max_format: 120,
      },
    },
    null,
    2,
  );
  const fns: Record<string, string> = {
    'load.mcfunction': 'tellraw @a {"text":"[Batoot Gaming] bridge ready","color":"green"}\n',
    'celebrate.mcfunction':
      'execute at @a run particle minecraft:totem_of_undying ~ ~1 ~ 1 1 1 0.4 200\nexecute at @a run playsound minecraft:ui.toast.challenge_complete master @a ~ ~ ~ 1 1\n',
    'cleanup.mcfunction': 'kill @e[tag=batoot]\neffect clear @a\nweather clear\n',
  };
  const files: ModFile[] = [{ to: 'pack.mcmeta', content: mcmeta }];
  // المجلد صار بصيغة المفرد function منذ 1.21 — نضع النسختين للتوافق
  for (const dir of ['function', 'functions']) for (const [f, c] of Object.entries(fns)) files.push({ to: `data/batoot/${dir}/${f}`, content: c });
  const tag = JSON.stringify({ values: ['batoot:load'] });
  files.push({ to: 'data/minecraft/tags/function/load.json', content: tag }, { to: 'data/minecraft/tags/functions/load.json', content: tag });
  return files;
}

export interface BridgeConfig {
  serverDir: string;
  host?: string;
  port: number;
  password: string;
  version?: string;
}

/**
 * جسر Minecraft: يثبّت الداتاباك ويفعّل RCON في خادم المستخدم (مع نسخة احتياطية)،
 * ثم يحوّل التأثيرات إلى أوامر عبر RCON. يعمل على خادمك أو خادم يسمح بذلك فقط.
 */
export class MinecraftBridge {
  private rcon?: Rcon;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    private installer: ModInstaller,
    public cfg?: BridgeConfig,
  ) {}

  install(serverDir: string, opts: { port?: number; version?: string } = {}): BridgeConfig {
    const propsPath = join(serverDir, 'server.properties');
    const original = existsSync(propsPath) ? readFileSync(propsPath, 'utf8') : '';
    const props = readProperties(original);
    const level = props['level-name'] || 'world';
    const port = opts.port ?? 25575;
    const password = randomBytes(18).toString('base64url');
    const files: ModFile[] = [
      { to: 'server.properties', content: patchProperties(original, { 'enable-rcon': 'true', 'rcon.port': String(port), 'rcon.password': password, 'broadcast-rcon-to-ops': 'false' }) },
      ...datapackFiles().map((f) => ({ ...f, to: `${level}/datapacks/batoot-gaming/${f.to}` })),
    ];
    this.installer.update({ id: BRIDGE_ID, version: BRIDGE_VERSION, gameId: 'minecraft', files }, serverDir);
    this.cfg = { serverDir, host: '127.0.0.1', port, password, version: opts.version };
    return this.cfg;
  }

  uninstall() {
    this.disconnect();
    this.installer.uninstall(BRIDGE_ID);
    this.cfg = undefined;
  }

  async connect() {
    if (!this.cfg) throw new Error('الجسر غير مثبت');
    this.disconnect();
    this.rcon = new Rcon(this.cfg.host ?? '127.0.0.1', this.cfg.port, this.cfg.password);
    await this.rcon.connect();
  }

  get connected() {
    return !!this.rcon?.connected;
  }

  disconnect() {
    this.rcon?.close();
    this.rcon = undefined;
  }

  /** تطبيق تأثير — يرجع false إذا لم يكن مدعوماً أو تعذر التنفيذ */
  async apply(cmd: EffectCommand): Promise<boolean> {
    const plan = commandsFor(cmd, this.cfg?.version);
    if (!plan || !this.rcon?.connected) return false;
    for (const c of plan.now) await this.rcon.command(c);
    if (plan.revert) {
      const t = setTimeout(() => {
        this.timers.delete(t);
        for (const c of plan.revert!.commands) this.rcon?.command(c).catch(() => undefined);
      }, plan.revert.afterMs);
      this.timers.add(t);
    }
    return true;
  }

  async panic() {
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    if (this.rcon?.connected) for (const c of emergencyStop(this.cfg?.version)) await this.rcon.command(c).catch(() => undefined);
  }
}
