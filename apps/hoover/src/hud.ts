/** واجهة البث فوق اللعبة (Canvas 2D): عداد DIRT LEFT، اللفل، الفوز، آخر داعم، المساعدون، الوضع التلقائي، بطاقات فوق المكانس، العد التنازلي، التنبيهات */
import { FONT } from './textures';
import { img } from './icons';
import type { HooverSettings } from './config';

export interface HudLabel {
  x: number;
  y: number;
  name: string;
  avatar?: string;
  giftName: string;
  giftIcon?: string;
  giftImage?: string;
  remaining: number;
  total: number;
  color: string;
  alpha: number;
}

export interface HudState {
  dirt: number;
  level: number;
  levelName: string;
  levelEn: string;
  nextName: string;
  wins: number;
  helpers: number;
  queued: number;
  auto: boolean;
  fps: number;
  last?: { name: string; avatar?: string; giftName: string; icon?: string; image?: string };
  goal?: { icon?: string; image?: string; name: string; count: number; target: number };
  countdown: number | null;
  countdownFrac: number;
  paused: boolean;
}

interface Banner {
  title: string;
  sub?: string;
  color: string;
  t0: number;
  dur: number;
}
interface Toast {
  name: string;
  avatar?: string;
  text: string;
  icon?: string;
  image?: string;
  color: string;
  t0: number;
}
interface Alert {
  title: string;
  name: string;
  avatar?: string;
  giftName: string;
  icon?: string;
  image?: string;
  t0: number;
}

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const AV_COLORS = ['#ef5350', '#ab47bc', '#5c6bc0', '#29b6f6', '#26a69a', '#9ccc65', '#ffca28', '#ff7043'];

export class Hud {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private W = 1;
  private H = 1;
  private s = 1;
  private banners: Banner[] = [];
  private toasts: Toast[] = [];
  private alert: Alert | null = null;
  private shownDirt = 0;
  private dirtPulse = 0;
  /** مصدر الوقت (يمكن استبداله بوقت افتراضي لتسجيل فيديو المعاينة خطوة بخطوة) */
  clock = () => performance.now() / 1000;
  constructor(container: HTMLElement) {
    this.canvas = document.createElement('canvas');
    Object.assign(this.canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
  }
  resize(w: number, h: number, dpr: number) {
    this.W = Math.round(w * dpr);
    this.H = Math.round(h * dpr);
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.s = Math.min(this.W, this.H) / 1080;
  }
  resetCounter(v: number) {
    this.shownDirt = v;
    this.dirtPulse = 0;
  }
  banner(title: string, sub: string | undefined, color: string, dur = 2.8) {
    this.banners.push({ title, sub, color, t0: this.clock(), dur });
    if (this.banners.length > 3) this.banners.shift();
  }
  toast(t: Omit<Toast, 't0'>) {
    this.toasts.unshift({ ...t, t0: this.clock() });
    if (this.toasts.length > 6) this.toasts.pop();
  }
  showAlert(a: Omit<Alert, 't0'>) {
    this.alert = { ...a, t0: this.clock() };
  }

  private avatar(x: number, y: number, r: number, name: string, url?: string, showImg = true) {
    const c = this.ctx;
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.closePath();
    c.fillStyle = AV_COLORS[hash(name) % AV_COLORS.length];
    c.fill();
    const im = url && showImg ? img(url) : null;
    if (im && im.complete && im.naturalWidth) {
      c.clip();
      c.drawImage(im, x - r, y - r, r * 2, r * 2);
    } else {
      c.fillStyle = '#fff';
      c.font = `800 ${Math.round(r * 1.05)}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText([...name.trim()][0] ?? '؟', x, y + r * 0.06);
    }
    c.restore();
    c.lineWidth = Math.max(1, r * 0.12);
    c.strokeStyle = '#fff';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
  }
  private icon(x: number, y: number, size: number, icon?: string, image?: string) {
    const im = img(image || icon, 'gift');
    if (im.complete && im.naturalWidth) this.ctx.drawImage(im, x - size / 2, y - size / 2, size, size);
  }
  private stroked(text: string, x: number, y: number, size: number, fill: string, stroke = '#0b0d0c', weight = 900, lw = 0.16) {
    const c = this.ctx;
    c.font = `${weight} ${Math.round(size)}px ${FONT}`;
    c.lineJoin = 'round';
    c.lineWidth = size * lw;
    c.strokeStyle = stroke;
    c.strokeText(text, x, y);
    c.fillStyle = fill;
    c.fillText(text, x, y);
  }
  private pill(x: number, y: number, w: number, h: number, fill: string, stroke?: string) {
    const c = this.ctx;
    c.beginPath();
    c.roundRect(x, y, w, h, h / 2);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.lineWidth = 2 * this.s;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }

  draw(st: HudState, labels: HudLabel[], cfg: HooverSettings['hud'], now: number) {
    const c = this.ctx;
    const { W, H, s } = this;
    c.clearRect(0, 0, W, H);
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    // بطاقات فوق المكانس المساعدة
    if (cfg.labels)
      for (const l of labels) {
        if (l.x < -100 || l.x > W + 100 || l.y < -60 || l.y > H + 60) continue;
        c.globalAlpha = l.alpha;
        const w = 230 * s, h = 54 * s;
        const x = l.x - w / 2, y = l.y - h - 8 * s;
        c.beginPath();
        c.roundRect(x, y, w, h, 14 * s);
        c.fillStyle = 'rgba(12,14,16,0.82)';
        c.fill();
        c.lineWidth = 2.5 * s;
        c.strokeStyle = l.color;
        c.stroke();
        this.avatar(x + w - 27 * s, y + h / 2, 19 * s, l.name, l.avatar, cfg.avatars);
        c.textAlign = 'right';
        c.fillStyle = '#fff';
        c.font = `800 ${Math.round(17 * s)}px ${FONT}`;
        c.fillText(l.name.slice(0, 16), x + w - 52 * s, y + 18 * s, 120 * s);
        c.fillStyle = '#b8c0c8';
        c.font = `600 ${Math.round(13 * s)}px ${FONT}`;
        c.fillText(l.giftName.slice(0, 18), x + w - 52 * s, y + 38 * s, 110 * s);
        this.icon(x + 26 * s, y + h / 2 - 2 * s, 30 * s, l.giftIcon, l.giftImage);
        c.textAlign = 'center';
        c.fillStyle = '#ffd54f';
        c.font = `800 ${Math.round(13 * s)}px ${FONT}`;
        c.fillText(`${Math.ceil(l.remaining)}s`, x + 56 * s, y + h / 2, 40 * s);
        const f = Math.max(0, Math.min(1, l.remaining / l.total));
        c.fillStyle = 'rgba(255,255,255,0.15)';
        c.fillRect(x + 10 * s, y + h - 6 * s, w - 20 * s, 3 * s);
        c.fillStyle = l.color;
        c.fillRect(x + 10 * s, y + h - 6 * s, (w - 20 * s) * f, 3 * s);
        // سهم صغير
        c.beginPath();
        c.moveTo(l.x - 7 * s, y + h);
        c.lineTo(l.x + 7 * s, y + h);
        c.lineTo(l.x, y + h + 8 * s);
        c.fillStyle = l.color;
        c.fill();
        c.globalAlpha = 1;
      }

    // عداد الأوساخ
    if (cfg.dirt) {
      const target = Math.max(0, Math.round(st.dirt));
      if (target > this.shownDirt + 1) this.dirtPulse = 1;
      this.shownDirt += (target - this.shownDirt) * 0.35;
      if (Math.abs(target - this.shownDirt) < 1) this.shownDirt = target;
      this.dirtPulse *= 0.92;
      c.textAlign = 'center';
      this.stroked('DIRT LEFT', W / 2, 44 * s, 30 * s, '#ffffff', '#0b0d0c', 900, 0.22);
      const sc = 1 + this.dirtPulse * 0.12;
      c.save();
      c.translate(W / 2, 112 * s);
      c.scale(sc, sc);
      this.stroked(Math.round(this.shownDirt).toLocaleString('en-US'), 0, 0, 104 * s, this.dirtPulse > 0.2 ? '#ff8a65' : '#a8ff78', '#0b0d0c', 900, 0.17);
      c.restore();
    }
    if (cfg.level) {
      c.textAlign = 'center';
      this.stroked(`LEVEL ${st.level} · ${st.levelEn}`, W / 2, 178 * s, 24 * s, '#ffffff', '#0b0d0c', 800, 0.2);
      if (st.nextName) this.stroked(`التالي: ${st.nextName}`, W / 2, 210 * s, 18 * s, '#d8f5c8', '#0b0d0c', 700, 0.2);
    }
    // شارة الفوز (يسار) والمساعدون + التلقائي (يمين)
    let ly = 36 * s;
    if (cfg.wins) {
      this.pill(24 * s, ly, 150 * s, 50 * s, 'rgba(10,12,12,0.72)', '#ffd54f');
      this.trophy(52 * s, ly + 25 * s, 18 * s);
      c.textAlign = 'left';
      c.fillStyle = '#ffd54f';
      c.font = `900 ${Math.round(26 * s)}px ${FONT}`;
      c.fillText(`× ${st.wins}`, 78 * s, ly + 27 * s);
      ly += 60 * s;
    }
    let ry = 36 * s;
    if (cfg.helpers) {
      this.pill(W - 214 * s, ry, 190 * s, 50 * s, 'rgba(10,12,12,0.72)', '#2ee6a8');
      c.textAlign = 'right';
      c.fillStyle = '#fff';
      c.font = `800 ${Math.round(19 * s)}px ${FONT}`;
      c.fillText(`مساعدون ${st.helpers}${st.queued ? ` +${st.queued}` : ''}`, W - 40 * s, ry + 27 * s);
      ry += 60 * s;
    }
    if (cfg.auto) {
      this.pill(W - 214 * s, ry, 190 * s, 44 * s, st.auto ? 'rgba(18,161,80,0.9)' : 'rgba(10,12,12,0.72)', st.auto ? undefined : 'rgba(255,255,255,0.35)');
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.font = `800 ${Math.round(17 * s)}px ${FONT}`;
      c.fillText(st.auto ? 'AUTO CLEANING' : 'تحكم يدوي', W - 119 * s, ry + 23 * s);
      ry += 54 * s;
    }
    // آخر داعم (أسفل اليسار)
    if (cfg.lastSupporter && st.last) {
      const y = H - 90 * s;
      this.pill(24 * s, y, 330 * s, 62 * s, 'rgba(10,12,12,0.78)', '#ffd54f');
      this.avatar(58 * s, y + 31 * s, 23 * s, st.last.name, st.last.avatar, cfg.avatars);
      c.textAlign = 'left';
      c.fillStyle = '#ffd54f';
      c.font = `700 ${Math.round(13 * s)}px ${FONT}`;
      c.fillText('آخر داعم', 92 * s, y + 18 * s);
      c.fillStyle = '#fff';
      c.font = `800 ${Math.round(18 * s)}px ${FONT}`;
      c.fillText(st.last.name.slice(0, 16), 92 * s, y + 40 * s, 170 * s);
      this.icon(322 * s, y + 31 * s, 36 * s, st.last.icon, st.last.image);
    }
    // هدف الفعالية
    if (cfg.goal && st.goal) {
      const y = ly + 10 * s;
      this.pill(24 * s, y, 260 * s, 56 * s, 'rgba(10,12,12,0.78)', '#2ee6a8');
      this.icon(56 * s, y + 28 * s, 36 * s, st.goal.icon, st.goal.image);
      const f = Math.min(1, st.goal.count / Math.max(1, st.goal.target));
      c.fillStyle = 'rgba(255,255,255,0.15)';
      c.fillRect(84 * s, y + 36 * s, 180 * s, 8 * s);
      c.fillStyle = f >= 1 ? '#ffd54f' : '#2ee6a8';
      c.fillRect(84 * s, y + 36 * s, 180 * s * f, 8 * s);
      c.textAlign = 'left';
      c.fillStyle = '#fff';
      c.font = `800 ${Math.round(17 * s)}px ${FONT}`;
      c.fillText(`${st.goal.count} / ${st.goal.target}`, 84 * s, y + 20 * s);
    }
    if (st.fps > 0) {
      c.textAlign = 'right';
      c.fillStyle = st.fps >= 55 ? '#69f0ae' : st.fps >= 40 ? '#ffd54f' : '#ff5252';
      c.font = `700 ${Math.round(16 * s)}px ${FONT}`;
      c.fillText(`${Math.round(st.fps)} FPS`, W - 24 * s, H - 24 * s);
    }

    // إشعارات الدعم (يمين)
    let ty = ry + 10 * s;
    for (const t of this.toasts) {
      const age = now - t.t0;
      if (age > 5) continue;
      const a = Math.min(1, age * 5) * Math.min(1, (5 - age) * 2);
      c.globalAlpha = a;
      const x = W - 24 * s - 300 * s + (1 - Math.min(1, age * 4)) * 60 * s;
      this.pill(x, ty, 300 * s, 50 * s, 'rgba(10,12,12,0.8)', t.color);
      this.avatar(x + 278 * s, ty + 25 * s, 18 * s, t.name, t.avatar, cfg.avatars);
      c.textAlign = 'right';
      c.fillStyle = '#fff';
      c.font = `800 ${Math.round(15 * s)}px ${FONT}`;
      c.fillText(t.name.slice(0, 14), x + 252 * s, ty + 18 * s, 150 * s);
      c.fillStyle = '#cfd6dc';
      c.font = `600 ${Math.round(13 * s)}px ${FONT}`;
      c.fillText(t.text.slice(0, 28), x + 252 * s, ty + 36 * s, 190 * s);
      this.icon(x + 28 * s, ty + 25 * s, 30 * s, t.icon, t.image);
      ty += 58 * s;
      c.globalAlpha = 1;
    }

    // تنبيه SUPER CLEAN
    if (this.alert) {
      const age = now - this.alert.t0;
      if (age > 4.5) this.alert = null;
      else {
        const a = Math.min(1, age * 4) * Math.min(1, (4.5 - age) * 2);
        c.globalAlpha = a;
        const w = 620 * s, h = 150 * s;
        const x = W / 2 - w / 2, y = H * 0.24;
        const g = c.createLinearGradient(x, y, x + w, y);
        g.addColorStop(0, '#0f3d2a');
        g.addColorStop(0.5, '#12a150');
        g.addColorStop(1, '#0f3d2a');
        c.beginPath();
        c.roundRect(x, y, w, h, 26 * s);
        c.fillStyle = g;
        c.fill();
        c.lineWidth = 4 * s;
        c.strokeStyle = '#ffd54f';
        c.stroke();
        this.avatar(x + w - 70 * s, y + h / 2, 46 * s, this.alert.name, this.alert.avatar, cfg.avatars);
        this.icon(x + 70 * s, y + h / 2, 84 * s, this.alert.icon, this.alert.image);
        c.textAlign = 'center';
        this.stroked(this.alert.title, W / 2, y + 52 * s, 50 * s, '#ffffff', '#0b2a1c', 900, 0.14);
        c.fillStyle = '#fff6c2';
        c.font = `800 ${Math.round(22 * s)}px ${FONT}`;
        c.fillText(`${this.alert.name} • ${this.alert.giftName}`, W / 2, y + 108 * s, w - 260 * s);
        c.globalAlpha = 1;
      }
    }

    // لافتات وسط الشاشة
    for (const b of this.banners) {
      const age = now - b.t0;
      if (age > b.dur) continue;
      const a = Math.min(1, age * 4) * Math.min(1, (b.dur - age) * 2.5);
      const pop = 1 + Math.max(0, 0.25 - age) * 1.6;
      c.save();
      c.globalAlpha = a;
      c.translate(W / 2, H * 0.44);
      c.scale(pop, pop);
      c.textAlign = 'center';
      this.stroked(b.title, 0, 0, 92 * s, b.color, '#0b0d0c', 900, 0.14);
      if (b.sub) this.stroked(b.sub, 0, 78 * s, 34 * s, '#ffffff', '#0b0d0c', 800, 0.18);
      c.restore();
    }
    this.banners = this.banners.filter((b) => now - b.t0 < b.dur);

    // العد التنازلي الكبير
    if (st.countdown !== null) {
      const n = st.countdown;
      const fr = st.countdownFrac;
      const pop = 1 + (1 - fr) * 0.35;
      c.save();
      c.translate(W / 2, H * 0.5);
      c.beginPath();
      c.arc(0, 0, 150 * s, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr);
      c.lineWidth = 16 * s;
      c.strokeStyle = n <= 3 ? '#ff5252' : '#a8ff78';
      c.stroke();
      c.scale(pop, pop);
      c.textAlign = 'center';
      this.stroked(String(n), 0, 6 * s, 210 * s, n <= 3 ? '#ff8a80' : '#a8ff78', '#0b0d0c', 900, 0.12);
      c.restore();
      c.textAlign = 'center';
      this.stroked('المكان نظيف! الفوز بعد العد', W / 2, H * 0.5 + 200 * s, 34 * s, '#ffffff', '#0b0d0c', 800, 0.2);
    }
    if (st.paused) {
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      this.stroked('إيقاف مؤقت', W / 2, H / 2, 80 * s, '#ffffff');
    }
  }
  private trophy(x: number, y: number, r: number) {
    const c = this.ctx;
    c.fillStyle = '#ffd54f';
    c.beginPath();
    c.moveTo(x - r, y - r);
    c.lineTo(x + r, y - r);
    c.quadraticCurveTo(x + r, y + r * 0.4, x, y + r * 0.5);
    c.quadraticCurveTo(x - r, y + r * 0.4, x - r, y - r);
    c.fill();
    c.fillRect(x - r * 0.15, y + r * 0.45, r * 0.3, r * 0.4);
    c.fillRect(x - r * 0.55, y + r * 0.82, r * 1.1, r * 0.22);
    c.lineWidth = r * 0.18;
    c.strokeStyle = '#ffd54f';
    c.beginPath();
    c.arc(x - r, y - r * 0.4, r * 0.45, Math.PI * 0.5, Math.PI * 1.5);
    c.arc(x + r, y - r * 0.4, r * 0.45, -Math.PI * 0.5, Math.PI * 0.5);
    c.stroke();
  }
}
