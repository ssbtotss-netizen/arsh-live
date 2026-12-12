import type { AlertCommand } from '@batoot/shared';
import { Audio, type SfxName } from './kit/audio';
import { AvatarCache, FONT, clamp, easeOut, glowSprite, rand } from './kit/fx';

type Particle = 'spark' | 'fire' | 'bolt' | 'snow' | 'stars' | 'confetti' | 'glitch' | 'embers' | 'coins' | 'hearts' | 'rings';
type Frame = 'ring' | 'hex' | 'shield' | 'diamond' | 'crown' | 'square';
type Motion = 'pop' | 'slide' | 'drop' | 'zoom' | 'glitch';

export interface AlertDesign {
  id: string;
  a: string;
  b: string;
  particle: Particle;
  frame: Frame;
  motion: Motion;
  sound: SfxName[];
  scene?: 'firestorm' | 'throne';
  durationMs: number;
}

/** 15 تنبيهاً + مشهدان — كل تصميم يجمع ألواناً وجسيمات وإطاراً وحركة مختلفة فلا يتكرر الشكل */
export const ALERT_DESIGNS: Record<string, AlertDesign> = Object.fromEntries(
  (
    [
      ['neon-pulse', '#39FF88', '#B46BFF', 'rings', 'hex', 'pop', ['chime']],
      ['inferno', '#FF6A2B', '#FFD23F', 'fire', 'shield', 'zoom', ['explosion', 'whoosh']],
      ['thunderstrike', '#7FD8FF', '#FFFFFF', 'bolt', 'diamond', 'glitch', ['zap', 'explosion']],
      ['frostbite', '#A8F0FF', '#4FD1FF', 'snow', 'hex', 'drop', ['shield', 'chime']],
      ['cosmos', '#9B7BFF', '#4FD1FF', 'stars', 'ring', 'zoom', ['whoosh', 'chime']],
      ['coronation', '#FFC94D', '#FFF1B8', 'confetti', 'crown', 'drop', ['levelup', 'win']],
      ['royal-seal', '#E0B04A', '#7A2FE8', 'coins', 'shield', 'pop', ['coin', 'chime']],
      ['dragon-wake', '#FF3D6E', '#FF8A3D', 'embers', 'diamond', 'zoom', ['horn', 'explosion']],
      ['turbo-drift', '#39FF88', '#4FD1FF', 'spark', 'square', 'slide', ['boost']],
      ['victory-burst', '#FFD23F', '#39FF88', 'confetti', 'ring', 'pop', ['win']],
      ['defeat-glitch', '#FF4D6D', '#8B90A6', 'glitch', 'square', 'glitch', ['lose']],
      ['mega-support', '#B46BFF', '#FFC94D', 'stars', 'crown', 'zoom', ['horn', 'levelup']],
      ['new-follower', '#39FF88', '#7CE6D9', 'hearts', 'ring', 'slide', ['chime']],
      ['new-sub', '#C07BFF', '#39FF88', 'rings', 'hex', 'pop', ['levelup']],
      ['donation-rain', '#4FFFC4', '#FFD23F', 'coins', 'ring', 'drop', ['coin', 'coin']],
    ] as [string, string, string, Particle, Frame, Motion, SfxName[]][]
  )
    .map(([id, a, b, particle, frame, motion, sound]) => [id, { id, a, b, particle, frame, motion, sound, durationMs: 5000 } as AlertDesign])
    .concat([
      ['firestorm-scene', { id: 'firestorm-scene', a: '#FF6A2B', b: '#FFD23F', particle: 'fire', frame: 'shield', motion: 'zoom', sound: ['explosion', 'whoosh'], scene: 'firestorm', durationMs: 12000 }],
      ['throne-scene', { id: 'throne-scene', a: '#FFC94D', b: '#B46BFF', particle: 'stars', frame: 'crown', motion: 'drop', sound: ['horn', 'win'], scene: 'throne', durationMs: 10000 }],
    ]),
);

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  s: number;
  c: string;
  rot: number;
}

interface Playing {
  cmd: AlertCommand;
  d: AlertDesign;
  t: number;
  dur: number;
  ps: P[];
  media?: HTMLVideoElement | HTMLImageElement;
  sound?: HTMLAudioElement;
}

/**
 * مشغّل التنبيهات: تنبيه واحد فقط في كل لحظة، طابور بأولوية وحد أقصى، فاصل بين التنبيهات،
 * فلا تتداخل الأصوات ولا تتراكم على البث.
 */
export class AlertPlayer {
  readonly canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private queue: AlertCommand[] = [];
  private cur: Playing | null = null;
  private gap = 0;
  private raf = 0;
  private last = performance.now();
  private avatars = new AvatarCache();
  readonly audio = new Audio();
  muted = false;
  maxQueue = 30;
  onChange?: (q: number, playing: string | null) => void;

  constructor(
    private host: HTMLElement,
    private opts: { width?: number; height?: number; lang?: 'ar' | 'en' } = {},
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = opts.width ?? 1280;
    this.canvas.height = opts.height ?? 720;
    this.canvas.style.cssText = 'width:100%;height:100%;display:block;object-fit:contain';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(this.canvas);
    this.g = this.canvas.getContext('2d')!;
    this.raf = requestAnimationFrame(this.frame);
  }

  get pending() {
    return this.queue.length;
  }

  enqueue(cmd: AlertCommand) {
    if (this.muted) return;
    this.queue.push(cmd);
    this.queue.sort((a, b) => b.priority - a.priority);
    if (this.queue.length > this.maxQueue) this.queue.length = this.maxQueue;
    this.onChange?.(this.queue.length, this.cur?.cmd.id ?? null);
  }

  skip() {
    this.stopCurrent();
  }

  clear() {
    this.queue = [];
    this.stopCurrent();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (m) this.clear();
  }

  private stopCurrent() {
    if (this.cur?.media instanceof HTMLVideoElement) this.cur.media.pause();
    this.cur?.media?.remove();
    this.cur?.sound?.pause();
    this.cur = null;
    this.gap = 0.4;
    this.onChange?.(this.queue.length, null);
  }

  private start(cmd: AlertCommand) {
    const d = ALERT_DESIGNS[cmd.design] ?? ALERT_DESIGNS['neon-pulse'];
    const p: Playing = { cmd, d, t: 0, dur: (cmd.durationMs || d.durationMs) / 1000, ps: [] };
    if (cmd.media) {
      if (cmd.media.kind === 'video') {
        const v = document.createElement('video');
        v.src = cmd.media.url;
        v.autoplay = true;
        v.playsInline = true;
        v.volume = clamp(cmd.volume, 0, 1);
        v.style.cssText = 'position:absolute;inset:0;margin:auto;max-width:70%;max-height:70%;pointer-events:none';
        v.onloadedmetadata = () => {
          if (Number.isFinite(v.duration) && v.duration > 0) p.dur = Math.min(60, Math.max(p.dur, v.duration));
        };
        this.host.appendChild(v);
        v.play().catch(() => undefined);
        p.media = v;
      } else {
        const img = document.createElement('img');
        img.src = cmd.media.url;
        img.style.cssText = 'position:absolute;inset:0;margin:auto;max-width:45%;max-height:45%;pointer-events:none;transform:translateY(-12%)';
        this.host.appendChild(img);
        p.media = img;
      }
    }
    if (cmd.soundUrl) {
      const a = new window.Audio(cmd.soundUrl);
      a.volume = clamp(cmd.volume, 0, 1);
      a.play().catch(() => undefined);
      p.sound = a;
    } else if (!(cmd.media?.kind === 'video')) {
      this.audio.setVolume(cmd.volume);
      d.sound.forEach((s, i) => setTimeout(() => this.audio.play(s), i * 220));
    }
    this.cur = p;
    this.onChange?.(this.queue.length, cmd.id);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.25) dt = 1 / 60;
    if (!this.cur) {
      this.gap -= dt;
      if (this.gap <= 0 && this.queue.length) this.start(this.queue.shift()!);
    }
    const g = this.g;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.cur) return;
    const p = this.cur;
    p.t += dt;
    this.draw(p, dt);
    if (p.t >= p.dur) this.stopCurrent();
  };

  private emit(p: Playing, n: number) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const { a, b, particle } = p.d;
    for (let i = 0; i < n; i++) {
      const c = Math.random() < 0.5 ? a : b;
      let x = W / 2;
      let y = H / 2;
      let vx = 0;
      let vy = 0;
      let s = rand(3, 7);
      let max = rand(0.8, 1.6);
      switch (particle) {
        case 'fire':
        case 'embers':
          x = rand(W * 0.2, W * 0.8);
          y = H + 10;
          vx = rand(-30, 30);
          vy = rand(-380, -180);
          s = rand(6, particle === 'fire' ? 16 : 6);
          break;
        case 'snow':
        case 'coins':
        case 'confetti':
        case 'hearts':
          x = rand(0, W);
          y = -20;
          vx = rand(-60, 60);
          vy = rand(120, 300);
          max = rand(2, 3.5);
          break;
        case 'stars':
          x = rand(0, W);
          y = rand(0, H);
          s = rand(1, 3.5);
          max = rand(1, 2.5);
          break;
        default: {
          const ang = rand(0, Math.PI * 2);
          const sp = rand(150, 520);
          vx = Math.cos(ang) * sp;
          vy = Math.sin(ang) * sp;
        }
      }
      p.ps.push({ x, y, vx, vy, life: 0, max, s, c, rot: rand(0, 6) });
    }
    if (p.ps.length > 600) p.ps.splice(0, p.ps.length - 600);
  }

  private draw(p: Playing, dt: number) {
    const g = this.g;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const { a, b, particle, frame, motion, scene } = p.d;
    const t = p.t;
    const outT = clamp((p.dur - t) / 0.5, 0, 1);
    const inT = easeOut(t / 0.6);
    const alpha = Math.min(inT * 1.2, outT);
    // الجسيمات
    const rate = particle === 'stars' ? 40 : particle === 'fire' ? 90 : particle === 'bolt' || particle === 'glitch' ? 0 : 35;
    if (t < 0.15) this.emit(p, particle === 'stars' ? 60 : 50);
    if (t < p.dur - 0.6) this.emit(p, Math.floor(rate * dt + Math.random()));
    for (const q of p.ps) {
      q.life += dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.rot += dt * 4;
      if (particle === 'fire' || particle === 'embers') q.vx += Math.sin(q.life * 6) * 20 * dt;
      else if (particle !== 'snow' && particle !== 'coins' && particle !== 'confetti' && particle !== 'hearts' && particle !== 'stars') {
        q.vx *= 1 - 1.8 * dt;
        q.vy *= 1 - 1.8 * dt;
      }
    }
    p.ps = p.ps.filter((q) => q.life < q.max);
    g.save();
    g.globalAlpha = alpha;
    // توهج خلفي
    g.globalCompositeOperation = 'lighter';
    const pulse = 0.85 + 0.15 * Math.sin(t * 6);
    g.drawImage(glowSprite(a, 128), W / 2 - 420 * pulse, H / 2 - 300 * pulse, 840 * pulse, 600 * pulse);
    for (const q of p.ps) {
      const k = 1 - q.life / q.max;
      g.globalAlpha = alpha * k;
      if (particle === 'confetti' || particle === 'coins') {
        g.save();
        g.translate(q.x, q.y);
        g.rotate(q.rot);
        g.fillStyle = q.c;
        if (particle === 'coins') {
          g.beginPath();
          g.ellipse(0, 0, 9, 9 * Math.abs(Math.cos(q.rot)), 0, 0, Math.PI * 2);
          g.fill();
        } else g.fillRect(-6, -3, 12, 6);
        g.restore();
      } else if (particle === 'hearts') {
        g.fillStyle = q.c;
        g.font = `${18 + q.s * 2}px ${FONT}`;
        g.fillText('♥', q.x, q.y);
      } else if (particle === 'snow') {
        g.strokeStyle = q.c;
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < 3; i++) {
          const an = q.rot + (i * Math.PI) / 3;
          g.moveTo(q.x - Math.cos(an) * 7, q.y - Math.sin(an) * 7);
          g.lineTo(q.x + Math.cos(an) * 7, q.y + Math.sin(an) * 7);
        }
        g.stroke();
      } else {
        const s = glowSprite(q.c, 16);
        const r = q.s * (particle === 'fire' ? 2.2 : 1.6);
        g.drawImage(s, q.x - r, q.y - r, r * 2, r * 2);
      }
    }
    g.globalAlpha = alpha;
    // البرق
    if (particle === 'bolt' && (Math.floor(t * 7) % 3 === 0 || t < 0.25)) {
      g.strokeStyle = '#E8F8FF';
      g.lineWidth = 4;
      g.shadowColor = a;
      g.shadowBlur = 24;
      for (let k = 0; k < 2; k++) {
        let x = rand(W * 0.2, W * 0.8);
        let y = 0;
        g.beginPath();
        g.moveTo(x, y);
        while (y < H * 0.55) g.lineTo((x += rand(-40, 40)), (y += rand(30, 60)));
        g.stroke();
      }
      g.shadowBlur = 0;
    }
    g.globalCompositeOperation = 'source-over';
    // المشاهد الطويلة
    if (scene === 'firestorm') {
      const h = H * clamp(t / 3, 0, 0.55);
      const grd = g.createLinearGradient(0, H, 0, H - h);
      grd.addColorStop(0, '#FF3D00cc');
      grd.addColorStop(0.6, '#FF8A3D55');
      grd.addColorStop(1, '#FF8A3D00');
      g.fillStyle = grd;
      g.fillRect(0, H - h, W, h);
    }
    if (scene === 'throne') {
      for (let i = -1; i <= 1; i += 2) {
        const grd = g.createLinearGradient(W / 2 + i * 400, 0, W / 2, H * 0.6);
        grd.addColorStop(0, '#FFF1B866');
        grd.addColorStop(1, '#FFF1B800');
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(W / 2 + i * 420, 0);
        g.lineTo(W / 2 + i * 360, 0);
        g.lineTo(W / 2 + i * 60, H * 0.62);
        g.lineTo(W / 2 + i * 140, H * 0.62);
        g.fill();
      }
      g.fillStyle = '#1a1206';
      g.strokeStyle = '#FFC94D';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(W / 2 - 150, H * 0.75);
      g.lineTo(W / 2 - 150, H * 0.28);
      g.lineTo(W / 2 - 90, H * 0.2);
      g.lineTo(W / 2, H * 0.26);
      g.lineTo(W / 2 + 90, H * 0.2);
      g.lineTo(W / 2 + 150, H * 0.28);
      g.lineTo(W / 2 + 150, H * 0.75);
      g.closePath();
      g.fill();
      g.stroke();
    }
    // الإطار والصورة
    let ox = 0;
    let oy = 0;
    let sc = 1;
    if (motion === 'pop') sc = 0.4 + 0.6 * easeOut(t / 0.45) + 0.05 * Math.sin(t * 8) * Math.max(0, 1 - t);
    if (motion === 'zoom') sc = 1.6 - 0.6 * easeOut(t / 0.6);
    if (motion === 'slide') ox = (1 - easeOut(t / 0.6)) * (this.opts.lang === 'en' ? -W * 0.6 : W * 0.6);
    if (motion === 'drop') oy = -(1 - easeOut(t / 0.7)) * H * 0.6;
    if (motion === 'glitch' && Math.random() < 0.25 && t < 1.5) ox = rand(-14, 14);
    const cy = scene ? H * 0.42 : H * 0.36;
    g.save();
    g.translate(W / 2 + ox, cy + oy);
    g.scale(sc, sc);
    const R = scene ? 96 : 84;
    this.drawFrame(frame, R, a, b, t);
    if (!p.media) {
      g.save();
      g.beginPath();
      g.arc(0, 0, R - 10, 0, Math.PI * 2);
      g.clip();
      g.drawImage(this.avatars.get(p.cmd.viewer.name, p.cmd.viewer.avatarUrl, 192), -(R - 10), -(R - 10), (R - 10) * 2, (R - 10) * 2);
      g.restore();
    }
    if (frame === 'crown' || scene === 'throne') {
      const cyc = scene === 'throne' ? -R - 40 - Math.max(0, 1 - t / 2.5) * 220 : -R - 26;
      g.fillStyle = '#FFC94D';
      g.beginPath();
      g.moveTo(-46, cyc + 30);
      g.lineTo(-52, cyc - 8);
      g.lineTo(-24, cyc + 10);
      g.lineTo(0, cyc - 20);
      g.lineTo(24, cyc + 10);
      g.lineTo(52, cyc - 8);
      g.lineTo(46, cyc + 30);
      g.closePath();
      g.fill();
    }
    g.restore();
    // النصوص
    const titleY = cy + oy + (scene ? 150 : 140);
    const glitch = motion === 'glitch' && Math.random() < 0.15;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.direction = this.opts.lang === 'en' ? 'ltr' : 'rtl';
    g.font = `900 ${scene ? 64 : 56}px ${FONT}`;
    g.lineWidth = 10;
    g.strokeStyle = 'rgba(5,6,10,0.9)';
    g.lineJoin = 'round';
    const title = p.cmd.title || p.cmd.viewer.name;
    g.strokeText(title, W / 2 + ox, titleY);
    const tg = g.createLinearGradient(W / 2 - 300, 0, W / 2 + 300, 0);
    tg.addColorStop(0, a);
    tg.addColorStop(1, b);
    g.fillStyle = glitch ? '#fff' : tg;
    g.fillText(title, W / 2 + ox + (glitch ? 6 : 0), titleY);
    if (p.cmd.message) {
      g.font = `600 28px ${FONT}`;
      g.lineWidth = 7;
      const msg = p.cmd.message.slice(0, 90);
      g.strokeText(msg, W / 2, titleY + 58);
      g.fillStyle = '#fff';
      g.fillText(msg, W / 2, titleY + 58);
    }
    if (p.cmd.test) {
      g.font = `700 18px ${FONT}`;
      g.fillStyle = '#FFC94D';
      g.fillText(this.opts.lang === 'en' ? 'TEST' : 'تجريبي', W / 2, titleY + (p.cmd.message ? 100 : 54));
    }
    g.restore();
  }

  private drawFrame(f: Frame, R: number, a: string, b: string, t: number) {
    const g = this.g;
    const grd = g.createLinearGradient(-R, -R, R, R);
    grd.addColorStop(0, a);
    grd.addColorStop(1, b);
    g.strokeStyle = grd;
    g.lineWidth = 7;
    g.shadowColor = a;
    g.shadowBlur = 26;
    g.fillStyle = 'rgba(8,9,14,0.85)';
    g.beginPath();
    const poly = (n: number, rot: number) => {
      for (let i = 0; i <= n; i++) {
        const an = rot + (i / n) * Math.PI * 2;
        const x = Math.cos(an) * R;
        const y = Math.sin(an) * R;
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
    };
    if (f === 'hex') poly(6, -Math.PI / 2);
    else if (f === 'diamond') poly(4, -Math.PI / 2);
    else if (f === 'square') poly(4, Math.PI / 4);
    else if (f === 'shield') {
      g.moveTo(0, -R);
      g.lineTo(R, -R * 0.55);
      g.lineTo(R * 0.8, R * 0.4);
      g.lineTo(0, R);
      g.lineTo(-R * 0.8, R * 0.4);
      g.lineTo(-R, -R * 0.55);
      g.closePath();
    } else g.arc(0, 0, R, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.shadowBlur = 0;
    // حلقة دوّارة
    g.save();
    g.rotate(t * 1.5);
    g.strokeStyle = b;
    g.lineWidth = 3;
    g.setLineDash([18, 14]);
    g.beginPath();
    g.arc(0, 0, R + 16, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.clear();
    this.audio.ctx?.close().catch(() => undefined);
    this.canvas.remove();
  }
}
