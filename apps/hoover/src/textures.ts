/** خامات إجرائية أصلية (Canvas) — لا صور خارجية: الأرضيات، خريطة أنواع الأوساخ، ملصقات المنتجات، التسعيرات، اللوحات */
import * as THREE from 'three';

export const FONT = '"Alexandria Variable", "IBM Plex Sans Arabic", Tahoma, sans-serif';

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

export function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function toTex(c: HTMLCanvasElement, opts: { srgb?: boolean; repeat?: [number, number]; aniso?: number } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  t.anisotropy = opts.aniso ?? 8;
  return t;
}

/** ضوضاء قيمية ناعمة: تُولَّد بدقة صغيرة ثم تُكبَّر بالتنعيم (سريع جداً) */
export function noiseCanvas(size: number, cells: number, seed: number, octaves = 4) {
  const r = rng(seed);
  const out = canvas(size, size);
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  let amp = 0.55;
  let c = cells;
  for (let o = 0; o < octaves; o++) {
    const n = canvas(c, c);
    const nc = n.getContext('2d')!;
    const img = nc.createImageData(c, c);
    for (let i = 0; i < c * c; i++) {
      const v = Math.floor(r() * 255);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    nc.putImageData(img, 0, 0);
    ctx.globalAlpha = amp;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(n, 0, 0, size, size);
    amp *= 0.55;
    c = Math.min(size, c * 2);
  }
  ctx.globalAlpha = 1;
  return out;
}

export type FloorKind = 'vinyl' | 'marble' | 'terrazzo' | 'parquet' | 'carpet' | 'polished';

/** أرضية قابلة للتكرار: map + roughness (القناة G) */
export function floorTexture(kind: FloorKind, tint = '#ffffff'): { map: THREE.Texture; rough: THREE.Texture; tile: number } {
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext('2d')!;
  const rc = canvas(S, S);
  const rx = rc.getContext('2d')!;
  const r = rng(kind.length * 977 + 13);
  let tile = 1.2;
  const n = noiseCanvas(S, 16, 77 + kind.length, 4);
  if (kind === 'vinyl') {
    tile = 1.2; // بلاطتان 60سم
    ctx.fillStyle = '#e9ebe8';
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const v = 228 + Math.floor(r() * 14);
        ctx.fillStyle = `rgb(${v},${v + 1},${v - 2})`;
        ctx.fillRect(x * 256 + 2, y * 256 + 2, 252, 252);
      }
    ctx.globalAlpha = 0.18;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(n, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = r() < 0.5 ? 'rgba(120,120,115,0.22)' : 'rgba(255,255,255,0.35)';
      ctx.fillRect(r() * S, r() * S, 1.5, 1.5);
    }
    ctx.fillStyle = '#c9ccc7';
    ctx.fillRect(0, 0, S, 2);
    ctx.fillRect(0, 0, 2, S);
    ctx.fillRect(0, 255, S, 2);
    ctx.fillRect(255, 0, 2, S);
    rx.fillStyle = 'rgb(0,70,0)';
    rx.fillRect(0, 0, S, S);
  } else if (kind === 'marble' || kind === 'polished') {
    tile = kind === 'marble' ? 2.4 : 3;
    ctx.fillStyle = kind === 'marble' ? '#f1ede6' : '#e4e1dc';
    ctx.fillRect(0, 0, S, S);
    ctx.globalAlpha = 0.25;
    ctx.drawImage(n, 0, 0);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = kind === 'marble' ? 'rgba(150,140,128,0.45)' : 'rgba(120,120,125,0.3)';
    for (let v = 0; v < 9; v++) {
      ctx.lineWidth = 0.6 + r() * 1.8;
      ctx.beginPath();
      let x = r() * S;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < S) {
        x += (r() - 0.5) * 38;
        y += 10 + r() * 22;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160,150,140,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, S - 2, S - 2);
    rx.fillStyle = 'rgb(0,40,0)';
    rx.fillRect(0, 0, S, S);
  } else if (kind === 'terrazzo') {
    tile = 2;
    ctx.fillStyle = '#d9d8d3';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 2400; i++) {
      const s = 1 + r() * 4;
      const tone = r();
      ctx.fillStyle = tone < 0.4 ? '#9fa3a6' : tone < 0.7 ? '#efefe9' : tone < 0.85 ? '#7b8187' : '#c7b9a3';
      ctx.beginPath();
      ctx.ellipse(r() * S, r() * S, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(80,80,80,0.5)';
    ctx.fillRect(0, 0, S, 2);
    ctx.fillRect(0, 0, 2, S);
    rx.fillStyle = 'rgb(0,60,0)';
    rx.fillRect(0, 0, S, S);
  } else if (kind === 'parquet') {
    tile = 2;
    for (let row = 0; row < 8; row++) {
      let x = -r() * 200;
      while (x < S) {
        const w = 120 + r() * 140;
        const v = r();
        ctx.fillStyle = `rgb(${150 + v * 40},${100 + v * 30},${62 + v * 18})`;
        ctx.fillRect(x, row * 64, w, 64);
        ctx.strokeStyle = 'rgba(60,35,20,0.5)';
        ctx.strokeRect(x, row * 64, w, 64);
        for (let k = 0; k < 6; k++) {
          ctx.strokeStyle = 'rgba(90,55,30,0.25)';
          ctx.beginPath();
          const yy = row * 64 + 6 + r() * 52;
          ctx.moveTo(x, yy);
          ctx.bezierCurveTo(x + w / 3, yy + (r() - 0.5) * 8, x + (2 * w) / 3, yy + (r() - 0.5) * 8, x + w, yy);
          ctx.stroke();
        }
        x += w;
      }
    }
    rx.fillStyle = 'rgb(0,95,0)';
    rx.fillRect(0, 0, S, S);
  } else {
    tile = 1.5;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, S, S);
    ctx.globalAlpha = 0.25;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(noiseCanvas(S, 64, 5, 3), 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    rx.fillStyle = 'rgb(0,230,0)';
    rx.fillRect(0, 0, S, S);
  }
  const map = toTex(c, { repeat: [1, 1] });
  const rough = toTex(rc, { srgb: false, repeat: [1, 1] });
  return { map, rough, tile };
}

/**
 * خريطة أنواع الأوساخ لكامل أرضية المرحلة (RGB = اللون، A = اللمعان):
 * غبار، أتربة، آثار أقدام، بقع ماء، حليب وزبادي، عصائر، فتات، مناديل، مخلفات صغيرة.
 * الكمية الفعلية (الطبقات) في خريطة منفصلة تتغير مع التنظيف — هذه تحدد الشكل فقط.
 */
export function dirtTypeMap(size: number, worldW: number, worldH: number, seed: number) {
  const W = size;
  const H = Math.max(64, Math.round((size * worldH) / worldW));
  const c = canvas(W, H);
  const ctx = c.getContext('2d')!;
  const r = rng(seed);
  const px = W / worldW; // بكسل لكل متر
  // أساس: غبار بني رمادي متغير
  ctx.fillStyle = '#6e5842';
  ctx.fillRect(0, 0, W, H);
  const big = noiseCanvas(256, 8, seed + 1, 5);
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.9;
  ctx.drawImage(big, 0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  // بقع أتربة داكنة
  for (let i = 0; i < worldW * worldH * 0.05; i++) {
    const x = r() * W;
    const y = r() * H;
    const rad = (0.4 + r() * 1.6) * px;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(70,52,36,0.75)');
    g.addColorStop(1, 'rgba(70,52,36,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 7);
    ctx.fill();
  }
  // حبيبات دقيقة
  const grains = Math.min(160000, Math.floor(W * H * 0.018));
  for (let i = 0; i < grains; i++) {
    const t = r();
    ctx.fillStyle = t < 0.5 ? 'rgba(55,42,30,0.35)' : t < 0.8 ? 'rgba(150,128,100,0.3)' : 'rgba(30,25,20,0.4)';
    ctx.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  // آثار أقدام على مسارات عشوائية
  const steps = Math.floor(worldW * worldH * 0.02);
  for (let p = 0; p < steps / 30; p++) {
    let x = r() * W;
    let y = r() * H;
    let a = r() * Math.PI * 2;
    for (let s = 0; s < 30; s++) {
      a += (r() - 0.5) * 0.35;
      x += Math.cos(a) * 0.55 * px;
      y += Math.sin(a) * 0.55 * px;
      const side = s % 2 ? 1 : -1;
      const ox = Math.cos(a + Math.PI / 2) * 0.1 * px * side;
      const oy = Math.sin(a + Math.PI / 2) * 0.1 * px * side;
      ctx.save();
      ctx.translate(x + ox, y + oy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = 'rgba(48,36,26,0.55)';
      ctx.beginPath();
      ctx.ellipse(0, -0.06 * px, 0.045 * px, 0.08 * px, 0, 0, 7);
      ctx.ellipse(0, 0.08 * px, 0.04 * px, 0.045 * px, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }
  const blob = (x: number, y: number, rad: number, fill: string, alpha: number, gloss: number) => {
    ctx.fillStyle = fill;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    const k = 9 + Math.floor(r() * 6);
    for (let i = 0; i <= k; i++) {
      const a = (i / k) * Math.PI * 2;
      const rr = rad * (0.65 + r() * 0.55);
      const xx = x + Math.cos(a) * rr;
      const yy = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.quadraticCurveTo(x + Math.cos(a - 0.3) * rr * 1.1, y + Math.sin(a - 0.3) * rr * 1.1, xx, yy);
    }
    ctx.fill();
    // قطرات حول البقعة
    for (let d = 0; d < 6; d++) {
      const a = r() * 7;
      const dist = rad * (1.1 + r() * 0.8);
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, rad * (0.06 + r() * 0.12), 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    glossSpots.push([x, y, rad * 1.3, gloss]);
  };
  const glossSpots: [number, number, number, number][] = [];
  const area = worldW * worldH;
  // بقع ماء (حلقات)
  for (let i = 0; i < area * 0.006; i++) {
    const x = r() * W;
    const y = r() * H;
    const rad = (0.3 + r() * 0.7) * px;
    ctx.strokeStyle = 'rgba(60,50,40,0.5)';
    ctx.lineWidth = Math.max(1, 0.03 * px);
    ctx.beginPath();
    ctx.ellipse(x, y, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, 7);
    ctx.stroke();
    blob(x, y, rad * 0.9, 'rgba(120,110,95,1)', 0.35, 0.8);
  }
  // حليب وزبادي (أبيض كريمي لامع)
  for (let i = 0; i < area * 0.004; i++) blob(r() * W, r() * H, (0.25 + r() * 0.55) * px, '#f2eee2', 0.92, 0.95);
  // عصائر (برتقالي / أحمر / بنفسجي)
  const juices = ['#e8780e', '#c4122e', '#7a1a4f', '#e3b50b'];
  for (let i = 0; i < area * 0.004; i++) blob(r() * W, r() * H, (0.25 + r() * 0.6) * px, juices[Math.floor(r() * juices.length)], 0.88, 0.95);
  // فتات طعام
  for (let i = 0; i < area * 0.6; i++) {
    ctx.fillStyle = r() < 0.6 ? '#c99a5b' : '#e9d3a3';
    const s = (0.012 + r() * 0.025) * px;
    ctx.fillRect(r() * W, r() * H, s, s * (0.6 + r()));
  }
  // مناديل مجعدة
  for (let i = 0; i < area * 0.03; i++) {
    const x = r() * W;
    const y = r() * H;
    const s = (0.07 + r() * 0.08) * px;
    ctx.fillStyle = '#f7f7f4';
    ctx.strokeStyle = 'rgba(150,150,150,0.8)';
    ctx.beginPath();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 7;
      const rr = s * (0.6 + r() * 0.6);
      k ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // مخلفات صغيرة ملونة (أغلفة)
  const wr = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00'];
  for (let i = 0; i < area * 0.05; i++) {
    ctx.save();
    ctx.translate(r() * W, r() * H);
    ctx.rotate(r() * 7);
    ctx.fillStyle = wr[Math.floor(r() * wr.length)];
    const s = (0.04 + r() * 0.06) * px;
    ctx.fillRect(-s, -s * 0.4, s * 2, s * 0.8);
    ctx.restore();
  }
  // قناة اللمعان A: غبار مطفي (0.1) والسوائل لامعة
  const img = ctx.getImageData(0, 0, W, H);
  const gl = canvas(W, H);
  const gx = gl.getContext('2d')!;
  gx.fillStyle = '#1a1a1a';
  gx.fillRect(0, 0, W, H);
  for (const [x, y, rad, gls] of glossSpots) {
    const g = gx.createRadialGradient(x, y, 0, x, y, rad);
    const v = Math.floor(gls * 255);
    g.addColorStop(0, `rgb(${v},${v},${v})`);
    g.addColorStop(0.8, `rgba(${v},${v},${v},0.6)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    gx.fillStyle = g;
    gx.beginPath();
    gx.arc(x, y, rad, 0, 7);
    gx.fill();
  }
  const gd = gx.getImageData(0, 0, W, H).data;
  for (let i = 0; i < W * H; i++) img.data[i * 4 + 3] = gd[i * 4];
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.premultiplyAlpha = false;
  tex.anisotropy = 4;
  return tex;
}

/** خريطة شدة الأوساخ الأولية (0..1) بنفس أبعاد شبكة الأوساخ */
export function dirtAmountSeed(W: number, H: number, seed: number) {
  const n = noiseCanvas(256, 6, seed + 9, 5);
  const c = canvas(W, H);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(n, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) out[i] = d[i * 4] / 255;
  return out;
}

const PRODUCT_NAMES: Record<string, [string, string, string][]> = {
  water: [
    ['نقاء', 'NAQA', '#1e88e5'],
    ['الواحة', 'OASIS', '#00acc1'],
    ['زلال', 'ZILAL', '#3949ab'],
    ['ينبوع', 'SPRING', '#039be5'],
  ],
  milk: [
    ['حليب طازج', 'FRESH MILK', '#1565c0'],
    ['المراعي الخضراء', 'GREEN FIELDS', '#2e7d32'],
    ['لبن', 'LABAN', '#00838f'],
    ['حليب كامل الدسم', 'FULL CREAM', '#c62828'],
  ],
  juice: [
    ['عصير برتقال', 'ORANGE', '#f57c00'],
    ['عصير تفاح', 'APPLE', '#7cb342'],
    ['مانجو', 'MANGO', '#ffb300'],
    ['فراولة', 'BERRY', '#d81b60'],
  ],
  yogurt: [
    ['زبادي', 'YOGURT', '#1e88e5'],
    ['زبادي فراولة', 'STRAWB', '#e91e63'],
    ['لبنة', 'LABNEH', '#43a047'],
    ['زبادي يوناني', 'GREEK', '#5e35b1'],
  ],
  coffee: [
    ['قهوة عربية', 'ARABIC', '#6d4c41'],
    ['هيل', 'CARDAMOM', '#2e7d32'],
    ['إسبريسو', 'ESPRESSO', '#212121'],
    ['قهوة سوداء', 'GOLD', '#8d6e63'],
  ],
  rice: [
    ['أرز بسمتي', 'BASMATI', '#c62828'],
    ['أرز مزة', 'MAZZA', '#2e7d32'],
    ['أرز أبيض', 'WHITE', '#1565c0'],
    ['أرز ذهبي', 'GOLDEN', '#f9a825'],
  ],
  detergent: [
    ['منظف', 'CLEAN+', '#1e88e5'],
    ['لمعان', 'SHINE', '#8e24aa'],
    ['صابون', 'SOFT', '#00897b'],
    ['مطهر', 'FRESH', '#43a047'],
  ],
  cans: [
    ['فول', 'FOUL', '#bf360c'],
    ['حمص', 'HUMMUS', '#f9a825'],
    ['تونة', 'TUNA', '#0277bd'],
    ['ذرة', 'CORN', '#fbc02d'],
  ],
  cereal: [
    ['رقائق', 'FLAKES', '#e53935'],
    ['شوفان', 'OATS', '#8d6e63'],
    ['حلقات', 'RINGS', '#fb8c00'],
    ['كرات', 'CHOCO', '#4e342e'],
  ],
};

/** أطلس ملصقات 2×2 لكل نوع منتج (ملصق مطبوع بعلامة تجارية خيالية أصلية) */
export function labelAtlas(kind: keyof typeof PRODUCT_NAMES) {
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext('2d')!;
  const names = PRODUCT_NAMES[kind];
  names.forEach(([ar, en, col], i) => {
    const x0 = (i % 2) * 256;
    const y0 = Math.floor(i / 2) * 256;
    const light = kind === 'water' || kind === 'milk' || kind === 'yogurt' || kind === 'detergent';
    ctx.fillStyle = light ? '#ffffff' : col;
    ctx.fillRect(x0, y0, 256, 256);
    ctx.fillStyle = light ? col : 'rgba(255,255,255,0.92)';
    ctx.fillRect(x0, y0 + 70, 256, 116);
    // شريط وشكل زخرفي
    ctx.fillStyle = light ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.arc(x0 + 200, y0 + 40, 60, 0, 7);
    ctx.fill();
    ctx.fillStyle = light ? '#ffffff' : col;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(ar, x0 + 128, y0 + 112, 236);
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(en, x0 + 128, y0 + 158, 236);
    ctx.fillStyle = light ? col : '#ffffff';
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(kind === 'water' ? '1.5L' : kind === 'rice' ? '5kg' : kind === 'detergent' ? '3L' : kind === 'coffee' ? '250g' : '500g', x0 + 128, y0 + 222);
  });
  const t = toTex(c);
  t.anisotropy = 4;
  return t;
}

/** أطلس التسعيرات (8×8): بطاقات صفراء عادية + بطاقات تخفيض حمراء حسب نسبة التخفيض والعملة */
export function priceAtlas(currency: string, discount: number) {
  const S = 1024;
  const c = canvas(S, S);
  const ctx = c.getContext('2d')!;
  const r = rng(42);
  const sym = currency === 'SAR' ? 'ر.س' : currency === 'AED' ? 'د.إ' : '$';
  for (let i = 0; i < 64; i++) {
    const x0 = (i % 8) * 128;
    const y0 = Math.floor(i / 8) * 128;
    const sale = discount > 0 && i % 5 === 0;
    const base = 2 + Math.floor(r() * 46) + (r() < 0.5 ? 0.5 : 0.95);
    const price = sale ? base * (1 - discount / 100) : base;
    ctx.fillStyle = sale ? '#e11d2a' : '#ffe14d';
    ctx.fillRect(x0 + 2, y0 + 16, 124, 96);
    ctx.fillStyle = sale ? '#fff' : '#111';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 38px ${FONT}`;
    ctx.fillText(price.toFixed(2), x0 + 64, y0 + 56, 118);
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText(sale ? `-${discount}% ${sym}` : sym, x0 + 64, y0 + 92);
  }
  const t = toTex(c);
  t.anisotropy = 4;
  return t;
}

/** لوحة نصية (عربي + إنجليزي) بخلفية ملونة — للأقسام والمحلات والبوابات */
export function signTexture(ar: string, en: string, bg: string, fg = '#ffffff', w = 1024, h = 256, logo?: HTMLImageElement | null) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  let x = w / 2;
  if (logo) {
    const s = h * 0.7;
    ctx.drawImage(logo, w - s - h * 0.15, h * 0.15, s, s);
    x = (w - s - h * 0.3) / 2;
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(h * (en ? 0.36 : 0.5))}px ${FONT}`;
  ctx.fillText(ar, x, h * (en ? 0.38 : 0.52), w * 0.9);
  if (en) {
    ctx.font = `700 ${Math.round(h * 0.2)}px ${FONT}`;
    ctx.fillText(en, x, h * 0.75, w * 0.9);
  }
  return toTex(c);
}

/** مشهد خارجي للنوافذ (سماء + مواقف) */
export function outsideTexture(kind: 'parking' | 'runway' | 'garden') {
  const c = canvas(1024, 512);
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#9fd3ff');
  g.addColorStop(0.55, '#e4f3ff');
  g.addColorStop(0.56, kind === 'garden' ? '#7fb069' : '#8d9399');
  g.addColorStop(1, kind === 'garden' ? '#5d8a4a' : '#5f656b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  const r = rng(kind.length);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    const x = r() * 1024;
    const y = 40 + r() * 140;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(x + k * 26, y + Math.sin(k) * 8, 24 + r() * 14, 0, 7);
      ctx.fill();
    }
  }
  if (kind === 'parking') {
    for (let i = 0; i < 12; i++) {
      const x = 40 + i * 82;
      ctx.fillStyle = ['#e0e0e0', '#263238', '#b71c1c', '#1565c0', '#fafafa', '#9e9e9e'][i % 6];
      ctx.beginPath();
      ctx.roundRect(x, 330, 66, 30, 10);
      ctx.fill();
      ctx.fillStyle = '#9fd3ff';
      ctx.fillRect(x + 14, 318, 38, 16);
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(x + 14, 362, 8, 0, 7);
      ctx.arc(x + 52, 362, 8, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 14; i++) ctx.fillRect(30 + i * 82, 400, 4, 60);
  } else if (kind === 'runway') {
    ctx.fillStyle = '#4a4f55';
    ctx.fillRect(0, 380, 1024, 70);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 16; i++) ctx.fillRect(i * 70, 412, 40, 6);
  } else {
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = '#3e7d3a';
      ctx.beginPath();
      ctx.arc(30 + i * 75, 270, 40 + r() * 20, 0, 7);
      ctx.fill();
    }
  }
  return toTex(c);
}

/** لوحة فنية تجريدية أصلية */
export function paintingTexture(seed: number) {
  const c = canvas(256, 192);
  const ctx = c.getContext('2d')!;
  const r = rng(seed);
  const pal = [
    ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'],
    ['#1d3557', '#457b9d', '#a8dadc', '#f1faee', '#e63946'],
    ['#3d405b', '#81b29a', '#f2cc8f', '#e07a5f', '#f4f1de'],
  ][seed % 3];
  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0, pal[2]);
  g.addColorStop(1, pal[0]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = pal[(i + 1) % 5];
    ctx.beginPath();
    ctx.moveTo(0, 120 + i * 18);
    for (let x = 0; x <= 256; x += 32) ctx.lineTo(x, 100 + i * 20 - r() * 40);
    ctx.lineTo(256, 192);
    ctx.lineTo(0, 192);
    ctx.fill();
  }
  ctx.fillStyle = pal[4];
  ctx.beginPath();
  ctx.arc(60 + r() * 140, 50, 20, 0, 7);
  ctx.fill();
  return toTex(c);
}

/** لوحة مغادرة المطار (نص مضيء) */
export function boardTexture() {
  const c = canvas(1024, 512);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = '#ffd54f';
  ctx.font = `800 40px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('المغادرة  DEPARTURES', 1000, 56);
  const rows = [
    ['BG 201', 'الرياض RUH', '10:40', 'في الموعد'],
    ['BG 318', 'جدة JED', '11:05', 'صعود'],
    ['BG 412', 'دبي DXB', '11:30', 'في الموعد'],
    ['BG 077', 'القاهرة CAI', '12:15', 'متأخرة'],
    ['BG 520', 'الدوحة DOH', '12:50', 'في الموعد'],
    ['BG 633', 'الكويت KWI', '13:20', 'في الموعد'],
  ];
  ctx.font = `600 30px ${FONT}`;
  rows.forEach((r, i) => {
    const y = 120 + i * 62;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(20, y - 40, 984, 56);
    ctx.fillStyle = '#e0f2f1';
    ctx.textAlign = 'left';
    ctx.fillText(r[0], 40, y);
    ctx.fillText(r[2], 300, y);
    ctx.textAlign = 'right';
    ctx.fillText(r[1], 760, y);
    ctx.fillStyle = r[3] === 'متأخرة' ? '#ff8a80' : '#69f0ae';
    ctx.fillText(r[3], 990, y);
  });
  return toTex(c);
}

/** شعار افتراضي أصلي عند عدم رفع شعار */
export function defaultLogo(primary: string) {
  const c = canvas(256, 256);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 240, 56);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(128, 136, 70, 0, 7);
  ctx.fill();
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(128, 136, 44, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(128, 136, 14, 0, 7);
  ctx.fill();
  ctx.fillRect(116, 40, 24, 40);
  return c;
}

export function loadImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((res) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}
