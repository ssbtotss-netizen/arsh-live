/** LEVEL 2..5 — المول، القصر الملكي، المطار، مركز المعارض (خرائط مختلفة فعلياً في المساحة والعمارة والعوائق) */
import * as THREE from 'three';
import type { Box } from '../nav';
import { floorTexture, signTexture, outsideTexture, paintingTexture, boardTexture, rng, labelAtlas } from '../textures';
import { type BuildCtx, type LevelBuild, Merger, Inst, MAT, shell, windowWall, hangingSign, textPanel, layoutCanvas, sofa, planter, chairGeo, airplane, storeSignTexture, atlasMaterial } from './kit';

function floorOf(kind: Parameters<typeof floorTexture>[0], W: number, D: number, g: THREE.Group, env = 1) {
  const fl = floorTexture(kind);
  fl.map.repeat.set(W / fl.tile, D / fl.tile);
  fl.rough.repeat.copy(fl.map.repeat);
  const floorMat = new THREE.MeshStandardMaterial({ map: fl.map, roughnessMap: fl.rough, roughness: 1, metalness: 0, envMapIntensity: env });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  return floorMat;
}

/* ───────────── LEVEL 2: المول التجاري ───────────── */
export function buildMall(ctx: BuildCtx): LevelBuild {
  const g = new THREE.Group();
  const br = ctx.settings.branding;
  const r = rng(ctx.seed + 2);
  const W = 70 + ctx.round * 8, D = 40 + ctx.round * 4, H = 7;
  const b = { minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2 };
  const obstacles: Box[] = [];
  const floorMat = floorOf('polished', W, D, g, 1.2);
  shell(g, b, { height: H, wall: '#e9e5df', ceiling: '#f2f0ec', trim: '#b08d57', lights: 'panels', panelStep: 5 });
  const m = new Merger();
  const glassFrame = MAT.std('#30343a', 0.35, 0.7);
  const brass = MAT.std('#c9a227', 0.3, 0.9);
  const stone = MAT.std('#d8d2c8', 0.5);
  const wood = MAT.std('#7a5236', 0.55);
  const leaf = MAT.std('#3f8f4a', 0.8);
  const pot = MAT.std('#f1efe9', 0.4);
  // واجهات المحلات على الجانبين
  const shops = [
    ['عطور', 'PERFUMES', '#7b1fa2'],
    ['إلكترونيات', 'ELECTRONICS', '#1565c0'],
    ['أزياء', 'FASHION', '#c2185b'],
    ['كافيه', 'CAFE', '#6d4c41'],
    ['أحذية', 'SHOES', '#ef6c00'],
    ['ألعاب', 'TOYS', '#2e7d32'],
    ['ساعات', 'WATCHES', '#37474f'],
    ['كتب', 'BOOKS', '#00838f'],
  ];
  const shopW = 8.5;
  let si = ctx.round;
  for (const side of [-1, 1]) {
    const zf = side * (D / 2 - 3.2);
    obstacles.push({ minX: b.minX, maxX: b.maxX, minZ: side < 0 ? b.minZ : zf, maxZ: side < 0 ? zf : b.maxZ, h: H });
    for (let x = b.minX + 1; x + shopW < b.maxX; x += shopW + 0.6) {
      const [ar, en, col] = shops[si++ % shops.length];
      const cx = x + shopW / 2;
      // الإطار والزجاج
      m.box(glassFrame, shopW, 0.15, 0.2, cx, 3.2, zf);
      for (const fx of [x, x + shopW]) m.box(glassFrame, 0.16, 3.2, 0.2, fx, 1.6, zf);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(shopW, 3.1), MAT.glass('#cfe8ff', 0.18));
      glass.position.set(cx, 1.55, zf);
      g.add(glass);
      // داخل المحل (مضاء)
      const inner = MAT.std(col, 0.7, 0, { emissive: col, emissiveIntensity: 0.18 });
      m.box(inner, shopW - 0.4, 3, 0.1, cx, 1.5, zf + side * 2.6);
      m.box(MAT.std('#fafafa', 0.5), shopW - 1, 1, 0.8, cx, 0.5, zf + side * 1.6);
      for (let k = 0; k < 4; k++) m.rbox(MAT.std(['#ffffff', col, '#222', '#ffd54f'][k], 0.4), 0.5, 0.35 + r() * 0.3, 0.4, 0.05, x + 1.5 + k * 1.7, 1.2, zf + side * 1.6);
      // لافتة المحل
      const sign = textPanel(signTexture(ar, en, '#141414', '#ffffff', 1024, 256), 5.2, 1.3, 1);
      sign.position.set(cx, 4.1, zf - side * 0.12);
      sign.rotation.y = side < 0 ? 0 : Math.PI;
      g.add(sign);
      m.box(MAT.std('#141414', 0.6), 5.5, 1.5, 0.1, cx, 4.1, zf);
    }
  }
  // النافورة في الوسط
  obstacles.push({ minX: -3.4, maxX: 3.4, minZ: -3.4, maxZ: 3.4, h: 1 });
  m.cyl(stone, 3.4, 3.5, 0.6, 0, 0.3, 0, 40);
  m.cyl(MAT.std('#3fa7d6', 0.05, 0, { emissive: '#1b6f99', emissiveIntensity: 0.3 }), 3.05, 3.05, 0.05, 0, 0.58, 0, 40);
  m.cyl(stone, 0.5, 0.7, 1.6, 0, 1.1, 0, 20);
  m.cyl(stone, 1.3, 1.1, 0.25, 0, 1.95, 0, 30);
  // أكشاك ومناطق جلوس
  for (const x of [-24, -12, 12, 24].filter((v) => Math.abs(v) < W / 2 - 4)) {
    for (const z of [-7, 7]) {
      if ((x + z) % 2 === 0 || Math.abs(x) === 12) {
        obstacles.push({ minX: x - 1.5, maxX: x + 1.5, minZ: z - 1.2, maxZ: z + 1.2, h: 2.4 });
        m.rbox(wood, 3, 1.1, 2.4, 0.1, x, 0.55, z);
        m.box(MAT.std('#fafafa', 0.4), 3.1, 0.06, 2.5, x, 1.13, z);
        m.box(brass, 0.08, 1.3, 0.08, x - 1.4, 1.8, z - 1.1);
        m.box(brass, 0.08, 1.3, 0.08, x + 1.4, 1.8, z + 1.1);
        const k = textPanel(signTexture(['قهوة', 'آيس كريم', 'هدايا', 'عصائر'][Math.abs(x + z) % 4], 'KIOSK', '#1f2428'), 2.6, 0.65, 0.9);
        k.position.set(x, 2.6, z);
        g.add(k);
      } else {
        // مقاعد ونباتات
        for (const dz of [-1, 1]) {
          obstacles.push({ minX: x - 1.3, maxX: x + 1.3, minZ: z + dz * 0.9 - 0.3, maxZ: z + dz * 0.9 + 0.3, h: 0.5 });
          m.rbox(wood, 2.4, 0.12, 0.5, 0.03, x, 0.46, z + dz * 0.9);
          m.box(glassFrame, 0.08, 0.45, 0.45, x - 1, 0.22, z + dz * 0.9);
          m.box(glassFrame, 0.08, 0.45, 0.45, x + 1, 0.22, z + dz * 0.9);
        }
        obstacles.push({ minX: x - 0.6, maxX: x + 0.6, minZ: z - 0.6, maxZ: z + 0.6, h: 2 });
        planter(m, pot, leaf, wood, x, z, 2.2, 0.55);
      }
    }
  }
  // سلالم كهربائية (عوائق) في الطرفين
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 4);
    obstacles.push({ minX: x - 1.2, maxX: x + 1.2, minZ: -5, maxZ: 5, h: 3 });
    m.box(MAT.std('#9aa1a8', 0.3, 0.7), 2.2, 1.2, 10, x, 0.6, 0);
    m.add(glassFrame, new THREE.BoxGeometry(2.2, 0.15, 10.4), x, 2.4, 0, 0, sx * 0.22);
  }
  const brand = textPanel(storeSignTexture(br.storeName, `${br.storeNameEn} MALL`, br.primary, ctx.logo), 9, 2.25, 1.05);
  brand.position.set(0, 5.2, b.minZ + 3.15);
  g.add(brand);
  m.build(g);
  const layout = layoutCanvas(
    b,
    1024,
    (c, px, tx, tz) => {
      c.strokeStyle = 'rgba(176,141,87,0.55)';
      c.lineWidth = 0.18 * px;
      for (const rad of [5, 6.2]) {
        c.beginPath();
        c.arc(tx(0), tz(0), rad * px, 0, 7);
        c.stroke();
      }
      c.fillStyle = 'rgba(150,140,130,0.25)';
      c.fillRect(tx(b.minX), tz(-0.6), W * px, 1.2 * px);
    },
    obstacles,
    0.3,
  );
  return { group: g, bounds: b, obstacles, spawn: { x: 0, z: 9, yaw: Math.PI }, floorMat, layout, dirtDensity: 1.1 + ctx.round * 0.15, sky: ['#ffffff', '#cbbfae'], sun: [-8, 16, 6], exposure: 1.1, fog: ['#ece7df', 40, 95] };
}

/* ───────────── LEVEL 3: القصر الملكي ───────────── */
export function buildPalace(ctx: BuildCtx): LevelBuild {
  const g = new THREE.Group();
  const br = ctx.settings.branding;
  const W = 52 + ctx.round * 6, D = 38 + ctx.round * 4, H = 8;
  const b = { minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2 };
  const obstacles: Box[] = [];
  const floorMat = floorOf('marble', W, D, g, 1.4);
  shell(g, b, { height: H, wall: '#efe4cf', ceiling: '#f6efe2', trim: '#b8860b', lights: 'none' });
  const m = new Merger();
  const gold = MAT.std('#d4a937', 0.28, 0.95);
  const ivory = MAT.std('#f5ecd9', 0.4);
  const velvet = MAT.std('#7a1430', 0.75);
  const velvet2 = MAT.std('#123d6b', 0.75);
  const darkWood = MAT.std('#4a2c1a', 0.45);
  // صفوف أعمدة ذهبية/عاجية
  for (const x of [-W / 2 + 6, W / 2 - 6]) {
    for (let z = b.minZ + 5; z < b.maxZ - 3; z += 6) {
      obstacles.push({ minX: x - 0.55, maxX: x + 0.55, minZ: z - 0.55, maxZ: z + 0.55, h: H });
      m.cyl(ivory, 0.42, 0.42, H - 1.2, x, (H - 1.2) / 2 + 0.4, z, 20);
      m.box(gold, 1.1, 0.4, 1.1, x, 0.2, z);
      m.box(gold, 1.1, 0.5, 1.1, x, H - 0.55, z);
    }
  }
  // درج كبير في الخلف
  const sz0 = b.minZ;
  obstacles.push({ minX: -7, maxX: 7, minZ: sz0, maxZ: sz0 + 6.5, h: 4 });
  for (let i = 0; i < 12; i++) m.box(ivory, 12 - i * 0.2, 0.3, 0.55, 0, 0.15 + i * 0.3, sz0 + 6.3 - i * 0.5);
  m.box(MAT.std('#8b1a2e', 0.8), 4, 0.02, 6.4, 0, 0.32, sz0 + 3.4);
  for (const sx of [-1, 1]) m.add(gold, new THREE.BoxGeometry(0.12, 0.12, 7.2), sx * 6.2, 2.6, sz0 + 3.2, 0, 0.55);
  // مجالس فاخرة على السجاد
  const seats: [number, number][] = [
    [-11, 3],
    [11, 3],
    [-11, -6],
    [11, -6],
  ];
  seats.forEach(([x, z], i) => {
    const mat = i % 2 ? velvet2 : velvet;
    obstacles.push({ minX: x - 3.2, maxX: x + 3.2, minZ: z - 2.6, maxZ: z + 2.6, h: 1 });
    sofa(m, mat, gold, x, z - 2, 0, 3);
    sofa(m, mat, gold, x, z + 2, Math.PI, 3);
    sofa(m, mat, gold, x - 2.6, z, Math.PI / 2, 2);
    m.rbox(darkWood, 1.6, 0.45, 1, 0.05, x, 0.4, z);
    m.add(gold, new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.12, 0.02), new THREE.Vector2(0.18, 0.2), new THREE.Vector2(0.08, 0.38), new THREE.Vector2(0.11, 0.48)], 14), x, 0.62, z);
  });
  // طاولة مركزية بمزهرية كبيرة
  obstacles.push({ minX: -1.6, maxX: 1.6, minZ: 2.4, maxZ: 5.6, h: 1 });
  m.cyl(darkWood, 1.5, 1.5, 0.12, 0, 0.8, 4, 30);
  m.cyl(gold, 0.15, 0.4, 0.75, 0, 0.38, 4, 16);
  m.add(MAT.std('#1d4f91', 0.2, 0.1), new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.25, 0.05), new THREE.Vector2(0.42, 0.45), new THREE.Vector2(0.18, 0.85), new THREE.Vector2(0.26, 1.0)], 18), 0, 0.86, 4);
  // ثريات (زخرفة مضيئة)
  const crystal = MAT.std('#ffffff', 0.05, 0, { emissive: '#fff4d6', emissiveIntensity: 1.2 });
  const chand = new Inst(new THREE.IcosahedronGeometry(0.12, 0), crystal);
  for (const [x, z] of [
    [0, -2],
    [-11, -1],
    [11, -1],
    [0, 10],
  ]) {
    m.add(gold, new THREE.TorusGeometry(1.2, 0.06, 8, 30), x, H - 2.2, z, 0, Math.PI / 2);
    m.cyl(gold, 0.03, 0.03, 1.6, x, H - 1.2, z, 6);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      chand.add(x + Math.cos(a) * 1.2, H - 2.5, z + Math.sin(a) * 1.2);
    }
    const pl = new THREE.PointLight('#ffe2a8', 18, 16, 2);
    pl.position.set(x, H - 2.6, z);
    g.add(pl);
  }
  chand.build(g);
  // لوحات وتماثيل على الجدران
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const z = b.minZ + 10 + Math.floor(i / 2) * 9;
    const p = textPanel(paintingTexture(i + ctx.round), 2.4, 1.8, 0.15);
    p.position.set(side * (W / 2 - 0.06), 3.4, z);
    p.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(p);
    m.box(gold, 0.08, 2.1, 2.7, side * (W / 2 - 0.02), 3.4, z);
  }
  const crest = textPanel(storeSignTexture(br.storeName, br.storeNameEn, '#d4a937', ctx.logo), 7, 1.75, 0.9);
  crest.position.set(0, 6.2, b.minZ + 0.06);
  g.add(crest);
  m.build(g);
  const layout = layoutCanvas(
    b,
    1024,
    (c, px, tx, tz) => {
      // نقوش رخامية وسجاد (مرسوم داخل الأرضية حتى تتسخ وتُنظف مثل غيرها)
      c.strokeStyle = 'rgba(184,134,11,0.6)';
      c.lineWidth = 0.12 * px;
      for (let x = b.minX + 4; x < b.maxX - 4; x += 4) for (let z = b.minZ + 8; z < b.maxZ - 2; z += 4) c.strokeRect(tx(x), tz(z), 4 * px, 4 * px);
      const rug = (x: number, z: number, w: number, h: number, col: string) => {
        c.fillStyle = col;
        c.fillRect(tx(x - w / 2), tz(z - h / 2), w * px, h * px);
        c.strokeStyle = '#d4a937';
        c.lineWidth = 0.15 * px;
        c.strokeRect(tx(x - w / 2 + 0.3), tz(z - h / 2 + 0.3), (w - 0.6) * px, (h - 0.6) * px);
        c.strokeRect(tx(x - w / 2 + 0.6), tz(z - h / 2 + 0.6), (w - 1.2) * px, (h - 1.2) * px);
      };
      seats.forEach(([x, z], i) => rug(x, z, 7, 6, i % 2 ? 'rgba(25,60,110,0.92)' : 'rgba(128,20,45,0.92)'));
      rug(0, 4, 5, 5, 'rgba(110,20,40,0.9)');
      c.fillStyle = 'rgba(128,20,45,0.9)';
      c.fillRect(tx(-2), tz(b.minZ + 6.5), 4 * px, (D - 8) * px);
    },
    obstacles,
    0.3,
  );
  return { group: g, bounds: b, obstacles, spawn: { x: 0, z: b.maxZ - 4, yaw: Math.PI }, floorMat, layout, dirtDensity: 1.15 + ctx.round * 0.15, sky: ['#fff6e6', '#a8865a'], sun: [10, 18, -4], exposure: 1.0, fog: ['#efe2c8', 34, 80] };
}

/* ───────────── LEVEL 4: المطار ───────────── */
export function buildAirport(ctx: BuildCtx): LevelBuild {
  const g = new THREE.Group();
  const br = ctx.settings.branding;
  const W = 92 + ctx.round * 8, D = 32 + ctx.round * 2, H = 9;
  const b = { minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2 };
  const obstacles: Box[] = [];
  const floorMat = floorOf('terrazzo', W, D, g, 1.2);
  shell(g, b, { height: H, wall: '#e3e7ea', ceiling: '#dfe3e6', trim: '#5c6670', lights: 'strips', panelStep: 6, skip: ['minZ'] });
  windowWall(g, b.minX, b.maxX, b.minZ, H, outsideTexture('runway'), -1, '#5c6670');
  for (let i = 0; i < 3; i++) airplane(g, -30 + i * 32, b.minZ - 24, 0.2 + i * 0.3, 1);
  const m = new Merger();
  const seatMat = MAT.std('#2f4f6f', 0.55);
  const metal = MAT.std('#b8c0c8', 0.3, 0.8);
  const counterMat = MAT.std('#f4f4f2', 0.4);
  const seats = new Inst(chairGeo(), seatMat);
  // صالات انتظار بصفوف كراسي
  const lounges = [-34, -12, 12, 34].filter((x) => Math.abs(x) < W / 2 - 8);
  lounges.forEach((cx, li) => {
    for (let row = 0; row < 4; row++) {
      const z = -6 + row * 2.2;
      const len = 10;
      obstacles.push({ minX: cx - len / 2 - 0.1, maxX: cx + len / 2 + 0.1, minZ: z - 0.35, maxZ: z + 0.35, h: 1 });
      m.box(metal, len, 0.05, 0.1, cx, 0.3, z);
      for (let k = 0; k < 18; k++) seats.add(cx - len / 2 + 0.28 + k * 0.55, 0, z, row % 2 ? Math.PI : 0);
    }
    // بوابة وكاونتر
    const gz = b.maxZ - 3.5;
    obstacles.push({ minX: cx - 2, maxX: cx + 2, minZ: gz - 0.6, maxZ: gz + 0.6, h: 1.1 });
    m.rbox(counterMat, 4, 1.05, 1.1, 0.06, cx, 0.53, gz);
    m.box(MAT.std('#12a150', 0.4), 4.05, 0.25, 1.15, cx, 0.9, gz);
    const gate = textPanel(signTexture(`بوابة ${li + 1}`, `GATE A${li + 1}`, '#0f2235', '#ffd54f', 512, 256), 2.2, 1.1, 1);
    gate.position.set(cx, 3.2, gz + 0.62);
    gate.rotation.y = Math.PI;
    g.add(gate);
    m.cyl(metal, 0.05, 0.05, 2.2, cx, 2.1, gz + 0.5, 8);
  });
  seats.build(g);
  // لوحة المغادرة + أعمدة
  const board = textPanel(boardTexture(), 8, 4, 1.1);
  board.position.set(0, 4.6, b.maxZ - 0.06);
  board.rotation.y = Math.PI;
  g.add(board);
  for (let x = b.minX + 11; x < b.maxX - 6; x += 22) {
    for (const z of [b.minZ + 4, b.maxZ - 7.5]) {
      obstacles.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.45, maxZ: z + 0.45, h: H });
      m.cyl(MAT.std('#f2f4f5', 0.3), 0.4, 0.4, H, x, H / 2, z, 20);
    }
  }
  // عربات أمتعة متناثرة
  const r = rng(ctx.seed + 5);
  for (let i = 0; i < 10; i++) {
    const x = b.minX + 6 + r() * (W - 12);
    const z = -9 + r() * 2;
    obstacles.push({ minX: x - 0.6, maxX: x + 0.6, minZ: z - 0.4, maxZ: z + 0.4, h: 1 });
    m.box(metal, 1.1, 0.05, 0.7, x, 0.35, z);
    m.box(metal, 0.05, 0.9, 0.7, x - 0.5, 0.8, z);
    m.rbox(MAT.std(['#c62828', '#1565c0', '#37474f', '#f9a825'][i % 4], 0.5), 0.7, 0.5, 0.45, 0.06, x + 0.05, 0.62, z);
  }
  // كاونترات تسجيل في الطرف
  for (let k = 0; k < 4; k++) {
    const z = -10 + k * 4.5;
    const x = b.maxX - 3;
    obstacles.push({ minX: x - 1.1, maxX: b.maxX, minZ: z - 1.2, maxZ: z + 1.2, h: 1.2 });
    m.rbox(counterMat, 2, 1.1, 2.2, 0.06, x, 0.55, z);
    m.box(MAT.glow('#64b5f6', 0.7), 0.05, 0.5, 1.6, x - 1.02, 1.6, z);
  }
  const brand = textPanel(storeSignTexture(br.storeName, 'BATOOT AIRPORT', br.primary, ctx.logo), 9, 2.25, 1);
  brand.position.set(b.minX + 0.06, 5.5, 0);
  brand.rotation.y = Math.PI / 2;
  g.add(brand);
  m.build(g);
  const layout = layoutCanvas(
    b,
    1280,
    (c, px, tx, tz) => {
      c.fillStyle = 'rgba(40,60,80,0.35)';
      c.fillRect(tx(b.minX), tz(-11.5), W * px, 1.6 * px);
      c.fillStyle = 'rgba(255,213,79,0.85)';
      for (let x = b.minX + 2; x < b.maxX - 2; x += 3) c.fillRect(tx(x), tz(-10.75), 1.4 * px, 0.12 * px);
    },
    obstacles,
    0.3,
  );
  return { group: g, bounds: b, obstacles, spawn: { x: 0, z: 1, yaw: -Math.PI / 2 }, floorMat, layout, dirtDensity: 1.2 + ctx.round * 0.15, sky: ['#eaf6ff', '#9aa4ad'], sun: [4, 20, -12], exposure: 1.1, fog: ['#e3ecf2', 45, 110] };
}

/* ───────────── LEVEL 5: مركز المعارض ───────────── */
export function buildExhibition(ctx: BuildCtx): LevelBuild {
  const g = new THREE.Group();
  const br = ctx.settings.branding;
  const W = 96 + ctx.round * 8, D = 60 + ctx.round * 4, H = 12;
  const b = { minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2 };
  const obstacles: Box[] = [];
  const floorMat = floorOf('polished', W, D, g, 0.9);
  shell(g, b, { height: H, wall: '#2b3036', ceiling: '#1b1f24', lights: 'strips', panelStep: 8 });
  const m = new Merger();
  const truss = MAT.std('#9aa1a8', 0.35, 0.8);
  const r = rng(ctx.seed + 7);
  const brands = [
    ['تقنية المستقبل', 'FUTURE TECH', '#1565c0'],
    ['ألعاب بطوط', 'BATOOT GAMES', br.primary],
    ['سيارات', 'AUTO SHOW', '#c62828'],
    ['تصميم', 'DESIGN', '#6a1b9a'],
    ['طاقة نظيفة', 'GREEN ENERGY', '#2e7d32'],
    ['أغذية', 'FOOD EXPO', '#ef6c00'],
  ];
  const booths: { x: number; z: number; w: number; d: number; col: string }[] = [];
  let k = ctx.round;
  for (let x = b.minX + 9; x < b.maxX - 8; x += 15)
    for (let z = b.minZ + 9; z < b.maxZ - 8; z += 14) {
      if (Math.abs(x) < 6 && Math.abs(z) < 6) continue;
      const [ar, en, col] = brands[k++ % brands.length];
      const w = 8 + Math.floor(r() * 2) * 2;
      const d = 6;
      booths.push({ x, z, w, d, col });
      // جدار خلفي + جداران جانبيان قصيران + كاونتر
      obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z - d / 2 + 0.3, h: 3 });
      obstacles.push({ minX: x - w / 2, maxX: x - w / 2 + 0.2, minZ: z - d / 2, maxZ: z, h: 3 });
      obstacles.push({ minX: x + w / 2 - 0.2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z, h: 3 });
      obstacles.push({ minX: x - 1.4, maxX: x + 1.4, minZ: z + 0.6, maxZ: z + 1.4, h: 1.1 });
      const wall = MAT.std(col, 0.6);
      m.box(wall, w, 3, 0.3, x, 1.5, z - d / 2 + 0.15);
      m.box(MAT.std('#f5f5f5', 0.5), 0.2, 3, d / 2, x - w / 2 + 0.1, 1.5, z - d / 4);
      m.box(MAT.std('#f5f5f5', 0.5), 0.2, 3, d / 2, x + w / 2 - 0.1, 1.5, z - d / 4);
      m.rbox(MAT.std('#fafafa', 0.35), 2.8, 1.05, 0.8, 0.06, x, 0.53, z + 1);
      m.box(wall, 2.85, 0.2, 0.85, x, 0.95, z + 1);
      const banner = textPanel(signTexture(ar, en, '#101418', '#ffffff', 1024, 256), w * 0.7, w * 0.175, 1);
      banner.position.set(x, 3.8, z - d / 2 + 0.32);
      g.add(banner);
      m.box(truss, w, 0.15, 0.15, x, 4.6, z - d / 2 + 0.3);
      // معروضات (شاشات وأجهزة)
      m.box(MAT.glow(col, 0.6), 2.4, 1.4, 0.06, x - w / 4, 1.9, z - d / 2 + 0.33);
      m.box(MAT.glow('#e3f2fd', 0.5), 2.4, 1.4, 0.06, x + w / 4, 1.9, z - d / 2 + 0.33);
    }
  // منصة مركزية
  obstacles.push({ minX: -4, maxX: 4, minZ: -4, maxZ: 4, h: 1.5 });
  m.cyl(MAT.std('#16191d', 0.4), 4, 4.2, 0.6, 0, 0.3, 0, 40);
  m.cyl(MAT.glow(br.primary, 1.2), 4.05, 4.05, 0.06, 0, 0.62, 0, 40);
  m.add(MAT.std('#f4f6f8', 0.25, 0.1), new THREE.SphereGeometry(1.4, 24, 16), 0, 2.2, 0);
  const mainSign = textPanel(storeSignTexture('معرض بطوط', 'BATOOT EXPO', br.primary, ctx.logo), 12, 3, 1.1);
  mainSign.position.set(0, 7.5, b.minZ + 0.06);
  g.add(mainSign);
  // شبكة إضاءة معلقة
  for (let x = b.minX + 6; x < b.maxX; x += 12) m.box(truss, 0.2, 0.2, D - 4, x, H - 2, 0);
  m.build(g);
  const layout = layoutCanvas(
    b,
    1280,
    (c, px, tx, tz) => {
      for (const bt of booths) {
        c.fillStyle = bt.col;
        c.globalAlpha = 0.55;
        c.fillRect(tx(bt.x - bt.w / 2), tz(bt.z - bt.d / 2), bt.w * px, (bt.d + 1.6) * px);
        c.globalAlpha = 1;
      }
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 0.1 * px;
      for (let x = b.minX + 1.5; x < b.maxX; x += 15) {
        c.beginPath();
        c.moveTo(tx(x), tz(b.minZ));
        c.lineTo(tx(x), tz(b.maxZ));
        c.stroke();
      }
    },
    obstacles,
    0.35,
  );
  return { group: g, bounds: b, obstacles, spawn: { x: -1.5, z: 14, yaw: Math.PI }, floorMat, layout, dirtDensity: 1.25 + ctx.round * 0.15, sky: ['#e8eef7', '#3a4048'], sun: [-6, 22, 10], exposure: 1.15, fog: ['#30363c', 50, 120] };
}

export { atlasMaterial, labelAtlas, hangingSign };
