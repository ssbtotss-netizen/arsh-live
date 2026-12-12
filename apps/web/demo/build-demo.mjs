// يبني صفحة تجربة مستقلة في ملف HTML واحد (بدون خادم): apps/web/demo/dist/batoot-demo.html
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, 'dist');
mkdirSync(dist, { recursive: true });
const require = createRequire(import.meta.url);

// 1) أيقونات الهدايا الأصلية → SVG نصي
await build({
  entryPoints: [join(here, 'icons.tsx')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  outfile: join(dist, 'icons.cjs'),
  external: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/server'],
  logLevel: 'error',
});
const { icons } = require(join(dist, 'icons.cjs'));

// 2) المحرك + الألعاب + الواجهة في سكربت واحد
const out = await build({
  entryPoints: [join(here, 'demo.ts')],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  write: false,
  legalComments: 'none',
  define: { __ICONS__: JSON.stringify(icons) },
  logLevel: 'error',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// 3) خط Alexandria مضمّن (عربي + لاتيني) بنفس اسم العائلة الذي تستخدمه الألعاب
const fontDir = join(dirname(require.resolve('@fontsource-variable/alexandria/package.json')), 'files');
const face = (file, range) =>
  `@font-face{font-family:"Alexandria Variable";font-style:normal;font-display:swap;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(join(fontDir, file)).toString('base64')}) format("woff2");unicode-range:${range}}`;
const fonts =
  face('alexandria-arabic-wght-normal.woff2', 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC') +
  face('alexandria-latin-wght-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD');

const mark = readFileSync(join(here, '..', 'public', 'brand', 'mark.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');
const html = readFileSync(join(here, 'shell.html'), 'utf8')
  .replace('/*FONTS*/', () => fonts)
  .replace('<!--MARK-->', () => mark)
  .replace('<!--SCRIPT-->', () => `<script>${js}</script>`);
writeFileSync(join(dist, 'batoot-demo.html'), html);
console.log(`demo built: demo/dist/batoot-demo.html (${(html.length / 1024).toFixed(0)} KB)`);
