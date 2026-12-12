// يبني ملفات البرنامج: main/preload/hub-worker كملفات CommonJS ويضمّن نسخة الموقع الثابتة
import { build } from 'esbuild';
import { cpSync, existsSync, rmSync } from 'node:fs';
const common = { bundle: true, platform: 'node', target: 'node22', format: 'cjs', sourcemap: true, logLevel: 'warning', external: ['electron', 'electron-updater', 'bufferutil', 'utf-8-validate'] };
await build({ ...common, entryPoints: ['src/main.ts'], outfile: 'dist/main.cjs' });
await build({ ...common, entryPoints: ['src/preload.ts'], outfile: 'dist/preload.cjs' });
await build({ ...common, entryPoints: ['src/hub-worker.ts'], outfile: 'dist/hub-worker.cjs' });
const web = '../web/out';
if (!existsSync(web)) throw new Error('ابنِ الموقع أولاً: pnpm --filter @batoot/web build');
rmSync('web-dist', { recursive: true, force: true });
cpSync(web, 'web-dist', { recursive: true });
console.log('desktop built: dist/{main,preload,hub-worker}.cjs + web-dist');
