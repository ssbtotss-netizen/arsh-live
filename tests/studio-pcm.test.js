// V33.2: قطع الصوت من المسرح — الصيغتين + رفض البيانات الغلط بدون ما تطيح العملية الرئيسية
const fs = require('fs'); const src = fs.readFileSync(__dirname + '/../studio/main.js', 'utf8');
const code = src.slice(src.indexOf('const PCM_MAX'), src.indexOf('const ipcLog')); const pcmOf = new Function(code + '; return pcmOf;')();
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const ab = new Int16Array(1920).buffer;
let r = pcmOf(ab); ok(r && r.b.length === 3840 && r.ef === undefined, 'old format (ArrayBuffer) from older stage files');
r = pcmOf({ b: ab, f: 123456 }); ok(r && r.b.length === 3840 && r.ef === 123456, 'new format {b, f} with sound-card position');
r = pcmOf(new Uint8Array(ab)); ok(r && r.b.length === 3840, 'TypedArray accepted');
r = pcmOf(Buffer.from(ab)); ok(r && r.b.length === 3840, 'Buffer accepted');
for (const [v, n] of [[{ foo: 1 }, 'plain object (the crash)'], [{ b: { x: 1 } }, 'object with bad b'], ['abc', 'string'], [null, 'null'], [undefined, 'undefined'], [123, 'number'], [new ArrayBuffer(0), 'empty'], [new ArrayBuffer(3), 'not a whole stereo sample'], [new ArrayBuffer(48000 * 8), 'oversized (2 s)'], [{ b: ab, f: 'x' }, 'bad position']])
  { let threw = false, res; try { res = pcmOf(v); } catch (e) { threw = true; } ok(!threw && (n === 'bad position' ? res && res.ef === undefined : res === null), `rejected safely: ${n}`); }
ok(/ipcMain\.on\("stage:msg", \(e, cv, role, t, d\) => \{ try \{ stageMsg/.test(src), 'stage IPC handler isolated (errors logged, never an error dialog)');
ok(!/Buffer\.from\(d\)/.test(src), 'no raw Buffer.from(d) on IPC data left');
console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0);
