import type { ControlAction, EffectCommand, HubGameState, LiveEvent, PerfMode, Team } from '@batoot/shared';
import { Audio } from './audio';
import { Fx } from './fx';
import { Hud, type BoardEntry } from './hud';
import { Input } from './input';
import { DIFFICULTY_MUL, type Difficulty, type GameContext, type GameInstance, type GameModule, type L, type View } from './types';

export interface HostOptions {
  lang?: 'ar' | 'en';
  orientation?: 'auto' | 'portrait' | 'landscape';
  difficulty?: Difficulty;
  perf?: PerfMode;
  showAvatars?: boolean;
  /** تشغيل اللعبة تلقائياً بعد النهاية (مناسب للبث المتواصل) */
  autoRestartMs?: number;
  onState?: (s: HubGameState) => void;
  onAck?: (id: string, ok: boolean) => void;
  /** نافذة العرض للعرض المصغّر في المتجر */
  attract?: boolean;
}

export interface HostStats {
  effectsApplied: number;
  effectsRejected: number;
  byEffect: Record<string, number>;
  sessionMs: number;
  rounds: number;
  wins: number;
  losses: number;
  bestScore: number;
  fps: number;
  renderScale: number;
}

const STEP = 1 / 60;

/**
 * مضيف اللعبة: حلقة بخطوة ثابتة على ساعة monotonic، تحجيم طولي/عرضي، إدخال، صوت، HUD،
 * تكيّف الأداء، وتسليم التأثيرات القادمة من محرك الأحداث.
 */
export class GameHost {
  readonly canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  readonly audio = new Audio();
  readonly input = new Input();
  readonly fx = new Fx();
  readonly hud = new Hud();
  readonly game: GameInstance;
  view: View = { w: 1280, h: 720, portrait: false };
  difficulty: Difficulty;
  perf: PerfMode;
  paused = false;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private ro: ResizeObserver;
  private board = new Map<string, BoardEntry>();
  private stateTimer = 0;
  private frameTimes: number[] = [];
  private adapt = 1;
  private adaptTimer = 0;
  private endTimer = -1;
  private lastFrameAt = 0;
  readonly stats: HostStats;
  private storeKey: string;

  constructor(
    private container: HTMLElement,
    readonly module: GameModule,
    private opts: HostOptions = {},
  ) {
    this.difficulty = opts.difficulty ?? 'normal';
    this.perf = opts.perf ?? 'balanced';
    this.fx.perf = this.perf;
    this.hud.showAvatars = opts.showAvatars ?? true;
    this.storeKey = `batoot.game.${module.meta.id}`;
    const saved = this.load();
    this.stats = { effectsApplied: 0, effectsRejected: 0, byEffect: {}, sessionMs: 0, rounds: 0, wins: saved.wins, losses: saved.losses, bestScore: saved.best, fps: 0, renderScale: 1 };
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'display:block;position:absolute;touch-action:none;outline:none';
    this.canvas.tabIndex = 0;
    // لا نلغي تموضع الحاوية (absolute/fixed) — فقط نضمن أنها ليست static
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.appendChild(this.canvas);
    this.g = this.canvas.getContext('2d', { alpha: false })!;
    this.computeView();
    this.game = module.create(this.ctx());
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(container);
    this.layout();
    if (!opts.attract) {
      this.input.attach(this.canvas, (cx, cy) => {
        const r = this.canvas.getBoundingClientRect();
        return { x: ((cx - r.left) / r.width) * this.view.w, y: ((cy - r.top) / r.height) * this.view.h };
      });
      this.canvas.addEventListener('pointerdown', () => this.audio.resume());
      window.addEventListener('keydown', this.onKey);
    }
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private load() {
    try {
      const v = JSON.parse(localStorage.getItem(this.storeKey) || '{}');
      return { wins: v.wins | 0, losses: v.losses | 0, best: v.best | 0 };
    } catch {
      return { wins: 0, losses: 0, best: 0 };
    }
  }
  private save() {
    try {
      localStorage.setItem(this.storeKey, JSON.stringify({ wins: this.stats.wins, losses: this.stats.losses, best: this.stats.bestScore }));
    } catch {
      /* التخزين غير متاح في بعض المصادر */
    }
  }

  private onKey = (e: KeyboardEvent) => {
    this.audio.resume();
    if (e.code === 'KeyF') this.toggleFullscreen();
    if (e.code === 'KeyP') this.paused = !this.paused;
  };

  toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else this.container.requestFullscreen?.().catch(() => undefined);
  }

  private ctx(): GameContext {
    const self = this;
    return {
      get view() {
        return self.view;
      },
      get lang() {
        return self.opts.lang ?? 'ar';
      },
      get difficulty() {
        return self.difficulty;
      },
      get perf() {
        return self.perf;
      },
      get showAvatars() {
        return self.hud.showAvatars;
      },
      audio: this.audio,
      input: this.input,
      fx: this.fx,
      hud: this.hud,
      credit: (by, points, team) => this.credit(by, points, team),
      board: (n, team) => this.topBoard(n, team),
      toast: (text, color, avatar) => this.hud.toast(text, color, avatar),
      banner: (text, color, sub) => this.hud.banner(text, color, sub),
      t: (l: L) => (this.opts.lang === 'en' ? l.en : l.ar),
      finish: (r, o) => this.finish(r, o?.restart ?? true),
    };
  }

  get difficultyMul() {
    return DIFFICULTY_MUL[this.difficulty];
  }

  private computeView() {
    const r = this.container.getBoundingClientRect();
    const o = this.opts.orientation ?? 'auto';
    const portrait = o === 'portrait' || (o === 'auto' && r.height > r.width * 1.05);
    this.view = portrait ? { w: 720, h: 1280, portrait: true } : { w: 1280, h: 720, portrait: false };
  }

  setOrientation(o: 'auto' | 'portrait' | 'landscape') {
    this.opts.orientation = o;
    this.layout();
  }

  private layout() {
    const before = this.view.portrait;
    this.computeView();
    if (before !== this.view.portrait) this.game?.resize?.(this.view);
    const r = this.container.getBoundingClientRect();
    const s = Math.min(r.width / this.view.w, r.height / this.view.h) || 1;
    const cw = Math.floor(this.view.w * s);
    const ch = Math.floor(this.view.h * s);
    const maxDpr = this.perf === 'economy' ? 1 : this.perf === 'balanced' ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * this.adapt;
    this.canvas.style.width = `${cw}px`;
    this.canvas.style.height = `${ch}px`;
    this.canvas.style.left = `${Math.floor((r.width - cw) / 2)}px`;
    this.canvas.style.top = `${Math.floor((r.height - ch) / 2)}px`;
    this.canvas.width = Math.max(1, Math.floor(cw * dpr));
    this.canvas.height = Math.max(1, Math.floor(ch * dpr));
    this.stats.renderScale = Math.round(dpr * 100) / 100;
  }

  setPerf(p: PerfMode) {
    this.perf = p;
    this.fx.perf = p;
    this.adapt = 1;
    this.layout();
  }

  setDifficulty(d: Difficulty) {
    this.difficulty = d;
  }

  credit(by: { id: string; name: string; avatarUrl?: string }[], points: number, team?: Team) {
    if (!by.length) return;
    const each = points / by.length;
    for (const v of by) {
      const e = this.board.get(v.id) ?? { id: v.id, name: v.name, avatarUrl: v.avatarUrl, points: 0, team };
      e.points += each;
      if (team) e.team = team;
      this.board.set(v.id, e);
    }
  }

  topBoard(n = 5, team?: Team): BoardEntry[] {
    return [...this.board.values()].filter((e) => !team || e.team === team).sort((a, b) => b.points - a.points).slice(0, n);
  }

  /** تطبيق تأثير قادم من المحرك */
  applyEffect(cmd: EffectCommand): boolean {
    let ok = false;
    try {
      ok = this.game.applyEffect(cmd);
    } catch (err) {
      console.error('[game] effect failed', err);
    }
    if (ok) {
      this.stats.effectsApplied++;
      this.stats.byEffect[cmd.effect] = (this.stats.byEffect[cmd.effect] ?? 0) + 1;
      if (cmd.repeatIndex === 0) {
        this.credit(cmd.by, 10 * cmd.strength, cmd.team);
        const def = this.module.meta.effects.find((x) => x.id === cmd.effect);
        const who = cmd.by[0];
        const name = def ? (this.opts.lang === 'en' ? def.name.en : def.name.ar) : cmd.effect;
        const col = def?.team === 'saboteurs' ? '#FF6B85' : def?.team === 'helpers' ? '#5CFFA3' : '#C9A2FF';
        this.hud.toast(`${who?.name ?? ''} • ${cmd.label ?? ''} ← ${name}${cmd.test ? ' (تجريبي)' : ''}`, col, who);
      }
    } else this.stats.effectsRejected++;
    this.opts.onAck?.(cmd.id, ok);
    return ok;
  }

  onEvent(e: LiveEvent) {
    this.game.onEvent?.(e);
  }

  control(a: ControlAction, v?: unknown) {
    switch (a) {
      case 'panic':
        this.game.clearEffects();
        this.fx.clear();
        this.hud.banner(this.opts.lang === 'en' ? 'Effects stopped' : 'تم إيقاف التأثيرات', '#FF4D6D');
        break;
      case 'game.reset':
      case 'game.start':
        this.restart();
        break;
      case 'game.stop':
        this.paused = true;
        break;
      case 'volume':
        this.audio.setVolume(Number(v));
        break;
      case 'perf.mode':
        if (v === 'economy' || v === 'balanced' || v === 'pro') this.setPerf(v);
        break;
    }
  }

  /** اختبار تأثير مباشرة بدون بث */
  testEffect(effect: string, strength = 1, name = 'اختبار') {
    const def = this.module.meta.effects.find((x) => x.id === effect);
    return this.applyEffect({
      id: `local-test-${Math.random().toString(36).slice(2)}`,
      effect,
      strength,
      durationMs: def?.defaultDurationMs ?? 5000,
      repeatIndex: 0,
      repeatTotal: 1,
      by: [{ id: `tester-${name}`, name }],
      sourceEventIds: [],
      ruleId: 'local-test',
      test: true,
      issuedAt: performance.now(),
      label: this.opts.lang === 'en' ? 'Test' : 'اختبار',
      team: def?.team === 'neutral' ? undefined : def?.team,
    });
  }

  restart() {
    this.endTimer = -1;
    this.paused = false;
    this.fx.clear();
    this.game.reset();
  }

  private finish(r: 'win' | 'loss', restart = true) {
    this.stats.rounds++;
    if (r === 'win') this.stats.wins++;
    else this.stats.losses++;
    const s = this.game.state().score;
    if (s > this.stats.bestScore) this.stats.bestScore = s;
    this.save();
    if (restart && this.opts.autoRestartMs !== 0) this.endTimer = (this.opts.autoRestartMs ?? 7000) / 1000;
  }

  private frame = (t: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const minFrame = this.perf === 'economy' ? 1000 / 31 : 0;
    if (t - this.lastFrameAt < minFrame) return;
    const ft = t - this.lastFrameAt;
    this.lastFrameAt = t;
    let dt = (t - this.last) / 1000;
    this.last = t;
    // عند الرجوع من الخلفية لا نشغّل الوقت الضائع دفعة واحدة (لا قفز في المؤقتات)
    if (dt > 0.25) dt = STEP;
    if (!this.paused) {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= STEP && steps < 5) {
        this.step(STEP);
        this.acc -= STEP;
        steps++;
      }
      if (steps === 5) this.acc = 0;
    } else this.input.endFrame();
    this.render();
    this.adaptive(ft);
  };

  private step(dt: number) {
    this.input.poll();
    if (this.input.hit('KeyR') || (this.endTimer > 0 && this.input.hit('Enter'))) this.restart();
    this.stats.sessionMs += dt * 1000;
    if (this.endTimer > 0) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.restart();
    }
    this.game.update(dt);
    this.fx.update(dt);
    this.hud.update(dt);
    this.input.endFrame();
    this.stateTimer += dt;
    if (this.stateTimer >= 0.5 && this.opts.onState) {
      this.stateTimer = 0;
      this.opts.onState(this.publicState());
    }
  }

  publicState(): HubGameState {
    const s = this.game.state();
    const best = this.topBoard(1)[0];
    return {
      gameId: this.module.meta.id,
      ...s,
      wins: this.stats.wins,
      losses: this.stats.losses,
      bestPlayer: best ? { name: best.name, avatarUrl: best.avatarUrl, points: Math.round(best.points) } : undefined,
      players: s.players ?? this.topBoard(10).map((e) => ({ name: e.name, avatarUrl: e.avatarUrl, points: Math.round(e.points), team: e.team })),
    };
  }

  private render() {
    const g = this.g;
    const k = this.canvas.width / this.view.w;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.save();
    this.fx.applyShake(g);
    this.game.render(g);
    this.fx.render(g);
    g.restore();
    const rtl = (this.opts.lang ?? 'ar') === 'ar';
    const tw = Math.min(420, this.view.w * 0.55);
    this.hud.drawToasts(g, rtl ? this.view.w - tw - 16 : 16, this.view.portrait ? 150 : 96, tw, rtl);
    this.hud.drawBanner(g, this.view.w, this.view.h);
    if (this.paused) {
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(0, 0, this.view.w, this.view.h);
      g.fillStyle = '#fff';
      g.font = `800 48px "Alexandria Variable", Alexandria, sans-serif`;
      g.textAlign = 'center';
      g.fillText(rtl ? 'إيقاف مؤقت' : 'Paused', this.view.w / 2, this.view.h / 2);
    }
  }

  /** العرض التكيفي: نخفض دقة الرسم تلقائياً إذا لم يحافظ الجهاز على معدل الإطارات */
  private adaptive(ft: number) {
    this.frameTimes.push(ft);
    if (this.frameTimes.length > 60) this.frameTimes.shift();
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.stats.fps = Math.round(1000 / Math.max(1, avg));
    this.adaptTimer += ft;
    if (this.adaptTimer < 2000 || this.perf === 'economy') return;
    this.adaptTimer = 0;
    const budget = 1000 / 55;
    if (avg > budget * 1.3 && this.adapt > 0.6) {
      this.adapt = Math.round((this.adapt - 0.15) * 100) / 100;
      this.layout();
    } else if (avg < budget * 0.9 && this.adapt < 1) {
      this.adapt = Math.min(1, Math.round((this.adapt + 0.1) * 100) / 100);
      this.layout();
    }
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.input.detach();
    window.removeEventListener('keydown', this.onKey);
    this.audio.ctx?.close().catch(() => undefined);
    this.canvas.remove();
  }
}
