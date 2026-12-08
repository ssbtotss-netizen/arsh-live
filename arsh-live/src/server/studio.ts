import { prisma } from "@/lib/db";

/** B6O6 STUDIO: ملف إعدادات البرنامج على الخادم (مزامنة بين الأجهزة + إضافات البث كتخطيط خاص "studio") */
export const STUDIO_LAYOUT_ID = "studio";
export const STUDIO_MAX_BYTES = 2_000_000;
/** أي مفتاح بث يصل للخادم بالخطأ يُحذف — مفاتيح البث تبقى في البرنامج على جهاز المستخدم فقط */
export function studioStrip(d: any): any {
  if (!d || typeof d !== "object") return {};
  const c = JSON.parse(JSON.stringify(d));
  for (const o of Array.isArray(c.outputs) ? c.outputs : []) { if (o && typeof o === "object") { delete o.key; delete o.streamKey; } }
  return c;
}
export async function studioGet(userId: string) {
  const p = await (prisma as any).studioProfile.findUnique({ where: { userId } });
  return p ? { data: p.data || {}, rev: p.rev, updatedAt: p.updatedAt } : { data: {}, rev: 0, updatedAt: null };
}
/** حفظ بمراجعة: إذا تغيّر الملف من جهاز آخر (rev مختلف) يُرجع النسخة الحالية للدمج بدل الكتابة فوقها */
export async function studioPut(userId: string, data: any, baseRev: number) {
  const clean = studioStrip(data); const size = JSON.stringify(clean).length;
  if (size > STUDIO_MAX_BYTES) return { ok: false as const, status: 413, error: "too large" };
  const cur = await (prisma as any).studioProfile.findUnique({ where: { userId } });
  if (cur && cur.rev !== baseRev) return { ok: false as const, status: 409, error: "conflict", current: { data: cur.data, rev: cur.rev } };
  if (!cur) { const p = await (prisma as any).studioProfile.create({ data: { userId, data: clean, rev: 1 } }); return { ok: true as const, rev: p.rev }; }
  const r = await (prisma as any).studioProfile.updateMany({ where: { userId, rev: baseRev }, data: { data: clean, rev: baseRev + 1 } });
  if (!r.count) { const now = await (prisma as any).studioProfile.findUnique({ where: { userId } }); return { ok: false as const, status: 409, error: "conflict", current: { data: now.data, rev: now.rev } }; }
  return { ok: true as const, rev: baseRev + 1 };
}
/** تخطيط إضافات البث للبرنامج — يقرأه رابط البث مثل أي تخطيط */
export async function studioLayout(userId: string) {
  const p = await (prisma as any).studioProfile.findUnique({ where: { userId } });
  const pl = (p?.data as any)?.plugins; const widgets = Array.isArray(pl?.widgets) ? pl.widgets.slice(0, 120) : [];
  return { id: STUDIO_LAYOUT_ID, name: "B6O6 Studio", canvas: pl?.canvas === "vertical" ? "vertical" : "horizontal", widgets };
}
