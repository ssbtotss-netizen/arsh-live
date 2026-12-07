// تنظيف التصاميم (V29.1): أسماء مكررة لتصاميم مختلفة فعلياً ← اسم مميّز لكل نسخة.
// لا حذف ولا تغيير معرّفات — إعدادات المستخدمين وروابطهم كما هي. التصميم الأقدم يحتفظ باسمه.
import { LB_DESIGNS } from "./lb.js";
import { ST_DESIGNS } from "./subtimer.js";
import { FC_DESIGNS } from "./fcview.js";
import { DU_DESIGNS } from "./durview.js";
import { LE_DESIGNS } from "./leview.js";
import "./le_x.js";
function dcSuffix(d) { const id = String(d.id || "");
  if (d.layout === "bars" || /Bar$/.test(id)) return "Bar"; if (d.layout === "art" || /Art$/.test(id)) return "Art";
  if (d.cat === "premium" || /^pm/.test(id)) return "Premium"; if (d.cat === "excl" || /^x[A-Z]/.test(id)) return "Exclusive";
  if (d.v11 || /^dv_/.test(id)) return "Frame"; if (d.tt || /^tt_/.test(id)) return "Type"; if (d.cat === "ptrans") return "Clear"; return "II"; }
export function dcUniqueNames(list, arKey) { const seen = new Map(), changed = [];
  for (const d of [...list].sort((a, b) => (+a.n || 0) - (+b.n || 0))) { const k = String(d.name || "").trim().toLowerCase(); if (!k) continue;
    if (!seen.has(k)) { seen.set(k, 1); continue; } const old = d.name; let nm = `${old} ${dcSuffix(d)}`, i = 2; while (seen.has(nm.toLowerCase())) nm = `${old} ${dcSuffix(d)} ${i++}`;
    d.name = nm; seen.set(nm.toLowerCase(), 1); if (arKey && d[arKey]) d[arKey] = `${d[arKey]} — ${dcSuffix(d) === "Exclusive" ? "حصري" : "نسخة 2"}`; changed.push([d.id, old, nm]); }
  return changed; }
export const DC_REPORT = { lb: dcUniqueNames(LB_DESIGNS), st: dcUniqueNames(ST_DESIGNS), fc: dcUniqueNames(FC_DESIGNS), du: dcUniqueNames(DU_DESIGNS), le: dcUniqueNames(LE_DESIGNS, "ar") };
