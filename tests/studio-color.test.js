// B6O6 STUDIO V32 — True Color: دقة الألوان بعد الترميز (ΔE) — المحرك الجديد مقابل القديم، وفك الترميز مثل مشغّل حقيقي
// + إعدادات المرمّزات (NVENC/AMF/QSV/x264) وصيغ HEVC/AV1 والتسجيل الآمن
const { spawnSync } = require('child_process'), fs = require('fs'), F = require('../studio/ffargs.js'), C = require('../studio/color.js');
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const W = 1920, H = 1080, frame = Buffer.alloc(W * H * 4, 0x3a); for (let i = 0; i < W * H; i++) frame[i * 4 + 3] = 255;
C.COLORS.forEach((c, i) => { const r = C.cell(i); for (let y = r.y * 2; y < (r.y + r.h) * 2; y++) for (let x = r.x * 2; x < (r.x + r.w) * 2; x++) { const o = (y * W + x) * 4; frame[o] = c[2]; frame[o + 1] = c[1]; frame[o + 2] = c[0]; } });
const T = '/tmp/b6color'; fs.mkdirSync(T, { recursive: true }); const raw = T + '/in.bgra'; fs.writeFileSync(raw, Buffer.concat(Array(30).fill(frame)));
fs.writeFileSync(T + '/sil.raw', Buffer.alloc(48000 * 4));
function encode(name, g) { const f = `${T}/${name}.mkv`; try { fs.unlinkSync(f); } catch {} const a = F.buildArgs({ enc: 'x264', bitrate: 8000, fps: 30, targets: [{ file: f, fileFmt: 'matroska' }], ...g }, { inW: W, inH: H, audioIn: T + '/sil.raw', cores: 2 }).map((x) => x === 'pipe:0' ? raw : x);
  const r = spawnSync('ffmpeg', a.filter((x, i, A) => !(x === '-progress' && A[i + 1] === 'pipe:1') && !(x === 'pipe:1' && A[i - 1] === '-progress'))); if (r.status) throw new Error(String(r.stderr)); return f; }
function decodeLikePlayer(f) { const info = String(spawnSync('ffmpeg', ['-hide_banner', '-i', f]).stderr), m = /Video: [^\n]*?(?:yuv|nv)\w*\(([^)]*)\)/.exec(info), tags = m ? m[1] : '', mat = /bt470bg|smpte170m/.test(tags) ? 'bt601' : 'bt709';
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-ss', '0.5', '-i', f, '-frames:v', '1', '-vf', `scale=in_color_matrix=${mat}:in_range=tv:out_range=pc,format=rgb24`, '-f', 'rawvideo', '-'], { maxBuffer: 1e8 });
  return { ...C.measure(r.stdout, W, H, 3, false), tags, mat }; }
const neu = decodeLikePlayer(encode('new', {})), old = decodeLikePlayer(encode('legacy', { color: 'legacy601' }));
console.log('  old engine (before V32):', old.tags, '→ player decodes as', old.mat, '· ΔE mean', old.mean, 'max', old.max);
console.log('  new engine (V32)       :', neu.tags, '→ player decodes as', neu.mat, '· ΔE mean', neu.mean, 'max', neu.max);
for (const p of old.patches) { const n = neu.patches.find((x) => x.name === p.name); console.log(`    ${p.name.padEnd(14)} ref ${p.ref} | old ${p.got} ΔE ${p.dE} | new ${n.got} ΔE ${n.dE}`); }
ok(/bt709/.test(neu.tags) && /tv/.test(neu.tags), `new engine tags the stream Rec.709 limited range (YouTube's SDR requirement): "${neu.tags}"`);
ok(neu.mean < 1.5 && neu.max < 3, `new engine: colors reach the viewer accurately — ΔE mean ${neu.mean}, max ${neu.max} (≤1 invisible, <3 hard to notice)`);
ok(old.mean > neu.mean * 2, `old engine was measurably wrong (untagged BT.601 read as 709 by players): ΔE mean ${old.mean} → ${neu.mean}`);
const blk = neu.patches.find((p) => p.name === 'أسود تقريباً'), wh = neu.patches.find((p) => p.name === 'أبيض تقريباً'), sh = neu.patches.find((p) => p.name === 'ظل غامق');
ok(blk.got.every((v) => v < 12) && sh.got.every((v) => Math.abs(v - 20) < 6) && wh.got.every((v) => v > 240), `black stays black (${blk.got}), shadows kept (${sh.got}), whites not clipped (${wh.got}) — no grey blacks / washed out`);
// NVENC بإدخال BGRA: كرت الشاشة يحوّل BT.601 (من كود FFmpeg) — نحاكيه ونتأكد إن الوسم يخلي المشغّل يرجع نفس الألوان
const emu = `${T}/nvemu.mkv`; spawnSync('ffmpeg', ['-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${W}x${H}`, '-r', '30', '-i', raw, '-vf', 'scale=out_color_matrix=bt601:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-colorspace', 'bt470bg', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', emu]);
const nv = decodeLikePlayer(emu); ok(nv.mean < 1.5, `NVENC fast path (GPU converts BT.601, we tag it bt470bg): player gets correct colors too — ΔE mean ${nv.mean}`);
// اختيار مسار الألوان مع NVENC
const A = (fps, color, res) => F.buildArgs({ enc: 'nvenc', bitrate: 6000, fps, color, res, targets: [{ url: 'rtmp://x/a', key: 'k' }] }, { inW: 1080, inH: 1920 }).join(' ');
ok(/out_color_matrix=bt709/.test(A(30)) && /-colorspace bt709/.test(A(30)), 'NVENC auto @30fps: exact Rec.709 conversion');
ok(!/-vf/.test(A(60)) && /-colorspace bt470bg/.test(A(60)), 'NVENC auto @60fps: GPU conversion (no CPU cost) correctly tagged BT.601');
ok(/out_color_matrix=bt709/.test(A(60, 'exact')), 'NVENC «ألوان دقيقة» forces Rec.709 at 60fps too');
ok(/flags=lanczos/.test(F.buildArgs({ enc: 'x264', bitrate: 6000, fps: 30, res: { w: 720, h: 1280 }, scaler: 'lanczos', targets: [{ url: 'rtmp://x/a', key: 'k' }] }, { inW: 1080, inH: 1920 }).join(' ')), 'downscale filter selectable (Lanczos)');
// المرمّزات
const V = (e, o) => F.videoArgs(e, { bitrate: 6000, fps: 60, ...o }).join(' ');
ok(/-tune hq/.test(V('nvenc', {})) && /-spatial-aq 1/.test(V('nvenc', {})) && !/-tune ll/.test(V('nvenc', {})), 'NVENC quality tuning: tune=hq + Spatial AQ (was tune=ll low-latency = lower quality)');
ok(/-tune ll/.test(V('nvenc', { hq: false })) && !/spatial-aq/.test(V('nvenc', { hq: false })), 'NVENC falls back to the safe settings when the card fails the HQ probe');
ok(/-usage transcoding/.test(V('amf', {})) && /-vbaq 1/.test(V('amf', {})), 'AMD AMF: transcoding usage + VBAQ (was lowlatency)');
ok(/-c:v hevc_nvenc/.test(V('nvenc', { codec: 'hevc' })) && /-c:v av1_nvenc/.test(V('nvenc', { codec: 'av1' })) && /-c:v libx264/.test(V('x264', { codec: 'hevc' })), 'HEVC/AV1 on hardware encoders only; x264 stays H.264');
ok(/-g 120 -keyint_min 120/.test(V('nvenc', {})) && /-g 240/.test(V('nvenc', { keyint: 4 })), 'keyframe every 2 s by default (platform requirement), adjustable');
ok(/-rc constqp -qp 18/.test(V('nvenc', { rc: 'cqp', cq: 18 })) && /-crf 18/.test(V('x264', { rc: 'cqp', cq: 18 })), 'constant-quality mode for recordings (CQP/CRF)');
ok(F.x264Auto(16) === 'fast' && F.x264Auto(8) === 'veryfast', 'x264 preset follows the CPU (more cores = slower preset = better quality)');
const mp4 = F.buildArgs({ enc: 'x264', bitrate: 9000, fps: 30, targets: [{ file: 'a.mp4', fileFmt: 'mp4' }] }, { inW: 1920, inH: 1080 }).join(' ');
ok(/frag_keyframe\+empty_moov/.test(mp4), 'MP4 recordings are fragmented: the file stays playable if the PC/app crashes');
// تشغيل حقيقي: ملف MP4 مقطوع فجأة يبقى يشتغل
{ const f = `${T}/crash.mp4`; try { fs.unlinkSync(f); } catch {} const a = F.buildArgs({ enc: 'x264', bitrate: 6000, fps: 30, targets: [{ file: f, fileFmt: 'mp4' }] }, { inW: W, inH: H, audioIn: T + '/sil.raw', cores: 2 }).map((x) => x === 'pipe:0' ? raw : x).filter((x, i, A) => !(x === '-progress' && A[i + 1] === 'pipe:1') && !(x === 'pipe:1' && A[i - 1] === '-progress'));
  const r = spawnSync('ffmpeg', a, { timeout: 60000 }); const sz = fs.statSync(f).size; fs.truncateSync(f, Math.floor(sz * .7));
  const d = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-f', 'null', '-'], { timeout: 60000 }); const fr = /frame=\s*(\d+)/.exec(String(d.stderr)); ok(fr && +fr[1] > 5, `MP4 cut at 70% (simulated crash) still plays: ${fr ? fr[1] : 0} frames recovered`); }
console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0);
