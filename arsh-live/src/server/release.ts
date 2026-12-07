// V28 — إدارة الإصدارات: بيانات حقيقية فقط
// • إصدار المنصة = رقم الإصدار + معرّف البناء (commit من Render) — يتغير مع كل نشر
// • تطبيق ويندوز = آخر GitHub Release فعلي (الحجم والتاريخ وعدد التحميلات من GitHub نفسه)
// • حالة النشر = GitHub Deployments التي يكتبها Render (لا نعرض نجاحاً إذا فشل البناء أو النشر)
// • إعلان التحديث = AppConfig("release") يعدّله المالك من لوحة الإدارة
import { prisma } from "@/lib/db";

export const PLATFORM_VERSION = "29.0.0";
export const PLATFORM_NAME = "B6O6 STREAMING V29 — THE NEW ERA";
export const BUILD_ID = (process.env.RENDER_GIT_COMMIT || process.env.NEXT_PUBLIC_BUILD_ID || "").slice(0, 12) || "dev";
const REPO = "ssbtotss-netizen/arsh-live";
const GH = "https://api.github.com/repos/" + REPO;

/** إعلان الإصدار الافتراضي — لا يذكر إلا ميزات منشورة فعلاً */
export const RELEASE_DEFAULT = {
  id: "29",
  title: "بطوط ستريم بحلتها الجديدة!",
  text: "يا عسل، ضبطنا لك المنصة من جديد! 💙\nرتبنا لك كل شيء، وطورنا التصاميم، وأضفنا مميزات جديدة تخلي بثك أسهل وأفخم من قبل.\nالحين كل أدوات بثك بمكان واحد، استمتع بالتحديث الجديد وخل بثك أسطوري!",
  // ميزات منشورة ومختبرة فقط (القراءة الصوتية تُضاف تلقائياً عند تفعيل خدمة الصوت على الخادم)
  notes: [
    "ترتيب جديد للقائمة والصفحة الرئيسية مع الأيام المتبقية لاشتراكك",
    "الأليرتات: مكتبة المقاطع الحقيقية، التفعيل السريع بعد ربط Streamlabs، ومحرر كتابة الدونيشن",
    "تحكم كامل بعناصر التصميم: إخفاء وتلوين وتحريك كل جزء في المؤقتات والقوائم",
    "حماية الدقائق الأخيرة للسابثون مع شارة داخل البث",
    "اختصارات الكيبورد للسابثون والأليرتات والطبقات والأغاني",
    "برنامج بطوط ستريم لويندوز: اختصارات أثناء اللعب، الشات العائم، وتحديث تلقائي",
    "مساعد بطوط يوجّهك للصفحة الصحيحة ويفحص إعداداتك",
  ],
  updateMsg: "يا عسل، نزل تحديث جديد لبطوط ستريم! حدث البرنامج واستمتع بالمميزات الجديدة 💙",
  active: true,
};
export async function getAnnouncement() {
  const row = await prisma.appConfig.findUnique({ where: { key: "release" } }).catch(() => null);
  let v: any = row?.value || {};
  if (v.base !== RELEASE_DEFAULT.id) v = {}; // إعلان إصدار سابق محفوظ لا يغطي على إعلان الإصدار الجديد
  const notes = [...RELEASE_DEFAULT.notes]; try { const { ttsConfigured } = await import("./tts"); if (ttsConfigured()) notes.splice(4, 0, "القراءة الصوتية لرسائل الدعم بأصوات رجالية ونسائية ولهجات مختلفة"); } catch {}
  return { ...RELEASE_DEFAULT, notes, ...v, notes: Array.isArray(v.notes) && v.notes.length ? v.notes.map(String).slice(0, 12) : notes, updatedAt: row?.updatedAt || null };
}
export async function setAnnouncement(p: any) {
  const cur = await prisma.appConfig.findUnique({ where: { key: "release" } }).catch(() => null);
  const v: any = (cur?.value as any)?.base === RELEASE_DEFAULT.id ? { ...((cur?.value as any) || {}) } : {}; v.base = RELEASE_DEFAULT.id;
  if (typeof p.title === "string") v.title = p.title.slice(0, 80);
  if (typeof p.text === "string") v.text = p.text.slice(0, 600);
  if (typeof p.updateMsg === "string") v.updateMsg = p.updateMsg.slice(0, 200);
  if (Array.isArray(p.notes)) v.notes = p.notes.map((x: any) => String(x).slice(0, 160)).filter(Boolean).slice(0, 12);
  if (typeof p.active === "boolean") v.active = p.active;
  if (p.republish) v.id = RELEASE_DEFAULT.id + "." + Date.now().toString(36); // نشر إعلان جديد: يظهر مرة واحدة لكل صانع محتوى من جديد
  await prisma.appConfig.upsert({ where: { key: "release" }, update: { value: v }, create: { key: "release", value: v } });
  return getAnnouncement();
}

/* ---------- GitHub (مع ذاكرة مؤقتة: حد GitHub 60 طلب/ساعة بدون مفتاح) ---------- */
const cache: Record<string, { at: number; v: any }> = {};
async function gh(path: string, ttl = 600_000) {
  const c = cache[path]; if (c && Date.now() - c.at < ttl) return c.v;
  try {
    const h: any = { accept: "application/vnd.github+json", "user-agent": "b6o6-streaming" }; if (process.env.GITHUB_TOKEN) h.authorization = "Bearer " + process.env.GITHUB_TOKEN;
    const r = await fetch(GH + path, { headers: h, cache: "no-store" as any }); if (!r.ok) throw new Error("GitHub " + r.status);
    const v = await r.json(); cache[path] = { at: Date.now(), v }; return v;
  } catch (e: any) { if (c) return c.v; return { __error: String(e?.message || e) }; }
}
/** آخر إصدار فعلي لتطبيق ويندوز */
export async function desktopRelease() {
  const rel = await gh("/releases/latest");
  if (!rel || rel.__error || !Array.isArray(rel.assets)) return { ok: false, error: rel?.__error || "لا يوجد إصدار منشور" };
  const exe = rel.assets.find((a: any) => a.name === "B6O6-Streaming-Setup.exe");
  if (!exe) return { ok: false, error: "ملف التثبيت غير موجود في آخر إصدار" };
  const yml = rel.assets.find((a: any) => a.name === "latest.yml");
  const all = await gh("/releases?per_page=100", 1_800_000);
  const downloads = Array.isArray(all) ? all.reduce((s: number, r: any) => s + ((r.assets || []).find((a: any) => a.name === "B6O6-Streaming-Setup.exe")?.download_count || 0), 0) : exe.download_count || 0;
  let version = "";
  if (yml) { const t = await fetch(yml.browser_download_url, { redirect: "follow" }).then(r => r.ok ? r.text() : "").catch(() => ""); version = (/^version:\s*([\d.]+)/m.exec(t) || [])[1] || ""; }
  return { ok: true, version: version || rel.tag_name, tag: rel.tag_name, name: rel.name, size: exe.size, date: rel.published_at, url: exe.browser_download_url, page: rel.html_url, downloads, releases: Array.isArray(all) ? all.length : null };
}
/** حالة آخر نشر للمنصة كما سجّلها Render في GitHub */
export async function deployStatus() {
  const ds = await gh("/deployments?per_page=6", 60_000);
  if (!Array.isArray(ds)) return { ok: false, error: ds?.__error || "غير متاح" };
  const out: any[] = [];
  for (const d of ds.slice(0, 6)) { const st = await gh(`/deployments/${d.id}/statuses?per_page=1`, 60_000); const s = Array.isArray(st) && st[0]; out.push({ sha: String(d.sha).slice(0, 7), env: d.environment, at: (s && s.created_at) || d.created_at, state: s ? s.state : "pending", desc: d.description || "" }); }
  const lastOk = out.find(x => x.state === "success");
  return { ok: true, list: out, lastSuccess: lastOk || null, latest: out[0] || null, running: BUILD_ID };
}
/** آخر التعديلات المنشورة (سجل التحديثات) */
export async function changelog() {
  const cs = await gh("/commits?per_page=15", 600_000);
  if (!Array.isArray(cs)) return [];
  return cs.map((c: any) => ({ sha: c.sha.slice(0, 7), at: c.commit?.author?.date, msg: String(c.commit?.message || "").split("\n")[0].slice(0, 160) }));
}

/* ---------- إصدارات البرامج المتصلة (منذ آخر تشغيل للخادم — بيانات حقيقية من البرامج نفسها) ---------- */
const desk = new Map<string, { v: string; at: number }>();
export function desktopPing(userId: string, v: string) { if (/^\d+\.\d+\.\d+$/.test(v)) desk.set(userId, { v, at: Date.now() }); }
export function desktopVersions() { const cut = Date.now() - 7 * 864e5, by: Record<string, number> = {}; let n = 0; for (const x of desk.values()) if (x.at > cut) { by[x.v] = (by[x.v] || 0) + 1; n++; } return { users: n, by, since: SERVER_START }; }
const SERVER_START = Date.now();
