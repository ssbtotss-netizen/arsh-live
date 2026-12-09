// يتأكد أن كل ملف محلي يستورده main.js داخل حزمة البرنامج (build.files) — وإلا ينهار البرنامج عند التشغيل
const fs = require('fs'), path = require('path'); const S = path.join(__dirname, '..', 'studio');
const files = require(path.join(S, 'package.json')).build.files; let bad = 0;
for (const f of ['main.js', 'preload.js', 'preload-stage.js', 'ffargs.js', 'avsync.js']) { if (!fs.existsSync(path.join(S, f))) continue;
  for (const m of fs.readFileSync(path.join(S, f), 'utf8').matchAll(/require\(["']\.\/([^"']+)["']\)/g)) { const ok = files.includes(m[1]); if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + f + ' → ' + m[1] + ' packaged'); } }
console.log(bad ? bad + ' failed' : 'all packaged'); process.exit(bad ? 1 : 0);
