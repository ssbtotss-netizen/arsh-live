/** المكنسة الخارقة — محرك اللعبة: العرض، الحلقة بخطوة ثابتة، المراحل، التأثيرات، الفوز والعد التنازلي، ربط الهدايا */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EventHub, systemClock } from '@batoot/event-engine';
import type { LiveEvent, EffectCommand } from '@batoot/shared';
import { type HooverSettings, type GiftEntry, QUALITY, levelInfo, giftRules, tierSeconds, EFFECT_LABELS, donationPlan, boostFor, teamOf } from './config';
import { Obstacles, NavGrid } from './nav';
import { DirtField, applyDirtShader, type SavedDirt } from './dirt';
import { dirtTypeMap, defaultLogo, loadImage, rng } from './textures';
import { makeVacuumModel, Mover, Brain, HelperFleet, makeCat, makeBroom, type Helper, easeOutBack } from './vacuum';
import { Particles } from './fx';
import { Hud, type HudLabel } from './hud';
import { Sfx } from './audio';
import type { BuildCtx, LevelBuild } from './world/kit';
import { buildSupermarket } from './world/supermarket';
import { buildMall, buildPalace, buildAirport, buildExhibition } from './world/levels';

const BUILDERS = [buildSupermarket, buildMall, buildPalace, buildAirport, buildExhibition];
const STEP = 1 / 60;
const CLEAN_RATE = 950;

export interface GameLog {
  t: number;
  name: string;
  avatar?: string;
  text: string;
  test: boolean;
  kind: 'gift' | 'like' | 'follow' | 'comment' | 'other';
}

/** تقرير تأثير نُفِّذ فعلاً — يُرسل للخادم لقوائم الدعم والمراقبة */
export interface FxReport {
  userId: string;
  name: string;
  avatar?: string;
  label: string;
  icon?: string;
  image?: string;
  category: 'help' | 'sabotage' | null;
  points: number;
  unit?: string;
  test: boolean;
}
/** حالة اللعبة المحفوظة دورياً على الخادم */
export interface SavedGame {
  v: 1;
  level: number;
  wins: number;
  goal: number;
  dirt: SavedDirt | null;
  at: number;
}

export interface GameState {
  dirt: number;
  dirtPct: number;
  level: number;
  levelName: string;
  nextName: string;
  wins: number;
  phase: string;
  countdown: number | null;
  helpers: { id: number; name: string; giftName: string; remaining: number; test: boolean }[];
  queued: number;
  auto: boolean;
  fps: number;
  calls: number;
  tris: number;
  quality: string;
  scale: number;
  log: GameLog[];
  goal: { count: number; target: number } | null;
  effectsPaused: boolean;
}

type Phase = 'loading' | 'play' | 'countdown' | 'won';

export class HooverGame {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 140);
  private hud: Hud;
  readonly sfx: Sfx;
  readonly hub: EventHub;
  private level!: LevelBuild;
  private levelN = 1;
  private nav!: NavGrid;
  private dirt!: DirtField;
  private obstacles!: Obstacles;
  private typeMap?: THREE.Texture;
  private main = { model: makeVacuumModel('#f4f6f8', '#2ee6a8'), mover: new Mover(0.32), brain: new Brain() };
  private fleet: HelperFleet;
  private dust: Particles;
  private sparkle: Particles;
  private confetti: Particles;
  private cat = makeCat();
  private broom = makeBroom();
  private sun = new THREE.DirectionalLight('#ffffff', 1.6);
  private hemi = new THREE.HemisphereLight('#ffffff', '#b9b2a6', 1.1);
  private phase: Phase = 'loading';
  private countdownT = 0;
  private wonT = 0;
  private wins = 0;
  private acc = 0;
  private lastT = 0;
  private time = 0;
  private raf = 0;
  private dyn = 1;
  private frameMs: number[] = [];
  private fps = 60;
  private fpsFrames = 0;
  private fpsT = 0;
  private stateT = 0;
  private camPos = new THREE.Vector3();
  private camYaw = Math.PI;
  private lod: { mesh: THREE.InstancedMesh; far: number; c: THREE.Vector3; r: number }[] = [];
  private prevV = 0;
  private tilt = 0;
  private shake = 0;
  private keys = new Set<string>();
  private touch = { f: 0, t: 0, boost: false };
  private manualUntil = 0;
  private speedMul = { v: 1, until: 0 };
  private sizeMul = { v: 1, until: 0 };
  private catState = { until: 0, name: '', avatar: '', start: 0, leaving: 0 };
  private broomState = { t0: -1, from: new THREE.Vector2(), to: new THREE.Vector2(), name: '', avatar: '', giftName: '' };
  private last?: { name: string; avatar?: string; giftName: string; icon?: string; image?: string };
  private log: GameLog[] = [];
  private goalCount = 0;
  private streaks = new Map<string, number>();
  private rand = rng(7);
  private logo: HTMLImageElement | HTMLCanvasElement = defaultLogo('#12a150');
  private sponsor: HTMLImageElement | null = null;
  private cleanAudio = 0;
  private resizeObs: ResizeObserver;
  effectsPaused = false;
  paused = false;
  onState?: (s: GameState) => void;
  onLibrary?: (gifts: GiftEntry[]) => void;
  onFx?: (fx: FxReport) => void;
  onReady?: () => void;
  ready = false;
  private remote = { f: 0, t: 0, boost: false, until: 0 };
  private libDirty = false;

  constructor(
    private container: HTMLElement,
    public settings: HooverSettings,
    private opts: { orientation?: 'auto' | 'landscape' | 'portrait'; keyboard?: boolean } = {},
  ) {
    const q = QUALITY[settings.graphics.quality];
    this.renderer = new THREE.WebGLRenderer({ antialias: q.aa, powerPreference: 'high-performance', alpha: false, stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    Object.assign(this.renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' });
    container.style.position = getComputedStyle(container).position === 'static' ? 'relative' : container.style.position;
    container.appendChild(this.renderer.domElement);
    this.hud = new Hud(container);
    this.sfx = new Sfx(settings.sound);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = q.shadows;
    if (q.shadows) {
      this.sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
      const c = this.sun.shadow.camera as THREE.OrthographicCamera;
      c.left = c.bottom = -9;
      c.right = c.top = 9;
      c.near = 1;
      c.far = 40;
      this.sun.shadow.bias = -0.0005;
      this.sun.shadow.normalBias = 0.02;
    }
    this.scene.add(this.main.model.group);
    this.fleet = new HelperFleet(this.scene, Math.min(settings.helpers.maxActive, q.maxHelpers));
    this.dust = new Particles(this.scene, q.particles, {});
    this.sparkle = new Particles(this.scene, Math.round(q.particles * 0.8), { additive: true });
    this.confetti = new Particles(this.scene, 500, { square: true });
    this.cat.group.visible = false;
    this.broom.visible = false;
    this.scene.add(this.cat.group, this.broom);
    this.hub = new EventHub({ clock: systemClock, settings: { maxQueue: 5000, maxEffectsPerSecond: 40, effectTtlMs: 600_000, staleEffects: 'play', maxEventAgeMs: 60_000 } });
    this.hub.setEffectConsumers(1);
    this.hub.on('effect', (c) => {
      const ok = this.applyEffect(c);
      this.hub.ack(c.id, ok);
    });
    this.hub.on('event', (e) => this.onEvent(e));
    this.hub.setRules(giftRules(settings));
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    if (opts.keyboard !== false) {
      window.addEventListener('keydown', this.onKey);
      window.addEventListener('keyup', this.onKey);
      window.addEventListener('blur', () => this.keys.clear());
    }
    this.applyLive();
  }

  /* ───────── التحميل ───────── */
  async start(restore?: SavedGame | null) {
    try {
      await Promise.all([document.fonts?.load(`800 40px "Alexandria Variable"`), document.fonts?.load(`600 20px "Alexandria Variable"`)]);
    } catch {
      /* الخط الاحتياطي */
    }
    await this.loadBranding();
    const r = restore && restore.v === 1 && Number.isFinite(restore.level) ? restore : null;
    this.wins = r ? Math.max(0, Math.round(r.wins) || 0) : 0;
    this.goalCount = r ? Math.max(0, Math.round(r.goal) || 0) : 0;
    await this.loadLevel(r ? Math.max(1, Math.min(999, Math.round(r.level))) : Math.max(1, Math.round(this.settings.levels.start)), true);
    if (r?.dirt && this.dirt.importGrid(r.dirt)) this.hud.resetCounter(this.dirtDisplay());
    this.lastT = performance.now();
    this.loop();
    this.ready = true;
    this.onReady?.();
  }
  /** لقطة للحفظ الدوري: اللفل، عدد مرات الفوز، الهدف، والأوساخ المتبقية */
  exportState(): SavedGame | null {
    if (!this.dirt || this.phase === 'loading') return null;
    return { v: 1, level: this.levelN, wins: this.wins, goal: this.goalCount, dirt: this.dirt.exportGrid(), at: Date.now() };
  }
  /** قيادة عن بُعد من صفحة التحكم عندما تعمل اللعبة في رابط البث */
  setRemote(f: number, t: number, boost: boolean) {
    const c = (v: number) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
    this.remote = { f: c(f), t: c(t), boost: !!boost, until: performance.now() + 450 };
  }
  private async loadBranding() {
    const b = this.settings.branding;
    this.logo = (await loadImage(b.logo)) ?? defaultLogo(b.primary);
    this.sponsor = await loadImage(b.sponsorLogo);
  }
  private buildCtx(n: number): BuildCtx {
    const info = levelInfo(n);
    return { settings: this.settings, quality: QUALITY[this.settings.graphics.quality].products, logo: this.logo, sponsor: this.sponsor, round: info.round, seed: 1000 + n * 37 };
  }
  async loadLevel(n: number, first = false) {
    this.phase = 'loading';
    const info = levelInfo(n);
    const keepHelpers = !first;
    if (this.level) this.disposeLevel();
    this.levelN = n;
    const build = BUILDERS[(n - 1) % BUILDERS.length](this.buildCtx(n));
    this.level = build;
    this.scene.add(build.group);
    this.obstacles = new Obstacles(build.obstacles);
    const R = 0.32 * this.settings.vacuum.size;
    this.nav = new NavGrid(build.bounds, build.obstacles, R + 0.04, build.spawn);
    const q = QUALITY[this.settings.graphics.quality];
    this.dirt = new DirtField(build.bounds, q.dirtRes, this.nav, this.obstacles, 500 + n * 13);
    this.dirt.seed(this.settings.dirt.density * build.dirtDensity, 900 + n * 7);
    this.typeMap?.dispose();
    const w = build.bounds.maxX - build.bounds.minX, d = build.bounds.maxZ - build.bounds.minZ;
    this.typeMap = dirtTypeMap(Math.min(2048, Math.max(1024, Math.round(w * 26))), w, d, 77 + n);
    applyDirtShader(build.floorMat, this.dirt, this.typeMap, build.layout);
    // الإضاءة والجو
    this.hemi.color.set(build.sky[0]);
    this.hemi.groundColor.set(build.sky[1]);
    this.renderer.toneMappingExposure = build.exposure;
    this.scene.background = new THREE.Color(build.fog[0]);
    this.scene.fog = new THREE.Fog(build.fog[0], build.fog[1], build.fog[2]);
    const m = this.main.mover;
    m.radius = R;
    m.x = build.spawn.x;
    m.z = build.spawn.z;
    m.yaw = build.spawn.yaw;
    m.v = m.w = 0;
    this.camYaw = m.yaw;
    this.camPos.set(m.x - Math.sin(m.yaw) * 2, 1.1, m.z - Math.cos(m.yaw) * 2);
    this.main.brain = new Brain();
    if (keepHelpers) this.fleet.relocate(this.nav, this.rand);
    else this.fleet.clear();
    this.dust.clear();
    this.sparkle.clear();
    this.catState.until = 0;
    this.cat.group.visible = false;
    this.broomState.t0 = -1;
    this.broom.visible = false;
    this.lod = [];
    build.group.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (im.userData?.lod && im.boundingSphere) this.lod.push({ mesh: im, far: im.userData.lod as number, c: im.boundingSphere.center.clone(), r: im.boundingSphere.radius });
    });
    this.renderer.compile(this.scene, this.camera);
    this.phase = 'play';
    this.hud.resetCounter(this.dirtDisplay());
    this.hud.banner(`LEVEL ${n}`, info.name, '#a8ff78', 3);
    if (!first) this.sfx.level();
    this.pushState(true);
  }
  private disposeLevel() {
    this.scene.remove(this.level.group);
    this.level.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mats = (Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) as THREE.Material[];
      for (const mt of mats) {
        for (const v of Object.values(mt)) if (v instanceof THREE.Texture) v.dispose();
        mt.dispose();
      }
    });
    this.level.layout?.dispose();
    this.dirt?.dispose();
  }
  /** إعادة بناء المظهر فقط (تغيير اسم المتجر/الشعار/الألوان) مع الحفاظ على الأوساخ والتقدم */
  private async rebuildVisuals() {
    if (!this.level) return;
    await this.loadBranding();
    const old = this.level;
    const build = BUILDERS[(this.levelN - 1) % BUILDERS.length](this.buildCtx(this.levelN));
    this.scene.remove(old.group);
    old.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
    });
    this.level = { ...build, bounds: old.bounds, obstacles: old.obstacles };
    this.scene.add(build.group);
    applyDirtShader(build.floorMat, this.dirt, this.typeMap!, build.layout);
  }

  /* ───────── الإعدادات المباشرة ───────── */
  setSettings(next: HooverSettings) {
    const prev = this.settings;
    this.settings = next;
    this.applyLive();
    this.hub.setRules(giftRules(next));
    const b0 = JSON.stringify(prev.branding), b1 = JSON.stringify(next.branding);
    if (b0 !== b1) void this.rebuildVisuals();
    if (prev.vacuum.size !== next.vacuum.size && this.phase !== 'loading') {
      this.main.mover.radius = 0.32 * next.vacuum.size;
    }
  }
  private applyLive() {
    const s = this.settings;
    this.main.model.setColors(s.vacuum.color, s.vacuum.led);
    this.sfx.setVolumes(s.sound);
    this.fleet.setMax(Math.min(s.helpers.maxActive, QUALITY[s.graphics.quality].maxHelpers));
  }

  /* ───────── الإدخال ───────── */
  private onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    const k = e.code;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(k)) {
      if (e.type === 'keydown') this.keys.add(k);
      else this.keys.delete(k);
      if (k.startsWith('Arrow')) e.preventDefault();
    }
  };
  setTouch(f: number, t: number, boost: boolean) {
    this.touch = { f, t, boost };
  }
  private readInput(): { f: number; t: number; boost: boolean; any: boolean } {
    let f = 0, t = 0, boost = false;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) f += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) f -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) t += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) t -= 1;
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) boost = true;
    f += this.touch.f;
    t += this.touch.t;
    boost ||= this.touch.boost;
    if (this.remote.until > performance.now()) {
      f += this.remote.f;
      t += this.remote.t;
      boost ||= this.remote.boost;
    }
    const pads = navigator.getGamepads?.() ?? [];
    for (const p of pads) {
      if (!p) continue;
      const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
      if (Math.abs(ay) > 0.18) f += -ay;
      if (Math.abs(ax) > 0.18) t += -ax;
      if (p.buttons[7]?.pressed || p.buttons[5]?.pressed || p.buttons[0]?.pressed) boost = true;
    }
    f = Math.max(-1, Math.min(1, f));
    t = Math.max(-1, Math.min(1, t));
    return { f, t, boost, any: Math.abs(f) > 0.05 || Math.abs(t) > 0.05 };
  }

  /* ───────── تسجيل المعاينة: وقت افتراضي وخطوات محددة (لا يُستخدم أثناء البث) ───────── */
  private virtual: number | null = null;
  enableVirtualTime() {
    this.virtual = performance.now();
    this.hud.clock = () => (this.virtual ?? performance.now()) / 1000;
    cancelAnimationFrame(this.raf);
  }
  /** يتقدم steps خطوات (1/60 ث) ثم يرسم إطاراً واحداً */
  advance(steps: number) {
    if (this.virtual === null) return;
    for (let i = 0; i < steps; i++) if (this.phase !== 'loading') this.update(STEP);
    this.virtual += steps * STEP * 1000;
    this.hub.tick();
    this.render(steps * STEP, this.virtual);
  }

  /* ───────── الحلقة ───────── */
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    let dt = (now - this.lastT) / 1000;
    this.lastT = now;
    // منع قفز المؤقتات بعد الخلفية أو انقطاع طويل
    dt = Math.min(dt, 0.1);
    if (!this.paused && this.phase !== 'loading') {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= STEP && steps < 6) {
        this.update(STEP);
        this.acc -= STEP;
        steps++;
      }
      if (steps === 6) this.acc = 0;
    }
    this.hub.tick();
    this.render(dt, now);
  };

  private update(dt: number) {
    this.time += dt;
    const now = this.time;
    const s = this.settings;
    const m = this.main.mover;
    // تأثيرات مؤقتة
    if (now > this.speedMul.until) this.speedMul.v = 1;
    if (now > this.sizeMul.until) this.sizeMul.v = 1;
    const R = 0.32 * s.vacuum.size * this.sizeMul.v;
    m.radius += (R - m.radius) * Math.min(1, dt * 4);
    const frozen = now < this.catState.until;
    const inp = this.readInput();
    if (inp.any) this.manualUntil = now + 2;
    let th = 0, st = 0;
    const boost = inp.boost ? 1 + s.vacuum.boostPct / 100 : 1;
    if (!frozen) {
      if (inp.any || !s.vacuum.autoClean || now < this.manualUntil) {
        th = inp.f;
        st = inp.t;
      } else if (this.phase !== 'won') {
        [th, st] = this.main.brain.think(m, this.nav, this.dirt, this.fleet.list.map((h) => h.brain.target), now);
      }
    }
    const maxSpeed = s.vacuum.speed * this.speedMul.v * boost * (0.85 + this.sizeMul.v * 0.15);
    m.step(dt, th, st, maxSpeed, 2.8, this.obstacles);
    if (frozen) m.v *= 0.8;
    // التنظيف تحت المكنسة الرئيسية
    let removed = 0;
    if (!frozen) removed = this.dirt.clean(m.x, m.z, m.radius * 0.96, CLEAN_RATE * s.vacuum.power * dt);
    this.cleanAudio += (Math.min(1, removed / 900) - this.cleanAudio) * 0.2;
    if (removed > 40 && this.dust) {
      const n = Math.min(4, 1 + Math.floor(removed / 300));
      for (let i = 0; i < n; i++) {
        const a = m.yaw + (this.rand() - 0.5) * 2.2;
        const r = m.radius * (1 + this.rand() * 0.5);
        this.dust.spawn(m.x + Math.sin(a) * r, 0.03, m.z + Math.cos(a) * r, 0, 0.3 + this.rand() * 0.4, 0, 0.5, this.rand() < 0.5 ? '#8a6f52' : '#5e4a37', 0.05 + this.rand() * 0.04, 0, 0);
      }
    }
    // المساعدون
    this.fleet.spawnFromQueue(this.nav, m, this.rand, now).forEach((h) => this.helperArrived(h));
    this.fleet.update(dt, now, this.nav, this.dirt, this.obstacles, CLEAN_RATE, (h, rem) => {
      if (rem > 60 && this.rand() < 0.4) {
        const a = h.mover.yaw + (this.rand() - 0.5) * 2;
        this.dust.spawn(h.mover.x + Math.sin(a) * h.mover.radius * 1.2, 0.03, h.mover.z + Math.cos(a) * h.mover.radius * 1.2, 0, 0.3, 0, 0.4, '#7a6248', 0.04, 0, -1);
      }
    });
    // المكنسة الرئيسية لا تتداخل مع المساعدين
    for (const h of this.fleet.list) {
      const dx = h.mover.x - m.x, dz = h.mover.z - m.z;
      const d = Math.hypot(dx, dz), min = h.mover.radius + m.radius;
      if (d > 0.001 && d < min) {
        h.mover.x += (dx / d) * (min - d);
        h.mover.z += (dz / d) * (min - d);
      }
    }
    // المكنسة السحرية
    if (this.broomState.t0 >= 0) {
      const t = (now - this.broomState.t0) / 3.2;
      if (t >= 1) {
        this.broomState.t0 = -1;
        this.broom.visible = false;
      } else {
        const p = this.broomState.from.clone().lerp(this.broomState.to, t);
        this.dirt.wipe(p.x, p.y, 1.5);
        for (let i = 0; i < 3; i++) this.sparkle.spawn(p.x + (this.rand() - 0.5), 0.4 + this.rand() * 0.5, p.y + (this.rand() - 0.5), 0, 0.6, 0, 0.6, '#ffe082', 0.1, 0);
      }
    }
    this.updatePhase(dt, now);
    this.dust.targets[0] = { x: m.x, y: 0.12, z: m.z };
    this.dust.update(dt);
    this.sparkle.update(dt);
    this.confetti.update(dt);
    this.sfx.motorTick(Math.min(1, Math.abs(m.v) / 3), this.cleanAudio);
  }

  private dirtDisplay() {
    if (this.dirt.total <= 0) return 0;
    return Math.max(1, Math.round((this.dirt.total / this.dirt.initialTotal) * this.settings.dirt.start));
  }

  private updatePhase(dt: number, now: number) {
    const s = this.settings;
    if (this.phase === 'play') {
      const disp = this.dirtDisplay();
      if (disp > 0 && disp <= (s.dirt.start * s.dirt.finishBelowPct) / 100) {
        this.dirt.clearResidue(255);
        for (let i = 0; i < 40; i++) this.burst(this.main.mover.x + (this.rand() - 0.5) * 6, this.main.mover.z + (this.rand() - 0.5) * 6, '#e8fff0', 1);
      }
      if (this.dirt.total <= 0) this.startCountdown();
    } else if (this.phase === 'countdown') {
      if (this.dirt.total > 0) {
        this.phase = 'play';
        this.hud.banner('توقف العد!', 'رجعت الأوساخ — نظّف من جديد', '#ff8a65', 2.4);
        return;
      }
      const before = Math.ceil(this.countdownT);
      this.countdownT -= dt;
      const after = Math.ceil(this.countdownT);
      if (after !== before && after >= 0) this.sfx.tick(after);
      if (this.countdownT <= 0) {
        this.phase = 'won';
        this.wonT = now;
        this.wins++;
        this.sfx.win();
        this.hud.banner('فوز!', `${levelInfo(this.levelN).name} نظيف بالكامل`, '#ffd54f', 3.6);
        this.celebrate();
        this.pushState(true);
      }
    } else if (this.phase === 'won') {
      if (now - this.wonT > 3.8) void this.loadLevel(s.levels.autoAdvance ? this.levelN + 1 : this.levelN);
    }
  }
  private startCountdown() {
    this.phase = 'countdown';
    this.countdownT = Math.max(1, this.settings.levels.countdownSec) + 0.999;
    this.sfx.tick(Math.ceil(this.countdownT));
  }
  private celebrate() {
    const m = this.main.mover;
    const cols = ['#ff5252', '#ffd54f', '#69f0ae', '#40c4ff', '#e040fb', '#ffffff'];
    for (let i = 0; i < 420; i++) {
      const a = this.rand() * Math.PI * 2;
      const sp = 1 + this.rand() * 3;
      this.confetti.spawn(m.x + Math.sin(this.camYaw) * 2 + (this.rand() - 0.5) * 3, 2.5 + this.rand() * 2, m.z + Math.cos(this.camYaw) * 2 + (this.rand() - 0.5) * 3, Math.cos(a) * sp, 2 + this.rand() * 3, Math.sin(a) * sp, 3.5, cols[i % cols.length], 0.09, 3.2);
    }
  }
  private burst(x: number, z: number, color: string, n = 18) {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * Math.PI * 2;
      this.sparkle.spawn(x, 0.2 + this.rand() * 0.6, z, Math.cos(a) * 1.5, 1 + this.rand() * 1.5, Math.sin(a) * 1.5, 0.9, color, 0.14, 2);
    }
  }

  /* ───────── الأحداث والتأثيرات ───────── */
  private onEvent(e: LiveEvent) {
    const kind: GameLog['kind'] = e.type === 'gift' ? 'gift' : e.type === 'like' ? 'like' : e.type === 'follow' ? 'follow' : e.type === 'comment' ? 'comment' : 'other';
    const text = e.type === 'gift' ? `${e.gift?.name} ×${e.gift?.count}` : e.type === 'like' ? `تكبيس ×${e.likes}` : e.type === 'comment' ? e.text ?? '' : e.type === 'follow' ? 'متابعة' : e.type;
    this.log.unshift({ t: Date.now(), name: e.user.name, avatar: e.user.avatarUrl, text, test: !!e.test, kind });
    if (this.log.length > 60) this.log.pop();
    if (e.type === 'donation' && e.amount) {
      this.onDonation(e);
      return;
    }
    if (e.type !== 'gift' || !e.gift) return;
    const gift = e.gift;
    // الفرق الحقيقي لسلاسل الكومبو (لا احتساب مرتين)
    let delta = gift.count;
    if (gift.streakId) {
      const prev = this.streaks.get(gift.streakId) ?? 0;
      delta = Math.max(0, gift.count - prev);
      this.streaks.set(gift.streakId, Math.max(prev, gift.count));
      if (this.streaks.size > 500) this.streaks.delete(this.streaks.keys().next().value as string);
    }
    if (delta <= 0) return;
    const entry = this.findGift(gift.name, gift.id);
    this.last = { name: e.user.name, avatar: e.user.avatarUrl, giftName: entry?.name ?? gift.name, icon: entry?.icon, image: gift.imageUrl ?? entry?.image };
    if (this.settings.goal.enabled && this.matches(this.settings.goal.match, gift.name, gift.id)) this.goalCount += delta;
    // تحديث مكتبة الهدايا من بيانات المزود الحقيقية
    if (!e.test) this.learnGift(gift.id, gift.name, gift.unitValue, gift.imageUrl);
    // هدايا غير موجودة في المكتبة: مكنسة حسب قيمة الهدية (إعداد الإصدار 21)
    if (!entry && this.settings.helpers.unknownGifts === 'tier') {
      const sec = tierSeconds(this.settings, gift.unitValue);
      const size = sec >= 60 ? 1.5 : sec >= 30 ? 1.15 : sec >= 15 ? 0.9 : 0.7;
      const life = sec * boostFor(this.settings, 'help');
      for (let i = 0; i < Math.min(delta, 200); i++)
        this.fleet.enqueue({ size, speed: 1, power: size, life, total: life, name: e.user.name, avatar: e.user.avatarUrl, giftName: gift.name, giftImage: gift.imageUrl, giftIcon: 'gift', color: new THREE.Color('#2ee6a8'), test: !!e.test });
      this.onFx?.({ userId: e.user.id, name: e.user.name, avatar: e.user.avatarUrl, label: `${gift.name} ×${delta}`, image: gift.imageUrl, icon: 'gift', category: 'help', points: gift.unitValue * delta, test: !!e.test });
    }
  }
  /** تبرع Streamlabs: كلمات المساعدة تنظف، كلمات التخريب تضيف أوساخاً — والمضاعف يُطبَّق مرة واحدة فقط */
  private onDonation(e: LiveEvent) {
    const amount = e.amount!.value;
    const plan = donationPlan(this.settings, amount, e.text ?? '');
    const money = `${Math.round(amount * 100) / 100} ${e.amount!.currency}`;
    if (!plan) {
      this.hud.toast({ name: e.user.name, avatar: e.user.avatarUrl, text: `تبرع ${money}`, icon: 'gift', color: '#ffd54f' });
      return;
    }
    const tag = plan.mult > 1 ? ` • DONATION X${plan.mult}` : '';
    const label = `تبرع ${money}${tag}`;
    const ok = this.applyEffect(
      { id: `don-${e.id}`, effect: plan.effect, strength: 1, durationMs: 0, repeatIndex: 0, repeatTotal: 1, by: [e.user], sourceEventIds: [e.id], ruleId: 'donation', params: { ...plan.params, giftName: label, giftIcon: plan.kind === 'help' ? 'heart' : 'rocket', noBoost: 1 }, test: !!e.test, issuedAt: 0 },
      true,
    );
    if (ok) this.onFx?.({ userId: e.user.id, name: e.user.name, avatar: e.user.avatarUrl, label, icon: plan.kind === 'help' ? 'heart' : 'rocket', category: plan.kind, points: plan.points, unit: e.amount!.currency, test: !!e.test });
  }
  private matches(match: string, name?: string, id?: string) {
    const m = match.trim().toLowerCase();
    return !!m && (name?.trim().toLowerCase() === m || id?.trim().toLowerCase() === m);
  }
  findGift(name?: string, id?: string) {
    // المطابقة بالمعرّف Gift ID أولاً ثم بالاسم
    return (id ? this.settings.gifts.find((g) => g.enabled && g.giftId && g.giftId === id) : undefined) ?? this.settings.gifts.find((g) => g.enabled && this.matches(g.match, name, id));
  }
  private learnGift(id: string, name: string, coins: number, image?: string) {
    const gifts = this.settings.gifts;
    const ex = gifts.find((g) => this.matches(g.match, name, id) || (g.giftId && g.giftId === id));
    if (ex) {
      if (ex.verified && ex.giftId === id && ex.coins === coins && (!image || ex.image === image)) return;
      Object.assign(ex, { giftId: id, coins, image: image ?? ex.image, verified: true });
    } else return; // الهدايا الجديدة تذهب لمكتبة الهدايا المركزية (قسم المكتشفة) ولا تُضاف للعبة تلقائياً
    this.libDirty = true;
  }

  private applyEffect(c: EffectCommand, silentFx = false): boolean {
    if (this.effectsPaused) return false;
    const p = { ...((c.params ?? {}) as Record<string, number | string | undefined>) };
    // مضاعف الفعالية (LIVE FAST وغيرها) يزيد قوة تأثير الهدايا داخل اللعبة فقط
    const boost = p.noBoost ? 1 : c.ruleId?.startsWith('gift-') ? boostFor(this.settings, p.category as string | undefined) : 1;
    if (boost > 1) {
      if (typeof p.durationSec === 'number' && (c.effect === 'helper' || c.effect === 'speed' || c.effect === 'grow')) p.durationSec *= boost;
      if (typeof p.spots === 'number') p.spots = Math.min(80, Math.round(p.spots * boost));
      if (c.effect === 'clean_percent') p.percent = Math.min(100, Number(p.percent ?? 25) * boost);
      if (c.effect === 'helper' && typeof p.count === 'number' && boost >= 2) p.count = Math.min(20, Math.round(p.count * Math.floor(boost)));
    }
    const ok = this.runEffect(c, p);
    if (ok && !silentFx && this.onFx) {
      const by = c.by[0] ?? { id: 'x', name: 'داعم' };
      const label = String(p.giftName ?? EFFECT_LABELS[c.effect as keyof typeof EFFECT_LABELS] ?? c.effect);
      this.onFx({ userId: String(by.id), name: by.name, avatar: by.avatarUrl, label: boost > 1 ? `${label} ×${boost}` : label, icon: p.giftIcon as string | undefined, image: p.giftImage as string | undefined, category: teamOf(p.category as string | undefined) ?? (c.ruleId === 'likes' || c.ruleId === 'follow' ? 'help' : null), points: typeof p.coins === 'number' ? p.coins : 0, test: c.test });
    }
    return ok;
  }
  private soundOverride: string | undefined;
  /** صوت التأثير مع إمكانية استبداله لكل هدية من مكتبة الهدايا */
  private snd(kind: 'helper' | 'sabotage' | 'superClean' | 'cat' | 'pop' | 'win') {
    const o = this.soundOverride;
    if (o === 'none') return;
    const map: Record<string, () => void> = { helper: () => this.sfx.helper(), sabotage: () => this.sfx.sabotage(), super: () => this.sfx.superClean(), superClean: () => this.sfx.superClean(), cat: () => this.sfx.cat(), pop: () => this.sfx.pop(), win: () => this.sfx.win() };
    (map[o ?? kind] ?? map[kind])();
  }
  private runEffect(c: EffectCommand, p: Record<string, number | string | undefined>): boolean {
    this.soundOverride = typeof p.sound === 'string' ? p.sound : undefined;
    try {
      return this.runEffectInner(c, p);
    } finally {
      this.soundOverride = undefined;
    }
  }
  private runEffectInner(c: EffectCommand, p: Record<string, number | string | undefined>): boolean {
    const by = c.by[0] ?? { id: 'x', name: 'داعم' };
    const giftName = String(p.giftName ?? EFFECT_LABELS[c.effect as keyof typeof EFFECT_LABELS] ?? c.effect);
    const icon = p.giftIcon as string | undefined;
    const image = p.giftImage as string | undefined;
    const num = (k: string, d: number) => (typeof p[k] === 'number' ? (p[k] as number) : d);
    const mult = this.settings.dirt.sabotageMult;
    switch (c.effect) {
      case 'helper': {
        const count = Math.max(1, Math.min(20, Math.round(num('count', 1))));
        const dur = num('durationSec', 10);
        const size = num('size', 0.8);
        for (let i = 0; i < count; i++)
          this.fleet.enqueue({ size, speed: num('speed', 1), power: num('power', 1), life: dur, total: dur, name: by.name, avatar: by.avatarUrl, giftName, giftIcon: icon, giftImage: image, color: new THREE.Color(size >= 1.4 ? '#ffd54f' : size >= 1.05 ? '#ff4d8d' : size >= 0.9 ? '#40c4ff' : '#2ee6a8'), test: c.test, sound: this.soundOverride });
        break;
      }
      case 'dirt':
      case 'layers':
      case 'mega_dirt': {
        const layers = num('layers', c.effect === 'layers' ? 12 : 1);
        const spots = num('spots', c.effect === 'mega_dirt' ? 14 : 4);
        const pts = this.dirt.spread(spots, layers, mult, c.effect === 'dirt' ? this.main.mover : undefined);
        for (const pt of pts) for (let i = 0; i < 10; i++) this.dust.spawn(pt.x + (this.rand() - 0.5) * 2, 2 + this.rand() * 1.5, pt.z + (this.rand() - 0.5) * 2, 0, -1, 0, 1.4, this.rand() < 0.5 ? '#6d5640' : '#8b7355', 0.12, 6);
        this.snd('sabotage');
        this.shake = Math.max(this.shake, c.effect === 'mega_dirt' ? 0.5 : 0.25);
        this.hud.toast({ name: by.name, avatar: by.avatarUrl, text: `${giftName} • ${c.effect === 'layers' ? `${layers} طبقة أوساخ` : c.effect === 'mega_dirt' ? 'تخريب مساحة كبيرة' : 'أوساخ جديدة'}`, icon, image, color: '#ff7043' });
        break;
      }
      case 'super_clean': {
        this.hud.showAlert({ title: 'SUPER CLEAN', name: by.name, avatar: by.avatarUrl, giftName, icon, image });
        this.snd('superClean');
        this.dirt.wipeAll();
        const m = this.main.mover;
        for (let i = 0; i < 60; i++) this.burst(m.x + (this.rand() - 0.5) * 10, m.z + (this.rand() - 0.5) * 10, i % 2 ? '#ffd54f' : '#e8fff0', 2);
        if (this.phase === 'play') this.startCountdown();
        break;
      }
      case 'speed':
      case 'slow': {
        const dur = num('durationSec', 12);
        this.speedMul = { v: num('mult', c.effect === 'speed' ? 1.6 : 0.5), until: this.time + dur };
        this.hud.toast({ name: by.name, avatar: by.avatarUrl, text: `${giftName} • ${c.effect === 'speed' ? 'سرعة' : 'إبطاء'} ${dur}ث`, icon, image, color: c.effect === 'speed' ? '#ffd600' : '#90a4ae' });
        break;
      }
      case 'grow':
      case 'shrink': {
        const dur = num('durationSec', 15);
        this.sizeMul = { v: c.effect === 'grow' ? num('mult', 1.6) : num('mult', 0.6), until: this.time + dur };
        this.hud.toast({ name: by.name, avatar: by.avatarUrl, text: `${giftName} • ${c.effect === 'grow' ? 'تكبير' : 'تصغير'} ${dur}ث`, icon, image, color: '#b388ff' });
        break;
      }
      case 'pause': {
        const dur = num('durationSec', 6);
        this.catState = { until: this.time + dur, name: by.name, avatar: by.avatarUrl ?? '', start: this.time, leaving: 0 };
        this.cat.group.visible = true;
        this.snd('cat');
        this.hud.toast({ name: by.name, avatar: by.avatarUrl, text: `${giftName} • قطة أوقفت المكنسة ${dur}ث`, icon: icon ?? 'cat', image, color: '#ffab40' });
        if (this.phase === 'countdown') this.phase = 'countdown';
        break;
      }
      case 'broom': {
        const m = this.main.mover;
        const a = this.rand() * Math.PI * 2;
        const L = 14;
        this.broomState = { t0: this.time, from: new THREE.Vector2(m.x - Math.cos(a) * L, m.z - Math.sin(a) * L), to: new THREE.Vector2(m.x + Math.cos(a) * L, m.z + Math.sin(a) * L), name: by.name, avatar: by.avatarUrl ?? '', giftName };
        this.broom.visible = true;
        this.snd('helper');
        break;
      }
      case 'clean_percent': {
        const target = (this.dirt.total * Math.min(100, num('percent', 25))) / 100;
        let removed = 0;
        let guard = 0;
        while (removed < target && guard++ < 400) {
          let best = -1, bv = 0;
          for (let i = 0; i < this.dirt.navDirt.length; i++) if (this.dirt.navDirt[i] > bv) (bv = this.dirt.navDirt[i]), (best = i);
          if (best < 0) break;
          const [x, z] = this.nav.center(best);
          removed += this.dirt.wipe(x, z, 2.2);
          if (guard % 4 === 0) this.burst(x, z, '#e8fff0', 4);
        }
        this.hud.toast({ name: by.name, avatar: by.avatarUrl, text: `${giftName} • تنظيف ${num('percent', 25)}%`, icon, image, color: '#69f0ae' });
        break;
      }
      case 'level_restart':
        void this.loadLevel(this.levelN);
        break;
      case 'game_restart':
        this.wins = 0;
        void this.loadLevel(1);
        break;
      case 'level_up':
        void this.loadLevel(this.levelN + 1);
        break;
      case 'level_down':
        void this.loadLevel(Math.max(1, this.levelN - 1));
        break;
      case 'custom':
        this.hud.banner(String(p.text ?? giftName), by.name, '#ffd54f', 2.6);
        this.snd('helper');
        break;
      default:
        return false;
    }
    return true;
  }
  private helperArrived(h: Helper) {
    this.soundOverride = h.sound;
    this.snd('helper');
    this.soundOverride = undefined;
    this.burst(h.mover.x, h.mover.z, `#${h.color.getHexString()}`, 22);
    this.hud.toast({ name: h.name, avatar: h.avatar, text: `${h.giftName} • مكنسة ${Math.round(h.total)}ث`, icon: h.giftIcon, image: h.giftImage, color: `#${h.color.getHexString()}` });
  }

  /* ───────── أوامر لوحة التحكم ───────── */
  ingest(e: unknown) {
    return this.hub.ingest(e);
  }
  command(c: string, v?: unknown) {
    switch (c) {
      case 'restartLevel':
        void this.loadLevel(this.levelN);
        break;
      case 'restartGame':
        this.wins = 0;
        void this.loadLevel(Math.max(1, Math.round(this.settings.levels.start)));
        break;
      case 'level':
        void this.loadLevel(Math.max(1, Math.round(Number(v) || 1)));
        break;
      case 'pause':
        this.paused = v === undefined ? !this.paused : !!v;
        break;
      case 'effects':
        this.effectsPaused = v === undefined ? !this.effectsPaused : !!v;
        break;
      case 'clearHelpers':
        this.fleet.clear();
        break;
      case 'resetGoal':
        this.goalCount = 0;
        break;
      case 'audio':
        this.sfx.start();
        break;
    }
    this.pushState(true);
  }
  /** هدية تجريبية (معلَّمة test ولا تُحتسب كإحصائيات حقيقية) */
  testGift(entry: { match: string; giftId?: string; name: string; coins: number; image?: string }, count: number, user: { name: string; avatar?: string }, combo = false) {
    const id = `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const base = { platform: 'simulator', type: 'gift', user: { id: `sim-${user.name}`, name: user.name, avatarUrl: user.avatar }, test: true, occurredAt: Date.now() };
    if (!combo || count <= 1) {
      this.hub.ingest({ ...base, id, gift: { id: entry.giftId ?? entry.match, name: entry.match, count, unitValue: entry.coins, imageUrl: entry.image } });
      return;
    }
    // كومبو: تحديثات تراكمية لنفس السلسلة (اختبار عدم الاحتساب مرتين)
    const streakId = `${id}-s`;
    let n = 0;
    const steps = Math.min(count, 6);
    for (let k = 1; k <= steps; k++) {
      n = Math.round((count * k) / steps);
      const last = k === steps;
      this.hub.ingest({ ...base, id: `${id}-${k}`, gift: { id: entry.giftId ?? entry.match, name: entry.match, count: n, unitValue: entry.coins, imageUrl: entry.image, streakId, streakEnd: last } });
    }
    // تكرار آخر تحديث عمداً: يجب أن يُرفض كمكرر
    this.hub.ingest({ ...base, id: `${id}-${steps}`, gift: { id: entry.giftId ?? entry.match, name: entry.match, count: n, unitValue: entry.coins, streakId, streakEnd: true } });
  }
  testEvent(type: 'like' | 'follow' | 'comment' | 'donation', user: { name: string; avatar?: string }, extra: { likes?: number; text?: string; amount?: number; currency?: string } = {}) {
    this.hub.ingest({ id: `test-${type}-${Date.now()}-${Math.random()}`, platform: 'simulator', type, user: { id: `sim-${user.name}`, name: user.name, avatarUrl: user.avatar }, test: true, occurredAt: Date.now(), likes: extra.likes, text: extra.text, amount: type === 'donation' ? { value: Math.max(0.01, Number(extra.amount) || 5), currency: extra.currency || 'USD' } : undefined });
  }

  /* ───────── العرض ───────── */
  private resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const q = QUALITY[this.settings.graphics.quality];
    const dpr = Math.min(window.devicePixelRatio || 1, q.dpr) * this.dyn;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 1 ? 74 : 58;
    this.camera.updateProjectionMatrix();
    this.hud.resize(w, h, Math.min(2, window.devicePixelRatio || 1));
    for (const p of [this.dust, this.sparkle, this.confetti]) p.setScale(h * dpr);
  }
  private render(dt: number, now: number) {
    if (!this.level) return;
    const m = this.main.mover;
    const t = this.time;
    // المجسم
    const g = this.main.model.group;
    g.position.set(m.x, 0, m.z);
    g.rotation.y = m.yaw;
    const sc = m.radius;
    g.scale.setScalar(sc);
    const accel = (m.v - this.prevV) / Math.max(dt, 1e-3);
    this.prevV = m.v;
    this.tilt += (Math.max(-0.06, Math.min(0.06, -accel * 0.012)) - this.tilt) * Math.min(1, dt * 8);
    g.rotation.z = -m.w * 0.02;
    g.rotation.x = this.tilt;
    for (const b of this.main.model.brushes) b.rotation.y += dt * (8 + Math.abs(m.v) * 6);
    const frozen = t < this.catState.until;
    this.main.model.led.emissive.set(frozen ? '#ff3b3b' : this.speedMul.v > 1 ? '#ffd600' : this.settings.vacuum.led);
    // القطة
    if (this.cat.group.visible) {
      const age = t - this.catState.start;
      const end = this.catState.until;
      const cg = this.cat.group;
      if (t < end) {
        const j = Math.min(1, age / 0.5);
        cg.position.set(m.x + Math.sin(m.yaw) * m.radius * 0.15, 0.27 * m.radius + Math.sin(j * Math.PI) * 0.45, m.z + Math.cos(m.yaw) * m.radius * 0.15);
        cg.rotation.y = m.yaw + Math.sin(t * 2) * 0.2;
        cg.scale.setScalar((easeOutBack(j) * 0.9 + 0.1) * 0.62);
        this.cat.tail.rotation.y = Math.sin(t * 5) * 0.5;
      } else {
        const k = Math.min(1, (t - end) / 0.6);
        cg.position.x += Math.sin(m.yaw + 1.5) * dt * 4;
        cg.position.z += Math.cos(m.yaw + 1.5) * dt * 4;
        cg.position.y = Math.max(0, cg.position.y - dt * 2);
        cg.scale.setScalar(Math.max(0.01, (1 - k) * 0.62));
        if (k >= 1) cg.visible = false;
      }
    }
    if (this.broomState.t0 >= 0) {
      const k = (t - this.broomState.t0) / 3.2;
      const p = this.broomState.from.clone().lerp(this.broomState.to, k);
      this.broom.position.set(p.x, 0.15 + Math.sin(k * Math.PI * 6) * 0.05, p.y);
      this.broom.rotation.y = Math.atan2(this.broomState.to.x - this.broomState.from.x, this.broomState.to.y - this.broomState.from.y) + Math.PI / 2;
      this.broom.children[0].rotation.x = Math.sin(t * 14) * 0.35;
    }
    this.fleet.render(t);
    // الكاميرا من خلف المكنسة (منظور ثالث ناعم)
    let dy = m.yaw - this.camYaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.camYaw += dy * Math.min(1, dt * 4.5);
    const portrait = this.camera.aspect < 1;
    const dist = (portrait ? 1.75 : 1.5) + m.radius * 1.5;
    const height = (portrait ? 1.0 : 0.82) + m.radius * 0.9;
    let cx = m.x - Math.sin(this.camYaw) * dist;
    let cz = m.z - Math.cos(this.camYaw) * dist;
    const hit = this.obstacles.rayHit(m.x, m.z, cx, cz, 0.15);
    if (hit < 1) {
      const f = Math.max(0.35, hit * 0.92);
      cx = m.x + (cx - m.x) * f;
      cz = m.z + (cz - m.z) * f;
    }
    const target = new THREE.Vector3(cx, height, cz);
    this.camPos.lerp(target, 1 - Math.exp(-dt * 7));
    this.camera.position.copy(this.camPos);
    if (this.shake > 0 && this.settings.graphics.cameraShake) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.15;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.1;
      this.shake = Math.max(0, this.shake - dt * 1.5);
    }
    this.camera.lookAt(m.x + Math.sin(this.camYaw) * 2.4, 0.2, m.z + Math.cos(this.camYaw) * 2.4);
    // الظل يتبع المكنسة
    const sv = this.level.sun;
    this.sun.position.set(m.x + sv[0] * 0.5, sv[1] * 0.6, m.z + sv[2] * 0.5);
    this.sun.target.position.set(m.x, 0, m.z);
    // LOD: إخفاء دفعات المنتجات البعيدة (مع هامش حتى لا تظهر فجأة أمام الكاميرا)
    for (const l of this.lod) {
      const d = l.c.distanceTo(this.camera.position) - l.r;
      l.mesh.visible = d < (l.mesh.visible ? l.far + 2 : l.far);
    }
    this.dirt.flush(this.renderer);
    this.renderer.render(this.scene, this.camera);
    // واجهة البث
    const labels: HudLabel[] = [];
    const W = this.hud.canvas.width, H = this.hud.canvas.height;
    const v = new THREE.Vector3();
    const proj = (x: number, y: number, z: number) => {
      v.set(x, y, z).project(this.camera);
      if (v.z > 1 || v.z < -1) return null;
      return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] as const;
    };
    for (const h of this.fleet.list) {
      const p = proj(h.mover.x, 0.5 * h.size + 0.25, h.mover.z);
      if (!p) continue;
      labels.push({ x: p[0], y: p[1], name: h.name, avatar: h.avatar, giftName: h.giftName, giftIcon: h.giftIcon, giftImage: h.giftImage, remaining: Math.max(0, h.life), total: h.total, color: `#${h.color.getHexString()}`, alpha: h.dying ? 0.4 : 1 });
    }
    if (this.cat.group.visible && t < this.catState.until) {
      const p = proj(m.x, 0.95, m.z);
      if (p) labels.push({ x: p[0], y: p[1], name: this.catState.name, avatar: this.catState.avatar, giftName: 'قطة التعطيل', giftIcon: 'cat', remaining: this.catState.until - t, total: this.catState.until - this.catState.start, color: '#ffab40', alpha: 1 });
    }
    if (this.broomState.t0 >= 0) {
      const p = proj(this.broom.position.x, 1.6, this.broom.position.z);
      if (p) labels.push({ x: p[0], y: p[1], name: this.broomState.name, avatar: this.broomState.avatar, giftName: this.broomState.giftName, giftIcon: 'star', remaining: 3.2 - (t - this.broomState.t0), total: 3.2, color: '#ffd54f', alpha: 1 });
    }
    const info = levelInfo(this.levelN);
    const goalGift = this.settings.goal.enabled ? this.findGift(this.settings.goal.match) : undefined;
    this.hud.draw(
      {
        dirt: this.dirtDisplay(),
        level: this.levelN,
        levelName: info.name,
        levelEn: info.en,
        nextName: levelInfo(this.levelN + 1).name,
        wins: this.wins,
        helpers: this.fleet.list.length,
        queued: this.fleet.queue.length,
        auto: this.settings.vacuum.autoClean,
        fps: this.settings.graphics.showFps ? this.fps : 0,
        last: this.last,
        goal: this.settings.goal.enabled ? { icon: goalGift?.icon, image: goalGift?.image, name: this.settings.goal.match, count: this.goalCount, target: this.settings.goal.target } : undefined,
        countdown: this.phase === 'countdown' ? Math.max(0, Math.ceil(this.countdownT - 1)) : null,
        countdownFrac: this.phase === 'countdown' ? this.countdownT % 1 : 0,
        paused: this.paused,
      },
      labels,
      this.settings.hud,
      now / 1000,
    );
    // قياس الأداء + الدقة الديناميكية
    this.fpsFrames++;
    this.frameMs.push(dt * 1000);
    if (now - this.fpsT > 1000) {
      this.fps = (this.fpsFrames * 1000) / (now - this.fpsT);
      this.fpsFrames = 0;
      this.fpsT = now;
      if (this.settings.graphics.dynamicRes && this.frameMs.length > 20) {
        const avg = this.frameMs.reduce((a, b) => a + b, 0) / this.frameMs.length;
        const prev = this.dyn;
        if (avg > 19) this.dyn = Math.max(0.55, this.dyn - 0.08);
        else if (avg < 14.5) this.dyn = Math.min(1, this.dyn + 0.04);
        if (Math.abs(prev - this.dyn) > 0.01) this.resize();
      }
      this.frameMs.length = 0;
    }
    if (now - this.stateT > 250) this.pushState();
  }
  private pushState(force = false) {
    this.stateT = performance.now();
    if (this.libDirty) {
      this.libDirty = false;
      this.onLibrary?.(this.settings.gifts);
    }
    if (!this.onState || (!force && this.phase === 'loading')) return;
    const info = this.renderer.info.render;
    this.onState({
      dirt: this.dirt ? this.dirtDisplay() : 0,
      dirtPct: this.dirt ? Math.round((this.dirt.total / this.dirt.initialTotal) * 1000) / 10 : 100,
      level: this.levelN,
      levelName: levelInfo(this.levelN).name,
      nextName: levelInfo(this.levelN + 1).name,
      wins: this.wins,
      phase: this.phase,
      countdown: this.phase === 'countdown' ? Math.max(0, Math.ceil(this.countdownT - 1)) : null,
      helpers: this.fleet.list.map((h) => ({ id: h.id, name: h.name, giftName: h.giftName, remaining: Math.max(0, Math.round(h.life)), test: h.test })),
      queued: this.fleet.queue.length,
      auto: this.settings.vacuum.autoClean,
      fps: Math.round(this.fps),
      calls: info.calls,
      tris: info.triangles,
      quality: this.settings.graphics.quality,
      scale: Math.round(this.dyn * 100) / 100,
      log: this.log.slice(0, 30),
      goal: this.settings.goal.enabled ? { count: this.goalCount, target: this.settings.goal.target } : null,
      effectsPaused: this.effectsPaused,
    });
  }
  destroy() {
    cancelAnimationFrame(this.raf);
    this.resizeObs.disconnect();
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
    this.disposeLevel();
    this.fleet.dispose();
    this.sfx.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.hud.canvas.remove();
  }
}
