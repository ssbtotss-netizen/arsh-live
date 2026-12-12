import type { EffectCommand, LiveEvent } from '@batoot/shared';
import { clamp, glowSprite, hashHue, label, rand, roundRect } from './kit/fx';
import type { GameContext, GameInstance, GameModule } from './kit/types';

interface Duck {
  id: string;
  name: string;
  avatarUrl?: string;
  hue: number;
  lane: number;
  x: number;
  base: number;
  boost: number;
  boostT: number;
  slowT: number;
  stunT: number;
  spinT: number;
  shieldT: number;
  place: number;
  streamer?: boolean;
  test?: boolean;
  phase: number;
}

const JOIN = ['!join', 'انضم', '!duck', 'بطه', 'بطة', 'join'];
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const MAX_DUCKS = 16;

export const duckDash: GameModule = {
  meta: {
    id: 'duck-dash',
    name: { ar: 'سباق البط', en: 'Duck Dash' },
    tagline: { ar: 'كل مشاهد يسابق ببطته — الهدايا تدفعها للأمام أو تغرق المتصدر', en: 'Every viewer races a duck — gifts push it ahead or sink the leader' },
    accent: '#FFD23F',
    controls: {
      ar: 'المسافة / زر A للتجديف ببطتك • Enter بدء الجولة فوراً • R إعادة • F ملء الشاشة • المشاهدون يكتبون !join أو «انضم»',
      en: 'Space / A to paddle your duck • Enter start round now • R reset • F fullscreen • viewers type !join',
    },
    effects: [
      { id: 'boost', team: 'helpers', name: { ar: 'دفعة سرعة', en: 'Speed push' }, description: { ar: 'تسريع بطة المرسل', en: "Speeds up the sender's duck" }, defaultDurationMs: 3000 },
      { id: 'rocket', team: 'helpers', name: { ar: 'صاروخ', en: 'Rocket' }, description: { ar: 'قفزة كبيرة للأمام', en: 'Big jump ahead' }, defaultDurationMs: 0 },
      { id: 'shield', team: 'helpers', name: { ar: 'فقاعة حماية', en: 'Bubble shield' }, description: { ar: 'حماية من الدوامات والجذوع', en: 'Blocks whirlpools and logs' }, defaultDurationMs: 6000 },
      { id: 'paddle', team: 'helpers', name: { ar: 'تجديف', en: 'Paddle' }, description: { ar: 'دفعة صغيرة من التعليقات', en: 'Small push from chat' }, defaultDurationMs: 1200 },
      { id: 'newDuck', team: 'helpers', name: { ar: 'بطة جديدة', en: 'New duck' }, description: { ar: 'إضافة المتابع للسباق', en: 'Adds the follower to the race' }, defaultDurationMs: 0 },
      { id: 'whirlpool', team: 'saboteurs', name: { ar: 'دوامة', en: 'Whirlpool' }, description: { ar: 'تدوّر المتصدر', en: 'Spins the leader' }, defaultDurationMs: 1600 },
      { id: 'log', team: 'saboteurs', name: { ar: 'جذوع', en: 'Logs' }, description: { ar: 'عوائق أمام المتصدرين', en: 'Obstacles ahead of leaders' }, defaultDurationMs: 0 },
      { id: 'storm', team: 'saboteurs', name: { ar: 'عاصفة', en: 'Storm' }, description: { ar: 'حدث ضخم يبطئ الجميع إلا المرسل', en: 'Huge event slows everyone but the sender' }, defaultDurationMs: 5000 },
      { id: 'swap', team: 'neutral', name: { ar: 'تبديل', en: 'Swap' }, description: { ar: 'تبديل المكان مع البطة الأمامية', en: 'Swap places with the duck ahead' }, defaultDurationMs: 0 },
    ],
    presets: [
      {
        id: 'party',
        name: { ar: 'حفلة السباق', en: 'Race party' },
        rules: [
          { id: 'rose-boost', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'boost', durationMs: 2500 }, priority: 5, combine: 'strength' },
          { id: 'heart-shield', trigger: { kind: 'gift', gift: 'Heart' }, effect: { id: 'shield', durationMs: 6000 }, priority: 5 },
          { id: 'star-log', trigger: { kind: 'gift', gift: 'Star' }, effect: { id: 'log' }, priority: 6 },
          { id: 'crown-whirl', trigger: { kind: 'gift', gift: 'Crown' }, effect: { id: 'whirlpool', durationMs: 1600 }, priority: 7 },
          { id: 'rocket-rocket', trigger: { kind: 'gift', gift: 'Rocket' }, effect: { id: 'rocket', strength: 2 }, priority: 8 },
          { id: 'dragon-swap', trigger: { kind: 'gift', gift: 'Dragon' }, effect: { id: 'swap' }, priority: 8, combine: 'separate' },
          { id: 'lion-storm', trigger: { kind: 'gift', gift: 'Lion' }, effect: { id: 'storm', durationMs: 5000 }, priority: 10, cooldownMs: 15000 },
          { id: 'follow-duck', trigger: { kind: 'follow' }, effect: { id: 'newDuck' }, priority: 4, combine: 'separate' },
          { id: 'paddle-cmd', trigger: { kind: 'comment', command: 'جدف', match: 'exact' }, effect: { id: 'paddle', durationMs: 1200, strength: 0.5 }, priority: 2, combine: 'separate', maxPerMinute: 120 },
          { id: 'taps-boost', trigger: { kind: 'likes', every: 500 }, effect: { id: 'boost', durationMs: 2000 }, priority: 3 },
        ],
      },
    ],
  },

  create(ctx: GameContext): GameInstance {
    let ducks: Duck[] = [];
    let waiting: Duck[] = [];
    let logs: { x: number; lane: number; tag: string }[] = [];
    let whirls: { x: number; lane: number; t: number }[] = [];
    let phase: 'lobby' | 'countdown' | 'race' | 'results' = 'lobby';
    let phaseT = 15;
    let round = 1;
    let L = 2600;
    let camX = 0;
    let stormT = 0;
    let flash = 0;
    let flow = 0;
    let finishOrder: Duck[] = [];
    const totals = new Map<string, { name: string; avatarUrl?: string; points: number; wins: number }>();
    let streamerPoints = 0;
    let finishTimer = 0;

    const TW = () => (ctx.view.portrait ? ctx.view.h : ctx.view.w);
    const TH = () => (ctx.view.portrait ? ctx.view.w : ctx.view.h);
    const riverTop = () => (ctx.view.portrait ? 40 : 150);
    const riverBot = () => TH() - (ctx.view.portrait ? 40 : 30);
    const laneH = () => (riverBot() - riverTop()) / Math.max(6, ducks.length);
    const laneY = (l: number) => riverTop() + laneH() * (l + 0.5);
    const toScreen = (tx: number, ty: number) => (ctx.view.portrait ? { x: ty, y: ctx.view.h - (tx - camX) } : { x: tx - camX, y: ty });

    function mkDuck(id: string, name: string, avatarUrl?: string, extra: Partial<Duck> = {}): Duck {
      return { id, name, avatarUrl, hue: hashHue(name), lane: 0, x: 0, base: rand(92, 112), boost: 0, boostT: 0, slowT: 0, stunT: 0, spinT: 0, shieldT: 0, place: 0, phase: rand(0, 6), ...extra };
    }

    function streamer() {
      return mkDuck('streamer', ctx.t({ ar: 'صانع المحتوى', en: 'Streamer' }), undefined, { streamer: true, hue: 140 });
    }

    function join(id: string, name: string, avatarUrl?: string, test = false): boolean {
      if ([...ducks, ...waiting].some((d) => d.id === id)) return false;
      const d = mkDuck(id, name, avatarUrl, { test });
      if (phase === 'lobby' && ducks.length < MAX_DUCKS) {
        ducks.push(d);
        relane();
        ctx.audio.play('quack');
        return true;
      }
      if (waiting.length < 64) waiting.push(d);
      return true;
    }

    function relane() {
      ducks.forEach((d, i) => (d.lane = i));
    }

    function newRound() {
      L = Math.min(6000, 2600 + (round - 1) * 500);
      ducks = ducks.slice(0, MAX_DUCKS);
      finishTimer = 0;
      while (ducks.length < MAX_DUCKS && waiting.length) ducks.push(waiting.shift()!);
      for (const d of ducks) Object.assign(d, { x: 0, boost: 0, boostT: 0, slowT: 0, stunT: 0, spinT: 0, shieldT: 0, place: 0, base: rand(92, 112) });
      relane();
      logs = [];
      whirls = [];
      finishOrder = [];
      stormT = 0;
      camX = -120;
      phase = 'lobby';
      phaseT = 15;
    }

    function reset() {
      round = 1;
      ducks = [streamer()];
      waiting = [];
      totals.clear();
      streamerPoints = 0;
      newRound();
    }
    reset();

    function duckOf(cmd: EffectCommand): Duck | undefined {
      const v = cmd.by[0];
      if (!v) return undefined;
      return ducks.find((d) => d.id === v.id);
    }
    function leader(exclude?: Duck) {
      return ducks.filter((d) => d !== exclude && d.place === 0).sort((a, b) => b.x - a.x)[0];
    }

    function startRace() {
      phase = 'countdown';
      phaseT = 3;
    }

    const api: GameInstance = {
      reset,
      clearEffects() {
        logs = [];
        whirls = [];
        stormT = 0;
        for (const d of ducks) Object.assign(d, { boost: 0, boostT: 0, slowT: 0, stunT: 0, spinT: 0, shieldT: 0 });
      },
      onEvent(e: LiveEvent) {
        if (e.type === 'comment' && e.text && JOIN.includes(e.text.trim().toLowerCase())) join(e.user.id, e.user.name, e.user.avatarUrl, !!e.test);
        else if (e.type === 'gift' || e.type === 'follow' || e.type === 'subscribe') join(e.user.id, e.user.name, e.user.avatarUrl, !!e.test);
      },
      applyEffect(cmd) {
        const s = cmd.strength;
        const v = cmd.by[0];
        let mine = duckOf(cmd);
        if (!mine && v && cmd.effect !== 'newDuck') {
          join(v.id, v.name, v.avatarUrl, cmd.test);
          mine = duckOf(cmd);
        }
        const target = mine ?? ducks.find((d) => d.streamer)!;
        const sx = (d: Duck) => toScreen(d.x, laneY(d.lane));
        switch (cmd.effect) {
          case 'boost':
          case 'paddle':
            if (phase !== 'race') return phase === 'lobby' || phase === 'countdown';
            target.boost = Math.max(target.boost, (cmd.effect === 'paddle' ? 30 : 70) * s);
            target.boostT = Math.max(target.boostT, cmd.durationMs / 1000);
            ctx.audio.play(cmd.effect === 'paddle' ? 'splash' : 'boost', 0.6);
            return true;
          case 'rocket': {
            if (phase !== 'race') return false;
            const p = sx(target);
            target.x = Math.min(L - 40, target.x + 200 * s);
            ctx.fx.burst(p.x, p.y, '#FF8A3D', 36, 320);
            ctx.audio.play('boost');
            return true;
          }
          case 'shield':
            target.shieldT = Math.max(target.shieldT, cmd.durationMs / 1000);
            ctx.audio.play('shield');
            return true;
          case 'newDuck':
            if (!v) return false;
            join(v.id, v.name, v.avatarUrl, cmd.test);
            return true;
          case 'whirlpool': {
            if (phase !== 'race') return false;
            const t = leader(mine);
            if (!t) return false;
            whirls.push({ x: t.x + 10, lane: t.lane, t: 2.5 });
            if (t.shieldT > 0) {
              t.shieldT = 0;
              ctx.audio.play('shield');
            } else {
              t.spinT = Math.max(t.spinT, (cmd.durationMs / 1000) * Math.min(2, s));
              ctx.audio.play('whoosh');
            }
            return true;
          }
          case 'log': {
            if (phase !== 'race') return false;
            const lead = leader(mine);
            const n = clamp(Math.round(s), 1, 4);
            for (let i = 0; i < n; i++) logs.push({ x: (lead?.x ?? 300) + rand(160, 420), lane: Math.floor(rand(0, ducks.length)), tag: v?.name ?? '' });
            ctx.audio.play('click');
            return true;
          }
          case 'storm':
            if (phase !== 'race') return false;
            stormT = Math.max(stormT, cmd.durationMs / 1000);
            for (const d of ducks) if (d !== mine && d.shieldT <= 0) d.slowT = Math.max(d.slowT, cmd.durationMs / 1000);
            ctx.banner(ctx.t({ ar: 'عاصفة!', en: 'STORM!' }), '#7FD8FF', v?.name);
            ctx.audio.play('zap');
            return true;
          case 'swap': {
            if (phase !== 'race' || !mine) return false;
            const ahead = ducks.filter((d) => d.x > mine!.x && d.place === 0).sort((a, b) => a.x - b.x)[0];
            if (!ahead) return false;
            [ahead.x, mine.x] = [mine.x, ahead.x];
            ctx.audio.play('zap');
            ctx.fx.text(sx(mine).x, sx(mine).y - 40, ctx.t({ ar: 'تبديل!', en: 'Swap!' }), '#C9A2FF', 24);
            return true;
          }
        }
        return false;
      },

      update(dt) {
        flow += dt;
        flash = Math.max(0, flash - dt * 3);
        const inp = ctx.input;
        if (phase === 'lobby') {
          phaseT -= dt;
          if (inp.hit('Enter') || (phaseT <= 0 && ducks.length >= 2)) startRace();
          else if (phaseT <= 0) phaseT = 5; // ننتظر انضمام مشاهد واحد على الأقل
        } else if (phase === 'countdown') {
          const b = Math.ceil(phaseT);
          phaseT -= dt;
          if (Math.ceil(phaseT) !== b && phaseT > 0) ctx.audio.play('click');
          if (phaseT <= 0) {
            phase = 'race';
            ctx.audio.play('levelup');
          }
        } else if (phase === 'race') {
          const me = ducks.find((d) => d.streamer);
          if (me && inp.hit('Space')) {
            me.boost = Math.max(me.boost, 45);
            me.boostT = Math.max(me.boostT, 0.35);
            ctx.audio.play('splash', 0.4);
          }
          stormT = Math.max(0, stormT - dt);
          if (stormT > 0 && Math.random() < dt * 0.8) flash = 1;
          for (const d of ducks) {
            if (d.place) continue;
            d.boostT = Math.max(0, d.boostT - dt);
            d.slowT = Math.max(0, d.slowT - dt);
            d.stunT = Math.max(0, d.stunT - dt);
            d.spinT = Math.max(0, d.spinT - dt);
            d.shieldT = Math.max(0, d.shieldT - dt);
            if (d.boostT <= 0) d.boost *= Math.max(0, 1 - dt * 3);
            const current = 14 * Math.sin(flow * 0.7 + d.phase) + 8 * Math.sin(flow * 1.9 + d.lane);
            let v = d.base * (1 + (round - 1) * 0.05) + current + d.boost;
            if (d.slowT > 0) v *= 0.5;
            if (d.stunT > 0 || d.spinT > 0) v = 0;
            d.x += Math.max(0, v) * dt;
            for (const lg of logs) {
              if (lg.lane === d.lane && Math.abs(lg.x - d.x) < 26 && d.stunT <= 0) {
                if (d.shieldT > 0) {
                  d.shieldT = 0;
                  lg.x = -9999;
                  ctx.audio.play('shield');
                } else {
                  d.stunT = 1;
                  d.x -= 10;
                  ctx.audio.play('hit');
                }
              }
            }
            if (d.x >= L) {
              d.x = L;
              finishOrder.push(d);
              d.place = finishOrder.length;
              const pts = POINTS[d.place - 1] ?? 0;
              const tot = totals.get(d.id) ?? { name: d.name, avatarUrl: d.avatarUrl, points: 0, wins: 0 };
              tot.points += pts;
              if (d.place === 1) tot.wins++;
              totals.set(d.id, tot);
              if (d.streamer) streamerPoints += pts;
              else ctx.credit([{ id: d.id, name: d.name, avatarUrl: d.avatarUrl }], pts * 4);
              if (d.place === 1) {
                const p = toScreen(d.x, laneY(d.lane));
                ctx.fx.burst(p.x, p.y, '#FFD23F', 60, 380);
                ctx.audio.play('win');
                ctx.banner(`🏆 ${d.name}`, '#FFD23F', ctx.t({ ar: `فاز بالجولة ${round}`, en: `wins round ${round}` }));
              }
            }
          }
          logs = logs.filter((l) => l.x > -1000);
          whirls = whirls.filter((w) => (w.t -= dt) > 0);
          if (finishOrder.length) finishTimer += dt;
          // تنتهي الجولة عند وصول الجميع أو بعد 12 ثانية من وصول الفائز
          const allDone = finishOrder.length === ducks.length || finishTimer > 12;
          if (allDone) {
            phase = 'results';
            phaseT = 8;
            const me = ducks.find((d) => d.streamer);
            ctx.finish(me?.place === 1 ? 'win' : 'loss', { restart: false });
          }
          const lead = leader();
          const target = (lead ? lead.x : finishOrder[0]?.x ?? 0) - TW() * 0.62;
          camX += (clamp(target, -120, L - TW() + 160) - camX) * Math.min(1, dt * 2);
        } else if (phase === 'results') {
          phaseT -= dt;
          if (phaseT <= 0 || inp.hit('Enter')) {
            round++;
            ctx.audio.play('levelup');
            newRound();
          }
        }
        if (phase === 'race' && Math.random() < dt * 4)
          for (const d of ducks) if (!d.place && d.boostT > 0) {
            const p = toScreen(d.x - 18, laneY(d.lane));
            ctx.fx.burst(p.x, p.y, '#BFF6FF', 2, 80, { glow: false, size: 3, life: 0.5 });
          }
      },

      render(g) {
        const v = ctx.view;
        g.fillStyle = '#04141c';
        g.fillRect(0, 0, v.w, v.h);
        g.save();
        if (v.portrait) {
          g.translate(0, v.h);
          g.rotate(-Math.PI / 2);
        }
        const tw = TW();
        const th = TH();
        // الضفاف
        const bank = g.createLinearGradient(0, 0, 0, th);
        bank.addColorStop(0, '#0b2a1a');
        bank.addColorStop(1, '#06180f');
        g.fillStyle = bank;
        g.fillRect(0, 0, tw, th);
        const rt = riverTop();
        const rb = riverBot();
        const water = g.createLinearGradient(0, rt, 0, rb);
        water.addColorStop(0, '#0a4d66');
        water.addColorStop(0.5, '#0b6b80');
        water.addColorStop(1, '#0a4d66');
        g.fillStyle = water;
        g.fillRect(0, rt, tw, rb - rt);
        // تيار الماء
        g.strokeStyle = 'rgba(190,245,255,0.16)';
        g.lineWidth = 2;
        for (let i = 0; i < 26; i++) {
          const y = rt + ((i * 37) % (rb - rt));
          const x = (((i * 211 - camX * 1.0 + flow * 40) % (tw + 200)) + tw + 200) % (tw + 200) - 100;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + 20, y - 4, x + 44, y);
          g.stroke();
        }
        // علامات المسافة
        for (let m = Math.ceil(camX / 400) * 400; m < camX + tw; m += 400) {
          const x = m - camX;
          g.fillStyle = 'rgba(255,210,63,0.5)';
          g.fillRect(x - 2, rt - 26, 4, 18);
          g.fillRect(x - 2, rb + 8, 4, 18);
        }
        // البداية والنهاية
        for (const [lx, col] of [
          [0, '#FFFFFF'],
          [L, '#FFD23F'],
        ] as const) {
          const x = lx - camX;
          if (x < -40 || x > tw + 40) continue;
          for (let y = rt, i = 0; y < rb; y += 18, i++) {
            g.fillStyle = i % 2 ? '#0b0c12' : col;
            g.fillRect(x - 9, y, 9, 18);
            g.fillStyle = i % 2 ? col : '#0b0c12';
            g.fillRect(x, y, 9, 18);
          }
          if (lx === L) {
            g.globalCompositeOperation = 'lighter';
            g.drawImage(glowSprite('#FFD23F', 64), x - 60, rt, 120, rb - rt);
            g.globalCompositeOperation = 'source-over';
          }
        }
        // الحواجز
        for (const w of whirls) {
          const x = w.x - camX;
          const y = laneY(w.lane);
          g.save();
          g.translate(x, y);
          g.rotate(flow * 8);
          g.strokeStyle = 'rgba(160,240,255,0.8)';
          g.lineWidth = 3;
          for (let k = 0; k < 3; k++) {
            g.beginPath();
            g.arc(0, 0, 8 + k * 9, k, k + 4.2);
            g.stroke();
          }
          g.restore();
        }
        for (const lg of logs) {
          const x = lg.x - camX;
          const y = laneY(lg.lane);
          const lh = laneH() * 0.55;
          roundRect(g, x - 30, y - lh / 2, 60, lh, lh / 2);
          g.fillStyle = '#5a3a22';
          g.fill();
          g.strokeStyle = '#8a5a34';
          g.lineWidth = 2;
          g.stroke();
        }
        // البط
        const size = clamp(laneH() * 0.82, 24, 64);
        for (const d of ducks) {
          const x = d.x - camX;
          const y = laneY(d.lane) + Math.sin(flow * 4 + d.phase) * 2;
          if (x < -60 || x > tw + 60) continue;
          g.save();
          g.translate(x, y);
          if (d.spinT > 0) g.rotate(flow * 14);
          const s = size / 40;
          g.scale(s, s);
          if (d.boostT > 0) {
            g.globalCompositeOperation = 'lighter';
            g.drawImage(glowSprite('#7FE8FF', 30), -46, -18, 40, 36);
            g.globalCompositeOperation = 'source-over';
          }
          g.fillStyle = `hsl(${(d.hue % 60) + 35} 95% ${d.streamer ? 62 : 58}%)`;
          g.beginPath();
          g.ellipse(-2, 4, 20, 12, 0, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.arc(12, -8, 9, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#FF8A3D';
          g.beginPath();
          g.moveTo(19, -9);
          g.lineTo(29, -6);
          g.lineTo(19, -3);
          g.fill();
          g.fillStyle = '#0b0c12';
          g.beginPath();
          g.arc(14, -10, 2.2, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.35)';
          g.lineWidth = 2;
          g.beginPath();
          g.ellipse(-4, 3, 10, 6, -0.2, 0, Math.PI);
          g.stroke();
          if (d.streamer) {
            g.fillStyle = '#39FF88';
            g.fillRect(4, -20, 14, 4);
          }
          if (d.shieldT > 0) {
            g.strokeStyle = 'rgba(127,232,255,0.8)';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(2, -2, 26, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }
        if (stormT > 0) {
          g.fillStyle = `rgba(10,14,30,${0.45})`;
          g.fillRect(0, 0, tw, th);
          g.strokeStyle = 'rgba(180,220,255,0.35)';
          g.lineWidth = 1.5;
          for (let i = 0; i < 60; i++) {
            const x = (i * 97 + flow * 900) % tw;
            const y = (i * 53 + flow * 1300) % th;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x - 8, y + 22);
            g.stroke();
          }
        }
        g.restore();
        if (flash > 0) {
          g.fillStyle = `rgba(220,240,255,${flash * 0.35})`;
          g.fillRect(0, 0, v.w, v.h);
        }
        // الأسماء والصور (دائماً بشكل قائم)
        for (const d of ducks) {
          const p = toScreen(d.x, laneY(d.lane));
          if (p.x < -60 || p.x > v.w + 60 || p.y < -60 || p.y > v.h + 60) continue;
          const fs = clamp(laneH() * 0.36, 11, 16);
          const off = v.portrait ? { x: 0, y: size * 0.95 } : { x: 0, y: -size * 0.72 };
          const txt = `${d.place ? `#${d.place} ` : ''}${d.name.slice(0, 12)}${d.test ? '*' : ''}`;
          const half = Math.min(90, txt.length * fs * 0.32);
          const cx = clamp(p.x + off.x, half + 30, v.w - half - 8);
          if (ctx.showAvatars && laneH() > 30) g.drawImage(ctx.hud.avatars.get(d.name, d.avatarUrl, 64), cx - half - 26, p.y + off.y - 11, 22, 22);
          label(g, txt, cx, p.y + off.y, fs, d.streamer ? '#39FF88' : '#fff', 'center', 700);
        }
        // HUD
        const rtl = ctx.lang === 'ar';
        g.direction = rtl ? 'rtl' : 'ltr';
        const top = v.portrait ? 16 : 14;
        ctx.hud.panel(g, 16, top, v.w - 32, 58, '#FFD23F');
        label(g, `${ctx.t({ ar: 'الجولة', en: 'Round' })} ${round}`, rtl ? v.w - 34 : 34, top + 29, 20, '#FFD23F', rtl ? 'right' : 'left', 800);
        const lead = leader();
        ctx.hud.bar(g, v.w / 2 - 160, top + 20, 320, 18, (lead?.x ?? finishOrder[0]?.x ?? 0) / L, '#FFD23F');
        label(g, `🦆 ${ducks.length}${waiting.length ? ` (+${waiting.length})` : ''}`, rtl ? 34 : v.w - 34, top + 29, 18, '#fff', rtl ? 'left' : 'right', 700);
        const board = [...totals.entries()].sort((a, b) => b[1].points - a[1].points).slice(0, v.portrait ? 3 : 5);
        const rows = board.map(([id, t]) => ({ id, name: `${t.name}${t.wins ? ` 🏆${t.wins}` : ''}`, avatarUrl: t.avatarUrl, points: t.points }));
        if (phase === 'lobby' || phase === 'results') {
          const pw = Math.min(v.w - 60, 640);
          const ph = phase === 'lobby' ? 300 : 330;
          const px = v.w / 2 - pw / 2;
          const py = v.h * 0.5 - ph / 2;
          ctx.hud.panel(g, px, py, pw, ph, '#FFD23F');
          if (phase === 'lobby') {
            label(g, `${ctx.t({ ar: 'سباق البط — الجولة', en: 'Duck Dash — Round' })} ${round}`, v.w / 2, py + 44, 30, '#FFD23F', 'center', 900);
            label(g, ctx.t({ ar: 'اكتب !join أو «انضم» أو أرسل هدية لتدخل ببطتك', en: 'Type !join or send a gift to enter your duck' }), v.w / 2, py + 92, 18, '#fff');
            label(g, `${ctx.t({ ar: 'المنضمون', en: 'Joined' })}: ${ducks.length}/${MAX_DUCKS}`, v.w / 2, py + 136, 22, '#39FF88', 'center', 800);
            const names = ducks.map((d) => d.name).slice(0, 12).join(' • ');
            label(g, names, v.w / 2, py + 180, 15, '#C8CBDA', 'center', 500);
            label(g, ducks.length < 2 ? ctx.t({ ar: 'بانتظار مشاهد واحد على الأقل…', en: 'Waiting for at least one viewer…' }) : `${ctx.t({ ar: 'يبدأ خلال', en: 'Starts in' })} ${Math.ceil(phaseT)}`, v.w / 2, py + 240, 24, '#fff', 'center', 800);
          } else {
            label(g, ctx.t({ ar: 'نتائج الجولة', en: 'Round results' }), v.w / 2, py + 40, 28, '#FFD23F', 'center', 900);
            finishOrder.slice(0, 5).forEach((d, i) => label(g, `${i + 1}. ${d.name}  +${POINTS[i]}`, v.w / 2, py + 90 + i * 40, 22, i === 0 ? '#FFD23F' : '#fff', 'center', 700));
            label(g, `${ctx.t({ ar: 'الجولة التالية خلال', en: 'Next round in' })} ${Math.ceil(phaseT)}`, v.w / 2, py + ph - 30, 18, '#8B90A6');
          }
        } else if (!v.portrait && rows.length) ctx.hud.leaderboard(g, rtl ? 16 : v.w - 246, v.h - 44 - 34 * Math.max(1, rows.length) - 20, 230, ctx.t({ ar: 'ترتيب البطولة', en: 'Championship' }), rows, rtl, '#FFD23F');
        if (phase === 'countdown') label(g, phaseT > 0.05 ? String(Math.ceil(phaseT)) : 'GO', v.w / 2, v.h / 2, 120, '#FFD23F', 'center', 900);
      },

      state() {
        const standings = [...ducks].sort((a, b) => (a.place && b.place ? a.place - b.place : a.place ? -1 : b.place ? 1 : b.x - a.x));
        return {
          running: phase === 'race',
          level: round,
          levelName: ctx.t({ ar: `الجولة ${round}`, en: `Round ${round}` }),
          score: streamerPoints,
          timeLeftMs: phase === 'lobby' || phase === 'countdown' || phase === 'results' ? Math.max(0, Math.round(phaseT * 1000)) : undefined,
          goals: [{ label: ctx.t({ ar: 'تقدم المتصدر', en: 'Leader progress' }), current: Math.round(standings[0]?.x ?? 0), target: L }],
          players: standings.slice(0, 10).map((d) => ({ name: d.name, avatarUrl: d.avatarUrl, points: totals.get(d.id)?.points ?? 0 })),
        };
      },
    };
    api.actions = [
      {
        id: 'test-ducks',
        name: { ar: 'إضافة 8 بطات تجريبية', en: 'Add 8 test ducks' },
        run() {
          const names = ['أبو فهد', 'نوره', 'سلطان', 'ريم', 'خالد', 'جود', 'مشاري', 'لمى', 'تركي', 'هيا', 'فيصل', 'دانة'];
          for (let i = 0; i < 8; i++) join(`test-duck-${Date.now()}-${i}`, names[(i + ducks.length) % names.length], undefined, true);
        },
      },
      { id: 'start', name: { ar: 'ابدأ الجولة الآن', en: 'Start round now' }, run: () => phase === 'lobby' && ducks.length >= 2 && startRace() },
    ];
    return api;
  },
};
