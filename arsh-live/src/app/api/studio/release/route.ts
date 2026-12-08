import { NextResponse } from "next/server";
import { currentUser, isAdmin } from "@/lib/auth";
import { studioRelease, setStudioPublic } from "@/server/release";
export const dynamic = "force-dynamic";
/** نسخة بطوط ستوديو: رابط التحميل يظهر للجميع فقط بعد ما يتيحه المالك (بعد تجربة النسخة على جهاز حقيقي) — المالك يشوفه دائماً */
export async function GET() {
  const u: any = await currentUser(); const r: any = await studioRelease(); const admin = !!u && isAdmin(u);
  const show = r.ok && (r.public || admin);
  return NextResponse.json({ ok: r.ok, available: show, public: r.public, admin, version: show ? r.version : "", size: show ? r.size : 0, date: show ? r.date : null, url: show ? r.url : "", downloads: admin ? r.downloads : undefined }, { headers: { "cache-control": "no-store" } });
}
export async function POST(req: Request) {
  const u: any = await currentUser(); if (!u || !isAdmin(u)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = await req.json().catch(() => ({})); await setStudioPublic(!!b.public); return NextResponse.json({ ok: true, public: !!b.public });
}
