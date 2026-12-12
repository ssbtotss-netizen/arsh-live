import type { PerfMode } from '@batoot/shared';

export const FONT = `"Alexandria Variable", "Alexandria", "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif`;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

export function hashHue(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 360;
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

/** نقطة توهّج مرسومة مسبقاً (أسرع بكثير من shadowBlur في كل إطار) */
const glowCache = new Map<string, HTMLCanvasElement>();
export function glowSprite(color: string, r = 32): HTMLCanvasElement {
  const key = `${color}|${r}`;
  let c = glowCache.get(key);
  if (c) return c;
  c = makeCanvas(r * 2, r * 2);
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, color);
  grd.addColorStop(0.35, color + '88');
  grd.addColorStop(1, color + '00');
  g.fillStyle = grd;
  g.fillRect(0, 0, r * 2, r * 2);
  glowCache.set(key, c);
  return c;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  drag: number;
  grav: number;
  glow: boolean;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  size: number;
}

/** نظام الجسيمات والنصوص العائمة والاهتزاز — يتكيف مع وضع الأداء */
export class Fx {
  private ps: Particle[] = [];
  private texts: FloatText[] = [];
  shakeT = 0;
  shakeMag = 0;
  perf: PerfMode = 'balanced';

  get budget() {
    return this.perf === 'economy' ? 250 : this.perf === 'balanced' ? 700 : 1600;
  }

  burst(x: number, y: number, color: string, n = 20, speed = 240, opts: { size?: number; life?: number; grav?: number; glow?: boolean; spread?: number; dir?: number } = {}) {
    const scale = this.perf === 'economy' ? 0.35 : this.perf === 'balanced' ? 0.7 : 1;
    const count = Math.ceil(n * scale);
    for (let i = 0; i < count && this.ps.length < this.budget; i++) {
      const a = opts.dir !== undefined ? opts.dir + rand(-1, 1) * (opts.spread ?? Math.PI) : rand(0, Math.PI * 2);
      const s = rand(0.3, 1) * speed;
      this.ps.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0,
        max: (opts.life ?? 0.7) * rand(0.6, 1.2),
        size: (opts.size ?? 4) * rand(0.6, 1.3),
        color,
        drag: 2.2,
        grav: opts.grav ?? 0,
        glow: opts.glow ?? true,
      });
    }
  }

  text(x: number, y: number, text: string, color = '#fff', size = 26) {
    if (this.texts.length > 40) this.texts.shift();
    this.texts.push({ x, y, text, color, life: 0, size });
  }

  shake(mag = 8, time = 0.3) {
    if (this.perf === 'economy') mag *= 0.5;
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = Math.max(this.shakeT, time);
  }

  update(dt: number) {
    for (const p of this.ps) {
      p.life += dt;
      p.vx -= p.vx * p.drag * dt;
      p.vy -= p.vy * p.drag * dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.ps = this.ps.filter((p) => p.life < p.max);
    for (const t of this.texts) {
      t.life += dt;
      t.y -= 50 * dt;
    }
    this.texts = this.texts.filter((t) => t.life < 1.3);
    if (this.shakeT > 0) this.shakeT -= dt;
    else this.shakeMag = 0;
  }

  applyShake(g: CanvasRenderingContext2D) {
    if (this.shakeT > 0) g.translate(rand(-1, 1) * this.shakeMag, rand(-1, 1) * this.shakeMag);
  }

  render(g: CanvasRenderingContext2D) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const p of this.ps) {
      const k = 1 - p.life / p.max;
      g.globalAlpha = k;
      if (p.glow && this.perf !== 'economy') {
        const s = glowSprite(p.color, 16);
        const r = p.size * 3;
        g.drawImage(s, p.x - r, p.y - r, r * 2, r * 2);
      } else {
        g.fillStyle = p.color;
        g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    g.restore();
    g.save();
    g.textAlign = 'center';
    for (const t of this.texts) {
      g.globalAlpha = 1 - t.life / 1.3;
      g.font = `800 ${t.size}px ${FONT}`;
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(0,0,0,0.7)';
      g.strokeText(t.text, t.x, t.y);
      g.fillStyle = t.color;
      g.fillText(t.text, t.x, t.y);
    }
    g.restore();
  }

  clear() {
    this.ps = [];
    this.texts = [];
    this.shakeT = 0;
  }
}

/** صور المشاهدين: تُحمّل عند توفرها، وإلا صورة بالأحرف الأولى بلون ثابت لكل اسم */
export class AvatarCache {
  private map = new Map<string, HTMLCanvasElement>();
  get(name: string, url?: string, size = 64): HTMLCanvasElement {
    const key = `${url ?? name}|${size}`;
    const hit = this.map.get(key);
    if (hit) return hit;
    const c = makeCanvas(size, size);
    const g = c.getContext('2d')!;
    const hue = hashHue(name);
    const grd = g.createLinearGradient(0, 0, size, size);
    grd.addColorStop(0, `hsl(${hue} 80% 55%)`);
    grd.addColorStop(1, `hsl(${(hue + 60) % 360} 80% 35%)`);
    g.fillStyle = grd;
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `800 ${size * 0.46}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText([...name.trim()][0] ?? '?', size / 2, size / 2 + size * 0.03);
    if (url) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        g.save();
        g.clearRect(0, 0, size, size);
        g.beginPath();
        g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        g.clip();
        g.drawImage(img, 0, 0, size, size);
        g.restore();
      };
      img.src = url;
    }
    if (this.map.size > 400) this.map.delete(this.map.keys().next().value!);
    this.map.set(key, c);
    return c;
  }
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** نص مع إطار داكن لقراءة واضحة فوق أي خلفية */
export function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = '#fff', align: CanvasTextAlign = 'center', weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.lineWidth = Math.max(3, size / 5);
  g.strokeStyle = 'rgba(5,6,10,0.85)';
  g.lineJoin = 'round';
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
}
