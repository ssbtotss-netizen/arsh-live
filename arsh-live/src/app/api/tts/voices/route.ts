// V28.1 — الأصوات المتاحة فعلاً في خدمة الصوت (بدون أي مفاتيح)
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { availableVoices } from "@/server/tts";
export const dynamic = "force-dynamic";
export async function GET() { const u = await currentUser(); if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 }); return NextResponse.json(await availableVoices()); }
