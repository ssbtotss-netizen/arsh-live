// B6O6 STUDIO — مسار الترميز الحقيقي: إطارات BGRA + صوت PCM عبر الأنابيب → FFmpeg → بث RTMP لمنصتين بنفس الوقت + تسجيل، فحص المرمّزات، تقرير الأداء
const { spawn, spawnSync } = require('child_process'); const fs = require('fs');
const F = require(require('path').join(__dirname, '..', 'studio', 'ffargs.js'));
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const W = 640, H = 360, FPS = 30, SECS = 4, D = require('path').join(require('os').tmpdir(), 'stff'); const P = n => require('path').join(D, n); const frame = Buffer.alloc(W * H * 4).fill(90); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
const probe = f => { const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate:format=duration', '-of', 'json', f]); try { return JSON.parse(r.stdout) } catch (e) { return null } };
setTimeout(() => { console.log('FAIL timeout'); process.exit(1); }, 90000).unref();
(async () => {
  // 1) فحص المرمّزات
  const av = F.ORDER.filter(k => spawnSync('ffmpeg', F.probeArgs(k)).status === 0);
  ok(av.includes('x264'), 'encoder probe finds usable encoders: ' + av.join(','));
  ok(F.pickEncoder('auto', ['x264', 'nvenc']) === 'nvenc' && F.pickEncoder('auto', ['x264']) === 'x264' && F.pickEncoder('amf', ['x264']) === 'x264', 'auto picks GPU encoder when present, falls back to x264');
  ok(F.redact('rtmp://a.rtmp.youtube.com/live2/abcd-efgh-ijkl') === 'rtmp://a.rtmp.youtube.com/live2/••••••', 'stream keys are redacted in logs');
  // 2) خوادم RTMP محلية (FFmpeg في وضع الاستماع) كمنصتين
  const srv = (port, out) => spawn('ffmpeg', ['-loglevel', 'error', '-listen', '1', '-i', `rtmp://127.0.0.1:${port}/live/key${port}`, '-c', 'copy', '-y', out]);
  const s1 = srv(19351, P('yt.flv')), s2 = srv(19352, P('kick.flv')); await new Promise(r => setTimeout(r, 800));
  const outs = [{ id: 'a', platform: 'youtube', url: 'rtmp://127.0.0.1:19351/live', key: 'key19351', bitrate: 2500, fps: FPS, enc: 'auto' }, { id: 'b', platform: 'kick', url: 'rtmp://127.0.0.1:19352/live/', key: 'key19352', bitrate: 2500, fps: FPS, enc: 'auto' }];
  const groups = F.groupOutputs(outs, av); ok(groups.length === 1 && groups[0].targets.length === 2, 'two platforms with same settings share one encode (tee)');
  const g2 = F.groupOutputs([...outs, { id: 'c', url: 'rtmp://x/y', key: 'z', bitrate: 6000, fps: 60, res: '1280x720' }], av); ok(g2.length === 2, 'different bitrate/fps → separate encode');
  const rec = { enc: F.pickEncoder('auto', av), bitrate: 3000, fps: FPS, targets: [{ file: P('rec.mkv') }] };
  const run = async (g) => { const port = await F.freePort(); const args = F.buildArgs(g, { inW: W, inH: H, inFps: FPS, audioIn: `tcp://127.0.0.1:${port}?listen=1` }); const p = spawn('ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'] }); p.st = {}; p.stdout.on('data', d => F.parseProgress(d, p.st)); p.err = ''; p.stderr.on('data', d => p.err += d); p.stdin.on('error', () => {}); p.fv = setInterval(() => { if (p.stdin.writable && !p.done) p.stdin.write(frame); }, 1000 / FPS); p.au = await F.connectAudio(port).catch(e => { console.log('FAIL audio input not reachable; ffmpeg exit=' + p.exitCode + '\n' + p.err.slice(-1500)); process.exit(1); }); p.au.on('error', () => {}); return p; };
  // إطارات متحركة + نغمة 440Hz بالتوقيت الحقيقي
  let n = 0; const iv = setInterval(() => { n++; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; frame[i] = (x + n * 4) & 255; frame[i + 1] = (y + n * 2) & 255; frame[i + 2] = 128; frame[i + 3] = 255; } }, 1000 / FPS);
  const live = await run(groups[0]), recp = await run(rec);
  let ph = 0; const ai = setInterval(() => { const N = 2400, b = Buffer.alloc(N * 4); for (let k = 0; k < N; k++) { const v = Math.round(Math.sin(ph) * 12000); ph += 2 * Math.PI * 440 / 48000; b.writeInt16LE(v, k * 4); b.writeInt16LE(v, k * 4 + 2); } for (const p of [live, recp]) if (p.au.writable) p.au.write(b); }, 50);
  await new Promise(r => setTimeout(r, SECS * 1000)); clearInterval(iv); clearInterval(ai);
  for (const p of [live, recp]) { p.done = 1; clearInterval(p.fv); p.stdin.end(); p.au.end(); }
  await Promise.all([live, recp].map(p => new Promise(r => p.on('close', r))));
  await new Promise(r => setTimeout(r, 1500)); s1.kill('SIGINT'); s2.kill('SIGINT'); await new Promise(r => setTimeout(r, 800));
  ok(live.st.frame > FPS * (SECS - 1.5) && live.st.speed > .5 && live.st.speed < 2, `progress report while streaming: frame=${live.st.frame} fps=${live.st.fps} speed=${live.st.speed} kbps=${live.st.kbps}`);
  for (const [f, name] of [[P('yt.flv'), 'YouTube'], [P('kick.flv'), 'Kick']]) { const pr = probe(f); const v = pr && pr.streams.find(s => s.codec_type === 'video'), a = pr && pr.streams.find(s => s.codec_type === 'audio');
    ok(v && v.codec_name === 'h264' && v.width === W && a && a.codec_name === 'aac' && +pr.format.duration > SECS - 1.6 && +pr.format.duration < SECS + 3, `${name} received H.264 ${v && v.width}x${v && v.height} + AAC, ${pr && (+pr.format.duration).toFixed(1)}s`); }
  const pr = probe(P('rec.mkv')); ok(pr && pr.streams.length === 2 && +pr.format.duration > SECS - 1.6 && +pr.format.duration < SECS + 3, `recording MKV with video+audio ${pr && (+pr.format.duration).toFixed(1)}s`);
  const vol = spawnSync('ffmpeg', ['-i', P('rec.mkv'), '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; const mv = /mean_volume: (-?[\d.]+)/.exec(vol);
  ok(mv && +mv[1] > -30, 'recorded audio is the real mixer signal (mean ' + (mv && mv[1]) + ' dB)');
  // 3) منصة معطلة لا توقف البقية
  const s3 = srv(19353, P('ok.flv')); await new Promise(r => setTimeout(r, 600));
  const bad = await run(F.groupOutputs([{ url: 'rtmp://127.0.0.1:19353/live', key: 'key19353', bitrate: 1500, fps: 30 }, { url: 'rtmp://127.0.0.1:19999/dead', key: 'x', bitrate: 1500, fps: 30 }], av)[0]);
  const ai2 = setInterval(() => { if (bad.au.writable) bad.au.write(Buffer.alloc(9600)); }, 50);
  await new Promise(r => setTimeout(r, 3000)); clearInterval(ai2); bad.done = 1; clearInterval(bad.fv); bad.stdin.end(); bad.au.end(); await new Promise(r => bad.on('close', r)); await new Promise(r => setTimeout(r, 1200)); s3.kill('SIGINT'); await new Promise(r => setTimeout(r, 600));
  const pr3 = probe(P('ok.flv')); ok(pr3 && +pr3.format.duration > 1.5, `one platform down (refused) → the other keeps streaming (${pr3 && (+pr3.format.duration).toFixed(1)}s)`);
  console.log(okN + ' passed, ' + badN + ' failed'); process.exit(badN ? 1 : 0);
})();
