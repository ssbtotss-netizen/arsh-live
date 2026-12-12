import type { Team } from '@batoot/shared';
import { AvatarCache, FONT, clamp, easeOut, glowSprite, label, roundRect } from './fx';

interface Toast {
  text: string;
  color: string;
  avatar?: { name: string; avatarUrl?: string };
  t: number;
}

export interface BoardEntry {
  id: string;
  name: string;
  avatarUrl?: string;
  points: number;
  team?: Team;
}

/** عناصر الواجهة داخل اللعبة: شريط الأحداث، اللافتات، الأشرطة، لوحة الترتيب */
export class Hud {
  toasts: Toast[] = [];
  bannerText = '';
  bannerSub = '';
  bannerColor = '#39FF88';
  bannerT = 0;
  avatars = new AvatarCache();
  showAvatars = true;

  toast(text: string, color = '#E8EAF2', avatar?: Toast['avatar']) {
    this.toasts.unshift({ text, color, avatar, t: 0 });
    if (this.toasts.length > 6) this.toasts.length = 6;
  }

  banner(text: string, color = '#39FF88', sub = '') {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerColor = color;
    this.bannerT = 2.6;
  }

  update(dt: number) {
    for (const t of this.toasts) t.t += dt;
    this.toasts = this.toasts.filter((t) => t.t < 6);
    if (this.bannerT > 0) this.bannerT -= dt;
  }

  /** شريط الأحداث — يظهر في الزاوية بحجم يناسب الطولي والعرضي */
  drawToasts(g: CanvasRenderingContext2D, x: number, y: number, w: number, rtl: boolean) {
    let yy = y;
    for (const t of this.toasts) {
      const a = clamp(Math.min(t.t * 5, (6 - t.t) * 2), 0, 1);
      const h = 40;
      g.save();
      g.globalAlpha = a;
      g.translate(rtl ? (1 - easeOut(t.t * 4)) * 60 : -(1 - easeOut(t.t * 4)) * 60, 0);
      roundRect(g, x, yy, w, h, 12);
      g.fillStyle = 'rgba(10,11,18,0.78)';
      g.fill();
      g.strokeStyle = t.color + '99';
      g.lineWidth = 1.5;
      g.stroke();
      const ax = rtl ? x + w - 24 : x + 24;
      if (t.avatar && this.showAvatars) g.drawImage(this.avatars.get(t.avatar.name, t.avatar.avatarUrl, 64), ax - 14, yy + 6, 28, 28);
      g.direction = rtl ? 'rtl' : 'ltr';
      label(g, t.text, rtl ? x + w - (t.avatar ? 46 : 14) : x + (t.avatar ? 46 : 14), yy + h / 2 + 1, 16, t.color, rtl ? 'right' : 'left', 600);
      g.restore();
      yy += h + 6;
    }
  }

  drawBanner(g: CanvasRenderingContext2D, w: number, h: number) {
    if (this.bannerT <= 0) return;
    const t = 2.6 - this.bannerT;
    const a = clamp(Math.min(t * 4, this.bannerT * 3), 0, 1);
    const s = 0.8 + 0.2 * easeOut(t * 3);
    g.save();
    g.globalAlpha = a;
    g.translate(w / 2, h * 0.36);
    g.scale(s, s);
    const gl = glowSprite(this.bannerColor, 64);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(gl, -w * 0.4, -90, w * 0.8, 180);
    g.globalCompositeOperation = 'source-over';
    label(g, this.bannerText, 0, 0, Math.min(64, w / 11), this.bannerColor, 'center', 900);
    if (this.bannerSub) label(g, this.bannerSub, 0, 52, Math.min(26, w / 26), '#fff', 'center', 600);
    g.restore();
  }

  bar(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, v: number, color: string, text?: string) {
    roundRect(g, x, y, w, h, h / 2);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fill();
    const k = clamp(v, 0, 1);
    if (k > 0) {
      roundRect(g, x, y, Math.max(h, w * k), h, h / 2);
      const grd = g.createLinearGradient(x, y, x + w, y);
      grd.addColorStop(0, color);
      grd.addColorStop(1, '#ffffff');
      g.fillStyle = grd;
      g.globalAlpha = 0.95;
      g.fill();
      g.globalAlpha = 1;
    }
    if (text) label(g, text, x + w / 2, y + h / 2 + 1, h * 0.7, '#fff', 'center', 700);
  }

  panel(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, accent = '#39FF88') {
    roundRect(g, x, y, w, h, 14);
    g.fillStyle = 'rgba(9,10,16,0.72)';
    g.fill();
    g.strokeStyle = accent + '66';
    g.lineWidth = 1.5;
    g.stroke();
  }

  leaderboard(g: CanvasRenderingContext2D, x: number, y: number, w: number, title: string, rows: BoardEntry[], rtl: boolean, accent = '#FFC94D') {
    const rh = 34;
    const h = 44 + Math.max(1, rows.length) * rh;
    this.panel(g, x, y, w, h, accent);
    g.direction = rtl ? 'rtl' : 'ltr';
    label(g, title, x + w / 2, y + 22, 17, accent, 'center', 800);
    if (!rows.length) label(g, '—', x + w / 2, y + 60, 16, '#8B90A6');
    rows.forEach((r, i) => {
      const yy = y + 44 + i * rh;
      const col = r.team === 'saboteurs' ? '#FF4D6D' : r.team === 'helpers' ? '#39FF88' : '#E8EAF2';
      const rank = `${i + 1}`;
      const ax = rtl ? x + w - 44 : x + 44;
      label(g, rank, rtl ? x + w - 16 : x + 16, yy + rh / 2, 15, i === 0 ? '#FFC94D' : '#8B90A6', 'center', 800);
      if (this.showAvatars) g.drawImage(this.avatars.get(r.name, r.avatarUrl, 64), ax - 13, yy + 4, 26, 26);
      label(g, r.name.slice(0, 14), rtl ? x + w - 64 : x + 64, yy + rh / 2, 15, col, rtl ? 'right' : 'left', 600);
      g.font = `800 15px ${FONT}`;
      label(g, String(Math.round(r.points)), rtl ? x + 14 : x + w - 14, yy + rh / 2, 15, '#fff', rtl ? 'left' : 'right', 800);
    });
    return h;
  }
}
