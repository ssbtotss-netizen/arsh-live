import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getBilling } from "@/server/appconfig";
import { subStatus } from "@/engine/plans.js";
import { PLATFORM_VERSION } from "@/server/release";

/** جلسة بطوط ستوديو: الحساب + حالة الاشتراك (من الخادم) + بيانات الاتصال بالغرفة ورابط البث */
export async function GET(req: Request) {
  const u: any = await currentUser();
  if (!u) return NextResponse.json({ ok: false, login: true }, { status: 401, headers: { "cache-control": "no-store" } });
  const st: any = subStatus(u, await getBilling());
  const h = new URL(req.url);
  return NextResponse.json({
    ok: true, platform: PLATFORM_VERSION,
    user: { id: u.id, name: u.name || "", email: u.email || "" },
    sub: { state: st.state, label: st.label, full: !!st.full, until: st.until || null, daysLeft: st.until ? Math.max(0, Math.ceil((+new Date(st.until) - Date.now()) / 864e5)) : null },
    room: u.overlayToken, key: u.editKey, overlayToken: u.overlayToken,
  }, { headers: { "cache-control": "no-store" } });
}
