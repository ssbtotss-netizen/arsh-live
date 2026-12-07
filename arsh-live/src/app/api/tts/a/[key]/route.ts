// V28.1 — مقطع صوت مولّد (رابط غير قابل للتخمين، مخزّن مؤقتاً على الخادم) — يشغّله رابط البث
import { ttsClip, ttsMime } from "@/server/tts";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: any) {
  const p = await params; const k = String(p?.key || ""); if (!/^[a-f0-9]{32}$/.test(k)) return new Response("not found", { status: 404 });
  const c = ttsClip(k); if (!c) return new Response("expired", { status: 404 });
  return new Response(new Uint8Array(c.buf), { headers: { "content-type": ttsMime(), "cache-control": "private, max-age=3600", "access-control-allow-origin": "*" } });
}
