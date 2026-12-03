// ====== V22 — Universal Design Registry: سجل مركزي واحد لتصاميم المؤقتات ======
// كل تصميم له مصدر واحد ومعرّف مستقل (uid = المصدر:المعرّف) ويظهر تلقائياً في كل قسم متوافق معه.
// أي تصميم جديد يُضاف إلى ST_DESIGNS (مؤقتات السابثون) أو DU_DESIGNS (مدة البث) أو CLOCK_DESIGNS يظهر في المكتبة بدون إضافة يدوية.
import { CLOCK_DESIGNS } from "./defs.js";
import { ST_DESIGNS } from "./subtimer.js";
import { DU_DESIGNS } from "./durview.js";

export const UDR_CATS = [["all", "جميع المؤقتات"], ["subathon", "مؤقتات السابثون"], ["duration", "مؤقتات مدة البث"], ["days", "مؤقتات الأيام والساعات"], ["lux", "الأرقام الفاخرة"], ["clear", "التصاميم الشفافة"], ["hourglass", "الساعة الرملية"], ["interactive", "التصاميم التفاعلية"], ["animated", "التصاميم المتحركة"], ["royal", "التصاميم الملكية"], ["new", "التصاميم الجديدة"], ["favs", "المفضلة"], ["mine", "تصاميمي الخاصة"]];
/** تصاميم تعتمد تعبئتها على «الوقت المتبقي» — لا تُعرض في المؤقت التصاعدي (مدة البث) حتى يُكيَّف منطقها (تحقق آلي في الاختبارات) */
export const UDR_FILL = new Set(["st_platinumClock", "st_hourglass", "st_liquidTime", "st_batteryTimer", "st_eclipseClock", "st_energyRing", "st_fantasticEvolution"]);
const ST_CAT = { g0: ["lux", "new"], g1: ["clear"], g2: ["royal"], g3: ["animated"], g4: ["interactive"], g5: ["animated"] };
const DU_CAT = { v11: ["lux", "new"], clear: ["clear"], panel: [], fx: ["animated"], big: ["lux"] };
const CLOCK_CAT = (d) => { const s = (d.id + " " + d.name).toLowerCase(); return [/royal|gold|ملك|ذهب/.test(s) ? "royal" : "", /neon|fire|نيون|نار|glitch|pulse/.test(s) ? "animated" : "", /glass|clear|minimal|شفاف|زجاج/.test(s) ? "clear" : ""].filter(Boolean); };
export const UDR_SRC = { st: "مؤقتات السابثون", du: "مدة البث", clock: "المؤقتات الكلاسيكية" };
export const UDR_TYPE_AR = { subathon: "السابثون", timer: "مؤقت", duration: "مدة البث" };
/** السجل: يُبنى من المصادر الأصلية مباشرة (لا نسخ) */
export function udrTimers() {
  const st = ST_DESIGNS.map((d) => { const fill = UDR_FILL.has(d.id); return { uid: "st:" + d.id, id: d.id, src: "st", n: d.n, name: d.name, desc: d.desc || "", grp: d.grp, fill, types: fill ? ["subathon", "timer"] : ["subathon", "timer", "duration"], cats: ["subathon", ...(fill ? [] : ["duration", "days"]), ...(ST_CAT[d.grp] || []), ...(d.lay === "hourglass" ? ["hourglass"] : []), ...(fill && d.grp !== "g4" ? ["interactive"] : [])] }; });
  const du = DU_DESIGNS.map((d) => ({ uid: "du:" + d.id, id: d.id, src: "du", n: d.n, name: d.name, desc: d.desc || "", grp: d.cat, fill: false, types: ["duration"], cats: ["duration", "days", ...(DU_CAT[d.cat] || [])] }));
  const cl = CLOCK_DESIGNS.map((d, i) => ({ uid: "clock:" + d.id, id: d.id, src: "clock", n: i + 1, name: d.name, desc: d.desc || "", grp: d.shape || "", fill: false, types: ["subathon", "timer"], cats: ["subathon", ...CLOCK_CAT(d)] }));
  return [...st, ...du, ...cl];
}
export const udrByUid = (uid) => udrTimers().find((d) => d.uid === uid) || null;
export const udrFits = (d, type) => !!d && d.types.includes(type);
export function udrFilter(list, cat, q, favs, mine) { q = String(q || "").trim().toLowerCase(); const F = new Set(favs || []), M = new Set(mine || []);
  return list.filter((d) => (cat === "all" || !cat ? true : cat === "favs" ? F.has(d.uid) || F.has(d.id) : cat === "mine" ? M.has(d.uid) : d.cats.includes(cat)) && (!q || (d.n + " " + d.name + " " + d.desc).toLowerCase().includes(q))); }
/** فحص آلي: تصاميم الأقسام غير الموجودة في السجل، المكررة، بلا اسم، أو لا يصل لها أي تصنيف */
export function udrAudit(extra) { const L = udrTimers(), seen = new Map(), dup = [], noName = [], orphan = [];
  for (const d of L) { if (seen.has(d.uid)) dup.push(d.uid); seen.set(d.uid, d); if (!String(d.name || "").trim()) noName.push(d.uid); if (!d.cats.some((c) => c !== "favs" && c !== "mine")) orphan.push(d.uid); }
  const missing = [...ST_DESIGNS.map((d) => "st:" + d.id), ...DU_DESIGNS.map((d) => "du:" + d.id), ...CLOCK_DESIGNS.map((d) => "clock:" + d.id)].filter((u) => !seen.has(u));
  const crossIds = (() => { const c = {}; for (const d of L) c[d.id] = (c[d.id] || 0) + 1; return Object.keys(c).filter((k) => c[k] > 1); })();
  const r = { total: L.length, bySrc: { st: ST_DESIGNS.length, du: DU_DESIGNS.length, clock: CLOCK_DESIGNS.length }, missing, dup, noName, orphan, crossIds, ...(extra || {}) };
  r.ok = !missing.length && !dup.length && !noName.length && !orphan.length && !(r.noPreview || []).length && !(r.broken || []).length; return r; }
