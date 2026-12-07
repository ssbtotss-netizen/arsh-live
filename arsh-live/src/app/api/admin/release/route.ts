// V28 — «إدارة التحديثات» للمالك فقط: بيانات النشر الحقيقية من GitHub/Render + تعديل إعلان التحديث ونشره
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, isAdmin } from "@/lib/auth";
import { PLATFORM_VERSION, PLATFORM_NAME, BUILD_ID, desktopRelease, deployStatus, changelog, desktopVersions, getAnnouncement, setAnnouncement } from "@/server/release";
export const dynamic = "force-dynamic";
async function guard() { const u = await currentUser(); if (!u) return [null, NextResponse.json({ error: "unauthorized" }, { status: 401 })] as const; if (!isAdmin(u)) return [null, NextResponse.json({ error: "forbidden" }, { status: 403 })] as const; return [u, null] as const; }
export async function GET() {
  const [, err] = await guard(); if (err) return err;
  const [desktop, deploy, log, ann] = await Promise.all([desktopRelease(), deployStatus(), changelog(), getAnnouncement()]);
  return NextResponse.json({ platform: { version: PLATFORM_VERSION, name: PLATFORM_NAME, build: BUILD_ID }, desktop, deploy, log, ann, clients: desktopVersions() }, { headers: { "cache-control": "no-store" } });
}
export async function PATCH(req: Request) {
  const [a, err] = await guard(); if (err) return err;
  const b = await req.json().catch(() => ({}));
  const ann = await setAnnouncement(b);
  await prisma.auditLog.create({ data: { userId: a!.id, kind: "admin.release", detail: { by: a!.email, republish: !!b.republish, active: b.active ?? null } } }).catch(() => {});
  return NextResponse.json({ ok: true, ann });
}
