const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file:///tmp/film/cover.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600); await p.screenshot({ path: '/tmp/film/cover.png' }); await b.close(); })();
