// يبني صفحات المنصة كملفات HTML مستقلة (الخط مضمّن):
//   game.html (اللعب /play + رابط البث /s/…) · site.html (الموقع ولوحة التحكم) · overlay.html · viewer.html
//   index.html = نفس اللعبة بوضعها المحلي/التجريبي (#play · #screen · #control) لنسخة المعاينة المستقلة
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync, cpSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, 'dist');
mkdirSync(dist, { recursive: true });
const require = createRequire(join(here, 'package.json'));

const fontDir = join(dirname(require.resolve('@fontsource-variable/alexandria/package.json')), 'files');
const face = (file, range) =>
  `@font-face{font-family:"Alexandria Variable";font-style:normal;font-display:swap;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(join(fontDir, file)).toString('base64')}) format("woff2");unicode-range:${range}}`;
const fonts =
  face('alexandria-arabic-wght-normal.woff2', 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC') +
  face('alexandria-latin-wght-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD');

async function bundle(entry) {
  const out = await build({
    entryPoints: [join(here, entry)],
    bundle: true,
    format: 'iife',
    target: 'es2021',
    minify: true,
    write: false,
    legalComments: 'none',
    logLevel: 'warning',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  return out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
}
const page = (title, js, { search = '', transparent = false } = {}) => `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${search ? `<meta name="claude:search" content="${search}">` : ''}
<style>${fonts}${transparent ? 'html,body{background:transparent!important}' : ''}</style>
</head>
<body>
<div id="app"></div>
<script>${js}</script>
</body>
</html>`;

const SEARCH =
  'Super Hoover (المكنسة الخارقة), the first 3D game of the Batoot Gaming interactive-streaming platform. A white robot vacuum cleans a fully dirty supermarket, mall, palace, airport and exhibition hall seen from behind, while simulated or live viewer gifts send independent helper vacuums, spread new dirt layers or trigger a super clean and a win countdown. Includes a creator control panel with a gift library, store branding, levels, graphics and sound settings, in Arabic right-to-left with a dark turquoise and gold look.';
const [game, site, overlay, viewer] = await Promise.all([bundle('src/app.ts'), bundle('src/site/main.ts'), bundle('src/overlay.ts'), bundle('src/viewer.ts')]);
const files = {
  'index.html': page('المكنسة الخارقة — BATOOT GAMING', game, { search: SEARCH }),
  'game.html': page('المكنسة الخارقة — BATOOT GAMING', game),
  'site.html': page('BATOOT GAMING — ألعاب البث التفاعلية', site),
  'overlay.html': page('قوائم الدعم — BATOOT GAMING', overlay, { transparent: true }),
  'viewer.html': page('المكنسة الخارقة — صفحة المشاهدين', viewer),
};
for (const [f, html] of Object.entries(files)) writeFileSync(join(dist, f), html);
// صور وفيديو الأدلة (لقطات من واجهة المنصة)
if (existsSync(join(here, 'media'))) cpSync(join(here, 'media'), join(dist, 'media'), { recursive: true });
console.log('hoover built:', Object.entries(files).map(([f, h]) => `${f} ${(h.length / 1024).toFixed(0)}KB`).join(' · '));
