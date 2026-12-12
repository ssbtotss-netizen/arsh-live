import type { EffectCommand } from '@batoot/shared';
import { clamp, glowSprite, label, makeCanvas, rand } from './kit/fx';
import { DIFFICULTY_MUL, type GameContext, type GameInstance, type GameModule } from './kit/types';

type ZType = 'walker' | 'runner' | 'brute' | 'boss';
interface Z {
  x: number;
  y: number;
  hp: number;
  max: number;
  sp: number;
  r: number;
  type: ZType;
  tag?: string;
  av?: string;
  hitT: number;
  wob: number;
}
interface B {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  dmg: number;
}
interface Unit {
  x: number;
  y: number;
  t: number;
  tag: string;
  av?: string;
  cd: number;
  a: number;
}

const WAVES = 10;
const ZSTAT: Record<ZType, { hp: number; sp: number; r: number }> = {
  walker: { hp: 3, sp: 70, r: 17 },
  runner: { hp: 2, sp: 135, r: 14 },
  brute: { hp: 10, sp: 52, r: 25 },
  boss: { hp: 140, sp: 46, r: 48 },
};

export const zombieEscape: GameModule = {
  meta: {
    id: 'zombie-escape',
    name: { ar: 'الهروب من الزومبي', en: 'Zombie Escape' },
    tagline: { ar: 'اصمد 10 موجات حتى تصل المروحية', en: 'Survive 10 waves until the chopper lands' },
    accent: '#B46BFF',
    controls: {
      ar: 'WASD / الأسهم أو العصا اليسرى للحركة • التصويب تلقائي، أو بالفأرة/العصا اليمنى • P إيقاف • R إعادة • F ملء الشاشة',
      en: 'WASD / arrows or left stick to move • auto-aim, or mouse / right stick • P pause • R restart • F fullscreen',
    },
    effects: [
      { id: 'horde', team: 'saboteurs', name: { ar: 'جحافل زومبي', en: 'Zombie horde' }, description: { ar: 'زومبي بأسماء المرسلين', en: 'Zombies named after senders' }, defaultDurationMs: 0 },
      { id: 'boss', team: 'saboteurs', name: { ar: 'زعيم الزومبي', en: 'Zombie boss' }, description: { ar: 'زعيم ضخم', en: 'A huge boss' }, defaultDurationMs: 0 },
      { id: 'darkness', team: 'saboteurs', name: { ar: 'ظلام', en: 'Darkness' }, description: { ar: 'رؤية محدودة', en: 'Limited vision' }, defaultDurationMs: 7000 },
      { id: 'frenzy', team: 'saboteurs', name: { ar: 'هيجان', en: 'Frenzy' }, description: { ar: 'زومبي أسرع', en: 'Faster zombies' }, defaultDurationMs: 6000 },
      { id: 'heal', team: 'helpers', name: { ar: 'حقيبة إسعاف', en: 'Medkit' }, description: { ar: 'استعادة الصحة', en: 'Restore health' }, defaultDurationMs: 0 },
      { id: 'rapid', team: 'helpers', name: { ar: 'إطلاق سريع', en: 'Rapid fire' }, description: { ar: 'مضاعفة سرعة الإطلاق', en: 'Double fire rate' }, defaultDurationMs: 6000 },
      { id: 'shotgun', team: 'helpers', name: { ar: 'رشاش متفرق', en: 'Shotgun' }, description: { ar: 'طلقات متفرقة', en: 'Spread shots' }, defaultDurationMs: 7000 },
      { id: 'turret', team: 'helpers', name: { ar: 'برج دفاع', en: 'Turret' }, description: { ar: 'برج يحمل اسم المرسل', en: 'A turret named after the sender' }, defaultDurationMs: 12000 },
      { id: 'ally', team: 'helpers', name: { ar: 'جندي حليف', en: 'Ally soldier' }, description: { ar: 'إضافة شخصية تقاتل معك', en: 'Adds a character that fights with you' }, defaultDurationMs: 15000 },
      { id: 'freeze', team: 'helpers', name: { ar: 'تجميد', en: 'Freeze' }, description: { ar: 'تجميد كل الزومبي', en: 'Freezes all zombies' }, defaultDurationMs: 3000 },
      { id: 'airstrike', team: 'helpers', name: { ar: 'ضربة جوية', en: 'Airstrike' }, description: { ar: 'حدث ضخم يمسح الشاشة', en: 'Huge event that clears the screen' }, defaultDurationMs: 0 },
    ],
    presets: [
      {
        id: 'teams',
        name: { ar: 'مساعدون ضد مخربين', en: 'Helpers vs Saboteurs' },
        teams: { enabled: true, mode: 'comment' },
        rules: [
          { id: 's-rose', team: 'saboteurs', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'horde', strength: 1 }, priority: 5 },
          { id: 'h-rose', team: 'helpers', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'rapid', durationMs: 3000 }, priority: 5 },
          { id: 'heart-heal', trigger: { kind: 'gift', gift: 'Heart' }, effect: { id: 'heal' }, priority: 6 },
          { id: 's-star', team: 'saboteurs', trigger: { kind: 'gift', gift: 'Star' }, effect: { id: 'frenzy' }, priority: 6 },
          { id: 'h-star', team: 'helpers', trigger: { kind: 'gift', gift: 'Star' }, effect: { id: 'shotgun' }, priority: 6 },
          { id: 'crown-turret', team: 'helpers', trigger: { kind: 'gift', gift: 'Crown' }, effect: { id: 'turret' }, priority: 7 },
          { id: 'crown-dark', team: 'saboteurs', trigger: { kind: 'gift', gift: 'Crown' }, effect: { id: 'darkness' }, priority: 7 },
          { id: 'rocket-boss', team: 'saboteurs', trigger: { kind: 'gift', minValue: 500 }, effect: { id: 'boss' }, priority: 9, cooldownMs: 15000 },
          { id: 'lion-air', team: 'helpers', trigger: { kind: 'gift', minValue: 500 }, effect: { id: 'airstrike' }, priority: 10, cooldownMs: 10000 },
          { id: 'taps-freeze', trigger: { kind: 'likes', every: 1000 }, effect: { id: 'freeze' }, priority: 7 },
          { id: 'follow-ally', trigger: { kind: 'follow' }, effect: { id: 'ally' }, priority: 5, cooldownMs: 3000 },
        ],
      },
      {
        id: 'classic',
        name: { ar: 'كلاسيك', en: 'Classic' },
        rules: [
          { id: 'rose-horde', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'horde' }, priority: 5 },
          { id: 'heart-heal', trigger: { kind: 'gift', gift: 'Heart' }, effect: { id: 'heal' }, priority: 6 },
          { id: 'star-rapid', trigger: { kind: 'gift', gift: 'Star' }, effect: { id: 'rapid' }, priority: 6 },
          { id: 'crown-turret', trigger: { kind: 'gift', gift: 'Crown' }, effect: { id: 'turret' }, priority: 7 },
          { id: 'rocket-boss', trigger: { kind: 'gift', gift: 'Rocket' }, effect: { id: 'boss' }, priority: 9, cooldownMs: 15000 },
          { id: 'dragon-dark', trigger: { kind: 'gift', gift: 'Dragon' }, effect: { id: 'darkness' }, priority: 7 },
          { id: 'lion-air', trigger: { kind: 'gift', gift: 'Lion' }, effect: { id: 'airstrike' }, priority: 10 },
          { id: 'taps-freeze', trigger: { kind: 'likes', every: 1000 }, effect: { id: 'freeze' }, priority: 7 },
          { id: 'follow-ally', trigger: { kind: 'follow' }, effect: { id: 'ally' }, priority: 5, cooldownMs: 3000 },
        ],
      },
    ],
  },

  create(ctx: GameContext): GameInstance {
    let ground: HTMLCanvasElement | null = null;
    let groundKey = '';
    const p = { x: 0, y: 0, hp: 100, a: 0, cd: 0 };
    let zs: Z[] = [];
    let bs: B[] = [];
    let turrets: Unit[] = [];
    let allies: Unit[] = [];
    let goo: { x: number; y: number; r: number; a: number }[] = [];
    let wave = 1;
    let toSpawn = 0;
    let spawnT = 0;
    let breakT = 0;
    let phase: 'intro' | 'fight' | 'break' | 'extract' | 'win' | 'loss' = 'intro';
    let phaseT = 3;
    let score = 0;
    let kills = 0;
    const t = { rapid: 0, shotgun: 0, dark: 0, frenzy: 0, freeze: 0 };
    let heli = { y: -200, t: 0 };
    let flash = 0;
    let lastPointer = { x: -1, y: -1, at: 0 };

    const W = () => ctx.view.w;
    const H = () => ctx.view.h;
    const mul = () => DIFFICULTY_MUL[ctx.difficulty];

    function buildGround() {
      const key = `${W()}x${H()}`;
      if (ground && groundKey === key) return;
      groundKey = key;
      ground = makeCanvas(W(), H());
      const g = ground.getContext('2d')!;
      g.fillStyle = '#0c0e12';
      g.fillRect(0, 0, W(), H());
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = `rgba(${150 + Math.random() * 60},${150 + Math.random() * 60},${170 + Math.random() * 60},${Math.random() * 0.05})`;
        g.fillRect(Math.random() * W(), Math.random() * H(), rand(1, 4), rand(1, 4));
      }
      g.strokeStyle = 'rgba(180,107,255,0.06)';
      g.lineWidth = 1;
      for (let x = 0; x < W(); x += 64) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H());
        g.stroke();
      }
      for (let y = 0; y < H(); y += 64) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W(), y);
        g.stroke();
      }
      g.strokeStyle = 'rgba(0,0,0,0.6)';
      g.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        let x = Math.random() * W();
        let y = Math.random() * H();
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 6; k++) g.lineTo((x += rand(-30, 30)), (y += rand(-30, 30)));
        g.stroke();
      }
      const vg = g.createRadialGradient(W() / 2, H() / 2, Math.min(W(), H()) * 0.3, W() / 2, H() / 2, Math.max(W(), H()) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.7)');
      g.fillStyle = vg;
      g.fillRect(0, 0, W(), H());
    }

    function reset() {
      p.x = W() / 2;
      p.y = H() / 2;
      p.hp = 100;
      p.cd = 0;
      zs = [];
      bs = [];
      turrets = [];
      allies = [];
      goo = [];
      wave = 1;
      score = 0;
      kills = 0;
      for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] = 0;
      phase = 'intro';
      phaseT = 3;
      heli = { y: -200, t: 0 };
      startWave();
      buildGround();
    }

    function startWave() {
      toSpawn = Math.round((6 + wave * 4) * (0.7 + 0.3 * mul()));
      spawnT = 0.5;
      if (wave === 5 || wave === 10) spawnZ('boss', ctx.t({ ar: 'الزعيم', en: 'Boss' }));
    }

    function edgePoint() {
      const side = Math.floor(rand(0, 4));
      if (side === 0) return { x: rand(0, W()), y: -40 };
      if (side === 1) return { x: W() + 40, y: rand(0, H()) };
      if (side === 2) return { x: rand(0, W()), y: H() + 40 };
      return { x: -40, y: rand(0, H()) };
    }

    function spawnZ(type: ZType, tag?: string, av?: string) {
      const s = ZSTAT[type];
      const e = edgePoint();
      const hp = Math.round(s.hp * (1 + (wave - 1) * 0.12) * (type === 'boss' ? 0.8 + 0.2 * mul() : 1));
      zs.push({ x: e.x, y: e.y, hp, max: hp, sp: s.sp * rand(0.9, 1.15) * (0.85 + 0.15 * mul()), r: s.r, type, tag, av, hitT: 0, wob: rand(0, 6) });
      if (zs.length > 220) zs.splice(0, zs.length - 220);
    }

    function nearest(x: number, y: number, range: number) {
      let best: Z | undefined;
      let bd = range * range;
      for (const z of zs) {
        const d = (z.x - x) ** 2 + (z.y - y) ** 2;
        if (d < bd) (bd = d), (best = z);
      }
      return best;
    }

    function shoot(x: number, y: number, a: number, dmg = 1, spread = 0) {
      const sp = 900;
      bs.push({ x: x + Math.cos(a) * 22, y: y + Math.sin(a) * 22, vx: Math.cos(a + spread) * sp, vy: Math.sin(a + spread) * sp, life: 0.8, dmg });
    }

    function kill(z: Z) {
      kills++;
      score += z.type === 'boss' ? 500 : z.type === 'brute' ? 30 : 10;
      ctx.fx.burst(z.x, z.y, z.type === 'boss' ? '#C77DFF' : '#7DFF6B', z.type === 'boss' ? 70 : 16, z.type === 'boss' ? 420 : 220);
      goo.push({ x: z.x, y: z.y, r: z.r * rand(1, 1.6), a: 0.55 });
      if (goo.length > 80) goo.shift();
      if (z.type === 'boss') {
        ctx.audio.play('explosion');
        ctx.fx.shake(14, 0.5);
        ctx.banner(ctx.t({ ar: 'سقط الزعيم!', en: 'Boss down!' }), '#C77DFF', '+500');
      } else ctx.audio.play('hit');
    }

    function damagePlayer(n: number) {
      if (phase !== 'fight' && phase !== 'break') return;
      p.hp -= n * mul();
      if (p.hp <= 0) {
        p.hp = 0;
        phase = 'loss';
        ctx.audio.play('lose');
        ctx.banner(ctx.t({ ar: 'سقطت!', en: 'You fell!' }), '#FF4D6D', `${ctx.t({ ar: 'الموجة', en: 'Wave' })} ${wave} • ${score}`);
        ctx.finish('loss');
      }
    }

    function tag(cmd: EffectCommand) {
      return cmd.by[0]?.name ?? '';
    }

    const api: GameInstance = {
      reset,
      resize() {
        buildGround();
        p.x = clamp(p.x, 30, W() - 30);
        p.y = clamp(p.y, 30, H() - 30);
      },
      clearEffects() {
        for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] = 0;
        turrets = [];
        allies = [];
        zs = zs.filter((z) => !z.tag || z.type === 'boss');
      },
      applyEffect(cmd) {
        if (phase === 'win' || phase === 'loss' || phase === 'extract') return false;
        const s = cmd.strength;
        const d = cmd.durationMs / 1000;
        switch (cmd.effect) {
          case 'horde': {
            const n = clamp(Math.round(3 * s), 1, 24);
            for (let i = 0; i < n; i++) spawnZ(i % 4 === 3 ? 'runner' : 'walker', tag(cmd), cmd.by[0]?.avatarUrl);
            ctx.audio.play('groan');
            return true;
          }
          case 'boss': {
            const b = zs.find((z) => z.type === 'boss');
            if (b) {
              b.hp += 40 * s;
              b.max += 40 * s;
            } else spawnZ('boss', tag(cmd), cmd.by[0]?.avatarUrl);
            ctx.audio.play('horn');
            ctx.banner(ctx.t({ ar: 'زعيم الزومبي!', en: 'ZOMBIE BOSS!' }), '#C77DFF', tag(cmd));
            return true;
          }
          case 'darkness':
            t.dark = Math.max(t.dark, d);
            return true;
          case 'frenzy':
            t.frenzy = Math.max(t.frenzy, d);
            ctx.audio.play('groan');
            return true;
          case 'heal': {
            const b = p.hp;
            p.hp = Math.min(100, p.hp + 25 * s);
            ctx.fx.text(p.x, p.y - 40, `+${Math.round(p.hp - b)}`, '#5CFFA3', 28);
            ctx.fx.burst(p.x, p.y, '#5CFFA3', 20, 180);
            ctx.audio.play('heal');
            return true;
          }
          case 'rapid':
            t.rapid = Math.max(t.rapid, d * (0.6 + 0.4 * s));
            ctx.audio.play('chime');
            return true;
          case 'shotgun':
            t.shotgun = Math.max(t.shotgun, d * (0.6 + 0.4 * s));
            ctx.audio.play('chime');
            return true;
          case 'turret':
            if (turrets.length >= 4) turrets.shift();
            turrets.push({ x: clamp(p.x + rand(-90, 90), 40, W() - 40), y: clamp(p.y + rand(-90, 90), 40, H() - 40), t: d, tag: tag(cmd), av: cmd.by[0]?.avatarUrl, cd: 0, a: 0 });
            ctx.audio.play('click');
            return true;
          case 'ally':
            if (allies.length >= 4) allies.shift();
            allies.push({ x: p.x + rand(-60, 60), y: p.y + rand(-60, 60), t: d, tag: tag(cmd), av: cmd.by[0]?.avatarUrl, cd: 0, a: 0 });
            ctx.audio.play('chime');
            return true;
          case 'freeze':
            t.freeze = Math.max(t.freeze, d * Math.min(2, s));
            ctx.audio.play('shield');
            return true;
          case 'airstrike': {
            flash = 1;
            ctx.fx.shake(18, 0.7);
            ctx.audio.play('explosion');
            for (const z of zs) {
              ctx.fx.burst(z.x, z.y, '#FF8A3D', 10, 300);
              if (z.type === 'boss') z.hp -= z.max * 0.4;
              else z.hp = 0;
            }
            for (const z of zs) if (z.hp <= 0) kill(z);
            zs = zs.filter((z) => z.hp > 0);
            ctx.banner(ctx.t({ ar: 'ضربة جوية!', en: 'AIRSTRIKE!' }), '#FF8A3D', tag(cmd));
            return true;
          }
        }
        return false;
      },

      update(dt) {
        const inp = ctx.input;
        flash = Math.max(0, flash - dt * 2);
        for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] = Math.max(0, t[k] - dt);
        for (const gg of goo) gg.a = Math.max(0, gg.a - dt * 0.02);
        if (phase === 'intro') {
          phaseT -= dt;
          if (phaseT <= 0) {
            phase = 'fight';
            ctx.banner(`${ctx.t({ ar: 'الموجة', en: 'Wave' })} ${wave}`, '#B46BFF');
          }
        }
        if (phase === 'win' || phase === 'loss') return;
        // الحركة
        const sp = 260;
        p.x = clamp(p.x + inp.axisX * sp * dt, 24, W() - 24);
        p.y = clamp(p.y + inp.axisY * sp * dt, 24, H() - 24);
        // التصويب
        const pm = inp.pointer;
        if (pm.active && (pm.x !== lastPointer.x || pm.y !== lastPointer.y)) lastPointer = { x: pm.x, y: pm.y, at: performance.now() };
        const manualMouse = performance.now() - lastPointer.at < 1500 || pm.down;
        const target = nearest(p.x, p.y, 560);
        if (Math.hypot(inp.aimX, inp.aimY) > 0.3) p.a = Math.atan2(inp.aimY, inp.aimX);
        else if (manualMouse && pm.active) p.a = Math.atan2(pm.y - p.y, pm.x - p.x);
        else if (target) p.a = Math.atan2(target.y - p.y, target.x - p.x);
        p.cd -= dt;
        const wantFire = phase === 'fight' || phase === 'break' ? !!target || inp.fire : false;
        if (wantFire && p.cd <= 0) {
          if (t.shotgun > 0) {
            for (let i = -2; i <= 2; i++) shoot(p.x, p.y, p.a, 1, i * 0.12);
            p.cd = t.rapid > 0 ? 0.22 : 0.45;
          } else {
            shoot(p.x, p.y, p.a);
            p.cd = t.rapid > 0 ? 0.09 : 0.22;
          }
          ctx.audio.play('shot', 0.6);
        }
        // الأبراج والحلفاء
        for (const u of [...turrets, ...allies]) {
          u.t -= dt;
          u.cd -= dt;
          const isAlly = allies.includes(u);
          if (isAlly) {
            const ang = performance.now() / 900 + allies.indexOf(u) * 1.6;
            u.x += (p.x + Math.cos(ang) * 70 - u.x) * Math.min(1, dt * 3);
            u.y += (p.y + Math.sin(ang) * 70 - u.y) * Math.min(1, dt * 3);
          }
          const z = nearest(u.x, u.y, 480);
          if (z) {
            u.a = Math.atan2(z.y - u.y, z.x - u.x);
            if (u.cd <= 0) {
              shoot(u.x, u.y, u.a);
              u.cd = isAlly ? 0.3 : 0.18;
            }
          }
        }
        turrets = turrets.filter((u) => u.t > 0);
        allies = allies.filter((u) => u.t > 0);
        // الرصاص
        for (const b of bs) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.life -= dt;
          for (const z of zs) {
            if (z.hp <= 0) continue;
            if ((z.x - b.x) ** 2 + (z.y - b.y) ** 2 < z.r * z.r) {
              z.hp -= b.dmg;
              z.hitT = 0.08;
              b.life = 0;
              ctx.fx.burst(b.x, b.y, '#9DFF8A', 3, 120, { life: 0.3 });
              if (z.hp <= 0) kill(z);
              break;
            }
          }
        }
        bs = bs.filter((b) => b.life > 0 && b.x > -20 && b.x < W() + 20 && b.y > -20 && b.y < H() + 20);
        // الزومبي
        const frozen = t.freeze > 0;
        for (const z of zs) {
          z.hitT = Math.max(0, z.hitT - dt);
          if (frozen) continue;
          const a = Math.atan2(p.y - z.y, p.x - z.x);
          const v = z.sp * (t.frenzy > 0 ? 1.55 : 1);
          z.wob += dt * 6;
          z.x += (Math.cos(a) * v + Math.cos(z.wob) * 12) * dt;
          z.y += (Math.sin(a) * v + Math.sin(z.wob) * 12) * dt;
          const d = Math.hypot(p.x - z.x, p.y - z.y);
          if (d < z.r + 16) damagePlayer((z.type === 'boss' ? 32 : z.type === 'brute' ? 18 : 11) * dt);
        }
        // فصل بسيط بين الزومبي
        for (let i = 0; i < zs.length; i++)
          for (let j = i + 1; j < Math.min(zs.length, i + 12); j++) {
            const a = zs[i];
            const b = zs[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 1;
            const min = a.r + b.r;
            if (d < min) {
              const push = (min - d) / 2;
              a.x -= (dx / d) * push;
              a.y -= (dy / d) * push;
              b.x += (dx / d) * push;
              b.y += (dy / d) * push;
            }
          }
        zs = zs.filter((z) => z.hp > 0);
        if (Math.random() < dt * 0.4 && zs.length) ctx.audio.play('groan', 0.5);
        // الموجات
        if (phase === 'fight') {
          spawnT -= dt;
          if (toSpawn > 0 && spawnT <= 0) {
            toSpawn--;
            const r = Math.random();
            spawnZ(wave >= 3 && r < 0.12 ? 'brute' : wave >= 2 && r < 0.35 ? 'runner' : 'walker');
            spawnT = Math.max(0.25, 1.1 - wave * 0.07);
          }
          if (toSpawn <= 0 && zs.length === 0) {
            score += 100;
            if (wave >= WAVES) {
              phase = 'extract';
              heli = { y: -200, t: 0 };
              ctx.audio.play('horn');
              ctx.banner(ctx.t({ ar: 'المروحية في الطريق!', en: 'Chopper inbound!' }), '#39FF88');
            } else {
              phase = 'break';
              breakT = 3;
              ctx.audio.play('levelup');
              ctx.banner(ctx.t({ ar: `اكتملت الموجة ${wave}`, en: `Wave ${wave} cleared` }), '#39FF88', '+100');
            }
          }
        } else if (phase === 'break') {
          breakT -= dt;
          if (breakT <= 0) {
            wave++;
            phase = 'fight';
            startWave();
            ctx.banner(`${ctx.t({ ar: 'الموجة', en: 'Wave' })} ${wave}`, wave === 5 || wave === 10 ? '#C77DFF' : '#B46BFF', wave === 5 || wave === 10 ? ctx.t({ ar: 'موجة الزعيم', en: 'Boss wave' }) : '');
          }
        } else if (phase === 'extract') {
          heli.t += dt;
          heli.y += (H() * 0.3 - heli.y) * Math.min(1, dt * 1.2);
          if (heli.t > 4) {
            phase = 'win';
            score += Math.round(p.hp * 20);
            ctx.audio.play('win');
            ctx.banner(ctx.t({ ar: 'نجوت!', en: 'You escaped!' }), '#39FF88', `${ctx.t({ ar: 'النقاط', en: 'Score' })}: ${score}`);
            ctx.finish('win');
          }
        }
      },

      render(g) {
        buildGround();
        g.drawImage(ground!, 0, 0, W(), H());
        for (const gg of goo) {
          g.fillStyle = `rgba(90,200,80,${gg.a * 0.5})`;
          g.beginPath();
          g.arc(gg.x, gg.y, gg.r, 0, Math.PI * 2);
          g.fill();
        }
        // الأبراج
        for (const u of turrets) {
          g.fillStyle = '#16202a';
          g.fillRect(u.x - 16, u.y - 16, 32, 32);
          g.strokeStyle = '#4FD1FF';
          g.lineWidth = 2;
          g.strokeRect(u.x - 16, u.y - 16, 32, 32);
          g.strokeStyle = '#9BE7FF';
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(u.x, u.y);
          g.lineTo(u.x + Math.cos(u.a) * 26, u.y + Math.sin(u.a) * 26);
          g.stroke();
          label(g, u.tag, u.x, u.y - 30, 14, '#7FE8FF');
        }
        // الزومبي
        for (const z of zs) {
          const body = z.type === 'boss' ? '#5b2a7a' : z.type === 'brute' ? '#3d5a35' : z.type === 'runner' ? '#7aa36a' : '#557a4a';
          g.save();
          g.translate(z.x, z.y);
          const a = Math.atan2(p.y - z.y, p.x - z.x);
          g.rotate(a);
          if (z.type === 'boss') {
            g.globalCompositeOperation = 'lighter';
            g.drawImage(glowSprite('#B46BFF', 64), -z.r * 1.8, -z.r * 1.8, z.r * 3.6, z.r * 3.6);
            g.globalCompositeOperation = 'source-over';
          }
          g.strokeStyle = body;
          g.lineWidth = z.r * 0.35;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(z.r * 0.2, -z.r * 0.6);
          g.lineTo(z.r * 1.2, -z.r * 0.5 + Math.sin(z.wob) * 3);
          g.moveTo(z.r * 0.2, z.r * 0.6);
          g.lineTo(z.r * 1.2, z.r * 0.5 - Math.sin(z.wob) * 3);
          g.stroke();
          g.fillStyle = z.hitT > 0 ? '#ffffff' : t.freeze > 0 ? '#7fb7d6' : body;
          g.beginPath();
          g.arc(0, 0, z.r, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = z.type === 'boss' ? '#FFD23F' : '#FF5A5A';
          g.beginPath();
          g.arc(z.r * 0.45, -z.r * 0.3, z.r * 0.14, 0, Math.PI * 2);
          g.arc(z.r * 0.45, z.r * 0.3, z.r * 0.14, 0, Math.PI * 2);
          g.fill();
          g.restore();
          if (z.type === 'boss' || z.type === 'brute') ctx.hud.bar(g, z.x - z.r, z.y - z.r - 16, z.r * 2, 7, z.hp / z.max, '#C77DFF');
          if (z.tag) label(g, z.type === 'boss' ? `👑 ${z.tag}` : z.tag, z.x, z.y - z.r - (z.type === 'boss' ? 28 : 12), z.type === 'boss' ? 18 : 12, z.type === 'boss' ? '#E0B3FF' : '#C8F5B8');
        }
        // الحلفاء
        for (const u of allies) {
          g.fillStyle = '#123a48';
          g.beginPath();
          g.arc(u.x, u.y, 15, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = '#4FD1FF';
          g.lineWidth = 3;
          g.stroke();
          g.strokeStyle = '#E0F7FF';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(u.x, u.y);
          g.lineTo(u.x + Math.cos(u.a) * 22, u.y + Math.sin(u.a) * 22);
          g.stroke();
          label(g, u.tag, u.x, u.y - 26, 13, '#7FE8FF');
        }
        // الرصاص
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = '#FFF2A8';
        g.lineWidth = 3;
        for (const b of bs) {
          g.beginPath();
          g.moveTo(b.x, b.y);
          g.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
          g.stroke();
        }
        g.restore();
        // اللاعب
        g.save();
        g.translate(p.x, p.y);
        g.globalCompositeOperation = 'lighter';
        g.drawImage(glowSprite('#39FF88', 40), -40, -40, 80, 80);
        g.globalCompositeOperation = 'source-over';
        g.rotate(p.a);
        g.fillStyle = '#0f1a14';
        g.beginPath();
        g.arc(0, 0, 18, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#39FF88';
        g.lineWidth = 3;
        g.stroke();
        g.fillStyle = '#E8EAF2';
        g.fillRect(8, -3, 22, 6);
        g.restore();
        if (p.cd > (t.rapid > 0 ? 0.06 : 0.17) && zs.length) g.drawImage(glowSprite('#FFE58A', 20), p.x + Math.cos(p.a) * 30 - 14, p.y + Math.sin(p.a) * 30 - 14, 28, 28);
        // المروحية
        if (phase === 'extract' || phase === 'win') {
          const hx = W() / 2;
          g.fillStyle = 'rgba(0,0,0,0.35)';
          g.beginPath();
          g.ellipse(hx + 30, heli.y + 60, 70, 30, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#1c2a22';
          g.beginPath();
          g.ellipse(hx, heli.y, 60, 30, 0, 0, Math.PI * 2);
          g.fill();
          g.fillRect(hx + 40, heli.y - 6, 90, 12);
          g.strokeStyle = '#39FF88';
          g.lineWidth = 2;
          g.stroke();
          g.save();
          g.translate(hx, heli.y);
          g.rotate(performance.now() / 40);
          g.strokeStyle = 'rgba(220,255,230,0.6)';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(-110, 0);
          g.lineTo(110, 0);
          g.moveTo(0, -110);
          g.lineTo(0, 110);
          g.stroke();
          g.restore();
        }
        // الظلام
        if (t.dark > 0) {
          const k = Math.min(1, t.dark);
          const m = g.createRadialGradient(p.x, p.y, 90, p.x, p.y, 260);
          m.addColorStop(0, 'rgba(0,0,0,0)');
          m.addColorStop(1, `rgba(0,0,0,${0.94 * k})`);
          g.fillStyle = m;
          g.fillRect(0, 0, W(), H());
        }
        if (flash > 0) {
          g.fillStyle = `rgba(255,200,140,${flash * 0.5})`;
          g.fillRect(0, 0, W(), H());
        }
        // HUD
        const rtl = ctx.lang === 'ar';
        g.direction = rtl ? 'rtl' : 'ltr';
        const v = ctx.view;
        ctx.hud.panel(g, 16, 14, v.w - 32, 60, '#B46BFF');
        label(g, `${ctx.t({ ar: 'الموجة', en: 'Wave' })} ${wave}/${WAVES}`, rtl ? v.w - 34 : 34, 44, 20, '#C9A2FF', rtl ? 'right' : 'left', 800);
        label(g, `${score.toLocaleString('en')}  •  ☠ ${kills}`, v.w / 2, 44, 22, '#fff', 'center', 900);
        ctx.hud.bar(g, rtl ? 34 : v.w - 34 - 220, 34, 220, 20, p.hp / 100, p.hp > 35 ? '#39FF88' : '#FF4D6D', `${Math.ceil(p.hp)}%`);
        const act: [string, number, string][] = [
          [ctx.t({ ar: 'سريع', en: 'Rapid' }), t.rapid, '#FFD23F'],
          [ctx.t({ ar: 'متفرق', en: 'Spread' }), t.shotgun, '#FF8A3D'],
          [ctx.t({ ar: 'تجميد', en: 'Freeze' }), t.freeze, '#7FE8FF'],
          [ctx.t({ ar: 'هيجان', en: 'Frenzy' }), t.frenzy, '#FF4D6D'],
          [ctx.t({ ar: 'ظلام', en: 'Dark' }), t.dark, '#8B90A6'],
        ];
        let ix = rtl ? v.w - 34 : 34;
        for (const [n, tt, c] of act) {
          if (tt <= 0) continue;
          const x = rtl ? ix - 104 : ix;
          ctx.hud.panel(g, x, 82, 104, 28, c);
          label(g, `${n} ${tt.toFixed(1)}`, x + 52, 97, 13, c, 'center', 700);
          ix += rtl ? -112 : 112;
        }
        const rows = ctx.board(v.portrait ? 3 : 5);
        if (v.portrait) ctx.hud.leaderboard(g, 16, v.h - 44 - 34 * Math.max(1, rows.length) - 16, v.w - 32, ctx.t({ ar: 'أقوى المساهمين', en: 'Top contributors' }), rows, rtl, '#C9A2FF');
        else ctx.hud.leaderboard(g, rtl ? 16 : v.w - 246, 130, 230, ctx.t({ ar: 'أقوى المساهمين', en: 'Top contributors' }), rows, rtl, '#C9A2FF');
        if (phase === 'intro') label(g, phaseT > 0.05 ? String(Math.ceil(phaseT)) : '!', v.w / 2, v.h / 2 - 80, 110, '#C9A2FF', 'center', 900);
      },

      state() {
        return {
          running: phase === 'fight' || phase === 'break',
          level: wave,
          levelName: ctx.t({ ar: `الموجة ${wave}`, en: `Wave ${wave}` }),
          score,
          hp: Math.round(p.hp),
          maxHp: 100,
          timeLeftMs: phase === 'break' ? Math.round(breakT * 1000) : undefined,
          goals: [
            { label: ctx.t({ ar: 'الموجات', en: 'Waves' }), current: wave - (phase === 'fight' ? 1 : 0), target: WAVES },
            { label: ctx.t({ ar: 'القتلى', en: 'Kills' }), current: kills, target: 300 },
          ],
        };
      },
    };
    reset();
    return api;
  },
};
