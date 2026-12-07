// V28.1 — B6O6 Smart Voice: مزوّد تحويل النص لصوت على الخادم فقط (Microsoft Azure Speech — أصوات عصبية مرخصة للاستخدام التجاري)
// • المفتاح من متغيرات الخادم AZURE_SPEECH_KEY / AZURE_SPEECH_REGION ولا يصل للمتصفح أبداً
// • الأصوات المعروضة = تقاطع قائمتنا مع قائمة الخدمة الفعلية (لا أصوات غير متاحة)
// • تخزين مؤقت للعبارات المتكررة، حد للطلبات المتزامنة، صوت بديل عند الفشل، ومراقبة الاستهلاك للمالك
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { TTS_VOICES, TTS_VOICE } from "../engine/tts.js";

const KEY = () => process.env.AZURE_SPEECH_KEY || "";
const REGION = () => (process.env.AZURE_SPEECH_REGION || "").replace(/[^a-z0-9]/gi, "");
const MOCK = () => process.env.TTS_MOCK === "1" && process.env.NODE_ENV !== "production"; // للاختبار المحلي فقط
export function ttsConfigured() { return MOCK() || !!(KEY() && REGION()); }

/* ---------- الأصوات المتاحة فعلاً ---------- */

export async function availableVoices() {
  let voicesCache = G.voices;
  if (!ttsConfigured()) return { configured: false, voices: [], error: "خدمة الصوت غير مفعّلة على الخادم بعد" };
  if (MOCK()) return { configured: true, voices: TTS_VOICES, error: "" };
  if (!voicesCache.set || Date.now() - voicesCache.at > 12 * 3600e3) {
    try {
      const r = await fetch(`https://${REGION()}.tts.speech.microsoft.com/cognitiveservices/voices/list`, { headers: { "Ocp-Apim-Subscription-Key": KEY() } });
      if (!r.ok) throw new Error("خدمة الصوت ردّت " + r.status);
      const list: any[] = await r.json(); const set = new Set<string>();
      for (const v of list) { set.add(v.ShortName); for (const st of v.StyleList || []) set.add(v.ShortName + "|" + st); }
      voicesCache = G.voices = { at: Date.now(), set, error: "" };
    } catch (e: any) { voicesCache = G.voices = { at: Date.now() - 11.5 * 3600e3, set: voicesCache.set, error: String(e?.message || e).slice(0, 120) }; }
  }
  const S = voicesCache.set; if (!S) return { configured: true, voices: [], error: voicesCache.error || "تعذر جلب الأصوات" };
  return { configured: true, voices: TTS_VOICES.filter(v => S.has(v.voice) && (!v.style || S.has(v.voice + "|" + v.style))), error: voicesCache.error };
}

/* ---------- التوليد + التخزين المؤقت ---------- */
const SECRET = () => process.env.APP_SECRET || "b6o6";
type Clip = { buf: Buffer; at: number; ms: number };
// مشترك بين خادم البث (server.ts) ومسارات Next في نفس العملية
const G: any = ((globalThis as any).__b6o6tts ||= { cache: new Map<string, Clip>(), bytes: 0, U: { month: "", chars: 0, req: 0, hits: 0, err: 0, loaded: false, dirty: false }, voices: { at: 0, set: null, error: "" }, timer: null });
const cache: Map<string, Clip> = G.cache;
const MAX_BYTES = 40 * 1048576;
function put(k: string, c: Clip) { cache.set(k, c); G.bytes += c.buf.length; while (G.bytes > MAX_BYTES && cache.size) { const [k0, c0] = cache.entries().next().value as [string, Clip]; cache.delete(k0); G.bytes -= c0.buf.length; } }
export function ttsClip(k: string) { const c = cache.get(k); if (c) { cache.delete(k); cache.set(k, c); } return c || null; }
const xml = (s: string) => s.replace(/[<>&'"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" } as any)[c]);
function ssml(text: string, v: any, o: any) {
  const lang = v.voice.slice(0, 5), rate = (o.rate >= 0 ? "+" : "") + Math.round(o.rate || 0) + "%", pitch = (o.pitch >= 0 ? "+" : "") + Math.round(o.pitch || 0) + "%";
  const body = `<prosody rate="${rate}" pitch="${pitch}">${xml(text)}</prosody>`;
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${lang}"><voice name="${v.voice}">${v.style ? `<mstts:express-as style="${v.style}">${body}</mstts:express-as>` : body}</voice></speak>`;
}
/* حدود: 4 طلبات متزامنة على الخادم، والبقية تنتظر بالدور */
let active = 0; const waiting: (() => void)[] = [];
async function slot<T>(f: () => Promise<T>): Promise<T> { if (active >= 4) await new Promise<void>(ok => waiting.push(ok)); active++; try { return await f(); } finally { active--; waiting.shift()?.(); } }
/* استهلاك الشهر (يُحفظ دورياً في AppConfig) */
const U = G.U;
const monthKey = () => new Date().toISOString().slice(0, 7);
async function usageLoad() { if (U.loaded) return; U.loaded = true; const r = await prisma.appConfig.findUnique({ where: { key: "tts.usage" } }).catch(() => null); const v: any = r?.value || {}; if (v.month === monthKey()) Object.assign(U, { month: v.month, chars: +v.chars || 0, req: +v.req || 0, hits: +v.hits || 0, err: +v.err || 0 }); else U.month = monthKey(); }
function usageAdd(k: "chars" | "req" | "hits" | "err", n = 1) { if (U.month !== monthKey()) Object.assign(U, { month: monthKey(), chars: 0, req: 0, hits: 0, err: 0 }); U[k] += n; U.dirty = true; }
if (!G.timer) G.timer = setInterval(() => { if (!U.dirty) return; U.dirty = false; const v = { month: U.month, chars: U.chars, req: U.req, hits: U.hits, err: U.err }; prisma.appConfig.upsert({ where: { key: "tts.usage" }, update: { value: v }, create: { key: "tts.usage", value: v } }).catch(() => {}); }, 60_000).unref?.();
export async function ttsUsage() { await usageLoad(); const r = await prisma.appConfig.findUnique({ where: { key: "tts.price" } }).catch(() => null); const price = +((r?.value as any)?.perMillion ?? 16); return { ...U, loaded: undefined, dirty: undefined, price, cost: Math.round(U.chars / 1e6 * price * 100) / 100, configured: ttsConfigured(), region: REGION() || null, cached: cache.size, cacheMB: Math.round(G.bytes / 1048576 * 10) / 10 }; }

/** نغمة قصيرة صالحة (WAV) — لاختبار المسار محلياً فقط */
function mockWav(text: string) { const sr = 8000, n = Math.min(sr * 2, 400 + text.length * 60), b = Buffer.alloc(44 + n); b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write("data", 36); b.writeUInt32LE(n, 40); for (let i = 0; i < n; i++) b[44 + i] = 128 + Math.round(30 * Math.sin(i / 6)); return b; }

/** توليد صوت: يرجع رابط المقطع (مخزّن مؤقتاً) أو خطأ واضح. يجرب الصوت البديل عند الفشل. */
export async function ttsSynth(it: { text: string; voice: string; rate?: number; pitch?: number; fallback?: string }): Promise<{ ok: boolean; url?: string; ms?: number; error?: string; voice?: string }> {
  await usageLoad();
  if (!ttsConfigured()) return { ok: false, error: "خدمة الصوت غير مفعّلة على الخادم بعد" };
  const text = String(it.text || "").slice(0, 400).trim(); if (!text) return { ok: false, error: "نص فارغ" };
  const tries = [it.voice, it.fallback].filter((x, i, a) => x && TTS_VOICE[x] && a.indexOf(x) === i) as string[];
  let lastErr = "";
  for (const vid of tries) {
    const v = TTS_VOICE[vid], key = crypto.createHmac("sha256", SECRET()).update([v.voice, v.style, it.rate || 0, it.pitch || 0, text].join("|")).digest("hex").slice(0, 32);
    const hit = ttsClip(key); if (hit) { usageAdd("hits"); return { ok: true, url: `/api/tts/a/${key}`, ms: hit.ms, voice: vid }; }
    try {
      const buf = await slot(async () => {
        if (MOCK()) return mockWav(text);
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12_000);
        try {
          const r = await fetch(`https://${REGION()}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: "POST", signal: ctl.signal, headers: { "Ocp-Apim-Subscription-Key": KEY(), "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "b6o6-streaming" }, body: ssml(text, v, it) });
          if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? "مفتاح خدمة الصوت غير صالح" : r.status === 429 ? "تجاوزت حد خدمة الصوت مؤقتاً" : "خدمة الصوت ردّت " + r.status);
          return Buffer.from(await r.arrayBuffer());
        } finally { clearTimeout(to); }
      });
      usageAdd("req"); usageAdd("chars", text.length);
      const ms = MOCK() ? Math.round((buf.length - 44) / 8) : Math.round(buf.length * 8 / 48); // 48kbps
      put(key, { buf, at: Date.now(), ms }); return { ok: true, url: `/api/tts/a/${key}`, ms, voice: vid };
    } catch (e: any) { usageAdd("err"); lastErr = e?.name === "AbortError" ? "انتهت مهلة خدمة الصوت" : String(e?.message || e).slice(0, 120); }
  }
  return { ok: false, error: lastErr || "تعذر توليد الصوت" };
}
export const ttsMime = () => (MOCK() ? "audio/wav" : "audio/mpeg");
