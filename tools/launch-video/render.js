// يرسم الفيديو 1080×1920@60 — ملف لكل قسم ثم دمج: node render.js [sectionIds...] [--still t1,t2]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs'), { spawn } = require('child_process');
const PLAN = JSON.parse(fs.readFileSync('/tmp/film/plan.json', 'utf8')); const FPS = 60;
(async () => { const args = process.argv.slice(2), still = args.indexOf('--still');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-web-security'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.goto('file:///tmp/film/film.html'); await p.evaluate((pl) => init(pl), PLAN); const cdp = await p.context().newCDPSession(p);
  const shot = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93 })).data, 'base64');
  if (still >= 0) { for (const t of args[still + 1].split(',').map(Number)) { await p.evaluate((t) => render(t), t); fs.writeFileSync(`/tmp/film/still_${t}.jpg`, await shot()); console.log('still', t); } await b.close(); return; }
  const ids = args.length ? args : PLAN.sections.map((s) => s.id); fs.mkdirSync('/tmp/film/parts', { recursive: true });
  for (const id of ids) { const S = PLAN.sections.find((s) => s.id === id); const n = Math.round((S.end - S.start) * FPS), tmp = `/tmp/film/parts/${id}.tmp.mp4`;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', '120', tmp]);
    const t0 = Date.now(); for (let i = 0; i < n; i++) { const t = S.start + i / FPS; await p.evaluate((t) => render(t), t); const buf = await shot(); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); const code = await new Promise((r) => ff.on('close', r)); if (code === 0) fs.renameSync(tmp, `/tmp/film/parts/${id}.mp4`); console.log(id, n, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's', code); }
  await b.close(); })();
