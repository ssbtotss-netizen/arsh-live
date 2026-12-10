// يرسم أيقونات إضافة Stream Deck (SVG → PNG) — node make-icons.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path');
const OUT = path.join(__dirname, 'com.b6o6.studio.sdPlugin', 'images');
const G = {
  stream: '<circle cx="50" cy="50" r="16" fill="C"/><path d="M24 26a34 34 0 0 0 0 48M76 26a34 34 0 0 1 0 48M33 35a20 20 0 0 0 0 30M67 35a20 20 0 0 1 0 30" stroke="C" stroke-width="7" fill="none" stroke-linecap="round"/>',
  record: '<circle cx="50" cy="50" r="30" fill="none" stroke="C" stroke-width="7"/><circle cx="50" cy="50" r="17" fill="C"/>',
  scene: '<rect x="16" y="24" width="68" height="44" rx="8" fill="none" stroke="C" stroke-width="7"/><path d="M42 36l18 10-18 10z" fill="C"/><path d="M36 80h28" stroke="C" stroke-width="7" stroke-linecap="round"/>',
  mic: '<rect x="38" y="14" width="24" height="44" rx="12" fill="C"/><path d="M26 46a24 24 0 0 0 48 0M50 70v14M38 86h24" stroke="C" stroke-width="7" fill="none" stroke-linecap="round"/>',
  micVol: '<path d="M18 40h14l20-16v52L32 60H18z" fill="C"/><path d="M64 36a18 18 0 0 1 0 28M74 26a32 32 0 0 1 0 48" stroke="C" stroke-width="7" fill="none" stroke-linecap="round"/>',
  src: '<path d="M10 50q40-44 80 0q-40 44-80 0z" fill="none" stroke="C" stroke-width="7"/><circle cx="50" cy="50" r="13" fill="C"/>',
  panic: '<path d="M50 12l32 12v24c0 22-14 36-32 42c-18-6-32-20-32-42V24z" fill="none" stroke="C" stroke-width="7" stroke-linejoin="round"/><path d="M50 32v22" stroke="C" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="66" r="5" fill="C"/>',
  subathon: '<circle cx="50" cy="54" r="30" fill="none" stroke="C" stroke-width="7"/><path d="M50 54V36M40 12h20" stroke="C" stroke-width="7" stroke-linecap="round"/>',
  alert: '<path d="M28 68V46a22 22 0 0 1 44 0v22l8 8H20z" fill="C"/><circle cx="50" cy="84" r="7" fill="C"/>',
  avatar: '<circle cx="50" cy="40" r="20" fill="none" stroke="C" stroke-width="7"/><circle cx="43" cy="38" r="3.5" fill="C"/><circle cx="57" cy="38" r="3.5" fill="C"/><path d="M42 47q8 6 16 0" stroke="C" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M20 88q4-22 30-24q26 2 30 24" fill="none" stroke="C" stroke-width="7"/>',
  chat: '<path d="M16 22h68v42H44l-18 16V64H16z" fill="none" stroke="C" stroke-width="7" stroke-linejoin="round"/><path d="M30 38h40M30 50h26" stroke="C" stroke-width="6" stroke-linecap="round"/>',
};
const ON = { stream: '#ff3b5c', record: '#ff3b5c', panic: '#ff3b5c', mic: '#ff3b5c' };
const key = (g, on, name) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 144"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${on ? (ON[name] ? '#3a0d18' : '#0b3a2a') : '#141a2b'}"/><stop offset="1" stop-color="${on ? (ON[name] ? '#7a1328' : '#0f6b48') : '#0a0e18'}"/></linearGradient></defs><rect width="144" height="144" fill="url(#b)"/><g transform="translate(34 14) scale(.76)">${g.replace(/C/g, on ? '#ffffff' : '#ffd166')}</g></svg>`;
const list = (g) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${g.replace(/C/g, '#ffffff')}</svg>`;
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage();
  const render = async (svg, size, file, transparent) => { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`); await p.screenshot({ path: path.join(OUT, file), omitBackground: !!transparent }); };
  for (const [n, g] of Object.entries(G)) { for (const [sfx, s] of [['', 72], ['@2x', 144]]) { await render(key(g, false, n), s, `${n}_off${sfx}.png`); await render(key(g, true, n), s, `${n}_on${sfx}.png`); }
    await render(list(G[n]), 20, `${n}_list.png`, 1); await render(list(G[n]), 40, `${n}_list@2x.png`, 1); }
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 144"><rect width="144" height="144" rx="28" fill="#0d1220"/><text x="72" y="88" text-anchor="middle" font-family="DejaVu Sans" font-weight="800" font-size="44" fill="#ffd166">B6O6</text><rect x="30" y="104" width="84" height="6" rx="3" fill="#ff3b5c"/></svg>`;
  for (const [f, s] of [['plugin.png', 72], ['plugin@2x.png', 144], ['category.png', 28], ['category@2x.png', 56], ['marketplace.png', 288]]) await render(logo, s, f, 1);
  await b.close(); console.log('icons done'); })();
