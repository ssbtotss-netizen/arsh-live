// V28 — معلومات الإصدار العامة: إصدار المنصة الحالي (لكشف النسخ القديمة المفتوحة) + آخر إصدار حقيقي لتطبيق ويندوز + إعلان التحديث
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { PLATFORM_VERSION, PLATFORM_NAME, BUILD_ID, desktopRelease, getAnnouncement, desktopPing } from "@/server/release";
export const dynamic = "force-dynamic";
export async function GET() {
  const [desktop, ann] = await Promise.all([desktopRelease(), getAnnouncement()]);
  return NextResponse.json({ platform: { version: PLATFORM_VERSION, name: PLATFORM_NAME, build: BUILD_ID }, desktop, ann: ann.active ? ann : { ...ann, active: false } }, { headers: { "cache-control": "no-store" } });
}
/** تطبيق ويندوز يبلغ عن رقم إصداره (لإحصائية «إصدارات البرامج المتصلة» عند المالك) */
export async function POST(req: Request) {
  const u = await currentUser(); if (!u) return NextResponse.json({ ok: false }, { status: 401 });
  const b = await req.json().catch(() => ({})); if (typeof b.desktop === "string") desktopPing(u.id, b.desktop.slice(0, 20));
  return NextResponse.json({ ok: true });
}
