// V28.1 — مراقبة استهلاك صوت بطوط وتكلفته (للمالك فقط)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, isAdmin } from "@/lib/auth";
import { ttsUsage, availableVoices } from "@/server/tts";
export const dynamic = "force-dynamic";
async function guard() { const u = await currentUser(); if (!u || !isAdmin(u)) return NextResponse.json({ error: "forbidden" }, { status: u ? 403 : 401 }); return null; }
export async function GET() { const e = await guard(); if (e) return e; const [u, v] = await Promise.all([ttsUsage(), availableVoices()]); return NextResponse.json({ usage: u, voices: v.voices.length, voiceError: v.error }); }
export async function PATCH(req: Request) { const e = await guard(); if (e) return e; const b = await req.json().catch(() => ({})); const p = +b.perMillion; if (!(p >= 0 && p < 1000)) return NextResponse.json({ error: "سعر غير صالح" }, { status: 400 });
  await prisma.appConfig.upsert({ where: { key: "tts.price" }, update: { value: { perMillion: p } }, create: { key: "tts.price", value: { perMillion: p } } }); return NextResponse.json({ ok: true }); }
