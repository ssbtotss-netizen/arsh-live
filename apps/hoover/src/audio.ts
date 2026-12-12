/** مكتبة أصوات مركّبة أصلية (WebAudio) — كل صوت بقناة مستقلة قابلة للتحكم والإيقاف. الصوت منفصل تماماً عن حلقة الفيزياء. */
import type { HooverSettings } from './config';

type Ch = keyof HooverSettings['sound'];

export class Sfx {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private ch = new Map<Ch, GainNode>();
  private motor?: { osc: OscillatorNode; noise: AudioBufferSourceNode; gain: GainNode; suck: GainNode; filt: BiquadFilterNode };
  private noiseBuf?: AudioBuffer;
  private last = new Map<string, number>();
  constructor(private vol: HooverSettings['sound']) {}

  /** يجب استدعاؤها بعد تفاعل المستخدم (سياسة المتصفح) */
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      return;
    }
    const c = this.ctx;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.connect(c.destination);
    this.master = c.createGain();
    this.master.connect(comp);
    for (const k of Object.keys(this.vol) as Ch[]) {
      if (k === 'master') continue;
      const gn = c.createGain();
      gn.connect(this.master);
      this.ch.set(k, gn);
    }
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.setVolumes(this.vol);
    this.startMotor();
  }
  setVolumes(v: HooverSettings['sound']) {
    this.vol = v;
    if (!this.ctx) return;
    this.master.gain.value = v.master;
    for (const [k, gn] of this.ch) gn.gain.value = v[k];
  }
  private out(ch: Ch) {
    return this.ch.get(ch)!;
  }
  private startMotor() {
    const c = this.ctx!;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 92;
    const oscG = c.createGain();
    oscG.gain.value = 0.05;
    const noise = c.createBufferSource();
    noise.buffer = this.noiseBuf!;
    noise.loop = true;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 900;
    filt.Q.value = 0.8;
    const gain = c.createGain();
    gain.gain.value = 0.0;
    const suckF = c.createBiquadFilter();
    suckF.type = 'highpass';
    suckF.frequency.value = 2400;
    const suck = c.createGain();
    suck.gain.value = 0;
    osc.connect(oscG).connect(gain);
    noise.connect(filt).connect(gain);
    noise.connect(suckF).connect(suck);
    gain.connect(this.out('motor'));
    suck.connect(this.out('clean'));
    osc.start();
    noise.start();
    this.motor = { osc, noise, gain, suck, filt };
  }
  /** يُستدعى كل إطار: سرعة المكنسة وكمية الشفط */
  motorTick(speed01: number, cleaning01: number) {
    if (!this.ctx || !this.motor) return;
    const t = this.ctx.currentTime;
    this.motor.gain.gain.setTargetAtTime(0.12 + speed01 * 0.18, t, 0.08);
    this.motor.osc.frequency.setTargetAtTime(88 + speed01 * 40, t, 0.1);
    this.motor.filt.frequency.setTargetAtTime(700 + speed01 * 900, t, 0.1);
    this.motor.suck.gain.setTargetAtTime(Math.min(0.22, cleaning01 * 0.25), t, 0.05);
  }
  private tone(ch: Ch, freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, when = 0, glide?: number) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    const gn = c.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(this.out(ch));
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  private noise(ch: Ch, dur: number, f0: number, f1: number, vol = 0.3, when = 0) {
    if (!this.ctx || !this.noiseBuf) return;
    const c = this.ctx;
    const t = c.currentTime + when;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gn = c.createGain();
    gn.gain.setValueAtTime(vol, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(gn).connect(this.out(ch));
    s.start(t);
    s.stop(t + dur + 0.05);
  }
  private gate(k: string, ms: number) {
    const now = performance.now();
    if ((this.last.get(k) ?? 0) + ms > now) return false;
    this.last.set(k, now);
    return true;
  }
  helper() {
    if (!this.gate('helper', 90)) return;
    [660, 880, 1320].forEach((f, i) => this.tone('helper', f, 0.18, 'triangle', 0.2, i * 0.06));
  }
  sabotage() {
    if (!this.gate('sab', 120)) return;
    this.noise('sabotage', 0.5, 1800, 120, 0.5);
    this.tone('sabotage', 300, 0.45, 'square', 0.12, 0, 90);
  }
  superClean() {
    this.noise('super', 1.4, 600, 9000, 0.35);
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone('super', f, 0.9, 'sine', 0.18, 0.15 + i * 0.07));
  }
  tick(n: number) {
    this.tone('countdown', n <= 3 ? 1320 : 880, 0.14, 'square', 0.16);
  }
  win() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone('win', f, 0.3, 'triangle', 0.24, i * 0.12));
    this.noise('win', 1.2, 4000, 800, 0.15, 0.2);
  }
  level() {
    this.noise('level', 0.8, 300, 6000, 0.25);
    this.tone('level', 440, 0.6, 'sine', 0.15, 0.1, 880);
  }
  cat() {
    this.tone('sabotage', 700, 0.35, 'sine', 0.2, 0, 420);
    this.tone('sabotage', 520, 0.4, 'sine', 0.16, 0.32, 760);
  }
  pop() {
    if (!this.gate('pop', 60)) return;
    this.tone('clean', 1200 + Math.random() * 600, 0.05, 'sine', 0.06);
  }
  dispose() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
