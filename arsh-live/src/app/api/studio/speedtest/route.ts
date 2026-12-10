import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";

/** V32 ضبط الجودة الذكي: قياس تقريبي لسرعة الرفع — يستقبل حتى 4MB ويرميها (ما يُحفظ شي). مسجّل دخول فقط، وحد زمني بسيط لكل حساب. */
const LAST = new Map<string, number>();
export async function POST(req: Request) {
  const u: any = await currentUser();
  if (!u) return NextResponse.json({ ok: false }, { status: 401 });
  const now = Date.now(), k = String(u.id);
  if (now - (LAST.get(k) || 0) < 10_000) return NextResponse.json({ ok: false, wait: true }, { status: 429 });
  LAST.set(k, now); if (LAST.size > 5000) LAST.clear();
  const t0 = Date.now(); let n = 0; const r = req.body?.getReader();
  if (r) for (;;) { const { done, value } = await r.read(); if (done) break; n += value.byteLength; if (n > 4 * 1048576) { try { await r.cancel(); } catch {} break; } }
  return NextResponse.json({ ok: true, bytes: n, serverMs: Date.now() - t0 }, { headers: { "cache-control": "no-store" } });
}
