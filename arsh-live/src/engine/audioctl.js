// AUDIO CONTROL (V29.2): مفتاح رئيسي لكل نوع صوت — يتحكم بكل مصادره في الخادم والمشغلات.
// إظهار الأليرت / الصوت / القراءة الصوتية / مستوى الصوت مستقلة لكل حدث. مفتاح حدث لا يؤثر على غيره.
// يُحفظ داخل إعدادات مكتبة الأصوات (bots.sounds.ctl) فيصل لكل روابط البث مع التخطيط وعند فتح الرابط.
export const AUD_KEYS = [
  ["follow", "الفولو", { show: 1, tts: 1 }], ["like", "التكبيس", { show: 1, tts: 1 }], ["donation", "الدونيشن", { show: 1, tts: 1 }],
  ["gift", "الهدايا", { show: 1, tts: 1 }], ["love", "أحبني", { show: 1 }], ["join", "دخول البث", {}],
  ["subathon", "السابثون", { tts: 1 }], ["goal", "تحقيق الأهداف", { tts: 1 }], ["assistant", "المساعد الصوتي والقراءة", {}],
];
const AUD_SET = new Set(AUD_KEYS.map(k => k[0]));
/** الإعدادات بعد التنظيف — كل شيء مفعّل افتراضياً (لا يتغير سلوك أحد لم يلمسها) */
export function audCtl(c) { c = c && typeof c === "object" ? c : {}; const o = {};
  for (const [k] of AUD_KEYS) { const e = c[k] && typeof c[k] === "object" ? c[k] : {}; const v = Math.round(+e.vol);
    o[k] = { show: e.show !== false, sound: e.sound !== false, tts: e.tts !== false, vol: Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 100 }; }
  return o; }
export const audSndKind = ev => { ev = String(ev || ""); if (ev === "taps") return "like"; if (ev === "shield" || ev === "subathon" || ev.startsWith("sa_")) return "subathon";
  return ["follow", "donation", "gift", "love", "join", "goal"].includes(ev) ? ev : ""; };
export const audAlertKind = e => ({ follow: "follow", donation: "donation", gift: "gift", gift_value: "gift", first_gift: "gift", love: "love", like_user: "like", like_total: "like" })[e] || "";
export const audTtsKind = k => ({ follow: "follow", donation: "donation", gift: "gift", likegoal: "like", salast: "subathon", saadd: "subathon", sasub: "subathon", dongoal: "goal" })[k] || "";
export const audEvKind = t => ({ follow: "follow", donation: "donation", superchat: "donation", gift: "gift", like: "like", join: "join" })[t] || "";
export function audOn(ctl, k, what) { if (!k || !AUD_SET.has(k) || !ctl) return true; const e = ctl[k]; return !e || e[what] !== false; }
export function audVol(ctl, k) { return k && ctl && ctl[k] ? ctl[k].vol / 100 : 1; }
/** هل يُسمح بالقراءة الصوتية لهذا النوع؟ (المساعد كله + قراءة الحدث) */
export function audTtsOk(ctl, kind) { return audOn(ctl, "assistant", "sound") && audOn(ctl, audTtsKind(kind), "tts"); }
/** الخادم: تصفية كل مخرجات الغرفة قبل إرسالها — يحمي حتى المشغلات القديمة المخزنة في OBS */
export function audGateOut(ctl, out, ev) {
  if (!ctl || !Array.isArray(out)) return out; const evk = ev ? audEvKind(ev.type) : "";
  for (let i = out.length - 1; i >= 0; i--) { const m = out[i]; if (!m || typeof m !== "object") continue;
    if (m.t === "snd" && Array.isArray(m.items)) { m.items = m.items.filter(it => it.manual || audOn(ctl, audSndKind(it.ev), "sound")).map(it => { const v = audVol(ctl, audSndKind(it.ev)); return v === 1 || !it.s || it.aud ? it : { ...it, aud: 1, s: { ...it.s, vol: Math.round((+it.s.vol || 0) * v) } }; }); if (!m.items.length && !m.stop) out.splice(i, 1); }
    else if (m.t === "alert" && Array.isArray(m.items)) { m.items = m.items.filter(it => audOn(ctl, audAlertKind(it.event), "show")).map(it => { const k = audAlertKind(it.event); if (!k) return it; const o = { ...(it.over || {}) };
        if (!audOn(ctl, k, "sound")) { o.mute = 1; o.volume = 0; o.sound = ""; o.cfg = { ...(o.cfg || {}), videoSound: false, volume: 0 }; } else if (audVol(ctl, k) !== 1) o.volMul = audVol(ctl, k); return { ...it, over: o }; });
      if (!m.items.length) out.splice(i, 1); }
    else if (m.t === "bot" && Array.isArray(m.items)) { for (const it of m.items) if (it.say) { const k = it.bot === "falert" ? "follow" : it.srcId && ev && it.srcId === ev.id ? evk : "";
        if (!audOn(ctl, "assistant", "sound") || !audOn(ctl, k, "tts") || (it.bot === "alerts" && !audOn(ctl, evk, "sound"))) it.say = false; } }
    else if (m.t === "ttsreq" && m.it && !audTtsOk(ctl, m.it.kind)) out.splice(i, 1);
  }
  return out; }
/** المشغلات: الإعدادات الحالية من رابط البث (تصل مع التخطيط) */
export function audCur() { try { const c = typeof window !== "undefined" && window.__arshSnd; return audCtl(c && c.ctl); } catch (e) { return audCtl(null); } }
/** المشغلات: إشعار فوري عند تغيّر الإعدادات (إيقاف الجاري وتنظيف الطابور) */
export function audNotify() { try { if (typeof window !== "undefined") window.dispatchEvent(new Event("b6o6-aud")); } catch (e) {} }
