/** شبكة الملاحة والتصادم: عوائق مستطيلة (رفوف، جدران، أعمدة) + بحث مسارات BFS للتنظيف التلقائي */

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  h?: number;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class Obstacles {
  private hash = new Map<number, number[]>();
  private readonly hs = 2;
  constructor(public boxes: Box[]) {
    boxes.forEach((b, i) => {
      for (let x = Math.floor(b.minX / this.hs); x <= Math.floor(b.maxX / this.hs); x++)
        for (let z = Math.floor(b.minZ / this.hs); z <= Math.floor(b.maxZ / this.hs); z++) {
          const k = x * 100003 + z;
          let a = this.hash.get(k);
          if (!a) this.hash.set(k, (a = []));
          a.push(i);
        }
    });
  }
  near(x: number, z: number, r: number, out: number[]) {
    out.length = 0;
    const seen = new Set<number>();
    for (let gx = Math.floor((x - r) / this.hs); gx <= Math.floor((x + r) / this.hs); gx++)
      for (let gz = Math.floor((z - r) / this.hs); gz <= Math.floor((z + r) / this.hs); gz++) {
        const a = this.hash.get(gx * 100003 + gz);
        if (a) for (const i of a) if (!seen.has(i)) (seen.add(i), out.push(i));
      }
    return out;
  }
  /** يدفع الدائرة خارج العوائق — يرجع true إذا حدث تصادم */
  resolve(p: { x: number; z: number }, r: number) {
    let hit = false;
    const tmp: number[] = [];
    for (let iter = 0; iter < 3; iter++) {
      let any = false;
      for (const i of this.near(p.x, p.z, r + 0.1, tmp)) {
        const b = this.boxes[i];
        const cx = Math.max(b.minX, Math.min(p.x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
        const dx = p.x - cx;
        const dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          any = hit = true;
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            p.x = cx + (dx / d) * r;
            p.z = cz + (dz / d) * r;
          } else {
            // داخل الصندوق: أقصر طريق للخروج
            const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bt = b.maxZ - p.z;
            const m = Math.min(l, rr, t, bt);
            if (m === l) p.x = b.minX - r;
            else if (m === rr) p.x = b.maxX + r;
            else if (m === t) p.z = b.minZ - r;
            else p.z = b.maxZ + r;
          }
        }
      }
      if (!any) break;
    }
    return hit;
  }
  /** هل الخط بين نقطتين يمر بعائق (للكاميرا) — يرجع أقرب نسبة اصطدام 0..1 */
  rayHit(ax: number, az: number, bx: number, bz: number, pad = 0.05) {
    let best = 1;
    const tmp: number[] = [];
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const len = Math.hypot(bx - ax, bz - az);
    for (const i of this.near(mx, mz, len / 2 + 1, tmp)) {
      const b = this.boxes[i];
      if ((b.h ?? 3) < 0.9) continue;
      // تقاطع شعاع مع صندوق (slab)
      let t0 = 0, t1 = 1;
      const dx = bx - ax, dz = bz - az;
      for (const [o, d, mn, mxv] of [
        [ax, dx, b.minX - pad, b.maxX + pad],
        [az, dz, b.minZ - pad, b.maxZ + pad],
      ] as const) {
        if (Math.abs(d) < 1e-9) {
          if (o < mn || o > mxv) {
            t0 = 2;
            break;
          }
        } else {
          let ta = (mn - o) / d;
          let tb = (mxv - o) / d;
          if (ta > tb) [ta, tb] = [tb, ta];
          t0 = Math.max(t0, ta);
          t1 = Math.min(t1, tb);
          if (t0 > t1) {
            t0 = 2;
            break;
          }
        }
      }
      if (t0 <= 1 && t0 >= 0) best = Math.min(best, t0);
    }
    return best;
  }
}

export class NavGrid {
  readonly cell = 0.5;
  readonly nx: number;
  readonly nz: number;
  readonly blocked: Uint8Array;
  readonly reach: Uint8Array;
  private dist: Int32Array;
  private parent: Int32Array;
  private queue: Int32Array;
  constructor(public b: Bounds, obstacles: Box[], inflate: number, spawn: { x: number; z: number }) {
    this.nx = Math.ceil((b.maxX - b.minX) / this.cell);
    this.nz = Math.ceil((b.maxZ - b.minZ) / this.cell);
    const n = this.nx * this.nz;
    this.blocked = new Uint8Array(n);
    this.reach = new Uint8Array(n);
    this.dist = new Int32Array(n);
    this.parent = new Int32Array(n);
    this.queue = new Int32Array(n);
    for (let iz = 0; iz < this.nz; iz++)
      for (let ix = 0; ix < this.nx; ix++) {
        const [x, z] = this.center(iz * this.nx + ix);
        let bl = x < b.minX + inflate || x > b.maxX - inflate || z < b.minZ + inflate || z > b.maxZ - inflate;
        if (!bl)
          for (const o of obstacles)
            if (x > o.minX - inflate && x < o.maxX + inflate && z > o.minZ - inflate && z < o.maxZ + inflate) {
              bl = true;
              break;
            }
        this.blocked[iz * this.nx + ix] = bl ? 1 : 0;
      }
    // المناطق التي يمكن الوصول إليها من نقطة البداية فقط
    const s = this.nearestFree(spawn.x, spawn.z);
    if (s >= 0) {
      this.bfs(s);
      for (let i = 0; i < n; i++) this.reach[i] = this.dist[i] >= 0 ? 1 : 0;
    }
  }
  idx(x: number, z: number) {
    const ix = Math.floor((x - this.b.minX) / this.cell);
    const iz = Math.floor((z - this.b.minZ) / this.cell);
    if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) return -1;
    return iz * this.nx + ix;
  }
  center(i: number): [number, number] {
    const ix = i % this.nx;
    const iz = (i - ix) / this.nx;
    return [this.b.minX + (ix + 0.5) * this.cell, this.b.minZ + (iz + 0.5) * this.cell];
  }
  free(i: number) {
    return i >= 0 && !this.blocked[i];
  }
  nearestFree(x: number, z: number) {
    const i0 = this.idx(x, z);
    if (this.free(i0)) return i0;
    let best = -1;
    let bd = Infinity;
    for (let i = 0; i < this.nx * this.nz; i++)
      if (!this.blocked[i]) {
        const [cx, cz] = this.center(i);
        const d = (cx - x) ** 2 + (cz - z) ** 2;
        if (d < bd) (bd = d), (best = i);
      }
    return best;
  }
  /** BFS بثماني اتجاهات (دون قطع زوايا العوائق) */
  bfs(from: number) {
    const { nx, nz, dist, parent, queue, blocked } = this;
    dist.fill(-1);
    parent.fill(-1);
    if (from < 0) return dist;
    let h = 0, t = 0;
    queue[t++] = from;
    dist[from] = 0;
    while (h < t) {
      const c = queue[h++];
      const cx = c % nx;
      const cz = (c - cx) / nx;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const x = cx + dx, z = cz + dz;
          if (x < 0 || z < 0 || x >= nx || z >= nz) continue;
          const n = z * nx + x;
          if (blocked[n] || dist[n] >= 0) continue;
          if (dx && dz && (blocked[cz * nx + x] || blocked[z * nx + cx])) continue;
          dist[n] = dist[c] + (dx && dz ? 14 : 10);
          parent[n] = c;
          queue[t++] = n;
        }
    }
    return dist;
  }
  /** أقرب خلية متسخة بالمسار (مع تفادي أهداف المكانس الأخرى) */
  findDirty(from: number, dirt: Float32Array, threshold: number, avoid: number[], ignore?: Map<number, number>, now = 0) {
    const dist = this.bfs(from);
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] < 0 || dirt[i] <= threshold) continue;
      if (ignore && (ignore.get(i) ?? 0) > now) continue;
      let score = dist[i] - Math.min(60, dirt[i] / 400);
      for (const a of avoid) {
        if (a < 0) continue;
        const ax = a % this.nx, az = (a - ax) / this.nx;
        const ix = i % this.nx, iz = (i - ix) / this.nx;
        const d = Math.abs(ax - ix) + Math.abs(az - iz);
        if (d < 8) score += (8 - d) * 25;
      }
      if (score < bestScore) (bestScore = score), (best = i);
    }
    return best;
  }
  /** مسار من آخر BFS إلى الهدف (مُبسَّط بخط الرؤية) */
  pathTo(target: number, fromX: number, fromZ: number) {
    const cells: number[] = [];
    let c = target;
    let guard = 0;
    while (c >= 0 && guard++ < 10000) {
      cells.push(c);
      c = this.parent[c];
    }
    cells.reverse();
    const pts = cells.map((i) => this.center(i));
    // تبسيط
    const out: [number, number][] = [];
    let ax = fromX, az = fromZ;
    let i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !this.los(ax, az, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]);
      [ax, az] = pts[j];
      i = j + 1;
    }
    return out;
  }
  los(ax: number, az: number, bx: number, bz: number) {
    const d = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(d / (this.cell * 0.5));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const i = this.idx(ax + (bx - ax) * t, az + (bz - az) * t);
      if (!this.free(i)) return false;
    }
    return true;
  }
  randomFree(r: () => number) {
    for (let k = 0; k < 400; k++) {
      const i = Math.floor(r() * this.nx * this.nz);
      if (!this.blocked[i] && this.reach[i]) return i;
    }
    return this.nearestFree((this.b.minX + this.b.maxX) / 2, (this.b.minZ + this.b.maxZ) / 2);
  }
}
