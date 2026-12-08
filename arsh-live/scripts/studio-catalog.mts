// يولّد كتالوج «إضافات بطوط ستريم» لبطوط ستوديو من محرك المنصة نفسه: كل أنواع العناصر + التصاميم المتاحة لكل إضافة.
// أي نوع أو تصميم جديد يُضاف للمنصة يظهر تلقائياً في البرنامج مع كل بناء.
import { writeFileSync } from "fs";
const g: any = globalThis; g.window = g; g.addEventListener = () => {}; g.dispatchEvent = () => {}; g.document = { createElement: () => ({ style: {}, getContext: () => null, setAttribute() {}, appendChild() {} }), head: { appendChild() {} }, fonts: null, addEventListener() {} };
const m: any = await import("../src/lib/core.ts");
const pick = (arr: any[], f = (d: any) => ({ id: d.id, name: d.name || d.ar || d.id })) => (Array.isArray(arr) ? arr : []).map(f).filter((d) => d.id);
const L7 = pick(m.L7_DESIGNS, (d: any) => ({ id: d.id, name: d.name || d.ar || d.id, col: d.col || d.collection || "" }));
const LE = pick(m.LE_DESIGNS, (d: any) => ({ id: d.id, name: d.ar || d.name || d.id }));
const K = (o: any) => o;
// الإضافات الأساسية المطلوبة (بالترتيب) — كل واحدة: نوع العنصر + إعدادات ثابتة + حقل التصميم + قائمة التصاميم
const featured = [
  K({ id: "topLikes", ar: "قائمة أعلى المكبسين", type: "rank", base: { rkSrc: "likes", rkN: 5 }, field: "rkD", designs: L7, size: [520, 620] }),
  K({ id: "topGifts", ar: "قائمة أعلى الداعمين", type: "rank", base: { rkSrc: "gifts", rkN: 5 }, field: "rkD", designs: L7, size: [520, 620] }),
  K({ id: "last5", ar: "آخر خمسة داعمين", type: "donLast5", base: {}, field: "", designs: [], size: [520, 520] }),
  K({ id: "lastDon", ar: "آخر داعم دونيشن", type: "levent", base: { kind: "donation" }, field: "design", designs: LE, size: [700, 300] }),
  K({ id: "lastFollow", ar: "آخر متابع", type: "levent", base: { kind: "follow" }, field: "design", designs: LE, size: [700, 300] }),
  K({ id: "lastSub", ar: "آخر مشترك", type: "levent", base: { kind: "subscribe" }, field: "design", designs: LE, size: [700, 300] }),
  K({ id: "lastGift", ar: "آخر مرسل هدية", type: "levent", base: { kind: "gift" }, field: "design", designs: LE, size: [700, 300] }),
  K({ id: "lastLike", ar: "آخر مكبس", type: "levent", base: { kind: "like" }, field: "design", designs: LE, size: [700, 300] }),
  K({ id: "fcount", ar: "عداد المتابعين", type: "fcount", base: {}, field: "design", designs: pick(m.FC_DESIGNS), size: [640, 260] }),
  K({ id: "likeGoal", ar: "هدف التكبيس", type: "goal", base: {}, field: "", designs: [], size: [900, 160] }),
  K({ id: "donGoal", ar: "هدف الدونيشن", type: "donGoal", base: {}, field: "", designs: [], size: [900, 180] }),
  K({ id: "coinGoal", ar: "هدف الكوينز (الهدايا)", type: "sgoal", base: {}, field: "", designs: [], size: [700, 220] }),
  K({ id: "subathon", ar: "مؤقت السابثون", type: "subathon", base: {}, field: "design", designs: pick(m.ST_DESIGNS), size: [760, 300] }),
  K({ id: "srules", ar: "قوانين السابثون", type: "srules", base: {}, field: "", designs: [], size: [620, 620] }),
  K({ id: "duration", ar: "مؤقت مدة البث", type: "duration", base: {}, field: "design", designs: pick(m.DU_DESIGNS), size: [640, 240] }),
  K({ id: "alerts", ar: "الأليرتات", type: "abox", base: {}, field: "", designs: [], size: [900, 600], audio: true }),
  K({ id: "falert", ar: "تنبيهات المتابعين (صوت الفولو)", type: "falert", base: {}, field: "design", designs: pick(m.FA_DESIGNS), size: [700, 300], audio: true }),
  K({ id: "uchat", ar: "الشات الموحد", type: "uchat", base: {}, field: "design", designs: pick(m.UC_DESIGNS), size: [520, 760] }),
  K({ id: "donTicker", ar: "شريط الداعمين", type: "donTicker", base: {}, field: "", designs: [], size: [1920, 90] }),
  K({ id: "tts", ar: "المساعد الصوتي (القراءة الصوتية)", type: "sndplayer", base: { studioRole: "tts" }, field: "", designs: [], size: [400, 120], audio: true, global: true }),
  K({ id: "sounds", ar: "مكتبة الأصوات", type: "sndplayer", base: {}, field: "", designs: [], size: [400, 120], audio: true, global: true }),
  K({ id: "music", ar: "بوت الأغاني (الأغنية الحالية)", type: "nowplay", base: {}, field: "", designs: [], size: [720, 200] }),
];
const used = new Set(featured.map((f) => f.type));
const others = Object.entries(m.TYPES || {}).filter(([k]) => !used.has(k)).map(([k, t]: any) => ({ id: "t_" + k, ar: t.label, type: k, base: {}, field: "", designs: [], size: [700, 400], more: true }));
const out = { v: 1, generated: new Date().toISOString(), plugins: [...featured, ...others] };
writeFileSync(new URL("../public/studio/catalog.json", import.meta.url), JSON.stringify(out));
console.log("studio catalog:", out.plugins.length, "plugins,", out.plugins.reduce((n, p) => n + p.designs.length, 0), "designs");
process.exit(0);
