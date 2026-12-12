import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseVdf, type Vdf } from './vdf';

export type SupportLevel = 'available' | 'beta' | 'planned';

export interface GameDef {
  id: string;
  name: { ar: string; en: string };
  steamAppId?: number;
  support: SupportLevel;
  /** تحذير الأطوار الممنوعة */
  restrictions?: { ar: string; en: string };
}

/** الألعاب المستهدفة — المعرّفات الرسمية في Steam */
export const GAMES: GameDef[] = [
  { id: 'minecraft', name: { ar: 'Minecraft Java', en: 'Minecraft Java' }, support: 'beta', restrictions: { ar: 'على خادمك أو خادم خاص يسمح بذلك فقط', en: 'Only on your own server or one that allows it' } },
  { id: 'gta5', name: { ar: 'GTA V (وضع القصة)', en: 'GTA V (Story Mode)' }, steamAppId: 271590, support: 'planned', restrictions: { ar: 'ممنوع تماماً في GTA Online', en: 'Strictly never in GTA Online' } },
  { id: 'beamng', name: { ar: 'BeamNG.drive', en: 'BeamNG.drive' }, steamAppId: 284160, support: 'planned' },
  { id: 'ets2', name: { ar: 'Euro Truck Simulator 2', en: 'Euro Truck Simulator 2' }, steamAppId: 227300, support: 'planned' },
  { id: 'ats', name: { ar: 'American Truck Simulator', en: 'American Truck Simulator' }, steamAppId: 270880, support: 'planned' },
  { id: 'assetto', name: { ar: 'Assetto Corsa', en: 'Assetto Corsa' }, steamAppId: 244210, support: 'planned' },
  { id: 'fs22', name: { ar: 'Farming Simulator 22', en: 'Farming Simulator 22' }, steamAppId: 1248130, support: 'planned' },
  { id: 'fs25', name: { ar: 'Farming Simulator 25', en: 'Farming Simulator 25' }, steamAppId: 2300320, support: 'planned' },
];

export interface DetectedGame {
  id: string;
  name: string;
  installDir: string;
  version?: string;
  source: 'steam' | 'launcher' | 'server';
  support: SupportLevel;
}

export interface DetectEnv {
  /** مسار Steam (من سجل Windows: HKCU\Software\Valve\Steam\SteamPath) */
  steamPath?: string;
  appData?: string;
  /** مجلدات خوادم Minecraft التي أضافها المستخدم */
  minecraftServers?: string[];
}

function steamLibraries(steamPath: string): string[] {
  const libs = new Set<string>([steamPath]);
  const vdfPath = join(steamPath, 'steamapps', 'libraryfolders.vdf');
  if (existsSync(vdfPath)) {
    const root = parseVdf(readFileSync(vdfPath, 'utf8'));
    const folders = (root.libraryfolders ?? root.LibraryFolders) as Vdf | undefined;
    for (const v of Object.values(folders ?? {})) {
      if (typeof v === 'string') libs.add(v);
      else if (typeof v.path === 'string') libs.add(v.path);
    }
  }
  return [...libs];
}

/** قراءة إصدار خادم Minecraft من version.json داخل الـ jar غير متاحة بدون فك الضغط؛ نعتمد ملف التعريف إن وُجد */
export function minecraftServerVersion(dir: string): string | undefined {
  for (const f of ['batoot-mc-version.txt']) {
    const p = join(dir, f);
    if (existsSync(p)) return readFileSync(p, 'utf8').trim();
  }
  try {
    const jars = readdirSync(dir).filter((f) => /\.jar$/i.test(f));
    for (const j of jars) {
      const m = j.match(/(\d+\.\d+(?:\.\d+)?)/);
      if (m) return m[1];
    }
  } catch {
    /* لا شيء */
  }
  return undefined;
}

export function detectGames(env: DetectEnv): DetectedGame[] {
  const out: DetectedGame[] = [];
  if (env.steamPath && existsSync(env.steamPath)) {
    for (const lib of steamLibraries(env.steamPath)) {
      for (const g of GAMES) {
        if (!g.steamAppId) continue;
        const acf = join(lib, 'steamapps', `appmanifest_${g.steamAppId}.acf`);
        if (!existsSync(acf)) continue;
        const st = (parseVdf(readFileSync(acf, 'utf8')).AppState ?? {}) as Vdf;
        const installDir = join(lib, 'steamapps', 'common', String(st.installdir ?? ''));
        if (!existsSync(installDir)) continue;
        out.push({ id: g.id, name: g.name.en, installDir, version: typeof st.buildid === 'string' ? `build ${st.buildid}` : undefined, source: 'steam', support: g.support });
      }
    }
  }
  if (env.appData) {
    const mc = join(env.appData, '.minecraft');
    if (existsSync(mc)) {
      let version: string | undefined;
      try {
        const vs = readdirSync(join(mc, 'versions')).filter((v) => /^\d+\.\d+/.test(v));
        version = vs.sort((a, b) => statSync(join(mc, 'versions', b)).mtimeMs - statSync(join(mc, 'versions', a)).mtimeMs)[0];
      } catch {
        /* لا إصدارات */
      }
      out.push({ id: 'minecraft', name: 'Minecraft Java (Launcher)', installDir: mc, version, source: 'launcher', support: 'beta' });
    }
  }
  for (const dir of env.minecraftServers ?? []) {
    if (existsSync(join(dir, 'server.properties')) || readdirSafe(dir).some((f) => /server.*\.jar$/i.test(f)))
      out.push({ id: 'minecraft', name: 'Minecraft Java Server', installDir: dir, version: minecraftServerVersion(dir), source: 'server', support: 'beta' });
  }
  return out;
}

function readdirSafe(d: string) {
  try {
    return readdirSync(d);
  } catch {
    return [];
  }
}
