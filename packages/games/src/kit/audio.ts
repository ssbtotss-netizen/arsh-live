/**
 * مؤثرات صوتية أصلية مُركّبة بالكامل عبر WebAudio (بدون ملفات مرخصة).
 * يمنع المازج تكدّس الأصوات: حد أدنى للفاصل لكل صوت، حد أقصى للأصوات المتزامنة، وضاغط لمنع التشويه.
 * لا يتم تغيير سرعة التشغيل أبداً حسب ضغط الأحداث.
 */
export type SfxName =
  | 'boost' | 'crash' | 'coin' | 'hit' | 'heal' | 'shield' | 'horn' | 'alarm' | 'explosion'
  | 'levelup' | 'win' | 'lose' | 'quack' | 'splash' | 'shot' | 'groan' | 'whoosh' | 'click' | 'zap' | 'chime';

const MIN_GAP: Partial<Record<SfxName, number>> = { shot: 55, hit: 60, coin: 50, quack: 90, groan: 400, splash: 120 };
const MAX_VOICES = 14;

export class Audio {
  ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private last = new Map<SfxName, number>();
  private voices = 0;
  private noiseBuf: AudioBuffer | null = null;
  volume = 0.7;
  muted = false;

  ensure() {
    if (this.ctx || typeof window === 'undefined') return this.ctx;
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext) as typeof AudioContext | undefined;
    if (!AC) return null;
    const ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    const master = ctx.createGain();
    master.gain.value = this.volume;
    master.connect(comp).connect(ctx.destination);
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.ctx = ctx;
    this.master = master;
    this.noiseBuf = buf;
    return ctx;
  }

  get suspended() {
    return !this.ctx || this.ctx.state !== 'running';
  }

  resume() {
    this.ensure()?.resume().catch(() => undefined);
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.setVolume(this.volume);
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
    this.track(dur + delay);
  }

  private noise(dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = 'lowpass', delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master!);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
    this.track(dur + delay);
  }

  private track(sec: number) {
    this.voices++;
    setTimeout(() => (this.voices = Math.max(0, this.voices - 1)), sec * 1000 + 30);
  }

  play(name: SfxName, intensity = 1) {
    if (this.muted || !this.ensure() || this.ctx!.state !== 'running') return;
    const now = performance.now();
    if (now - (this.last.get(name) ?? -1e9) < (MIN_GAP[name] ?? 30)) return;
    if (this.voices >= MAX_VOICES) return;
    this.last.set(name, now);
    const v = 0.22 * Math.min(1.5, intensity);
    switch (name) {
      case 'boost':
        this.noise(0.6, v, 900, 0.8, 'bandpass');
        this.tone('sawtooth', 120, 520, 0.5, v * 0.5);
        break;
      case 'crash':
        this.noise(0.5, v * 1.6, 600);
        this.tone('square', 140, 40, 0.35, v * 0.7);
        break;
      case 'explosion':
        this.noise(0.9, v * 1.8, 400);
        this.tone('sine', 90, 30, 0.8, v);
        break;
      case 'coin':
        this.tone('square', 988, 988, 0.07, v * 0.5);
        this.tone('square', 1319, 1319, 0.12, v * 0.5, 0.07);
        break;
      case 'hit':
        this.noise(0.12, v, 1800, 1, 'highpass');
        break;
      case 'heal':
        [523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, 0.18, v * 0.6, i * 0.08));
        break;
      case 'shield':
        this.tone('sine', 300, 1200, 0.35, v * 0.6);
        break;
      case 'horn':
        this.tone('sawtooth', 110, 104, 0.9, v * 0.8);
        this.tone('sawtooth', 147, 139, 0.9, v * 0.6);
        break;
      case 'alarm':
        for (let i = 0; i < 3; i++) this.tone('square', 880, 660, 0.18, v * 0.5, i * 0.25);
        break;
      case 'levelup':
        [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.12, v * 0.45, i * 0.09));
        break;
      case 'win':
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone('triangle', f, f, 0.25, v * 0.6, i * 0.12));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => this.tone('sawtooth', f, f * 0.97, 0.3, v * 0.5, i * 0.18));
        break;
      case 'quack': {
        const f = 520 + Math.random() * 120;
        this.tone('sawtooth', f, f * 0.55, 0.16, v * 0.55);
        this.noise(0.1, v * 0.3, 1400, 4, 'bandpass');
        break;
      }
      case 'splash':
        this.noise(0.35, v * 0.8, 1200, 0.7, 'bandpass');
        break;
      case 'shot':
        this.noise(0.09, v * 0.9, 2400, 0.7, 'bandpass');
        this.tone('square', 220, 80, 0.06, v * 0.4);
        break;
      case 'groan':
        this.tone('sawtooth', 95 + Math.random() * 20, 70, 0.7, v * 0.35);
        break;
      case 'whoosh':
        this.noise(0.4, v * 0.7, 700, 0.6, 'bandpass');
        break;
      case 'click':
        this.tone('square', 1200, 1200, 0.03, v * 0.3);
        break;
      case 'zap':
        this.tone('sawtooth', 1800, 200, 0.25, v * 0.6);
        this.noise(0.2, v * 0.6, 3000, 1, 'highpass');
        break;
      case 'chime':
        [880, 1175].forEach((f, i) => this.tone('sine', f, f, 0.5, v * 0.5, i * 0.12));
        break;
    }
  }
}
