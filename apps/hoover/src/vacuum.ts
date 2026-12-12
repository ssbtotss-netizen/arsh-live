/** المكنسة الروبوت (مجسم أصلي)، حركتها، العقل التلقائي للتنظيف، المكانس المساعدة (Instanced)، القطة، المكنسة السحرية */
import * as THREE from 'three';
import type { NavGrid, Obstacles } from './nav';
import type { DirtField } from './dirt';

/* ───────── المجسم الرئيسي ───────── */
export interface VacuumModel {
  group: THREE.Group;
  body: THREE.MeshPhysicalMaterial;
  led: THREE.MeshStandardMaterial;
  brushes: THREE.Object3D[];
  wheels: THREE.Object3D[];
  setColors(body: string, led: string): void;
}

function bodyProfile(r: number) {
  return [
    new THREE.Vector2(0, 0.02 * r),
    new THREE.Vector2(0.94 * r, 0.02 * r),
    new THREE.Vector2(0.985 * r, 0.06 * r),
    new THREE.Vector2(1.0 * r, 0.12 * r),
    new THREE.Vector2(0.99 * r, 0.2 * r),
    new THREE.Vector2(0.95 * r, 0.25 * r),
    new THREE.Vector2(0.9 * r, 0.265 * r),
    new THREE.Vector2(0, 0.27 * r),
  ];
}

export function makeVacuumModel(color: string, ledColor: string, R = 1): VacuumModel {
  const group = new THREE.Group();
  const body = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1d2126', roughness: 0.55 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#05070a', roughness: 0.08, metalness: 0.2, clearcoat: 1 });
  const grey = new THREE.MeshStandardMaterial({ color: '#8d96a0', roughness: 0.45, metalness: 0.3 });
  const led = new THREE.MeshStandardMaterial({ color: '#000000', emissive: ledColor, emissiveIntensity: 2.4 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    group.add(m);
    return m;
  };
  add(new THREE.LatheGeometry(bodyProfile(R), 56), body);
  add(new THREE.CylinderGeometry(0.96 * R, 0.96 * R, 0.03 * R, 48), dark, 0, 0.015 * R);
  // مصد أمامي داكن + نافذة الحساسات
  add(new THREE.CylinderGeometry(1.005 * R, 1.005 * R, 0.09 * R, 48, 1, true, -Math.PI * 0.62, Math.PI * 1.24), dark, 0, 0.1 * R);
  add(new THREE.CylinderGeometry(1.012 * R, 1.012 * R, 0.035 * R, 48, 1, true, -Math.PI * 0.35, Math.PI * 0.7), glass, 0, 0.115 * R);
  // حلقة علوية بلون رمادي
  add(new THREE.TorusGeometry(0.78 * R, 0.012 * R, 6, 56), grey, 0, 0.268 * R, 0, Math.PI / 2);
  // برج الليدار
  add(new THREE.CylinderGeometry(0.22 * R, 0.24 * R, 0.1 * R, 32), body, 0, 0.32 * R, -0.12 * R);
  add(new THREE.CylinderGeometry(0.235 * R, 0.235 * R, 0.035 * R, 32), glass, 0, 0.31 * R, -0.12 * R);
  add(new THREE.CylinderGeometry(0.2 * R, 0.2 * R, 0.012 * R, 32), grey, 0, 0.372 * R, -0.12 * R);
  // أزرار التشغيل + LED
  add(new THREE.CylinderGeometry(0.07 * R, 0.07 * R, 0.014 * R, 24), grey, -0.13 * R, 0.275 * R, 0.42 * R);
  add(new THREE.CylinderGeometry(0.07 * R, 0.07 * R, 0.014 * R, 24), grey, 0.13 * R, 0.275 * R, 0.42 * R);
  add(new THREE.TorusGeometry(0.075 * R, 0.01 * R, 6, 24), led, -0.13 * R, 0.283 * R, 0.42 * R, Math.PI / 2);
  add(new THREE.TorusGeometry(0.075 * R, 0.01 * R, 6, 24), led, 0.13 * R, 0.283 * R, 0.42 * R, Math.PI / 2);
  add(new THREE.TorusGeometry(0.23 * R, 0.012 * R, 6, 40), led, 0, 0.375 * R, -0.12 * R, Math.PI / 2);
  // حساسات أمامية صغيرة
  for (const a of [-0.45, 0, 0.45]) add(new THREE.SphereGeometry(0.03 * R, 10, 8), glass, Math.sin(a) * 1.0 * R, 0.13 * R, Math.cos(a) * 1.0 * R);
  // عجلات
  const wheels: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) wheels.push(add(new THREE.CylinderGeometry(0.16 * R, 0.16 * R, 0.08 * R, 18), dark, sx * 0.78 * R, 0.1 * R, 0, 0, 0, Math.PI / 2));
  // فرش جانبية دوارة
  const brushes: THREE.Object3D[] = [];
  const bristle = new THREE.MeshStandardMaterial({ color: '#c8ccd1', roughness: 0.8 });
  for (const sx of [-1, 1]) {
    const hub = new THREE.Group();
    hub.position.set(sx * 0.62 * R, 0.03 * R, 0.62 * R);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * R, 0.06 * R, 0.03 * R, 12), dark);
    hub.add(c);
    for (let k = 0; k < 3; k++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42 * R, 0.01 * R, 0.025 * R), bristle);
      arm.position.x = 0.21 * R;
      const piv = new THREE.Group();
      piv.rotation.y = (k / 3) * Math.PI * 2;
      piv.add(arm);
      hub.add(piv);
    }
    group.add(hub);
    brushes.push(hub);
  }
  return {
    group,
    body,
    led,
    brushes,
    wheels,
    setColors(b, l) {
      body.color.set(b);
      led.emissive.set(l);
    },
  };
}

/* ───────── الحركة ───────── */
export class Mover {
  x = 0;
  z = 0;
  yaw = Math.PI;
  v = 0;
  w = 0;
  constructor(public radius: number) {}
  get fx() {
    return Math.sin(this.yaw);
  }
  get fz() {
    return Math.cos(this.yaw);
  }
  step(dt: number, throttle: number, steer: number, maxSpeed: number, turnRate: number, obstacles: Obstacles) {
    const tv = throttle * maxSpeed;
    const tw = steer * turnRate;
    this.v += (tv - this.v) * Math.min(1, dt * (Math.abs(tv) > Math.abs(this.v) ? 5 : 8));
    this.w += (tw - this.w) * Math.min(1, dt * 10);
    this.yaw += this.w * dt;
    this.x += this.fx * this.v * dt;
    this.z += this.fz * this.v * dt;
    const before = { x: this.x, z: this.z };
    const hit = obstacles.resolve(this, this.radius);
    if (hit) {
      // انزلاق على الجدار بدل التوقف التام
      const moved = Math.hypot(this.x - before.x, this.z - before.z);
      this.v *= moved > 0.02 ? 0.85 : 0.98;
    }
    return hit;
  }
}

/* ───────── العقل التلقائي: أقرب منطقة متسخة + تفادي العوائق + منع العلوق ───────── */
export class Brain {
  target = -1;
  point: [number, number] | null = null;
  path: [number, number][] = [];
  replanAt = 0;
  private lastX = 0;
  private lastZ = 0;
  private stuckCheck = 0;
  private reverseUntil = 0;
  ignore = new Map<number, number>();
  think(m: Mover, nav: NavGrid, dirt: DirtField, avoid: number[], now: number): [number, number] {
    if (now < this.reverseUntil) return [-0.6, 0.8];
    if (now > this.stuckCheck) {
      const moved = Math.hypot(m.x - this.lastX, m.z - this.lastZ);
      if (this.path.length && moved < 0.12) {
        if (this.target >= 0) this.ignore.set(this.target, now + 8);
        this.reverseUntil = now + 0.55;
        this.path = [];
        this.replanAt = 0;
      }
      this.lastX = m.x;
      this.lastZ = m.z;
      this.stuckCheck = now + 1.6;
    }
    const thr = 18;
    const tgtClean = this.target >= 0 && dirt.navDirt[this.target] <= thr;
    if (!this.path.length || now > this.replanAt || tgtClean) {
      const from = nav.free(nav.idx(m.x, m.z)) ? nav.idx(m.x, m.z) : nav.nearestFree(m.x, m.z);
      this.target = nav.findDirty(from, dirt.navDirt, thr, avoid, this.ignore, now);
      if (this.target < 0) {
        this.path = [];
        this.replanAt = now + 1;
        return [0, 0];
      }
      this.path = nav.pathTo(this.target, m.x, m.z);
      const best = dirtiestIn(dirt, nav, this.target);
      if (best) this.path.push(best);
      this.replanAt = now + 1.4;
    }
    let p = this.path[0];
    while (p && Math.hypot(p[0] - m.x, p[1] - m.z) < 0.3) {
      this.path.shift();
      p = this.path[0];
    }
    if (!p) {
      this.replanAt = 0;
      return [0.3, 0];
    }
    const desired = Math.atan2(p[0] - m.x, p[1] - m.z);
    let diff = desired - m.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const steer = Math.max(-1, Math.min(1, diff * 2.6));
    const throttle = Math.abs(diff) > 1.15 ? 0.05 : Math.max(0.3, 1 - Math.abs(diff) / 1.4);
    return [throttle, steer];
  }
}

/** أكثر نقطة متسخة داخل خلية ملاحة (لالتقاط البقايا) */
function dirtiestIn(dirt: DirtField, nav: NavGrid, cell: number): [number, number] | null {
  const [cx, cz] = nav.center(cell);
  const h = nav.cell / 2 + 0.75;
  const x0 = Math.max(0, Math.floor((cx - h - dirt.b.minX) / dirt.cell));
  const x1 = Math.min(dirt.W - 1, Math.floor((cx + h - dirt.b.minX) / dirt.cell));
  const y0 = Math.max(0, Math.floor((cz - h - dirt.b.minZ) / dirt.cell));
  const y1 = Math.min(dirt.H - 1, Math.floor((cz + h - dirt.b.minZ) / dirt.cell));
  let best = 0, bx = cx, bz = cz;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * dirt.W + x;
      if (dirt.navOf[i] !== cell) continue;
      const v = dirt.data[i];
      if (v > best) (best = v), (bx = dirt.b.minX + (x + 0.5) * dirt.cell), (bz = dirt.b.minZ + (y + 0.5) * dirt.cell);
    }
  return best ? [bx, bz] : null;
}

/* ───────── المكانس المساعدة: كل هدية = مكنسة مستقلة بمدتها وحجمها وقوتها ───────── */
export interface Helper {
  id: number;
  mover: Mover;
  brain: Brain;
  size: number;
  speed: number;
  power: number;
  life: number;
  total: number;
  name: string;
  avatar?: string;
  giftName: string;
  giftIcon?: string;
  giftImage?: string;
  color: THREE.Color;
  spawnT: number;
  dying: number;
  test: boolean;
  /** صوت وصول المكنسة (من إعداد الهدية) */
  sound?: string;
}

export class HelperFleet {
  readonly list: Helper[] = [];
  readonly queue: Omit<Helper, 'mover' | 'brain' | 'spawnT' | 'dying'>[] = [];
  private meshes: THREE.InstancedMesh[] = [];
  private ring: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();
  private seq = 0;
  constructor(
    private scene: THREE.Object3D,
    private max: number,
  ) {
    const R = 1;
    const white = new THREE.MeshPhysicalMaterial({ color: '#f2f4f6', roughness: 0.3, clearcoat: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: '#22272d', roughness: 0.5 });
    const parts: [THREE.BufferGeometry, THREE.Material][] = [
      [new THREE.LatheGeometry(bodyProfile(R), 28), white],
      [new THREE.CylinderGeometry(1.0 * R, 1.0 * R, 0.08 * R, 28, 1, true, -Math.PI * 0.6, Math.PI * 1.2).translate(0, 0.1, 0), dark],
      [new THREE.CylinderGeometry(0.22 * R, 0.24 * R, 0.1 * R, 20).translate(0, 0.32, -0.12), white],
      [new THREE.CylinderGeometry(0.235 * R, 0.235 * R, 0.035 * R, 20).translate(0, 0.31, -0.12), dark],
    ];
    for (const [geo, mat] of parts) {
      const im = new THREE.InstancedMesh(geo, mat, 64);
      im.count = 0;
      im.castShadow = true;
      im.frustumCulled = false;
      scene.add(im);
      this.meshes.push(im);
    }
    this.ring = new THREE.InstancedMesh(new THREE.TorusGeometry(0.8, 0.05, 6, 32).rotateX(Math.PI / 2).translate(0, 0.28, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), 64);
    this.ring.count = 0;
    this.ring.frustumCulled = false;
    scene.add(this.ring);
  }
  setMax(n: number) {
    this.max = Math.max(1, Math.min(60, n));
  }
  enqueue(h: Omit<Helper, 'id' | 'mover' | 'brain' | 'spawnT' | 'dying'>) {
    this.queue.push({ ...h, id: ++this.seq });
  }
  /** يبدأ مكانس من الطابور عند توفر مكان (حدود الأداء) */
  spawnFromQueue(nav: NavGrid, near: { x: number; z: number }, rand: () => number, now: number) {
    const spawned: Helper[] = [];
    while (this.queue.length && this.list.length < this.max) {
      const q = this.queue.shift()!;
      const mover = new Mover(0.32 * q.size);
      let cell = nav.nearestFree(near.x + (rand() - 0.5) * 5, near.z + (rand() - 0.5) * 5);
      if (cell < 0 || !nav.reach[cell]) cell = nav.randomFree(rand);
      const [x, z] = nav.center(cell);
      mover.x = x;
      mover.z = z;
      mover.yaw = rand() * Math.PI * 2;
      const h: Helper = { ...q, mover, brain: new Brain(), spawnT: now, dying: 0 } as Helper;
      this.list.push(h);
      spawned.push(h);
    }
    return spawned;
  }
  relocate(nav: NavGrid, rand: () => number) {
    for (const h of this.list) {
      const [x, z] = nav.center(nav.randomFree(rand));
      h.mover.x = x;
      h.mover.z = z;
      h.brain = new Brain();
    }
  }
  clear() {
    this.list.length = 0;
    this.queue.length = 0;
  }
  update(dt: number, now: number, nav: NavGrid, dirt: DirtField, obstacles: Obstacles, cleanRate: number, onClean: (h: Helper, removed: number) => void) {
    const avoid = this.list.map((h) => h.brain.target);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i];
      h.life -= dt;
      if (h.life <= 0 && !h.dying) h.dying = now;
      if (h.dying && now - h.dying > 0.5) {
        this.list.splice(i, 1);
        continue;
      }
      if (!h.dying) {
        const [th, st] = h.brain.think(h.mover, nav, dirt, avoid, now);
        h.mover.step(dt, th, st, 2.2 * h.speed, 3.2, obstacles);
        const removed = dirt.clean(h.mover.x, h.mover.z, h.mover.radius * 0.95, cleanRate * h.power * dt);
        if (removed) onClean(h, removed);
      }
    }
    // فصل المكانس عن بعضها
    for (let i = 0; i < this.list.length; i++)
      for (let j = i + 1; j < this.list.length; j++) {
        const a = this.list[i].mover, b = this.list[j].mover;
        const dx = b.x - a.x, dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        const min = a.radius + b.radius;
        if (d > 0.0001 && d < min) {
          const push = (min - d) / 2;
          a.x -= (dx / d) * push;
          a.z -= (dz / d) * push;
          b.x += (dx / d) * push;
          b.z += (dz / d) * push;
        }
      }
  }
  render(now: number) {
    const n = this.list.length;
    for (const im of this.meshes) im.count = n;
    this.ring.count = n;
    this.list.forEach((h, i) => {
      const appear = Math.min(1, (now - h.spawnT) / 0.45);
      const vanish = h.dying ? Math.max(0, 1 - (now - h.dying) / 0.5) : 1;
      const s = 0.32 * h.size * easeOutBack(appear) * vanish;
      this.dummy.position.set(h.mover.x, 0, h.mover.z);
      this.dummy.rotation.set(0, h.mover.yaw, 0);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      for (const im of this.meshes) im.setMatrixAt(i, this.dummy.matrix);
      this.ring.setMatrixAt(i, this.dummy.matrix);
      const pulse = 0.75 + Math.sin(now * 6 + h.id) * 0.25;
      this.ring.setColorAt(i, h.color.clone().multiplyScalar(pulse * 1.6));
    });
    for (const im of this.meshes) im.instanceMatrix.needsUpdate = true;
    this.ring.instanceMatrix.needsUpdate = true;
    if (this.ring.instanceColor) this.ring.instanceColor.needsUpdate = true;
  }
  dispose() {
    for (const im of [...this.meshes, this.ring]) {
      this.scene.remove(im);
      im.geometry.dispose();
    }
  }
}

export function easeOutBack(t: number) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/* ───────── القطة (إيقاف مؤقت) ───────── */
export function makeCat() {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: '#f0a14a', roughness: 0.85 });
  const white = new THREE.MeshStandardMaterial({ color: '#fff6ea', roughness: 0.85 });
  const black = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.3 });
  const pink = new THREE.MeshStandardMaterial({ color: '#ff9eb5', roughness: 0.6 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, 0, rz);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  add(new THREE.SphereGeometry(0.2, 18, 14), fur, 0, 0.22, 0, 1, 0.85, 1.35);
  add(new THREE.SphereGeometry(0.12, 14, 10), white, 0, 0.18, 0.12, 1, 0.8, 1);
  add(new THREE.SphereGeometry(0.15, 18, 14), fur, 0, 0.42, 0.24);
  add(new THREE.SphereGeometry(0.07, 12, 10), white, 0, 0.39, 0.36, 1, 0.7, 0.8);
  for (const sx of [-1, 1]) {
    add(new THREE.ConeGeometry(0.055, 0.1, 4), fur, sx * 0.08, 0.56, 0.22, 1, 1, 1, 0, sx * -0.25);
    add(new THREE.ConeGeometry(0.03, 0.06, 4), pink, sx * 0.08, 0.55, 0.235, 1, 1, 1, 0, sx * -0.25);
    add(new THREE.SphereGeometry(0.022, 10, 8), black, sx * 0.055, 0.45, 0.375);
    for (const fz of [-0.15, 0.15]) add(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 8), fur, sx * 0.1, 0.07, fz);
  }
  add(new THREE.SphereGeometry(0.018, 8, 6), pink, 0, 0.405, 0.405);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.25, -0.24), new THREE.Vector3(0, 0.4, -0.38), new THREE.Vector3(0.05, 0.6, -0.35), new THREE.Vector3(0.12, 0.66, -0.25)]), 16, 0.03, 8), fur);
  tail.castShadow = true;
  g.add(tail);
  return { group: g, tail };
}

/* ───────── المكنسة السحرية ───────── */
export function makeBroom() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#8d5a32', roughness: 0.6 });
  const straw = new THREE.MeshStandardMaterial({ color: '#e7c35a', roughness: 0.9, emissive: '#5a4210', emissiveIntensity: 0.4 });
  const band = new THREE.MeshStandardMaterial({ color: '#c62828', roughness: 0.5 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.8, 10), wood);
  handle.position.y = 1.0;
  g.add(handle);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 18, 1, true), straw);
  head.position.y = 0.05;
  head.rotation.x = Math.PI;
  g.add(head);
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 14), band);
  tie.position.y = 0.42;
  g.add(tie);
  g.rotation.z = 0.5;
  const root = new THREE.Group();
  root.add(g);
  return root;
}
