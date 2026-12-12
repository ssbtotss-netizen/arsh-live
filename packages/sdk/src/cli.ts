#!/usr/bin/env node
/**
 * أداة المطورين:
 *   batoot-sdk validate <path/to/batoot-gaming.json>
 *   batoot-sdk simulate <plugin-folder> [--events 200]
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { EventHub, FakeClock, Simulator } from '@batoot/event-engine';
import type { EffectCommand } from '@batoot/shared';
import { scanSource, validateManifest, type Manifest } from './manifest';
import type { PluginApi, PluginDefinition } from './index';

const [cmd, target, ...rest] = process.argv.slice(2);
const red = (s: string) => `\x1b[31m${s}\x1b[0m`;
const green = (s: string) => `\x1b[32m${s}\x1b[0m`;
const yellow = (s: string) => `\x1b[33m${s}\x1b[0m`;

function loadManifest(p: string): { m?: Manifest; file: string } {
  const file = p.endsWith('.json') ? resolve(p) : resolve(p, 'batoot-gaming.json');
  if (!existsSync(file)) {
    console.error(red(`لم يُعثر على ${file}`));
    process.exit(2);
  }
  const res = validateManifest(JSON.parse(readFileSync(file, 'utf8')));
  for (const i of res.issues) console.log(`${i.severity === 'error' ? red('✗') : yellow('!')} ${i.path}: ${i.message}`);
  if (!res.ok) {
    console.log(red('\nملف التعريف غير صالح'));
    process.exit(1);
  }
  const entry = join(dirname(file), res.manifest!.entry);
  if (existsSync(entry)) {
    const scan = scanSource(readFileSync(entry, 'utf8'), res.manifest!);
    for (const i of scan) console.log(`${i.severity === 'error' ? red('✗') : yellow('!')} ${i.path}: ${i.message}`);
    if (scan.some((i) => i.severity === 'error')) {
      console.log(red('\nفشل الفحص الأمني'));
      process.exit(1);
    }
  } else console.log(yellow(`! الملف ${res.manifest!.entry} غير موجود بعد (ابنِ الإضافة أولاً)`));
  console.log(green(`✓ ${res.manifest!.id}@${res.manifest!.version} صالح`));
  return { m: res.manifest, file };
}

async function simulate(folder: string) {
  const { m, file } = loadManifest(folder);
  const entry = join(dirname(file), m!.entry);
  const mod = (await import(pathToFileURL(entry).href)) as { default: PluginDefinition };
  const plugin = mod.default;
  const clock = new FakeClock();
  const hub = new EventHub({ clock });
  const n = Number(rest[rest.indexOf('--events') + 1]) || 200;
  hub.setRules(
    m!.effects.map((e, i) => ({ id: `r${i}`, trigger: i % 2 ? { kind: 'likes', every: 100 } : { kind: 'gift', minValue: 1 }, effect: { id: e.id, durationMs: e.defaultDurationMs } })),
  );
  hub.setEffectConsumers(1);
  const fired: Record<string, number> = {};
  const logs: string[] = [];
  const api: PluginApi = {
    trigger: (id) => (fired[id] = (fired[id] ?? 0) + 1),
    log: (s) => logs.push(s),
    overlay: { flash: () => undefined, text: () => undefined },
    audio: { play: () => undefined },
    storage: (() => {
      const mem = new Map<string, unknown>();
      return { get: <T>(k: string) => mem.get(k) as T, set: (k: string, v: unknown) => void mem.set(k, v) };
    })(),
  };
  hub.on('event', (e) => plugin.onEvent?.(e, api));
  hub.on('effect', (c: EffectCommand) => {
    const fn = plugin.effects[c.effect];
    if (!fn) {
      console.log(red(`✗ التأثير ${c.effect} معلن في الملف لكنه غير منفّذ في الكود`));
      return;
    }
    fired[c.effect] = (fired[c.effect] ?? 0) + 1;
    void fn(c, api);
  });
  await plugin.onStart?.(api);
  const sim = new Simulator(hub, clock);
  for (let i = 0; i < n; i += 20) {
    sim.batch(20, 100, 0.05);
    for (let k = 0; k < 10; k++) {
      clock.advance(50);
      hub.tick();
    }
  }
  await plugin.onStop?.(api);
  const met = hub.metrics();
  console.log(green(`\nأحداث: ${met.processed} • مكررة: ${met.duplicates} • تأثيرات منفذة: ${met.executed} • p95: ${met.latencyP95}ms`));
  console.table(fired);
  if (logs.length) console.log(logs.slice(0, 10).join('\n'));
}

if (cmd === 'validate' && target) loadManifest(target);
else if (cmd === 'simulate' && target) simulate(target).catch((e) => (console.error(red(String(e))), process.exit(1)));
else {
  console.log('Usage:\n  batoot-sdk validate <batoot-gaming.json|folder>\n  batoot-sdk simulate <plugin-folder> [--events 200]');
  process.exit(cmd ? 2 : 0);
}
