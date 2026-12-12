/** LEVEL 1 — السوبر ماركت: أرفف بيضاء بحواف خضراء ممتلئة بمنتجات بملصقات، تسعيرات على الحواف، لافتات أقسام معلقة بأسلاك، أعمدة، كاشير، لوحة المتجر */
import * as THREE from 'three';
import type { Box } from '../nav';
import { floorTexture, labelAtlas, priceAtlas, signTexture, outsideTexture, rng, canvas, toTex, FONT } from '../textures';
import { type BuildCtx, type LevelBuild, Merger, Inst, MAT, atlasMaterial, shell, windowWall, hangingSign, textPanel, layoutCanvas, storeSignTexture } from './kit';

type PKind = 'water' | 'milk' | 'juice' | 'yogurt' | 'coffee' | 'rice' | 'detergent' | 'cans' | 'cereal';

interface PDef {
  geo: THREE.BufferGeometry;
  w: number; // عرض الوجه
  h: number;
  cap?: { geo: THREE.BufferGeometry; color: string; y: number };
  rough: number;
}

function productDefs(): Record<PKind, PDef> {
  const cyl = (r: number, h: number, rt = r) => new THREE.CylinderGeometry(rt, r, h, 8, 1).translate(0, h / 2, 0);
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  return {
    water: { geo: cyl(0.036, 0.22, 0.034), w: 0.085, h: 0.22, cap: { geo: new THREE.CylinderGeometry(0.016, 0.018, 0.035, 8).translate(0, 0.0175, 0), color: '#1e88e5', y: 0.22 }, rough: 0.12 },
    milk: { geo: box(0.085, 0.2, 0.075), w: 0.1, h: 0.2, cap: { geo: new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8).translate(0, 0.01, 0), color: '#e53935', y: 0.2 }, rough: 0.5 },
    juice: { geo: box(0.075, 0.18, 0.05), w: 0.088, h: 0.18, rough: 0.45 },
    yogurt: { geo: cyl(0.03, 0.065, 0.04), w: 0.09, h: 0.065, cap: { geo: new THREE.CylinderGeometry(0.041, 0.041, 0.006, 12).translate(0, 0.003, 0), color: '#f5f5f5', y: 0.065 }, rough: 0.5 },
    coffee: { geo: cyl(0.045, 0.13), w: 0.105, h: 0.13, cap: { geo: new THREE.CylinderGeometry(0.047, 0.047, 0.02, 12).translate(0, 0.01, 0), color: '#3e2723', y: 0.13 }, rough: 0.35 },
    rice: { geo: new THREE.BoxGeometry(0.24, 0.32, 0.09, 1, 2, 1).translate(0, 0.16, 0), w: 0.27, h: 0.32, rough: 0.7 },
    detergent: { geo: box(0.13, 0.25, 0.075), w: 0.155, h: 0.25, cap: { geo: new THREE.CylinderGeometry(0.025, 0.025, 0.04, 10).translate(0, 0.02, 0), color: '#fdd835', y: 0.25 }, rough: 0.3 },
    cans: { geo: cyl(0.036, 0.11), w: 0.082, h: 0.11, cap: { geo: new THREE.CylinderGeometry(0.034, 0.036, 0.006, 10).translate(0, 0.003, 0), color: '#b0bec5', y: 0.11 }, rough: 0.3 },
    cereal: { geo: box(0.19, 0.28, 0.065), w: 0.21, h: 0.28, rough: 0.55 },
  };
}

const CATEGORIES: { kind: PKind; ar: string; en: string }[] = [
  { kind: 'water', ar: 'مياه', en: 'WATER' },
  { kind: 'juice', ar: 'عصائر', en: 'JUICES' },
  { kind: 'milk', ar: 'حليب', en: 'MILK' },
  { kind: 'yogurt', ar: 'زبادي وألبان', en: 'DAIRY' },
  { kind: 'coffee', ar: 'قهوة وشاي', en: 'COFFEE & TEA' },
  { kind: 'rice', ar: 'أرز وبقوليات', en: 'RICE & GRAINS' },
  { kind: 'cans', ar: 'معلبات', en: 'CANNED FOOD' },
  { kind: 'cereal', ar: 'إفطار وحبوب', en: 'BREAKFAST' },
  { kind: 'detergent', ar: 'منظفات', en: 'CLEANING' },
];

function saleTexture(discount: number, primary: string) {
  const c = canvas(256, 256);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e11d2a';
  ctx.beginPath();
  ctx.roundRect(0, 0, 256, 256, 28);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText(discount ? 'تخفيضات' : 'عرض', 128, 80);
  ctx.font = `900 92px ${FONT}`;
  ctx.fillText(discount ? `-${discount}%` : 'جديد', 128, 170);
  ctx.fillStyle = primary;
  ctx.fillRect(0, 226, 256, 30);
  return toTex(c);
}

export function buildSupermarket(ctx: BuildCtx): LevelBuild {
  const g = new THREE.Group();
  const br = ctx.settings.branding;
  const r = rng(ctx.seed);
  const W = 44 + ctx.round * 6;
  const D = 32 + ctx.round * 4;
  const b = { minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2 };
  const H = 5;
  const obstacles: Box[] = [];
  const primary = br.primary;

  // الأرضية
  const fl = floorTexture('vinyl');
  fl.map.repeat.set(W / fl.tile, D / fl.tile);
  fl.rough.repeat.copy(fl.map.repeat);
  const floorMat = new THREE.MeshStandardMaterial({ map: fl.map, roughnessMap: fl.rough, roughness: 1, metalness: 0, envMapIntensity: 0.9 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  shell(g, b, { height: H, wall: '#eceeed', ceiling: '#353a3f', trim: primary, lights: 'panels', panelStep: 3.4, skip: ['maxZ'] });
  windowWall(g, b.minX, b.maxX, b.maxZ, H, outsideTexture('parking'), 1);

  const m = new Merger();
  const white = MAT.std('#f6f7f6', 0.55);
  const green = MAT.std(primary, 0.45);
  const dark = MAT.std('#2b2f33', 0.7);
  const steel = MAT.std('#c9ced3', 0.35, 0.7);

  // الممرات والرفوف (gondolas)
  const n = Math.min(10, 8 + ctx.round);
  const spacing = 3.5;
  const aisleZ0 = b.minZ + 4.2;
  const aisleZ1 = b.maxZ - 10;
  const L = aisleZ1 - aisleZ0;
  const levels = [0.14, 0.52, 0.9, 1.28, 1.66];
  const defs = productDefs();
  const labelMats = new Map<PKind, THREE.Material>();
  const capMats = new Map<string, THREE.Material>();
  const batches: Inst[] = [];
  const priceTex = priceAtlas(br.currency, br.discount);
  const priceMat = atlasMaterial(priceTex, 0.5, { emissiveMap: priceTex, emissive: '#ffffff', emissiveIntensity: 0.25 }, 8);
  const priceInst = new Inst(new THREE.PlaneGeometry(0.1, 0.06), priceMat, 8);
  const density = ctx.quality;

  const gx = (i: number) => (i - (n - 1) / 2) * spacing;
  for (let i = 0; i < n; i++) {
    const x = gx(i);
    const cat = CATEGORIES[(i + ctx.round) % CATEGORIES.length];
    const cz = (aisleZ0 + aisleZ1) / 2;
    obstacles.push({ minX: x - 0.55, maxX: x + 0.55, minZ: aisleZ0, maxZ: aisleZ1, h: 2 });
    m.box(dark, 1.06, 0.12, L, x, 0.06, cz);
    m.box(white, 0.06, 1.8, L, x, 1.02, cz);
    m.box(white, 1.06, 1.86, 0.06, x, 0.93, aisleZ0 + 0.03);
    m.box(white, 1.06, 1.86, 0.06, x, 0.93, aisleZ1 - 0.03);
    m.box(green, 1.1, 0.08, L + 0.04, x, 1.9, cz);
    for (const side of [-1, 1]) {
      for (const y of levels) {
        m.box(white, 0.46, 0.025, L - 0.12, x + side * 0.27, y, cz);
        m.box(green, 0.02, 0.055, L - 0.12, x + side * 0.505, y - 0.012, cz);
      }
      // المنتجات
      for (let li = 0; li < levels.length; li++) {
        const y = levels[li] + 0.013;
        const kind: PKind = li === 0 && cat.kind !== 'rice' ? (i % 2 ? 'rice' : cat.kind) : li === 4 && cat.kind === 'milk' ? 'yogurt' : cat.kind;
        const def = defs[kind];
        if (!labelMats.has(kind)) labelMats.set(kind, atlasMaterial(labelAtlas(kind), def.rough, kind === 'water' ? { color: '#d6ecff', transparent: false } : {}));
        const body = new Inst(def.geo, labelMats.get(kind)!);
        const cap = def.cap ? new Inst(def.cap.geo, capMats.get(def.cap.color) ?? (capMats.set(def.cap.color, MAT.std(def.cap.color, 0.4)), capMats.get(def.cap.color)!)) : null;
        const step = def.w * (density < 0.7 ? 1.6 : density < 0.9 ? 1.2 : 1.02);
        let z = aisleZ0 + 0.12 + step / 2;
        let label = Math.floor(r() * 4);
        let run = 0;
        while (z < aisleZ1 - 0.12) {
          if (r() < 0.035) {
            z += step * (1 + Math.floor(r() * 2)); // فراغ طبيعي
            continue;
          }
          if (run++ > 6 + r() * 10) (label = Math.floor(r() * 4)), (run = 0);
          const px = x + side * (0.43 - (r() * 0.02));
          const ry = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          const s = 0.97 + r() * 0.06;
          body.add(px, y, z, ry + (r() - 0.5) * 0.08, s, undefined, label);
          if (cap && def.cap) cap.add(px, y + def.cap.y * s, z, ry, s);
          z += step;
        }
        batches.push(body);
        if (cap) batches.push(cap);
        // تسعيرات على حافة الرف
        for (let tz = aisleZ0 + 0.4; tz < aisleZ1 - 0.3; tz += 0.62) priceInst.add(x + side * 0.518, levels[li] - 0.012, tz, side > 0 ? Math.PI / 2 : -Math.PI / 2, 1, undefined, Math.floor(r() * 64));
      }
    }
    // لافتة القسم المعلقة
    hangingSign(m, g, signTexture(cat.ar, cat.en, primary), x, 3.35, cz, 2.2, 0.62, H, 0);
    // عرض ترويجي عند طرف الممر
    const ez = aisleZ1 + 0.75;
    obstacles.push({ minX: x - 0.65, maxX: x + 0.65, minZ: aisleZ1, maxZ: ez + 0.55, h: 1.3 });
    m.box(MAT.std('#a1795a', 0.8), 1.2, 0.14, 1.0, x, 0.07, ez);
    const promoKind: PKind = (['juice', 'water', 'cereal', 'detergent'] as PKind[])[i % 4];
    const pdef = defs[promoKind];
    if (!labelMats.has(promoKind)) labelMats.set(promoKind, atlasMaterial(labelAtlas(promoKind), pdef.rough));
    const promo = new Inst(pdef.geo, labelMats.get(promoKind)!);
    const lab = i % 4;
    for (let layer = 0; layer < 4; layer++) {
      const cols = 5 - layer;
      for (let cx = 0; cx < cols; cx++)
        for (let cz2 = 0; cz2 < 3 - Math.floor(layer / 2); cz2++)
          promo.add(x - ((cols - 1) * pdef.w) / 2 + cx * pdef.w, 0.14 + layer * pdef.h, ez - 0.25 + cz2 * 0.22 + layer * 0.05, 0, 1, undefined, lab);
    }
    batches.push(promo);
    const card = textPanel(saleTexture(br.discount, primary), 0.5, 0.5, 0.35);
    card.position.set(x, 1.45, ez + 0.32);
    g.add(card);
    m.box(steel, 0.03, 1.2, 0.03, x, 0.75, ez + 0.3);
  }

  // ثلاجات الألبان على الجدار الخلفي
  const chillZ = b.minZ + 0.5;
  const chillW = W - 6;
  obstacles.push({ minX: -chillW / 2, maxX: chillW / 2, minZ: b.minZ, maxZ: chillZ + 0.5, h: 2.2 });
  m.box(white, chillW, 2.1, 0.9, 0, 1.05, chillZ);
  m.box(dark, chillW, 0.18, 0.92, 0, 0.09, chillZ + 0.01);
  const chillGlow = MAT.glow('#dff3ff', 1.2);
  m.box(chillGlow, chillW - 0.2, 0.05, 0.05, 0, 2.02, chillZ + 0.43);
  const interior = MAT.std('#dfe6ea', 0.4, 0.2);
  m.box(interior, chillW - 0.2, 1.7, 0.02, 0, 1.08, chillZ - 0.2);
  const milkMat = labelMats.get('milk') ?? atlasMaterial(labelAtlas('milk'), 0.5);
  const yogMat = labelMats.get('yogurt') ?? atlasMaterial(labelAtlas('yogurt'), 0.5);
  const milkInst = new Inst(defs.milk.geo, milkMat);
  const yogInst = new Inst(defs.yogurt.geo, yogMat);
  for (const [li, y] of [0.45, 0.85, 1.25, 1.65].entries()) {
    m.box(steel, chillW - 0.3, 0.02, 0.6, 0, y, chillZ + 0.05);
    m.box(green, chillW - 0.3, 0.04, 0.02, 0, y - 0.01, chillZ + 0.36);
    const inst = li % 2 ? yogInst : milkInst;
    const def = li % 2 ? defs.yogurt : defs.milk;
    for (let x = -chillW / 2 + 0.3; x < chillW / 2 - 0.3; x += def.w * (density < 0.8 ? 1.4 : 1.03)) inst.add(x, y + 0.01, chillZ + 0.22, 0, 1, undefined, Math.floor(r() * 4));
  }
  batches.push(milkInst, yogInst);

  // رفوف جدارية جانبية (مياه يسار، منظفات يمين)
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.35);
    const z0 = aisleZ0 - 1, z1 = aisleZ1 + 1;
    obstacles.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z0, maxZ: z1, h: 2 });
    m.box(white, 0.6, 1.9, z1 - z0, x, 0.95, (z0 + z1) / 2);
    const kind: PKind = side < 0 ? 'water' : 'detergent';
    const def = defs[kind];
    if (!labelMats.has(kind)) labelMats.set(kind, atlasMaterial(labelAtlas(kind), def.rough));
    const inst = new Inst(def.geo, labelMats.get(kind)!);
    for (const y of levels) {
      m.box(green, 0.02, 0.05, z1 - z0, x - side * 0.31, y - 0.01, (z0 + z1) / 2);
      for (let z = z0 + 0.15; z < z1 - 0.15; z += def.w * (density < 0.8 ? 1.5 : 1.05)) inst.add(x - side * 0.15, y + 0.012, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, 1, undefined, Math.floor(r() * 4));
    }
    batches.push(inst);
  }

  // الكاشير
  const coZ = b.maxZ - 4.6;
  const coXs = [-15, -10, -5, 5, 10, 15].filter((x) => Math.abs(x) < W / 2 - 3);
  for (const x of coXs) {
    obstacles.push({ minX: x - 0.5, maxX: x + 0.5, minZ: coZ - 1.6, maxZ: coZ + 1.6, h: 1 });
    m.box(white, 0.9, 0.85, 3.2, x, 0.425, coZ);
    m.box(green, 0.92, 0.3, 3.0, x, 0.55, coZ);
    m.box(dark, 0.6, 0.04, 2.4, x, 0.87, coZ - 0.2);
    m.box(dark, 0.3, 0.3, 0.25, x + 0.2, 1.05, coZ + 1.2);
    m.box(MAT.glow('#9be7ff', 0.8), 0.22, 0.14, 0.01, x + 0.2, 1.12, coZ + 1.07);
    m.cyl(steel, 0.025, 0.025, 1.2, x - 0.35, 1.45, coZ + 1.45, 8);
    m.box(MAT.glow(primary, 1.4), 0.28, 0.28, 0.06, x - 0.35, 2.15, coZ + 1.45);
  }

  // أعمدة بلون الهوية
  for (let i = 0; i < n - 1; i += 2) {
    const x = (gx(i) + gx(i + 1)) / 2;
    for (const z of [aisleZ1 + 2.6, aisleZ0 - 1.9]) {
      obstacles.push({ minX: x - 0.32, maxX: x + 0.32, minZ: z - 0.32, maxZ: z + 0.32, h: H });
      m.box(green, 0.6, H - 0.6, 0.6, x, (H - 0.6) / 2, z);
      m.box(white, 0.64, 0.6, 0.64, x, H - 0.3, z);
      m.box(MAT.std('#e8ece9', 0.5), 0.64, 0.12, 0.64, x, 0.06, z);
    }
  }

  // لوحة المتجر على الجدار الخلفي (داخل البيئة) + الراعي وصانع المحتوى
  const sign = textPanel(storeSignTexture(br.storeName, br.storeNameEn, primary, ctx.logo), 8, 2, 1.1);
  sign.position.set(0, 3.45, b.minZ + 0.06);
  g.add(sign);
  m.box(dark, 8.3, 2.25, 0.1, 0, 3.45, b.minZ + 0.02);
  const welcome = textPanel(signTexture(`أهلاً بكم في ${br.storeName}`, `بإدارة ${br.creatorName}`, '#111518', '#ffffff', 1024, 256), 4, 1, 0.9);
  welcome.position.set(0, 2.85, b.maxZ - 0.3);
  welcome.rotation.y = Math.PI;
  g.add(welcome);
  const sponsor = textPanel(signTexture(br.sponsorName, 'الراعي الرسمي | OFFICIAL SPONSOR', '#151a1f', '#ffd54f', 1024, 256, ctx.sponsor instanceof HTMLImageElement ? ctx.sponsor : null), 4.4, 1.1, 0.8);
  sponsor.position.set(b.minX + 0.05, 3.2, aisleZ1 + 3);
  sponsor.rotation.y = Math.PI / 2;
  g.add(sponsor);
  const creator = textPanel(signTexture(br.gameName, br.creatorName, primary), 4.4, 1.1, 0.8);
  creator.position.set(b.maxX - 0.05, 3.2, aisleZ1 + 3);
  creator.rotation.y = -Math.PI / 2;
  g.add(creator);

  m.build(g);
  for (const bt of batches) {
    const mesh = bt.build(g);
    if (mesh) mesh.userData.lod = 32; // تُخفى المنتجات البعيدة جداً (LOD) لتخفيف الرسم عند النظر للرفوف
  }
  priceInst.build(g);

  const layout = layoutCanvas(
    b,
    1024,
    (c, px, tx, tz) => {
      // ممر أمامي بلون مختلف قليلاً + شريط هوية عند المدخل
      c.fillStyle = 'rgba(210,214,208,0.35)';
      c.fillRect(tx(b.minX), tz(aisleZ1 + 1.4), W * px, (b.maxZ - aisleZ1 - 1.4) * px);
      c.fillStyle = primary;
      c.globalAlpha = 0.85;
      c.fillRect(tx(-3), tz(b.maxZ - 1.6), 6 * px, 1.2 * px);
      c.globalAlpha = 1;
    },
    obstacles,
  );

  return {
    group: g,
    bounds: b,
    obstacles,
    spawn: { x: 0, z: aisleZ1 + 1.6, yaw: Math.PI },
    floorMat,
    layout,
    dirtDensity: 1 + ctx.round * 0.15,
    sky: ['#ffffff', '#b9b2a6'],
    sun: [6, 14, 8],
    exposure: 1.05,
    fog: ['#d9dcd8', 30, 75],
  };
}
