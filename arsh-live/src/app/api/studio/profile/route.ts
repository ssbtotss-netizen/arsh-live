import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { studioGet, studioPut } from "@/server/studio";

export async function GET() {
  const u = await currentUser(); if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await studioGet(u.id), { headers: { "cache-control": "no-store" } });
}
export async function PUT(req: Request) {
  const u = await currentUser(); if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => null); if (!b || typeof b !== "object" || typeof b.data !== "object") return NextResponse.json({ error: "bad" }, { status: 400 });
  const r = await studioPut(u.id, b.data, Math.max(0, Math.round(+b.rev || 0)));
  if (!r.ok) return NextResponse.json(r, { status: r.status });
  return NextResponse.json(r);
}
