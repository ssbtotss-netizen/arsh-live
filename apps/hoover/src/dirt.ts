/**
 * نظام الأوساخ: شبكة رقمية (طبقات 0..255 لكل نقطة) + خامة GPU تُحدَّث بالمناطق المتغيرة فقط.
 * لا مجسمات منفصلة: التنظيف يمسح الخامة تحت المكنسة، والتخريب يضيف طبقات منخفضة غير منتظمة في مناطق متفرقة.
 * العداد = تمثيل حسابي لمجموع الطبقات (يبدأ من مليون افتراضياً).
 */
import * as THREE from 'three';
import type { Bounds, NavGrid, Obstacles } from './nav';
import { dirtAmountSeed, noiseCanvas, rng } from './textures';

export const LAYER = 22; // قيمة الطبقة الواحدة

export interface SavedDirt {
  w: number;
  h: number;
  f: number;
  W: number;
  H: number;
  initial: number;
  b64: string;
}
const toB64 = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b: string) => {
  try {
    const s = atob(b);
    const u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  } catch {
    return new Uint8Array(0);
  }
};

export class DirtField {
  readonly W: number;
  readonly H: number;
  readonly cell: number;
  readonly data: Uint8Array;
  readonly mask: Uint8Array;
  readonly navOf: Int32Array;
  readonly navDirt: Float32Array;
  readonly tex: THREE.DataTexture;
  total = 0;
  initialTotal = 1;
  private blobNoise: Float32Array;
  private rects: [number, number, number, number][] = [];
  private r: () => number;

  constructor(
    public b: Bounds,
    res: number,
    private nav: NavGrid,
    obstacles: Obstacles,
    seed: number,
  ) {
    const w = b.maxX - b.minX;
    const h = b.maxZ - b.minZ;
    this.W = res;
    this.H = Math.max(32, Math.round((res * h) / w));
    this.cell = w / this.W;
    const n = this.W * this.H;
    this.data = new Uint8Array(n);
    this.mask = new Uint8Array(n);
    this.navOf = new Int32Array(n);
    this.navDirt = new Float32Array(nav.nx * nav.nz);
    this.r = rng(seed);
    // ضوضاء للأشكال غير المنتظمة
    const nc = noiseCanvas(256, 16, seed + 3, 4);
    const tmp = document.createElement('canvas');
    tmp.width = this.W;
    tmp.height = this.H;
    const tctx = tmp.getContext('2d')!;
    tctx.drawImage(nc, 0, 0, this.W, this.H);
    const nd = tctx.getImageData(0, 0, this.W, this.H).data;
    this.blobNoise = new Float32Array(n);
    for (let i = 0; i < n; i++) this.blobNoise[i] = nd[i * 4] / 255;
    // القناع: نقاط تستطيع المكنسة تنظيفها فعلاً (حتى يمكن الوصول للصفر) — حسب المسافة الحقيقية للعوائق
    // وكل نقطة تُنسب لأقرب خلية ملاحة حرة حتى يستهدفها التنظيف التلقائي حتى بجانب الرفوف
    const pad = 0.06;
    const near: number[] = [];
    for (let y = 0; y < this.H; y++)
      for (let x = 0; x < this.W; x++) {
        const i = y * this.W + x;
        const wx = b.minX + (x + 0.5) * this.cell;
        const wz = b.minZ + (y + 0.5) * this.cell;
        const ni = nav.idx(wx, wz);
        let target = -1;
        if (ni >= 0 && nav.reach[ni] && !nav.blocked[ni]) target = ni;
        else if (ni >= 0) {
          let bd = 0.75 * 0.75;
          const ix = ni % nav.nx, iz = (ni - ix) / nav.nx;
          for (let dz = -2; dz <= 2; dz++)
            for (let dx = -2; dx <= 2; dx++) {
              const cx = ix + dx, cz = iz + dz;
              if (cx < 0 || cz < 0 || cx >= nav.nx || cz >= nav.nz) continue;
              const nn = cz * nav.nx + cx;
              if (nav.blocked[nn] || !nav.reach[nn]) continue;
              const [fx, fz] = nav.center(nn);
              const d2 = (fx - wx) ** 2 + (fz - wz) ** 2;
              if (d2 < bd) (bd = d2), (target = nn);
            }
        }
        let ok = target >= 0 && wx > b.minX + 0.05 && wx < b.maxX - 0.05 && wz > b.minZ + 0.05 && wz < b.maxZ - 0.05;
        if (ok)
          for (const k of obstacles.near(wx, wz, pad + 0.02, near)) {
            const o = obstacles.boxes[k];
            if (wx > o.minX - pad && wx < o.maxX + pad && wz > o.minZ - pad && wz < o.maxZ + pad) {
              ok = false;
              break;
            }
          }
        this.mask[i] = ok ? 1 : 0;
        this.navOf[i] = ok ? target : -1;
      }
    this.tex = new THREE.DataTexture(this.data, this.W, this.H, THREE.RedFormat, THREE.UnsignedByteType);
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false;
    this.tex.unpackAlignment = 1;
    this.tex.needsUpdate = true;
  }

  /** الأرضية متسخة بالكامل عند بداية المرحلة (بكثافة غير منتظمة) */
  seed(density: number, seed: number) {
    const s = dirtAmountSeed(this.W, this.H, seed);
    this.total = 0;
    this.navDirt.fill(0);
    for (let i = 0; i < this.data.length; i++) {
      if (!this.mask[i]) {
        this.data[i] = 0;
        continue;
      }
      const v = Math.min(255, Math.round((26 + s[i] * 120 + this.blobNoise[i] * 40) * density));
      this.data[i] = v;
      this.total += v;
      const ni = this.navOf[i];
      if (ni >= 0) this.navDirt[ni] += v;
    }
    this.initialTotal = Math.max(1, this.total);
    this.rects = [[0, 0, this.W, this.H]];
  }

  /** نسخة مصغرة للحفظ الدوري (متوسط الطبقات لكل كتلة) — تُستعاد بعد تحديث الصفحة أو إغلاق المتصفح */
  exportGrid(maxW = 128): SavedDirt {
    const f = Math.max(1, Math.ceil(this.W / maxW));
    const avg = this.blockAvg(this.data, f);
    return { w: avg.w, h: avg.h, f, W: this.W, H: this.H, initial: Math.round(this.initialTotal), b64: toB64(avg.grid) };
  }
  /** الاستعادة تحافظ على تفاصيل الأوساخ الأصلية وتطبق نسبة المتبقي لكل كتلة (يجب استدعاؤها بعد seed) */
  importGrid(g: SavedDirt | null | undefined) {
    if (!g || typeof g.b64 !== 'string' || !(g.w > 0) || !(g.h > 0)) return false;
    const src = fromB64(g.b64);
    if (src.length !== g.w * g.h) return false;
    const base = this.blockAvg(this.data, Math.max(1, Math.ceil(this.W / g.w)));
    if (base.w !== g.w || base.h !== g.h) return false;
    const ratio = new Float32Array(g.w * g.h);
    for (let i = 0; i < ratio.length; i++) ratio[i] = base.grid[i] > 0 ? src[i] / base.grid[i] : src[i] > 0 ? 2 : 0;
    const f = this.W / g.w, fh = this.H / g.h;
    this.total = 0;
    this.navDirt.fill(0);
    for (let y = 0; y < this.H; y++) {
      const gy = Math.max(0, Math.min(g.h - 1, (y + 0.5) / fh - 0.5));
      const y0 = Math.floor(gy), y1 = Math.min(g.h - 1, y0 + 1), ty = gy - y0;
      for (let x = 0; x < this.W; x++) {
        const i = y * this.W + x;
        if (!this.mask[i]) continue;
        const gx = Math.max(0, Math.min(g.w - 1, (x + 0.5) / f - 0.5));
        const x0 = Math.floor(gx), x1 = Math.min(g.w - 1, x0 + 1), tx = gx - x0;
        const r0 = ratio[y0 * g.w + x0] * (1 - tx) + ratio[y0 * g.w + x1] * tx;
        const r1 = ratio[y1 * g.w + x0] * (1 - tx) + ratio[y1 * g.w + x1] * tx;
        const r = r0 * (1 - ty) + r1 * ty;
        const v = r < 0.02 ? 0 : Math.min(255, Math.round(this.data[i] * r));
        this.data[i] = v;
        this.total += v;
        const ni = this.navOf[i];
        if (ni >= 0) this.navDirt[ni] += v;
      }
    }
    if (g.initial > 0) this.initialTotal = g.initial;
    this.rects = [[0, 0, this.W, this.H]];
    return true;
  }
  private blockAvg(data: Uint8Array, f: number) {
    const w = Math.ceil(this.W / f), h = Math.ceil(this.H / f);
    const grid = new Uint8Array(w * h);
    for (let by = 0; by < h; by++)
      for (let bx = 0; bx < w; bx++) {
        let sum = 0, n = 0;
        const yEnd = Math.min(this.H, (by + 1) * f), xEnd = Math.min(this.W, (bx + 1) * f);
        for (let y = by * f; y < yEnd; y++)
          for (let x = bx * f; x < xEnd; x++) {
            const i = y * this.W + x;
            if (this.mask[i]) (sum += data[i]), n++;
          }
        grid[by * w + bx] = n ? Math.round(sum / n) : 0;
      }
    return { w, h, grid };
  }

  private toTexel(x: number, z: number): [number, number] {
    return [(x - this.b.minX) / this.cell, (z - this.b.minZ) / this.cell];
  }

  private mark(x0: number, y0: number, x1: number, y1: number) {
    this.rects.push([Math.max(0, x0), Math.max(0, y0), Math.min(this.W, x1), Math.min(this.H, y1)]);
  }

  /** مسح دائري ناعم — يرجع الكمية المزالة */
  clean(x: number, z: number, radius: number, rate: number) {
    const [tx, ty] = this.toTexel(x, z);
    const rr = radius / this.cell;
    const core = rr * 0.72;
    const x0 = Math.floor(tx - rr), x1 = Math.ceil(tx + rr);
    const y0 = Math.floor(ty - rr), y1 = Math.ceil(ty + rr);
    let removed = 0;
    for (let y = Math.max(0, y0); y < Math.min(this.H, y1); y++)
      for (let xx = Math.max(0, x0); xx < Math.min(this.W, x1); xx++) {
        const i = y * this.W + xx;
        const v = this.data[i];
        if (!v) continue;
        const d = Math.hypot(xx + 0.5 - tx, y + 0.5 - ty);
        if (d > rr) continue;
        const f = d < core ? 1 : 1 - (d - core) / (rr - core);
        let rem = Math.ceil(rate * f);
        // التقاط البقايا الصغيرة داخل قلب الفرشاة
        if (d < core && v <= 6) rem = v;
        rem = Math.min(v, rem);
        if (rem <= 0) continue;
        this.data[i] = v - rem;
        removed += rem;
        const ni = this.navOf[i];
        if (ni >= 0) this.navDirt[ni] -= rem;
      }
    if (removed) {
      this.total -= removed;
      this.mark(x0, y0, x1, y1);
    }
    return removed;
  }

  /** إضافة طبقات منخفضة غير منتظمة حول نقطة */
  addPatch(x: number, z: number, radius: number, amount: number) {
    const [tx, ty] = this.toTexel(x, z);
    const rr = radius / this.cell;
    const x0 = Math.floor(tx - rr), x1 = Math.ceil(tx + rr);
    const y0 = Math.floor(ty - rr), y1 = Math.ceil(ty + rr);
    const off = this.r() * 0.35;
    let added = 0;
    for (let y = Math.max(0, y0); y < Math.min(this.H, y1); y++)
      for (let xx = Math.max(0, x0); xx < Math.min(this.W, x1); xx++) {
        const i = y * this.W + xx;
        if (!this.mask[i]) continue;
        const d = Math.hypot(xx + 0.5 - tx, y + 0.5 - ty) / rr;
        if (d > 1) continue;
        const n = this.blobNoise[i];
        // حافة متعرجة: العتبة تعتمد على الضوضاء والمسافة
        const edge = 1 - d * d;
        const k = edge - (0.55 - n - off) * 0.9;
        if (k <= 0) continue;
        const add = Math.round(amount * Math.min(1, k * 1.8) * (0.7 + n * 0.6));
        const v = this.data[i];
        const nv = Math.min(255, v + add);
        if (nv === v) continue;
        this.data[i] = nv;
        added += nv - v;
        const ni = this.navOf[i];
        if (ni >= 0) this.navDirt[ni] += nv - v;
      }
    if (added) {
      this.total += added;
      this.mark(x0, y0, x1, y1);
    }
    return added;
  }

  /** نشر الأوساخ في مناطق متفرقة (لا جبل ولا هرم ولا مكان واحد) */
  spread(spots: number, layers: number, mult: number, near?: { x: number; z: number }) {
    const out: { x: number; z: number }[] = [];
    const amount = LAYER * Math.max(1, Math.min(layers, 11)) * mult;
    const radiusBase = 1.2 + Math.min(2.4, layers * 0.18);
    for (let s = 0; s < spots; s++) {
      let ci: number;
      if (near && s === 0) ci = this.nav.nearestFree(near.x + (this.r() - 0.5) * 6, near.z + (this.r() - 0.5) * 6);
      else ci = this.nav.randomFree(this.r);
      if (ci < 0) continue;
      const [cx, cz] = this.nav.center(ci);
      out.push({ x: cx, z: cz });
      const subs = 3 + Math.floor(this.r() * 4);
      for (let k = 0; k < subs; k++) {
        const a = this.r() * Math.PI * 2;
        const d = this.r() * radiusBase * 1.2;
        this.addPatch(cx + Math.cos(a) * d, cz + Math.sin(a) * d, radiusBase * (0.5 + this.r() * 0.7), amount * (0.6 + this.r() * 0.5));
      }
    }
    return out;
  }

  /** موجة تنظيف دائرية (SUPER CLEAN والمكنسة السحرية) */
  wipe(x: number, z: number, radius: number) {
    return this.clean(x, z, radius, 255);
  }

  wipeAll() {
    this.data.fill(0);
    this.navDirt.fill(0);
    this.total = 0;
    this.rects = [[0, 0, this.W, this.H]];
  }

  /** حذف البقايا الصغيرة جداً (حد الإنهاء القابل للتعديل) */
  clearResidue(maxVal: number) {
    let removed = 0;
    for (let i = 0; i < this.data.length; i++) {
      const v = this.data[i];
      if (v && v <= maxVal) {
        this.data[i] = 0;
        removed += v;
        const ni = this.navOf[i];
        if (ni >= 0) this.navDirt[ni] -= v;
      }
    }
    this.total -= removed;
    this.rects = [[0, 0, this.W, this.H]];
    return removed;
  }

  at(x: number, z: number) {
    const [tx, ty] = this.toTexel(x, z);
    const xi = Math.floor(tx), yi = Math.floor(ty);
    if (xi < 0 || yi < 0 || xi >= this.W || yi >= this.H) return 0;
    return this.data[yi * this.W + xi];
  }

  /** رفع المناطق المتغيرة فقط إلى كرت الشاشة */
  flush(renderer: THREE.WebGLRenderer) {
    if (!this.rects.length) return;
    const props = renderer.properties.get(this.tex) as { __webglTexture?: WebGLTexture };
    if (!props.__webglTexture) {
      renderer.initTexture(this.tex);
      this.rects.length = 0;
      return;
    }
    let rects = this.rects;
    if (rects.length > 40) {
      let a = this.W, b = this.H, c = 0, d = 0;
      for (const r of rects) (a = Math.min(a, r[0])), (b = Math.min(b, r[1])), (c = Math.max(c, r[2])), (d = Math.max(d, r[3]));
      rects = [[a, b, c, d]];
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    renderer.state.bindTexture(gl.TEXTURE_2D, props.__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, this.W);
    for (const [x0, y0, x1, y1] of rects) {
      const w = x1 - x0, h = y1 - y0;
      if (w <= 0 || h <= 0) continue;
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, h, gl.RED, gl.UNSIGNED_BYTE, this.data);
    }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    this.rects.length = 0;
  }

  dispose() {
    this.tex.dispose();
  }
}

/**
 * يحقن طبقة الأوساخ في خامة الأرضية (MeshStandardMaterial): لون/لمعان من خريطة الأنواع، والكثافة من شبكة الطبقات.
 * layout: خامة اختيارية لكامل الأرضية (سجاد، نقوش، خطوط) تُمزج فوق البلاط المتكرر.
 */
export function applyDirtShader(mat: THREE.MeshStandardMaterial, dirt: DirtField, typeMap: THREE.Texture, layout?: THREE.Texture | null) {
  const b = dirt.b;
  const uniforms = {
    uDirt: { value: dirt.tex },
    uType: { value: typeMap },
    uLayout: { value: layout ?? null },
    uHasLayout: { value: layout ? 1 : 0 },
    uBounds: { value: new THREE.Vector4(b.minX, b.minZ, 1 / (b.maxX - b.minX), 1 / (b.maxZ - b.minZ)) },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDirtW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvDirtW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vDirtW;
uniform sampler2D uDirt; uniform sampler2D uType; uniform sampler2D uLayout; uniform float uHasLayout; uniform vec4 uBounds;
float dirtA; float dirtGloss;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
vec2 duv = (vDirtW.xz - uBounds.xy) * uBounds.zw;
if (uHasLayout > 0.5) { vec4 lay = texture2D(uLayout, duv); diffuseColor.rgb = mix(diffuseColor.rgb, lay.rgb, lay.a); }
float amt = texture2D(uDirt, duv).r;
vec4 ty = texture2D(uType, duv);
float cover = smoothstep(0.015, 0.16, amt);
float thick = smoothstep(0.22, 0.9, amt);
vec3 dcol = ty.rgb * (1.0 - thick * 0.35);
dirtA = clamp(cover * 0.92 + thick * 0.08, 0.0, 1.0);
dirtGloss = ty.a * cover;
diffuseColor.rgb = mix(diffuseColor.rgb, dcol, dirtA);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, mix(0.95, 0.18, dirtGloss), dirtA);`,
      );
  };
  mat.customProgramCacheKey = () => 'dirt-floor-v1';
  mat.needsUpdate = true;
  return uniforms;
}
