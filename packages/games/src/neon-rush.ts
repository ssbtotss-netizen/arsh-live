import type { EffectCommand } from '@batoot/shared';
import { FONT, clamp, glowSprite, label, makeCanvas, rand, roundRect } from './kit/fx';
import { DIFFICULTY_MUL, type GameContext, type GameInstance, type GameModule, type View } from './kit/types';

const THEMES = [
  { name: { ar: 'مدينة النيون', en: 'Neon City' }, bg: '#07060d', road: '#11121f', line: '#39FF88', side: '#B46BFF' },
  { name: { ar: 'شارع الغروب', en: 'Sunset Strip' }, bg: '#13070f', road: '#1b0e1a', line: '#FF8A3D', side: '#FF3D8B' },
  { name: { ar: 'الطريق الجليدي', en: 'Arctic Drive' }, bg: '#040a11', road: '#0c1623', line: '#7FE8FF', side: '#E6FBFF' },
  { name: { ar: 'الجحيم', en: 'Inferno' }, bg: '#110503', road: '#1b0c09', line: '#FF4D2E', side: '#FFC94D' },
  { name: { ar: 'المجرة', en: 'Galaxy' }, bg: '#05040f', road: '#0f0d21', line: '#9B7BFF', side: '#4FD1FF' },
];
const LEVEL_M = 1200;
const LEVELS = 10;
const LANES = 4;

type ObKind = 'barrier' | 'cone' | 'oil' | 'barrel' | 'traffic' | 'coin';
interface Ob {
  kind: ObKind;
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  color?: string;
  tag?: string;
  near?: boolean;
  dead?: boolean;
  vx?: number;
}
interface Meteor {
  x: number;
  y: number;
  r: number;
  t: number;
}

const carCache = new Map<string, HTMLCanvasElement>();
function carSprite(color: string, w: number, h: number, truck = false): HTMLCanvasElement {
  const key = `${color}|${w}|${h}|${truck}`;
  const hit = carCache.get(key);
  if (hit) return hit;
  const pad = 26;
  const c = makeCanvas(w + pad * 2, h + pad * 2);
  const g = c.getContext('2d')!;
  g.translate(pad, pad);
  // توهّج سفلي
  g.shadowColor = color;
  g.shadowBlur = 22;
  roundRect(g, 2, 6, w - 4, h - 12, 10);
  g.fillStyle = color + '55';
  g.fill();
  g.shadowBlur = 0;
  const body = g.createLinearGradient(0, 0, w, 0);
  body.addColorStop(0, '#0b0c14');
  body.addColorStop(0.5, color);
  body.addColorStop(1, '#0b0c14');
  roundRect(g, 4, 0, w - 8, h, truck ? 6 : 14);
  g.fillStyle = body;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1.5;
  g.stroke();
  if (truck) {
    g.fillStyle = '#0d0e18';
    roundRect(g, 8, h * 0.28, w - 16, h * 0.68, 4);
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(12, h * 0.34 + i * h * 0.15);
      g.lineTo(w - 12, h * 0.34 + i * h * 0.15);
      g.stroke();
    }
    g.fillStyle = 'rgba(160,220,255,0.75)';
    roundRect(g, 10, h * 0.05, w - 20, h * 0.14, 4);
    g.fill();
  } else {
    g.fillStyle = 'rgba(150,210,255,0.8)';
    roundRect(g, 10, h * 0.2, w - 20, h * 0.2, 6);
    g.fill();
    g.fillStyle = 'rgba(10,12,20,0.9)';
    roundRect(g, 10, h * 0.42, w - 20, h * 0.3, 6);
    g.fill();
    g.fillStyle = 'rgba(150,210,255,0.5)';
    roundRect(g, 12, h * 0.74, w - 24, h * 0.1, 4);
    g.fill();
  }
  g.fillStyle = '#FFF6C9';
  g.fillRect(8, 1, 10, 4);
  g.fillRect(w - 18, 1, 10, 4);
  g.fillStyle = '#FF2E55';
  g.fillRect(8, h - 5, 12, 4);
  g.fillRect(w - 20, h - 5, 12, 4);
  carCache.set(key, c);
  return c;
}

export const neonRush: GameModule = {
  meta: {
    id: 'neon-rush',
    name: { ar: 'سباق النيون', en: 'Neon Rush' },
    tagline: { ar: 'تفادى عوائق المخربين واستغل نيترو المساعدين حتى خط النهاية', en: 'Dodge saboteur traps and ride helper nitro to the finish' },
    accent: '#39FF88',
    controls: { ar: 'الأسهم / A-D أو عصا التحكم للتوجيه • Shift للفرامل • P إيقاف • R إعادة • F ملء الشاشة', en: 'Arrows / A-D or stick to steer • Shift brake • P pause • R restart • F fullscreen' },
    effects: [
      { id: 'obstacle', team: 'saboteurs', name: { ar: 'ظهور عائق', en: 'Obstacle' }, description: { ar: 'حواجز باسم المرسل', en: 'Barriers tagged with the sender' }, defaultDurationMs: 0 },
      { id: 'oil', team: 'saboteurs', name: { ar: 'بقعة زيت', en: 'Oil slick' }, description: { ar: 'تنزلق السيارة', en: 'Makes the car slide' }, defaultDurationMs: 0 },
      { id: 'slow', team: 'saboteurs', name: { ar: 'طين لزج', en: 'Mud' }, description: { ar: 'إبطاء السرعة', en: 'Slows you down' }, defaultDurationMs: 5000 },
      { id: 'reverse', team: 'saboteurs', name: { ar: 'عكس التحكم', en: 'Reverse controls' }, description: { ar: 'اليمين يصير يسار', en: 'Left becomes right' }, defaultDurationMs: 4000 },
      { id: 'fog', team: 'saboteurs', name: { ar: 'ضباب', en: 'Fog' }, description: { ar: 'رؤية محدودة', en: 'Limited vision' }, defaultDurationMs: 6000 },
      { id: 'boss', team: 'saboteurs', name: { ar: 'شاحنة الزعيم', en: 'Boss truck' }, description: { ar: 'زعيم يرمي البراميل', en: 'Boss throws barrels' }, defaultDurationMs: 12000 },
      { id: 'mega', team: 'saboteurs', name: { ar: 'عاصفة نيازك', en: 'Meteor storm' }, description: { ar: 'حدث ضخم', en: 'Huge event' }, defaultDurationMs: 8000 },
      { id: 'boost', team: 'helpers', name: { ar: 'نيترو', en: 'Nitro' }, description: { ar: 'زيادة السرعة ونقاط مضاعفة', en: 'Speed and double points' }, defaultDurationMs: 4000 },
      { id: 'heal', team: 'helpers', name: { ar: 'إصلاح', en: 'Repair' }, description: { ar: 'استعادة الصحة', en: 'Restore health' }, defaultDurationMs: 0 },
      { id: 'shield', team: 'helpers', name: { ar: 'درع', en: 'Shield' }, description: { ar: 'يمتص الاصطدامات', en: 'Absorbs crashes' }, defaultDurationMs: 8000 },
      { id: 'ghost', team: 'helpers', name: { ar: 'وضع الشبح', en: 'Ghost mode' }, description: { ar: 'قدرة خاصة: اختراق العوائق', en: 'Special: pass through everything' }, defaultDurationMs: 5000 },
      { id: 'ally', team: 'helpers', name: { ar: 'سيارة حليفة', en: 'Ally car' }, description: { ar: 'تحطم العوائق أمامك', en: 'Smashes obstacles ahead' }, defaultDurationMs: 10000 },
      { id: 'coins', team: 'helpers', name: { ar: 'مطر العملات', en: 'Coin rain' }, description: { ar: 'نقاط إضافية', en: 'Bonus points' }, defaultDurationMs: 0 },
    ],
    presets: [
      {
        id: 'classic',
        name: { ar: 'كلاسيك', en: 'Classic' },
        rules: [
          { id: 'rose-obstacle', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'obstacle' }, priority: 4 },
          { id: 'ten-roses-boost', trigger: { kind: 'gift', gift: 'Rose', every: 10 }, effect: { id: 'boost', durationMs: 4000 }, priority: 6 },
          { id: 'heart-heal', trigger: { kind: 'gift', gift: 'Heart' }, effect: { id: 'heal' }, priority: 6 },
          { id: 'star-shield', trigger: { kind: 'gift', gift: 'Star' }, effect: { id: 'shield', durationMs: 8000 }, priority: 6 },
          { id: 'crown-oil', trigger: { kind: 'gift', gift: 'Crown' }, effect: { id: 'oil' }, priority: 5 },
          { id: 'rocket-boss', trigger: { kind: 'gift', gift: 'Rocket' }, effect: { id: 'boss', durationMs: 12000 }, priority: 9, cooldownMs: 15000 },
          { id: 'dragon-fog', trigger: { kind: 'gift', gift: 'Dragon' }, effect: { id: 'fog', durationMs: 6000 }, priority: 7 },
          { id: 'lion-mega', trigger: { kind: 'gift', gift: 'Lion' }, effect: { id: 'mega', durationMs: 8000, strength: 2 }, priority: 10, cooldownMs: 20000 },
          { id: 'universe-coins', trigger: { kind: 'gift', gift: 'Universe' }, effect: { id: 'coins', strength: 3 }, priority: 8 },
          { id: 'taps-ghost', trigger: { kind: 'likes', every: 1000 }, effect: { id: 'ghost', durationMs: 5000 }, priority: 7 },
          { id: 'follow-ally', trigger: { kind: 'follow' }, effect: { id: 'ally', durationMs: 10000 }, priority: 5, cooldownMs: 3000 },
          { id: 'nitro-cmd', trigger: { kind: 'comment', command: '!نيترو', match: 'exact' }, effect: { id: 'boost', durationMs: 1500, strength: 0.5 }, priority: 3, cooldownMs: 10000 },
        ],
      },
      {
        id: 'teams',
        name: { ar: 'مساعدون ضد مخربين', en: 'Helpers vs Saboteurs' },
        teams: { enabled: true, mode: 'comment' },
        rules: [
          { id: 'h-rose', team: 'helpers', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'boost', durationMs: 2500 }, priority: 5 },
          { id: 's-rose', team: 'saboteurs', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'obstacle' }, priority: 5 },
          { id: 'h-heart', team: 'helpers', trigger: { kind: 'gift', gift: 'Heart' }, effect: { id: 'heal' }, priority: 6 },
          { id: 's-heart', team: 'saboteurs', trigger: { kind: 'gift', gift: 'Heart' }, effect: { id: 'slow', durationMs: 4000 }, priority: 6 },
          { id: 'h-big', team: 'helpers', trigger: { kind: 'gift', minValue: 99 }, effect: { id: 'ghost', durationMs: 5000 }, priority: 8 },
          { id: 's-big', team: 'saboteurs', trigger: { kind: 'gift', minValue: 99 }, effect: { id: 'boss', durationMs: 12000 }, priority: 9, cooldownMs: 12000 },
          { id: 'taps-shield', trigger: { kind: 'likes', every: 1000 }, effect: { id: 'shield' }, priority: 6 },
          { id: 'follow-ally', trigger: { kind: 'follow' }, effect: { id: 'ally' }, priority: 5, cooldownMs: 3000 },
        ],
      },
    ],
  },

  create(ctx: GameContext): GameInstance {
    let view: View = ctx.view;
    let theme = THEMES[0];
    let level = 1;
    let dist = 0;
    let speed = 0;
    let score = 0;
    let hp = 100;
    let phase: 'countdown' | 'race' | 'win' | 'loss' = 'countdown';
    let phaseT = 3;
    let px = 0;
    let pvx = 0;
    let obs: Ob[] = [];
    let meteors: Meteor[] = [];
    let meteorQueue = 0;
    let meteorT = 0;
    let boss: { x: number; y: number; tx: number; t: number; drop: number; tag: string } | null = null;
    let ally: { x: number; y: number; t: number; tag: string; av?: string } | null = null;
    const fxT = { boost: 0, slow: 0, reverse: 0, fog: 0, shield: 0, ghost: 0, spin: 0 };
    let shieldHits = 0;
    let spawnT = 0;
    let coinT = 2;
    let lineOff = 0;
    let buildings: { side: number; y: number; w: number; h: number; hue: number }[] = [];
    let nearMisses = 0;

    const road = () => {
      const rw = view.portrait ? 540 : 560;
      return { x0: view.w / 2 - rw / 2, rw, lane: rw / LANES };
    };
    const carW = () => (view.portrait ? 58 : 52);
    const carH = () => (view.portrait ? 104 : 92);
    const playerY = () => view.h - (view.portrait ? 300 : 150);
    const laneX = (i: number) => road().x0 + road().lane * (i + 0.5);
    const mul = () => DIFFICULTY_MUL[ctx.difficulty];

    function genBuildings() {
      buildings = [];
      for (let side = 0; side < 2; side++) for (let y = -200; y < view.h + 400; y += rand(70, 150)) buildings.push({ side, y, w: rand(40, 110), h: rand(50, 120), hue: Math.random() });
    }

    function reset() {
      view = ctx.view;
      level = 1;
      theme = THEMES[0];
      dist = 0;
      speed = 0;
      score = 0;
      hp = 100;
      phase = 'countdown';
      phaseT = 3;
      px = view.w / 2;
      pvx = 0;
      obs = [];
      meteors = [];
      meteorQueue = 0;
      boss = null;
      ally = null;
      clearTimers();
      nearMisses = 0;
      genBuildings();
    }
    function clearTimers() {
      for (const k of Object.keys(fxT) as (keyof typeof fxT)[]) fxT[k] = 0;
      shieldHits = 0;
    }
    reset();

    const baseSpeed = () => 480 + level * 45;

    function damage(n: number, x: number, y: number, kind: string) {
      if (fxT.ghost > 0) return;
      if (shieldHits > 0 && fxT.shield > 0) {
        shieldHits--;
        ctx.fx.burst(x, y, '#4FD1FF', 26, 260);
        ctx.audio.play('shield');
        return;
      }
      hp -= n * mul();
      ctx.fx.shake(n > 15 ? 12 : 6, 0.3);
      ctx.fx.burst(x, y, kind === 'traffic' ? '#FFB13D' : '#FF4D6D', 30, 320);
      ctx.audio.play(n > 15 ? 'crash' : 'hit');
      if (hp <= 0 && phase === 'race') {
        hp = 0;
        phase = 'loss';
        phaseT = 0;
        ctx.audio.play('lose');
        ctx.banner(ctx.t({ ar: 'تحطمت السيارة!', en: 'Wrecked!' }), '#FF4D6D', `${ctx.t({ ar: 'النقاط', en: 'Score' })}: ${Math.round(score)}`);
        ctx.finish('loss');
      }
    }

    function spawnTraffic() {
      const lanes = [0, 1, 2, 3].filter((l) => !obs.some((o) => o.y < 40 && Math.abs(o.x - laneX(l)) < road().lane / 2));
      if (lanes.length <= 1) return;
      const l = lanes[Math.floor(Math.random() * lanes.length)];
      const hue = Math.floor(rand(0, 360));
      obs.push({ kind: 'traffic', x: laneX(l), y: -140, w: carW() * 0.92, h: carH() * 0.92, speed: baseSpeed() * rand(0.35, 0.6), color: `hsl(${hue} 85% 55%)` });
    }

    function tagOf(cmd: EffectCommand) {
      return cmd.by[0]?.name ?? '';
    }

    const api: GameInstance = {
      reset,
      resize(v) {
        view = v;
        px = clamp(px, road().x0 + carW() / 2, road().x0 + road().rw - carW() / 2);
        genBuildings();
      },
      clearEffects() {
        clearTimers();
        boss = null;
        ally = null;
        meteors = [];
        meteorQueue = 0;
        obs = obs.filter((o) => o.kind === 'traffic' || o.kind === 'coin');
      },
      applyEffect(cmd) {
        if (phase === 'win' || phase === 'loss') return false;
        const s = cmd.strength;
        const dur = cmd.durationMs / 1000;
        const tag = tagOf(cmd);
        const r = road();
        switch (cmd.effect) {
          case 'obstacle': {
            const n = clamp(Math.round(s), 1, 3);
            const lanes = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, n);
            for (const l of lanes) obs.push({ kind: Math.random() < 0.3 ? 'cone' : 'barrier', x: laneX(l), y: -60 - rand(0, 80), w: r.lane * 0.8, h: 30, speed: 0, tag });
            ctx.audio.play('click');
            return true;
          }
          case 'oil':
            obs.push({ kind: 'oil', x: clamp(px + rand(-30, 30), r.x0 + 40, r.x0 + r.rw - 40), y: -80, w: 90 + s * 10, h: 60, speed: 0, tag });
            return true;
          case 'slow':
            fxT.slow = Math.max(fxT.slow, dur);
            ctx.audio.play('hit');
            return true;
          case 'reverse':
            fxT.reverse = Math.max(fxT.reverse, Math.min(6, dur));
            ctx.audio.play('zap');
            return true;
          case 'fog':
            fxT.fog = Math.max(fxT.fog, dur);
            return true;
          case 'boss': {
            if (boss) {
              boss.t += 3;
              return true;
            }
            boss = { x: view.w / 2, y: -200, tx: view.w / 2, t: dur + 2 * (s - 1), drop: 1.5, tag };
            ctx.audio.play('horn');
            ctx.banner(ctx.t({ ar: 'شاحنة الزعيم!', en: 'BOSS TRUCK!' }), '#FF4D6D', tag);
            return true;
          }
          case 'mega':
            meteorQueue += Math.round(6 + 3 * s);
            meteorT = 0.3;
            ctx.audio.play('alarm');
            ctx.banner(ctx.t({ ar: 'عاصفة نيازك!', en: 'METEOR STORM!' }), '#FF8A3D', tag);
            return true;
          case 'boost':
            fxT.boost = Math.max(fxT.boost, dur * (0.7 + 0.3 * s));
            ctx.audio.play('boost');
            return true;
          case 'heal': {
            const before = hp;
            hp = Math.min(100, hp + 20 * s);
            ctx.fx.text(px, playerY() - 70, `+${Math.round(hp - before)}`, '#5CFFA3', 30);
            ctx.fx.burst(px, playerY(), '#5CFFA3', 24, 200);
            ctx.audio.play('heal');
            return true;
          }
          case 'shield':
            fxT.shield = Math.max(fxT.shield, dur);
            shieldHits = Math.min(5, shieldHits + 1 + Math.floor(s / 2));
            ctx.audio.play('shield');
            return true;
          case 'ghost':
            fxT.ghost = Math.max(fxT.ghost, dur);
            ctx.audio.play('zap');
            ctx.banner(ctx.t({ ar: 'وضع الشبح', en: 'GHOST MODE' }), '#9B7BFF', tag);
            return true;
          case 'ally':
            ally = { x: px, y: playerY() - 240, t: dur, tag, av: cmd.by[0]?.avatarUrl };
            ctx.audio.play('chime');
            return true;
          case 'coins':
            for (let i = 0; i < 10 * s; i++) obs.push({ kind: 'coin', x: laneX(Math.floor(rand(0, 4))), y: -40 - i * 55, w: 26, h: 26, speed: 0 });
            ctx.audio.play('coin');
            return true;
        }
        return false;
      },

      update(dt) {
        const inp = ctx.input;
        const r = road();
        for (const k of Object.keys(fxT) as (keyof typeof fxT)[]) fxT[k] = Math.max(0, fxT[k] - dt);
        if (fxT.shield <= 0) shieldHits = 0;
        if (phase === 'countdown') {
          const before = Math.ceil(phaseT);
          phaseT -= dt;
          if (Math.ceil(phaseT) !== before && phaseT > 0) ctx.audio.play('click');
          if (phaseT <= 0) {
            phase = 'race';
            ctx.audio.play('levelup');
          }
          speed = 0;
        } else if (phase === 'race') {
          let target = baseSpeed();
          if (inp.action) target *= 0.6;
          if (fxT.boost > 0) target *= 1.55;
          if (fxT.slow > 0) target *= 0.6;
          speed += (target - speed) * Math.min(1, dt * 2.5);
        } else speed *= Math.max(0, 1 - dt * 1.5);

        // التوجيه
        let ax = inp.axisX;
        if (fxT.reverse > 0) ax = -ax;
        if (fxT.spin > 0) ax = 0;
        if (phase === 'race') pvx += (ax * 560 - pvx) * Math.min(1, dt * (fxT.spin > 0 ? 0.8 : 9));
        else pvx *= 0.9;
        px += pvx * dt;
        const minX = r.x0 + carW() / 2 + 6;
        const maxX = r.x0 + r.rw - carW() / 2 - 6;
        if (px < minX || px > maxX) {
          px = clamp(px, minX, maxX);
          pvx *= -0.3;
          if (phase === 'race' && speed > 200) {
            ctx.fx.burst(px + (px <= minX ? -carW() / 2 : carW() / 2), playerY(), '#FFC94D', 3, 200);
            hp -= 3 * dt * mul();
          }
        }

        const ds = speed * dt;
        if (phase === 'race') {
          dist += ds;
          score += (ds / 10) * (fxT.boost > 0 ? 2 : 1);
          const m = dist / 10;
          const newLevel = Math.min(LEVELS, 1 + Math.floor(m / LEVEL_M));
          if (newLevel !== level) {
            level = newLevel;
            theme = THEMES[(level - 1) % THEMES.length];
            ctx.audio.play('levelup');
            ctx.banner(`${ctx.t({ ar: 'المرحلة', en: 'Stage' })} ${level}`, theme.line, ctx.t(theme.name));
          }
          if (m >= LEVEL_M * LEVELS) {
            phase = 'win';
            score += hp * 10;
            ctx.audio.play('win');
            ctx.banner(ctx.t({ ar: 'وصلت لخط النهاية!', en: 'Finish line!' }), '#FFC94D', `${ctx.t({ ar: 'النقاط', en: 'Score' })}: ${Math.round(score)}`);
            ctx.finish('win');
          }
          spawnT -= dt;
          if (spawnT <= 0) {
            spawnTraffic();
            spawnT = Math.max(0.32, 1.25 - level * 0.08) / (0.6 + 0.4 * mul());
          }
          coinT -= dt;
          if (coinT <= 0) {
            coinT = rand(2.5, 5);
            const l = Math.floor(rand(0, 4));
            for (let i = 0; i < 5; i++) obs.push({ kind: 'coin', x: laneX(l), y: -40 - i * 60, w: 26, h: 26, speed: 0 });
          }
        }
        lineOff = (lineOff + ds) % 80;
        for (const b of buildings) {
          b.y += ds * 0.55;
          if (b.y > view.h + 160) {
            b.y -= view.h + 520;
            b.h = rand(50, 130);
            b.w = rand(40, 110);
          }
        }

        // النيازك
        if (meteorQueue > 0) {
          meteorT -= dt;
          if (meteorT <= 0) {
            meteorQueue--;
            meteorT = rand(0.25, 0.6);
            meteors.push({ x: rand(r.x0 + 40, r.x0 + r.rw - 40), y: rand(playerY() - 260, playerY() + 30), r: 64, t: 1.3 });
          }
        }
        for (const mt of meteors) {
          mt.t -= dt;
          mt.y += ds;
          if (mt.t <= 0) {
            ctx.fx.burst(mt.x, mt.y, '#FF8A3D', 40, 380);
            ctx.fx.shake(10, 0.25);
            ctx.audio.play('explosion');
            if (Math.hypot(px - mt.x, playerY() - mt.y) < mt.r + 20) damage(24, px, playerY(), 'meteor');
          }
        }
        meteors = meteors.filter((m) => m.t > 0);

        // الزعيم
        if (boss) {
          boss.t -= dt;
          const targetY = view.portrait ? 230 : 120;
          boss.y += ((boss.t > 0 ? targetY : -300) - boss.y) * Math.min(1, dt * 1.6);
          if (Math.abs(boss.x - boss.tx) < 8) boss.tx = rand(r.x0 + 60, r.x0 + r.rw - 60);
          boss.x += Math.sign(boss.tx - boss.x) * Math.min(Math.abs(boss.tx - boss.x), 160 * dt);
          boss.drop -= dt;
          if (boss.drop <= 0 && boss.t > 0) {
            boss.drop = Math.max(0.45, 1.1 - 0.1 * mul());
            obs.push({ kind: 'barrel', x: boss.x, y: boss.y + 80, w: 34, h: 34, speed: baseSpeed() * 0.45, vx: rand(-60, 60), tag: boss.tag });
            ctx.audio.play('click');
          }
          if (boss.t <= 0 && boss.y < -250) {
            score += 500;
            ctx.banner(ctx.t({ ar: 'نجوت من الزعيم! +500', en: 'Boss survived! +500' }), '#FFC94D');
            boss = null;
          }
        }
        if (ally) {
          ally.t -= dt;
          ally.x += (px - ally.x) * Math.min(1, dt * 3);
          ally.y += ((ally.t > 0 ? playerY() - 240 : -200) - ally.y) * Math.min(1, dt * 2);
          if (ally.t <= 0 && ally.y < -150) ally = null;
        }

        const py = playerY();
        const cw = carW() * 0.8;
        const ch = carH() * 0.85;
        for (const o of obs) {
          o.y += ds - o.speed * dt;
          if (o.vx) o.x = clamp(o.x + o.vx * dt, r.x0 + 20, r.x0 + r.rw - 20);
          if (ally && o.kind !== 'coin' && Math.abs(o.x - ally.x) < 50 && Math.abs(o.y - ally.y) < 70) {
            o.dead = true;
            ctx.fx.burst(o.x, o.y, '#4FD1FF', 18, 240);
            score += 15;
          }
          if (o.dead || phase !== 'race') continue;
          const hitX = Math.abs(o.x - px) < (o.w * 0.8 + cw) / 2;
          const hitY = Math.abs(o.y - py) < (o.h * 0.8 + ch) / 2;
          if (hitX && hitY) {
            if (o.kind === 'coin') {
              o.dead = true;
              score += 20;
              ctx.audio.play('coin');
              ctx.fx.burst(o.x, o.y, '#FFD23F', 8, 120);
            } else if (o.kind === 'oil') {
              if (fxT.ghost <= 0 && fxT.spin <= 0) {
                fxT.spin = 0.9;
                pvx = (Math.random() < 0.5 ? -1 : 1) * 380;
                ctx.audio.play('whoosh');
              }
            } else if (fxT.ghost <= 0) {
              o.dead = true;
              damage(o.kind === 'traffic' ? 22 : o.kind === 'barrier' ? 20 : o.kind === 'barrel' ? 16 : 8, o.x, o.y, o.kind);
            }
          } else if (o.kind === 'traffic' && !o.near && o.y > py && Math.abs(o.x - px) < (o.w + cw) / 2 + 22) {
            o.near = true;
            nearMisses++;
            score += 25;
            ctx.fx.text(px, py - 70, ctx.t({ ar: 'قريبة! +25', en: 'Close! +25' }), '#7FE8FF', 22);
          }
        }
        obs = obs.filter((o) => !o.dead && o.y < view.h + 200);
        if (fxT.boost > 0) ctx.fx.burst(px + rand(-10, 10), py + ch / 2 + 10, theme.line, 2, 160, { dir: Math.PI / 2, spread: 0.3, life: 0.4 });
      },

      render(g) {
        const r = road();
        g.fillStyle = theme.bg;
        g.fillRect(0, 0, view.w, view.h);
        // مبانٍ جانبية
        for (const b of buildings) {
          const x = b.side === 0 ? r.x0 - 20 - b.w : r.x0 + r.rw + 20;
          if (x + b.w < 0 || x > view.w) continue;
          g.fillStyle = '#0c0d18';
          g.fillRect(x, b.y, b.w, b.h);
          g.fillStyle = b.hue > 0.5 ? theme.side + '66' : theme.line + '44';
          for (let wy = b.y + 10; wy < b.y + b.h - 10; wy += 16) for (let wx = x + 8; wx < x + b.w - 8; wx += 14) if ((wx * 7 + wy * 3) % 5 < 3) g.fillRect(wx, wy, 6, 6);
        }
        // الطريق
        g.fillStyle = theme.road;
        g.fillRect(r.x0, 0, r.rw, view.h);
        const edge = g.createLinearGradient(r.x0 - 12, 0, r.x0 + 12, 0);
        edge.addColorStop(0, theme.side + '00');
        edge.addColorStop(0.5, theme.side);
        edge.addColorStop(1, theme.side + '00');
        g.fillStyle = edge;
        g.fillRect(r.x0 - 12, 0, 24, view.h);
        g.save();
        g.translate(r.rw, 0);
        g.fillRect(r.x0 - 12, 0, 24, view.h);
        g.restore();
        g.fillStyle = theme.line;
        for (let l = 1; l < LANES; l++) {
          const x = r.x0 + r.lane * l - 3;
          for (let y = -80 + lineOff; y < view.h; y += 80) g.fillRect(x, y, 6, 40);
        }
        // النيازك (تحذير)
        for (const mt of meteors) {
          const k = 1 - mt.t / 1.3;
          g.strokeStyle = `rgba(255,120,50,${0.4 + 0.6 * k})`;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(mt.x, mt.y, mt.r, 0, Math.PI * 2);
          g.stroke();
          g.fillStyle = `rgba(255,90,40,${0.12 + 0.2 * k})`;
          g.fill();
          const my = mt.y - (1 - k) * 600;
          g.drawImage(glowSprite('#FF8A3D', 40), mt.x - 30, my - 30, 60, 60);
        }
        // العناصر
        for (const o of obs) {
          if (o.kind === 'traffic') g.drawImage(carSprite(o.color!, Math.round(o.w), Math.round(o.h)), o.x - o.w / 2 - 26, o.y - o.h / 2 - 26);
          else if (o.kind === 'coin') {
            g.drawImage(glowSprite('#FFD23F', 24), o.x - 22, o.y - 22, 44, 44);
            g.fillStyle = '#FFE27A';
            g.beginPath();
            g.arc(o.x, o.y, 11, 0, Math.PI * 2);
            g.fill();
          } else if (o.kind === 'oil') {
            g.fillStyle = 'rgba(30,20,40,0.9)';
            g.beginPath();
            g.ellipse(o.x, o.y, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#9B7BFF88';
            g.lineWidth = 2;
            g.stroke();
          } else if (o.kind === 'barrel') {
            g.drawImage(glowSprite('#FF4D6D', 30), o.x - 30, o.y - 30, 60, 60);
            g.fillStyle = '#2a0f18';
            g.beginPath();
            g.arc(o.x, o.y, 16, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#FF4D6D';
            g.lineWidth = 3;
            g.stroke();
          } else {
            const w = o.w;
            g.drawImage(glowSprite('#FF4D6D', 40), o.x - w / 2 - 10, o.y - 30, w + 20, 60);
            roundRect(g, o.x - w / 2, o.y - o.h / 2, w, o.h, 6);
            g.fillStyle = '#1a0a10';
            g.fill();
            g.save();
            g.clip();
            g.fillStyle = o.kind === 'cone' ? '#FF8A3D' : '#FF4D6D';
            for (let sx = o.x - w / 2 - 20; sx < o.x + w / 2; sx += 26) {
              g.beginPath();
              g.moveTo(sx, o.y + o.h / 2);
              g.lineTo(sx + 12, o.y + o.h / 2);
              g.lineTo(sx + 32, o.y - o.h / 2);
              g.lineTo(sx + 20, o.y - o.h / 2);
              g.fill();
            }
            g.restore();
          }
          if (o.tag && o.kind !== 'traffic') label(g, o.tag, o.x, o.y - o.h / 2 - 14, 15, '#FFB3C1');
        }
        // الحليف
        if (ally) {
          g.drawImage(carSprite('#4FD1FF', carW(), carH()), ally.x - carW() / 2 - 26, ally.y - carH() / 2 - 26);
          label(g, ally.tag, ally.x, ally.y - carH() / 2 - 16, 16, '#7FE8FF');
        }
        // الزعيم
        if (boss) {
          const bw = view.portrait ? 150 : 140;
          const bh = view.portrait ? 230 : 210;
          g.drawImage(glowSprite('#FF4D6D', 64), boss.x - bw, boss.y - bh / 2, bw * 2, bh);
          g.drawImage(carSprite('#B4224A', bw, bh, true), boss.x - bw / 2 - 26, boss.y - bh / 2 - 26);
          label(g, `👑 ${boss.tag}`, boss.x, boss.y - bh / 2 - 18, 20, '#FF8FA3', 'center', 800);
        }
        // اللاعب
        const py = playerY();
        g.save();
        if (fxT.ghost > 0) g.globalAlpha = 0.45 + 0.2 * Math.sin(performance.now() / 80);
        if (fxT.spin > 0) {
          g.translate(px, py);
          g.rotate(Math.sin(fxT.spin * 14) * 0.5);
          g.translate(-px, -py);
        }
        if (fxT.boost > 0) {
          g.globalCompositeOperation = 'lighter';
          g.drawImage(glowSprite(theme.line, 48), px - 30, py + carH() / 2 - 10, 60, 90);
          g.globalCompositeOperation = 'source-over';
        }
        g.drawImage(carSprite('#39FF88', carW(), carH()), px - carW() / 2 - 26, py - carH() / 2 - 26);
        g.restore();
        if (shieldHits > 0 && fxT.shield > 0) {
          g.strokeStyle = `rgba(79,209,255,${0.5 + 0.3 * Math.sin(performance.now() / 120)})`;
          g.lineWidth = 4;
          g.beginPath();
          g.ellipse(px, py, carW() * 0.95, carH() * 0.7, 0, 0, Math.PI * 2);
          g.stroke();
        }
        // الضباب
        if (fxT.fog > 0) {
          const k = Math.min(1, fxT.fog);
          const fog = g.createRadialGradient(px, py - 80, 120, px, py - 80, view.portrait ? 520 : 420);
          fog.addColorStop(0, 'rgba(12,14,22,0)');
          fog.addColorStop(1, `rgba(170,180,200,${0.92 * k})`);
          g.fillStyle = fog;
          g.fillRect(0, 0, view.w, view.h);
        }
        // HUD
        const rtl = ctx.lang === 'ar';
        const top = view.portrait ? 24 : 18;
        ctx.hud.panel(g, 16, top, view.w - 32, 64, theme.line);
        g.direction = rtl ? 'rtl' : 'ltr';
        label(g, `${ctx.t({ ar: 'المرحلة', en: 'Stage' })} ${level}/${LEVELS} • ${ctx.t(theme.name)}`, rtl ? view.w - 32 : 32, top + 22, 18, theme.line, rtl ? 'right' : 'left', 800);
        label(g, `${Math.round(score).toLocaleString('en')}`, view.w / 2, top + 22, 24, '#fff', 'center', 900);
        const hpw = view.portrait ? 200 : 260;
        ctx.hud.bar(g, rtl ? 32 : view.w - 32 - hpw, top + 12, hpw, 20, hp / 100, hp > 35 ? '#39FF88' : '#FF4D6D', `${Math.ceil(hp)}%`);
        ctx.hud.bar(g, 32, top + 42, view.w - 64, 10, dist / 10 / (LEVEL_M * LEVELS), theme.side);
        // أيقونات التأثيرات
        const act: [string, number, string][] = [
          [ctx.t({ ar: 'نيترو', en: 'Nitro' }), fxT.boost, '#39FF88'],
          [ctx.t({ ar: 'درع', en: 'Shield' }), shieldHits > 0 ? fxT.shield : 0, '#4FD1FF'],
          [ctx.t({ ar: 'شبح', en: 'Ghost' }), fxT.ghost, '#9B7BFF'],
          [ctx.t({ ar: 'طين', en: 'Mud' }), fxT.slow, '#C08A5A'],
          [ctx.t({ ar: 'عكس', en: 'Reverse' }), fxT.reverse, '#FF4D6D'],
        ];
        let ix = rtl ? view.w - 32 : 32;
        for (const [n, t, c] of act) {
          if (t <= 0) continue;
          const w = 110;
          const x = rtl ? ix - w : ix;
          ctx.hud.panel(g, x, top + 72, w, 30, c);
          label(g, `${n} ${t.toFixed(1)}`, x + w / 2, top + 88, 14, c, 'center', 700);
          ix += rtl ? -(w + 8) : w + 8;
        }
        // لوحة الترتيب
        const rows = ctx.board(5);
        if (!view.portrait) ctx.hud.leaderboard(g, rtl ? 16 : view.w - 16 - 230, 150, 230, ctx.t({ ar: 'أقوى المساهمين', en: 'Top contributors' }), rows.slice(0, 5), rtl);
        else ctx.hud.leaderboard(g, 16, view.h - 200, view.w - 32, ctx.t({ ar: 'أقوى المساهمين', en: 'Top contributors' }), rows.slice(0, 3), rtl);
        if (phase === 'countdown') label(g, phaseT > 0.05 ? String(Math.ceil(phaseT)) : 'GO', view.w / 2, view.h * 0.45, 120, theme.line, 'center', 900);
        g.font = `600 12px ${FONT}`;
      },

      state() {
        return {
          running: phase === 'race',
          level,
          levelName: ctx.t(theme.name),
          score: Math.round(score),
          hp: Math.round(hp),
          maxHp: 100,
          goals: [
            { label: ctx.t({ ar: 'المسافة (م)', en: 'Distance (m)' }), current: Math.round(dist / 10), target: LEVEL_M * LEVELS },
            { label: ctx.t({ ar: 'تجاوزات قريبة', en: 'Near misses' }), current: nearMisses, target: 50 },
          ],
        };
      },
    };

    return api;
  },
};
