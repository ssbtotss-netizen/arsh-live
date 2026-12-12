/** أدوات بناء العوالم: دمج الهندسات الثابتة (رسمة واحدة لكل خامة)، النسخ المتكررة Instancing، قطع أثاث مشتركة */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Box, Bounds } from '../nav';
import type { HooverSettings } from '../config';
import { canvas, toTex, FONT } from '../textures';

export interface BuildCtx {
  settings: HooverSettings;
  quality: number; // 0..1 كثافة التفاصيل
  logo: HTMLImageElement | HTMLCanvasElement;
  sponsor: HTMLImageElement | HTMLCanvasElement | null;
  round: number;
  seed: number;
}

export interface LevelBuild {
  group: THREE.Group;
  bounds: Bounds;
  obstacles: Box[];
  spawn: { x: number; z: number; yaw: number };
  floorMat: THREE.MeshStandardMaterial;
  layout: THREE.Texture | null;
  dirtDensity: number;
  sky: [string, string];
  sun: [number, number, number];
  exposure: number;
  fog: [string, number, number];
}

/** يجمع الهندسات الثابتة ويدمجها لكل خامة في Mesh واحد (أداء: رسمات أقل بكثير) */
export class Merger {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  add(mat: THREE.Material, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((g.attributes.position.count) * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    this.e.set(rx, ry, rz);
    this.q.setFromEuler(this.e);
    this.m4.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(this.m4);
    let a = this.parts.get(mat);
    if (!a) this.parts.set(mat, (a = []));
    a.push(g);
    return this;
  }
  box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
    return this.add(mat, boxGeo(w, h, d), x, y, z, ry);
  }
  rbox(mat: THREE.Material, w: number, h: number, d: number, r: number, x: number, y: number, z: number, ry = 0) {
    return this.add(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), x, y, z, ry);
  }
  cyl(mat: THREE.Material, rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 16, rx = 0, rz = 0) {
    return this.add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, 0, rx, rz);
  }
  build(group: THREE.Group, opts: { shadow?: boolean; receive?: boolean } = {}) {
    for (const [mat, geos] of this.parts) {
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = !!opts.shadow;
      mesh.receiveShadow = opts.receive ?? false;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      group.add(mesh);
    }
    this.parts.clear();
  }
}

const boxCache = new Map<string, THREE.BoxGeometry>();
export function boxGeo(w: number, h: number, d: number) {
  const k = `${w}|${h}|${d}`;
  let g = boxCache.get(k);
  if (!g) boxCache.set(k, (g = new THREE.BoxGeometry(w, h, d)));
  return g;
}

/** نسخ متكررة لهندسة واحدة (كراسي، منتجات، أضواء) — مع لون اختياري لكل نسخة وإزاحة أطلس */
export class Inst {
  mats: THREE.Matrix4[] = [];
  colors: THREE.Color[] = [];
  atlas: number[] = [];
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  constructor(
    public geo: THREE.BufferGeometry,
    public mat: THREE.Material,
    public grid = 2,
  ) {}
  add(x: number, y: number, z: number, ry = 0, s = 1, color?: THREE.Color | string, atlas = -1, sy = s) {
    this.e.set(0, ry, 0);
    this.q.setFromEuler(this.e);
    this.mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(s, sy, s)));
    if (color) this.colors.push(color instanceof THREE.Color ? color : new THREE.Color(color));
    if (atlas >= 0) this.atlas.push(atlas);
    return this;
  }
  build(group: THREE.Group, opts: { shadow?: boolean } = {}) {
    if (!this.mats.length) return null;
    const m = new THREE.InstancedMesh(this.geo, this.mat, this.mats.length);
    this.mats.forEach((mm, i) => m.setMatrixAt(i, mm));
    if (this.colors.length === this.mats.length) this.colors.forEach((c, i) => m.setColorAt(i, c));
    if (this.atlas.length === this.mats.length) {
      const a = new Float32Array(this.mats.length * 2);
      const n = this.grid;
      this.atlas.forEach((v, i) => {
        a[i * 2] = (v % n) / n;
        a[i * 2 + 1] = (n - 1 - Math.floor(v / n)) / n;
      });
      // كل دفعة تملك نسخة من الهندسة حتى لا تتشارك سمة الأطلس
      this.geo = this.geo.clone();
      m.geometry = this.geo;
      this.geo.setAttribute('aAtlas', new THREE.InstancedBufferAttribute(a, 2));
    }
    m.castShadow = !!opts.shadow;
    m.computeBoundingSphere();
    m.instanceMatrix.needsUpdate = true;
    group.add(m);
    return m;
  }
}

/** خامة بأطلس 2×2 (ملصقات المنتجات): كل نسخة تختار خلية */
export function atlasMaterial(map: THREE.Texture, rough = 0.45, extra: THREE.MeshStandardMaterialParameters = {}, grid = 2) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, ...extra });
  const k = (1 / grid).toFixed(6);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aAtlas;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vMapUv * ${k} + aAtlas;\n#endif`);
  };
  m.customProgramCacheKey = () => `atlas${grid}`;
  return m;
}

export const MAT = {
  std: (color: string, rough = 0.6, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }),
  glow: (color: string, intensity = 1.6) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity, roughness: 1 }),
  glass: (tint = '#bfe6ff', opacity = 0.28) => new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.05, metalness: 0, transparent: true, opacity, depthWrite: false }),
};

/** لوحة بنص (Mesh) — تُستخدم للافتات واللوحات الإعلانية */
export function textPanel(tex: THREE.Texture, w: number, h: number, emissive = 0.9) {
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: emissive, roughness: 0.6 });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

/** جدران محيطية + سقف بأضواء لوحية */
export function shell(g: THREE.Group, b: Bounds, opts: { height: number; wall: string; ceiling: string; trim?: string; lights?: 'panels' | 'strips' | 'none'; panelStep?: number; skip?: ('minZ' | 'maxZ' | 'minX' | 'maxX')[] }) {
  const m = new Merger();
  const wall = MAT.std(opts.wall, 0.85);
  const w = b.maxX - b.minX;
  const d = b.maxZ - b.minZ;
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const t = 0.3;
  const skip = opts.skip ?? [];
  if (!skip.includes('minZ')) m.box(wall, w + t * 2, opts.height, t, cx, opts.height / 2, b.minZ - t / 2);
  if (!skip.includes('maxZ')) m.box(wall, w + t * 2, opts.height, t, cx, opts.height / 2, b.maxZ + t / 2);
  if (!skip.includes('minX')) m.box(wall, t, opts.height, d, b.minX - t / 2, opts.height / 2, cz);
  if (!skip.includes('maxX')) m.box(wall, t, opts.height, d, b.maxX + t / 2, opts.height / 2, cz);
  if (opts.trim) {
    const trim = MAT.std(opts.trim, 0.5);
    m.box(trim, w, 0.14, 0.04, cx, 0.07, b.minZ + 0.02);
    m.box(trim, w, 0.14, 0.04, cx, 0.07, b.maxZ - 0.02);
    m.box(trim, 0.04, 0.14, d, b.minX + 0.02, 0.07, cz);
    m.box(trim, 0.04, 0.14, d, b.maxX - 0.02, 0.07, cz);
  }
  const ceil = MAT.std(opts.ceiling, 0.9);
  m.box(ceil, w + 1, 0.2, d + 1, cx, opts.height + 0.1, cz);
  m.build(g, { receive: false });
  const lights: THREE.Object3D[] = [];
  if (opts.lights !== 'none') {
    const step = opts.panelStep ?? 4;
    const glow = MAT.glow('#fffaf0', 1.7);
    const geo = opts.lights === 'strips' ? new THREE.BoxGeometry(0.25, 0.05, step * 0.7) : new THREE.BoxGeometry(1.2, 0.05, 0.6);
    const inst = new Inst(geo, glow);
    for (let x = b.minX + step / 2; x < b.maxX; x += step) for (let z = b.minZ + step / 2; z < b.maxZ; z += step) inst.add(x, opts.height - 0.03, z);
    const mesh = inst.build(g);
    if (mesh) lights.push(mesh);
  }
  return lights;
}

/** واجهة زجاجية بإطار + منظر خارجي */
export function windowWall(g: THREE.Group, x0: number, x1: number, z: number, h: number, outside: THREE.Texture, face: 1 | -1, frame = '#2b2f36') {
  const w = Math.abs(x1 - x0);
  const cx = (x0 + x1) / 2;
  const view = new THREE.Mesh(new THREE.PlaneGeometry(w, h * 0.92), new THREE.MeshBasicMaterial({ map: outside, toneMapped: false }));
  view.position.set(cx, h * 0.48, z + face * 0.25);
  view.rotation.y = face === 1 ? Math.PI : 0;
  g.add(view);
  const m = new Merger();
  const fr = MAT.std(frame, 0.4, 0.6);
  const n = Math.max(2, Math.round(w / 3));
  for (let i = 0; i <= n; i++) m.box(fr, 0.12, h, 0.14, x0 + (w * i) / n, h / 2, z);
  m.box(fr, w, 0.16, 0.16, cx, h, z);
  m.box(fr, w, 0.16, 0.16, cx, 0.08, z);
  m.build(g);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MAT.glass('#d9f1ff', 0.16));
  glass.position.set(cx, h / 2, z);
  g.add(glass);
}

/** لافتة معلقة من السقف بسلكين */
export function hangingSign(m: Merger, g: THREE.Group, tex: THREE.Texture, x: number, y: number, z: number, w: number, h: number, ceiling: number, ry = 0) {
  const wire = MAT.std('#9aa0a6', 0.3, 0.8);
  const off = w * 0.4;
  const len = ceiling - (y + h / 2);
  const dx = Math.cos(ry) * off, dz = -Math.sin(ry) * off;
  m.cyl(wire, 0.006, 0.006, len, x - dx, y + h / 2 + len / 2, z - dz, 4);
  m.cyl(wire, 0.006, 0.006, len, x + dx, y + h / 2 + len / 2, z + dz, 4);
  const board = MAT.std('#f5f5f5', 0.5);
  m.box(board, w + 0.06, h + 0.06, 0.05, x, y, z, ry);
  for (const s of [1, -1]) {
    const p = textPanel(tex, w, h, 0.55);
    p.position.set(x + Math.sin(ry) * 0.03 * s, y, z + Math.cos(ry) * 0.03 * s);
    p.rotation.y = ry + (s === 1 ? 0 : Math.PI);
    g.add(p);
  }
}

/** أريكة فاخرة */
export function sofa(m: Merger, mat: THREE.Material, legs: THREE.Material, x: number, z: number, ry: number, len = 2.2) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
  let [px, pz] = at(0, 0);
  m.rbox(mat, len, 0.42, 0.9, 0.08, px, 0.36, pz, ry);
  [px, pz] = at(0, -0.38);
  m.rbox(mat, len, 0.55, 0.22, 0.08, px, 0.75, pz, ry);
  for (const sx of [-1, 1]) {
    [px, pz] = at((sx * len) / 2, 0);
    m.rbox(mat, 0.22, 0.6, 0.9, 0.08, px, 0.5, pz, ry);
    for (const sz of [-1, 1]) {
      [px, pz] = at(sx * (len / 2 - 0.1), sz * 0.36);
      m.cyl(legs, 0.03, 0.02, 0.15, px, 0.075, pz, 8);
    }
  }
}

/** نبتة في حوض (جذع + أوراق) */
export function planter(m: Merger, pot: THREE.Material, leaf: THREE.Material, trunk: THREE.Material, x: number, z: number, h = 1.8, r = 0.45) {
  m.cyl(pot, r, r * 0.8, 0.6, x, 0.3, z, 18);
  m.cyl(trunk, 0.05, 0.07, h * 0.6, x, 0.6 + h * 0.3, z, 8);
  m.add(leaf, new THREE.IcosahedronGeometry(r * 1.25, 1), x, 0.6 + h * 0.7, z, 0, 0, 0, 1, 1.15, 1);
  m.add(leaf, new THREE.IcosahedronGeometry(r * 0.9, 1), x + r * 0.5, 0.6 + h * 0.52, z + r * 0.2);
}

/** خريطة تخطيط لكامل الأرضية: سجاد/نقوش + ظلال تلامس مخبوزة حول العوائق (Baked AO) */
export function layoutCanvas(b: Bounds, res: number, paint: (ctx: CanvasRenderingContext2D, px: number, tx: (x: number) => number, tz: (z: number) => number) => void, obstacles: Box[], ao = 0.35) {
  const w = b.maxX - b.minX;
  const h = b.maxZ - b.minZ;
  const W = res;
  const H = Math.round((res * h) / w);
  const c = canvas(W, H);
  const ctx = c.getContext('2d')!;
  const px = W / w;
  const tx = (x: number) => (x - b.minX) * px;
  const tz = (z: number) => (z - b.minZ) * px;
  paint(ctx, px, tx, tz);
  // ظلال تلامس ناعمة
  ctx.save();
  ctx.filter = `blur(${Math.max(2, Math.round(px * 0.35))}px)`;
  ctx.fillStyle = `rgba(0,0,0,${ao})`;
  for (const o of obstacles) {
    if ((o.h ?? 2) < 0.3) continue;
    const g = 0.18;
    ctx.fillRect(tx(o.minX - g), tz(o.minZ - g), (o.maxX - o.minX + g * 2) * px, (o.maxZ - o.minZ + g * 2) * px);
  }
  ctx.restore();
  const t = toTex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** كرسي انتظار (للمطار) */
export function chairGeo() {
  const parts = [
    new THREE.BoxGeometry(0.5, 0.06, 0.48).translate(0, 0.46, 0),
    new THREE.BoxGeometry(0.5, 0.5, 0.06).translate(0, 0.72, -0.23).rotateX(0),
    new THREE.BoxGeometry(0.06, 0.46, 0.06).translate(0, 0.23, 0),
  ].map((g) => g.toNonIndexed());
  return mergeGeometries(parts, false)!;
}

/** طائرة بسيطة خارج النافذة */
export function airplane(g: THREE.Group, x: number, z: number, ry: number, s = 1) {
  const m = new Merger();
  const white = MAT.std('#f4f6f9', 0.35, 0.1);
  const accent = MAT.std('#12a150', 0.4);
  m.add(white, new THREE.CapsuleGeometry(1.6 * s, 22 * s, 6, 16), x, 3.2 * s, z, ry, 0, Math.PI / 2);
  m.add(white, new THREE.BoxGeometry(30 * s, 0.3 * s, 4 * s), x, 2.6 * s, z, ry);
  m.add(accent, new THREE.BoxGeometry(0.3 * s, 5 * s, 3 * s), x + Math.cos(ry) * 11 * s, 6 * s, z - Math.sin(ry) * 11 * s, ry);
  m.build(g);
}

/** نص على Canvas لعنوان كبير بخط واضح (لوحة المتجر) */
export function storeSignTexture(ar: string, en: string, primary: string, logo: HTMLImageElement | HTMLCanvasElement) {
  const c = canvas(2048, 512);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d1110';
  ctx.beginPath();
  ctx.roundRect(0, 0, 2048, 512, 48);
  ctx.fill();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.drawImage(logo, 2048 - 470, 56, 400, 400);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 190px ${FONT}`;
  ctx.fillText(ar, 790, 200, 1450);
  ctx.fillStyle = primary;
  ctx.font = `800 104px ${FONT}`;
  ctx.fillText(en, 790, 380, 1450);
  return toTex(c);
}
