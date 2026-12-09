// يتأكد أن كل ملف محلي يستورده main.js داخل حزمة البرنامج (build.files) — وإلا ينهار البرنامج عند التشغيل
const fs = require('fs'), path = require('path'); const S = path.join(__dirname, '..', 'studio');
const files = require(path.join(S, 'package.json')).build.files; let bad = 0;
for (const f of ['main.js', 'preload.js', 'preload-stage.js', 'ffargs.js', 'avsync.js']) { if (!fs.existsSync(path.join(S, f))) continue;
  for (const m of fs.readFileSync(path.join(S, f), 'utf8').matchAll(/require\(["']\.\/([^"']+)["']\)/g)) { const ok = files.includes(m[1]); if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + f + ' → ' + m[1] + ' packaged'); } }
console.log(bad ? bad + ' failed' : 'all packaged'); if (bad) process.exit(1);
// تحميل main.js فعلياً (Electron وهمي) — يكشف أي خطأ وقت التشغيل يمنع البرنامج من الفتح
{ const Module = require('module'), orig = Module._load;
  const px = () => new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : (k === 'whenReady' ? () => new Promise(() => {}) : px()), apply: () => px(), construct: () => px() });
  Module._load = function (r, ...a) { return r === 'electron' ? px() : orig.call(this, r, ...a); };
  try { require(path.join(S, 'main.js')); console.log('PASS main.js loads without startup errors'); } catch (e) { console.log('FAIL main.js startup: ' + e.message); process.exit(1); }
  setTimeout(() => process.exit(0), 300); }
