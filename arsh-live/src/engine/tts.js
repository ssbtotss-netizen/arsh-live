/* V28.1 — B6O6 Smart Voice (صوت بطوط الذكي) — المنطق الخالص (الخادم + المتصفح)
   الإعدادات: bots.tts (بحساب صانع المحتوى، تصل للخادم مع التخطيط). القائمة الصوتية: R.C.tts (تُحفظ مع حالة الغرفة ⇒ لا تكرار بعد إعادة الاتصال أو التحديث).
   النص يُبنى ويُفحص على الخادم، ثم يُحوَّل لصوت بمفتاح خدمة لا يغادر الخادم، ويُشغَّل في رابط بث واحد فقط. */

/* الأصوات المعتمدة — تُعرض فقط إذا كانت موجودة فعلاً في حساب خدمة الصوت (تُطابق مع قائمة الخدمة على الخادم) */
export const TTS_VOICES = [
  // [المعرّف, الاسم, اللهجة, الجنس, النبرة, اسم صوت الخدمة, النمط]
  ["sa_f", "زارية", "سعودي", "f", "طبيعي", "ar-SA-ZariyahNeural", ""],
  ["sa_m", "حامد", "سعودي", "m", "طبيعي", "ar-SA-HamedNeural", ""],
  ["ae_f", "فاطمة", "إماراتي (خليجي)", "f", "طبيعي", "ar-AE-FatimaNeural", ""],
  ["ae_m", "حمدان", "إماراتي (خليجي)", "m", "طبيعي", "ar-AE-HamdanNeural", ""],
  ["kw_f", "نورة", "كويتي", "f", "طبيعي", "ar-KW-NouraNeural", ""],
  ["kw_m", "فهد", "كويتي", "m", "طبيعي", "ar-KW-FahedNeural", ""],
  ["qa_f", "أمل", "قطري", "f", "طبيعي", "ar-QA-AmalNeural", ""],
  ["qa_m", "معاذ", "قطري", "m", "طبيعي", "ar-QA-MoazNeural", ""],
  ["bh_f", "ليلى", "بحريني", "f", "طبيعي", "ar-BH-LailaNeural", ""],
  ["bh_m", "علي", "بحريني", "m", "طبيعي", "ar-BH-AliNeural", ""],
  ["om_f", "عائشة", "عماني", "f", "طبيعي", "ar-OM-AyshaNeural", ""],
  ["om_m", "عبدالله", "عماني", "m", "طبيعي", "ar-OM-AbdullahNeural", ""],
  ["lb_f", "ليلى", "لبناني", "f", "طبيعي", "ar-LB-LaylaNeural", ""],
  ["lb_m", "رامي", "لبناني", "m", "طبيعي", "ar-LB-RamiNeural", ""],
  ["eg_f", "سلمى", "مصري", "f", "طبيعي", "ar-EG-SalmaNeural", ""],
  ["eg_m", "شاكر", "مصري", "m", "طبيعي", "ar-EG-ShakirNeural", ""],
  ["jo_f", "سناء", "أردني", "f", "طبيعي", "ar-JO-SanaNeural", ""],
  ["jo_m", "تيم", "أردني", "m", "طبيعي", "ar-JO-TaimNeural", ""],
  ["en_jenny", "Jenny", "إنجليزي (أمريكي)", "f", "مساعد ودود", "en-US-JennyNeural", ""],
  ["en_jenny_x", "Jenny — حماسي", "إنجليزي (أمريكي)", "f", "حماسي", "en-US-JennyNeural", "excited"],
  ["en_guy", "Guy", "إنجليزي (أمريكي)", "m", "طبيعي", "en-US-GuyNeural", ""],
  ["en_guy_news", "Guy — مذيع", "إنجليزي (أمريكي)", "m", "مذيع رسمي", "en-US-GuyNeural", "newscast"],
  ["en_davis_calm", "Davis — هادئ", "إنجليزي (أمريكي)", "m", "هادئ", "en-US-DavisNeural", "whispering"],
  ["en_ryan", "Ryan", "إنجليزي (بريطاني)", "m", "سينمائي عميق", "en-GB-RyanNeural", ""],
  ["en_sonia", "Sonia", "إنجليزي (بريطاني)", "f", "طبيعي", "en-GB-SoniaNeural", ""],
].map(([id, name, dialect, g, tone, voice, style]) => ({ id, name, dialect, g, tone, voice, style }));
export const TTS_VOICE = Object.fromEntries(TTS_VOICES.map(v => [v.id, v]));

export const TTS_TPL = {
  formal: "وصل دعم بقيمة {amount} من {name}، ويقول {message}.",
  saudi: "يا سلام! {name} دعمك بـ{amount}، ويقول لك {message}.",
  hype: "يا عيال رحبوا بالأسطورة {name}، دعمنا بـ{amount}، ويقول {message}.",
  msg: "{message}",
};
export const TTS_TPL_EN = { formal: "{name} donated {amount} and says: {message}.", saudi: "Wow! {name} just donated {amount} and says: {message}.", hype: "Everyone welcome the legend {name}! {amount}, and they say: {message}." };
export const TTS_EVENTS = [
  ["gift", "دعم تيك توك بالكوينز والهدايا", "{name} أرسل {gift} ×{count}، شكراً يا عسل!"],
  ["follow", "المتابعين الجدد", "أهلاً {name}، شكراً على المتابعة!"],
  ["sub", "المشتركين", "{name} اشترك في القناة، شكراً!"],
  ["likegoal", "تحقيق أهداف التكبيس", "مبروك يا عسل، وصلنا إلى {value} تكبيسة!"],
  ["dongoal", "تحقيق أهداف الدعم", "مبروك! تحقق هدف {goal}."],
  ["saadd", "زيادة وقت السابثون", "الأسطورة {name} زاد السابثون {time}."],
  ["sasub", "إنقاص وقت السابثون", "{name} نقّص السابثون {time}."],
  ["salast", "آخر دقائق السابثون (الحماية)", "انتبهوا! السابثون في آخر {time}، الوقت محمي."],
  ["chat", "رسائل الشات المصرح بقراءتها (أمر !قول من المشرفين)", "{name} يقول: {message}"],
];
const TTS_CUR = { USD: ["دولار", "dollars"], SAR: ["ريال", "riyals"], EUR: ["يورو", "euros"], GBP: ["جنيه إسترليني", "pounds"], AED: ["درهم", "dirhams"], KWD: ["دينار كويتي", "Kuwaiti dinars"], QAR: ["ريال قطري", "riyals"], BHD: ["دينار بحريني", "dinars"], OMR: ["ريال عماني", "riyals"], EGP: ["جنيه مصري", "pounds"], JOD: ["دينار أردني", "dinars"], TRY: ["ليرة تركية", "lira"], CAD: ["دولار كندي", "dollars"], AUD: ["دولار أسترالي", "dollars"] };
const TS_ = (v, n) => String(v == null ? "" : v).slice(0, n);
const TN_ = (v, a, b, d) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : d };

export function ttsCfg(c) {
  c = c && typeof c === "object" ? c : {}; const R = c.read || {}, D = c.duck || {}, E = c.events || {};
  return {
    on: !!c.on, voice: TTS_VOICE[c.voice] ? c.voice : "sa_f", fallback: TTS_VOICE[c.fallback] ? c.fallback : "", vol: TN_(c.vol, 0, 1, .9), rate: TN_(c.rate, -50, 100, 0), pitch: TN_(c.pitch, -50, 50, 0),
    min: TN_(c.min, 0, 100000, 0), mode: ["auto", "approve", "trusted"].includes(c.mode) ? c.mode : "auto", trusted: (Array.isArray(c.trusted) ? c.trusted : []).map(x => TS_(x, 40).trim()).filter(Boolean).slice(0, 200),
    tpl: ["formal", "saudi", "hype", "msg", "custom"].includes(c.tpl) ? c.tpl : "saudi", custom: TS_(c.custom, 200),
    read: { name: R.name !== false, amount: R.amount !== false, msg: R.msg !== false, cur: R.cur !== false, thanks: !!R.thanks, thanksText: TS_(R.thanksText || "شكراً من القلب!", 80) },
    tiers: (Array.isArray(c.tiers) ? c.tiers : []).filter(t => t && TTS_VOICE[t.voice]).map(t => ({ min: TN_(t.min, 0, 100000, 0), voice: t.voice })).sort((a, b) => a.min - b.min).slice(0, 12), tierOn: !!c.tierOn,
    timing: ["after", "before", "during", "delay", "noalert"].includes(c.timing) ? c.timing : "after", delay: TN_(c.delay, 0, 60, 2),
    duck: { on: D.on !== false, pct: TN_(D.pct, 0, 95, 70) },
    blocked: (Array.isArray(c.blocked) ? c.blocked : String(c.blocked || "").split(/[,\n،]/)).map(x => TS_(x, 40).trim()).filter(Boolean).slice(0, 300),
    maxLen: TN_(c.maxLen, 20, 300, 180), prioBig: c.prioBig !== false, bigAt: TN_(c.bigAt, 1, 100000, 50),
    events: Object.fromEntries(TTS_EVENTS.map(([k, , def]) => { const e = E[k] || {}; return [k, { on: !!e.on, tpl: TS_(e.tpl || def, 200), min: TN_(e.min, 0, 1e9, 0) }] })),
  };
}
/** صوت الفئة المناسبة (الأعلى المطابق فقط — بدون تكرار) */
export function ttsVoiceFor(c, amountUsd) { let v = c.voice; if (c.tierOn) for (const t of c.tiers) if (amountUsd >= t.min) v = t.voice; return v }

/* ---------- الفحص قبل القراءة ---------- */
// قوائم أساسية (عربي + إنجليزي) — تُكمَّل بالكلمات المحظورة الخاصة بصانع المحتوى. الهدف: عدم قراءة المسيء، لا حذف الدعم.
const TTS_BAD = ["كلب", "حمار", "حقير", "وسخ", "زبالة", "تفو", "يلعن", "لعنة", "ملعون", "قحب", "شرموط", "منيوك", "نيك", "زب", "كس ", "طيز", "خول", "عرص", "منيك", "متناك", "لوطي", "شاذ", "عاهر", "داعر", "ديوث", "خنزير", "حيوان", "يا ابن", "يا بن", "ابن الكلب",
  "زنجي", "صرصور", "حثالة", "اقتلك", "بقتلك", "راح اقتل", "اذبحك", "بذبحك", "تفجير", "انتحر", "موت يا", 
  "fuck", "shit", "bitch", "cunt", "dick", "pussy", "whore", "slut", "nigg", "fag", "retard", "kys", "kill you", "rape", "porn", "sexy", "nude", "boobs"];
const TTS_NORM = s => String(s || "").toLowerCase().replace(/[أإآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[ً-ٟـ]/g, "").replace(/(.)\1{2,}/g, "$1$1");
export function ttsClean(t, maxLen) {
  let s = String(t || "");
  const links = /(https?:\/\/|www\.|\b[\w-]+\.(com|net|org|io|gg|me|ly|xyz|sa|ae|co|tv|link|app|site|store)\b)/i.test(s);
  s = s.replace(/https?:\/\/\S+|www\.\S+|\b[\w-]+\.(com|net|org|io|gg|me|ly|xyz|sa|ae|co|tv|link|app|site|store)\S*/gi, " ");
  s = s.replace(/[\p{Extended_Pictographic}‍️]/gu, " ").replace(/[#@*_~^`|<>{}\[\]\\=+$%]+/g, " ");
  s = s.replace(/(.)\1{2,}/g, "$1$1").replace(/([!?؟.،,])\1+/g, "$1").replace(/\s+/g, " ").trim();
  if (s.length > maxLen) s = s.slice(0, maxLen).replace(/\s+\S*$/, "") + "…";
  return { text: s, links };
}
/** فحص الرسالة: {ok, text, reason} — الحظر يمنع القراءة فقط */
export function ttsModerate(raw, c) {
  const { text, links } = ttsClean(raw, c.maxLen); const n = " " + TTS_NORM(text) + " ";
  if (/\b\d{9,}\b|\+?\d[\d\s-]{8,}\d|[\w.+-]+@[\w-]+\.\w+|\b\d{10}\b/.test(raw || "")) return { ok: false, text: "", reason: "معلومات شخصية (رقم أو بريد)" };
  const toks = n.trim().split(/[\s،,.!؟?:;"'()]+/).filter(Boolean);
  const hit = w => { const k = TTS_NORM(w).trim(); if (!k) return false; if (/\s/.test(k)) return n.includes(" " + k + " ") || n.includes(" " + k);
    return toks.some(t => t === k || t.replace(/^(وال|بال|فال|يا|ال|و|ف|ب|ل)/, "") === k || (k.length >= 4 && t.startsWith(k)) || (/^[a-z]+$/.test(k) && k.length >= 4 && t.includes(k))) };
  for (const w of TTS_BAD) if (hit(w)) return { ok: false, text: "", reason: "كلمات مسيئة" };
  for (const w of c.blocked) if (hit(w)) return { ok: false, text: "", reason: "كلمة محظورة من قائمتك" };
  return { ok: true, text, reason: links ? "حُذف رابط من الرسالة" : "" };
}
export function ttsSafeName(n) { const { text } = ttsClean(n, 40); const m = ttsModerate(text, { maxLen: 40, blocked: [] }); return m.ok && text ? text : "داعم" }
export function ttsAmount(amount, cur, voiceId) { const v = TTS_VOICE[voiceId], en = v && v.voice.startsWith("en-"), c = TTS_CUR[String(cur || "USD").toUpperCase()]; const a = Math.round((+amount || 0) * 100) / 100; return `${a} ${c ? (en ? c[1] : c[0]) : String(cur || "")}`.trim() }
/** نص الدونيشن حسب القالب والعناصر المختارة */
export function ttsDonText(c, d, voiceId) {
  const en = TTS_VOICE[voiceId] && TTS_VOICE[voiceId].voice.startsWith("en-");
  const m = c.read.msg ? ttsModerate(d.message, c) : { ok: true, text: "" };
  const name = c.read.name ? ttsSafeName(d.anonymous ? (en ? "Anonymous" : "داعم مجهول") : d.name) : "";
  const amount = c.read.amount ? (c.read.cur ? ttsAmount(d.amount, d.currency, voiceId) : String(Math.round((+d.amount || 0) * 100) / 100)) : "";
  const message = m.ok ? m.text : "";
  let s;
  if (name && amount && message && c.tpl !== "msg") s = (c.tpl === "custom" ? (c.custom || TTS_TPL.saudi) : en ? TTS_TPL_EN[c.tpl] || TTS_TPL_EN.formal : TTS_TPL[c.tpl]).replace(/\{name\}/g, name).replace(/\{amount\}/g, amount).replace(/\{message\}/g, message).replace(/\{currency\}/g, d.currency || "");
  else if (c.tpl === "msg") s = message || (name ? (en ? `${name}, thank you!` : `شكراً ${name}!`) : "");
  else { const a = []; if (name && amount) a.push(en ? `${name} donated ${amount}` : `${name} دعمك بـ${amount}`); else if (name) a.push(en ? `${name} sent a donation` : `${name} دعمك`); else if (amount) a.push(en ? `New donation of ${amount}` : `وصل دعم بقيمة ${amount}`);
    if (message) a.push(a.length ? (en ? `and says: ${message}` : `ويقول ${message}`) : message); s = a.join(en ? " " : "، ").replace("، ويقول", "، ويقول") + "."; }
  if (c.read.thanks && c.read.thanksText) s += " " + ttsClean(c.read.thanksText, 80).text;
  s = String(s || "").replace(/\s+([،,.!؟])/g, "$1").replace(/([،,.!؟])\s*\./g, "$1").replace(/\.\./g, ".").replace(/\s+/g, " ").trim();
  return { text: s.length > 2 ? s : "", blocked: !m.ok, reason: m.reason || "" };
}
export function ttsFill(tpl, v, c) { let s = String(tpl || ""); for (const [k, x] of Object.entries(v)) s = s.split("{" + k + "}").join(String(x)); return ttsClean(s.replace(/\{\w+\}/g, ""), c.maxLen).text }

/* ---------- حالة القائمة (R.C.tts) ---------- */
export function ttsState(R) { R.C.tts = R.C.tts && typeof R.C.tts === "object" ? R.C.tts : { q: [], seen: [], paused: false, muted: false, last: null }; const T = R.C.tts; T.q = Array.isArray(T.q) ? T.q : []; T.seen = Array.isArray(T.seen) ? T.seen : []; return T }
/** عنصر جديد في القائمة (لا يتكرر لنفس الحدث) — يرجع طلب توليد الصوت للخادم أو null */
export function ttsEnqueue(R, it, now) {
  const T = ttsState(R); if (it.src && T.seen.includes(it.src)) return null; if (it.src) { T.seen.push(it.src); if (T.seen.length > 400) T.seen.splice(0, T.seen.length - 400) }
  const item = { id: "tts_" + now.toString(36) + Math.random().toString(36).slice(2, 6), src: it.src || "", kind: it.kind || "donation", name: TS_(it.name, 40), amount: it.amount || "", msg: TS_(it.msg, 200), text: TS_(it.text, 400), voice: it.voice, prio: it.prio || 0, at: now,
    st: it.st || "synth", reason: it.reason || "", timing: it.timing || "after", delay: it.delay || 0, alertId: it.alertId || "", test: !!it.test };
  T.q.push(item); if (T.q.length > 40) T.q.splice(0, T.q.length - 40);
  return item.st === "synth" ? item : null;
}
export function ttsFind(R, id) { return ttsState(R).q.find(x => x.id === id) }
