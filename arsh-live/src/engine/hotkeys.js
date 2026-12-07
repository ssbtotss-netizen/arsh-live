/* V27.2 — B6O6 Smart Hotkeys: الكتالوج + التنظيف + اكتشاف التعارض (خالص — يعمل في المتصفح والخادم وتطبيق ويندوز).
   الإعدادات تُحفظ داخل حساب صانع المحتوى (bots.hotkeys) وتصل للخادم مع التخطيط، والتنفيذ نفسه على الخادم (roomHotkey). */

/* الفئات وألوانها في لوحة الكيبورد */
export const HK_CATS = {
  add: { label: "زيادة الوقت", color: "#22c55e" },
  sub: { label: "إنقاص الوقت", color: "#ef4444" },
  shield: { label: "حماية الوقت", color: "#e9b949" },
  timer: { label: "التحكم بالمؤقت", color: "#3b82f6" },
  fx: { label: "الأليرتات والمؤثرات", color: "#a855f7" },
  ui: { label: "القوائم والطبقات", color: "#06b6d4" },
  music: { label: "بوت الأغاني", color: "#f472b6" },
};
/* [المعرّف, الاسم, الفئة, نوع القيمة] — القيمة: dur مدة | alert أليرت | sound صوت | widget عنصر | widgets عدة عناصر | none */
export const HK_ACTS = [
  ["sa_add", "زيادة وقت السابثون", "add", "dur"],
  ["sa_sub", "إنقاص وقت السابثون", "sub", "dur"],
  ["sa_pause", "إيقاف المؤقت مؤقتاً", "timer", "none"],
  ["sa_resume", "استكمال المؤقت", "timer", "none"],
  ["sa_toggle", "إيقاف / استكمال المؤقت", "timer", "none"],
  ["sa_undo", "التراجع عن آخر تعديل يدوي", "timer", "none"],
  ["sh_on", "تشغيل حماية الوقت", "shield", "none"],
  ["sh_off", "إيقاف حماية الوقت", "shield", "none"],
  ["sh_toggle", "تبديل حماية الوقت", "shield", "none"],
  ["al_fire", "تشغيل أليرت محدد (تجربة)", "fx", "alert"],
  ["al_skip", "تخطي الأليرت الحالي", "fx", "none"],
  ["al_stop", "إيقاف الأليرت الحالي", "fx", "none"],
  ["al_mute", "كتم صوت الأليرتات", "fx", "none"],
  ["al_unmute", "إلغاء كتم الأليرتات", "fx", "none"],
  ["al_replay", "إعادة آخر أليرت كتجربة", "fx", "none"],
  ["snd_play", "تشغيل صوت من المكتبة", "fx", "sound"],
  ["snd_stop", "إيقاف جميع الأصوات", "fx", "none"],
  ["tts_stop", "صوت بطوط: إيقاف القراءة الحالية", "fx", "none"],
  ["tts_skip", "صوت بطوط: تخطي الرسالة", "fx", "none"],
  ["tts_pause", "صوت بطوط: إيقاف جميع القراءات", "fx", "none"],
  ["tts_resume", "صوت بطوط: استئناف القراءة", "fx", "none"],
  ["tts_replay", "صوت بطوط: إعادة آخر رسالة آمنة", "fx", "none"],
  ["tts_mute", "صوت بطوط: كتم / إلغاء الكتم", "fx", "none"],
  ["tts_clear", "صوت بطوط: مسح قائمة الانتظار", "fx", "none"],
  ["w_show", "إظهار عنصر / طبقة", "ui", "widget"],
  ["w_hide", "إخفاء عنصر / طبقة", "ui", "widget"],
  ["w_toggle", "إظهار / إخفاء عنصر", "ui", "widget"],
  ["w_cycle", "التبديل بين عناصر (قوائم / أهداف)", "ui", "widgets"],
  ["mu_toggle", "تشغيل / إيقاف الأغنية", "music", "none"],
  ["mu_next", "تخطي الأغنية", "music", "none"],
  ["mu_up", "رفع صوت الأغاني", "music", "none"],
  ["mu_down", "خفض صوت الأغاني", "music", "none"],
  ["mu_mute", "كتم / إلغاء كتم الأغاني", "music", "none"],
];
export const HK_ACT = Object.fromEntries(HK_ACTS.map(a => [a[0], { id: a[0], label: a[1], cat: a[2], val: a[3] }]));
export const HK_UNITS = { s: [1000, "ثانية"], m: [60000, "دقيقة"], h: [3600000, "ساعة"], d: [86400000, "يوم"] };
const HK_MAX_MS = 365 * 86400000;

/* ---------- الأزرار ---------- */
const MODS = ["Ctrl", "Alt", "Shift", "Meta"];
const NAMED = new Set(["Space", "Enter", "Tab", "Backspace", "Delete", "Insert", "Home", "End", "PageUp", "PageDown", "Up", "Down", "Left", "Right", "Escape", "Pause", "ScrollLock", "PrintScreen",
  "Num0", "Num1", "Num2", "Num3", "Num4", "Num5", "Num6", "Num7", "Num8", "Num9", "NumAdd", "NumSub", "NumMul", "NumDiv", "NumDec", "NumEnter", "Mouse4", "Mouse5", "Plus", "Minus", "Comma", "Period", "Slash", "Semicolon", "Quote", "BracketLeft", "BracketRight", "Backslash", "Backquote", "Equal"]);
export function hkKeyOk(k) { return /^F([1-9]|1[0-9]|2[0-4])$/.test(k) || /^[A-Z0-9]$/.test(k) || NAMED.has(k) }
/** صيغة موحدة: Ctrl+Alt+Shift+Meta+KEY */
export function hkNormCombo(c) {
  const parts = String(c || "").split("+").map(x => x.trim()).filter(Boolean); if (!parts.length) return "";
  const alias = { control: "Ctrl", ctrl: "Ctrl", alt: "Alt", option: "Alt", shift: "Shift", meta: "Meta", win: "Meta", cmd: "Meta", super: "Meta" };
  const mods = new Set(); let key = "";
  for (const p of parts) { const a = alias[p.toLowerCase()]; if (a) mods.add(a); else key = p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1) }
  if (/^f\d+$/i.test(key)) key = key.toUpperCase();
  if (!key || !hkKeyOk(key)) return "";
  return [...MODS.filter(m => mods.has(m)), key].join("+");
}
/** من حدث كيبورد/ماوس في المتصفح */
export function hkFromEvent(e) {
  if (e.type && e.type.startsWith("mouse") || e.type === "auxclick") { if (e.button === 3 || e.button === 4) return hkNormCombo([e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta", e.button === 3 ? "Mouse4" : "Mouse5"].filter(Boolean).join("+")); return "" }
  const code = e.code || ""; let key = "";
  if (/^F\d+$/.test(code)) key = code; else if (/^Key[A-Z]$/.test(code)) key = code.slice(3); else if (/^Digit\d$/.test(code)) key = code.slice(5);
  else if (/^Numpad\d$/.test(code)) key = "Num" + code.slice(6);
  else key = ({ NumpadAdd: "NumAdd", NumpadSubtract: "NumSub", NumpadMultiply: "NumMul", NumpadDivide: "NumDiv", NumpadDecimal: "NumDec", NumpadEnter: "NumEnter", Space: "Space", Enter: "Enter", Tab: "Tab", Backspace: "Backspace", Delete: "Delete", Insert: "Insert", Home: "Home", End: "End", PageUp: "PageUp", PageDown: "PageDown", ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right", Escape: "Escape", Pause: "Pause", ScrollLock: "ScrollLock", PrintScreen: "PrintScreen", Minus: "Minus", Equal: "Equal", Comma: "Comma", Period: "Period", Slash: "Slash", Semicolon: "Semicolon", Quote: "Quote", BracketLeft: "BracketLeft", BracketRight: "BracketRight", Backslash: "Backslash", Backquote: "Backquote" })[code] || "";
  if (!key) return "";
  return hkNormCombo([e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta", key].filter(Boolean).join("+"));
}
/** تحويل لصيغة Electron globalShortcut (تطبيق ويندوز) — الماوس غير مدعوم كاختصار عام */
export function hkToAccel(combo) {
  const p = hkNormCombo(combo).split("+"); if (!p[0]) return ""; const key = p.pop();
  if (/^Mouse/.test(key)) return "";
  const map = { Num0: "num0", Num1: "num1", Num2: "num2", Num3: "num3", Num4: "num4", Num5: "num5", Num6: "num6", Num7: "num7", Num8: "num8", Num9: "num9", NumAdd: "numadd", NumSub: "numsub", NumMul: "nummult", NumDiv: "numdiv", NumDec: "numdec", NumEnter: "Enter",
    Minus: "-", Equal: "=", Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Backquote: "`", Pause: "Pause" };
  return [...p.map(m => m === "Ctrl" ? "Control" : m === "Meta" ? "Super" : m), map[key] || key].join("+");
}
export const hkLabel = c => hkNormCombo(c).replace(/\+/g, " + ").replace(/Num(\d)/, "Num $1").replace("NumAdd", "Num +").replace("NumSub", "Num −").replace("Mouse4", "زر الماوس الجانبي 1").replace("Mouse5", "زر الماوس الجانبي 2") || "—";

/** تحذيرات معروفة: محجوز للنظام، أو شائع داخل الألعاب، أو اختصار متصفح */
export function hkWarn(combo) {
  const c = hkNormCombo(combo); if (!c) return { level: "bad", text: "زر غير مدعوم" };
  const p = c.split("+"), key = p[p.length - 1], mods = p.slice(0, -1);
  if (["Alt+F4", "Alt+Tab", "Ctrl+Alt+Delete", "Ctrl+Escape", "Alt+Escape", "Ctrl+Shift+Escape"].includes(c) || mods.includes("Meta") || key === "PrintScreen") return { level: "bad", text: "محجوز لويندوز — ما يمكن تسجيله" };
  if (c === "F12") return { level: "bad", text: "F12 محجوز في ويندوز للاختصارات العامة — اختر زراً آخر" };
  if (!mods.length && (/^[A-Z0-9]$/.test(key) || ["Space", "Tab", "Enter", "Escape", "Up", "Down", "Left", "Right"].includes(key))) return { level: "warn", text: "زر مستخدم غالباً داخل الألعاب والكتابة — يُفضّل إضافة Ctrl أو Alt" };
  if (["Ctrl+C", "Ctrl+V", "Ctrl+X", "Ctrl+Z", "Ctrl+A", "Ctrl+S", "Ctrl+W", "Ctrl+T", "Ctrl+R", "Ctrl+F", "Ctrl+P", "F5", "Ctrl+Shift+I", "F11"].includes(c)) return { level: "warn", text: "اختصار مستخدم في المتصفح أو البرامج — قد يتعارض" };
  if (/^Mouse/.test(key)) return { level: "info", text: "أزرار الماوس تعمل داخل المنصة فقط (ليست اختصاراً عاماً في ويندوز)" };
  return null;
}

/* ---------- الإعدادات ---------- */
const hkId = () => "hk_" + Math.random().toString(36).slice(2, 9);
export function hkBinding(b) {
  b = b && typeof b === "object" ? b : {}; const act = HK_ACT[b.act] ? b.act : "sa_add", A = HK_ACT[act];
  const unit = HK_UNITS[b.unit] ? b.unit : "m"; let n = +b.n; if (!(n > 0) || !isFinite(n)) n = A.val === "dur" ? 5 : 0; if (n * HK_UNITS[unit][0] > HK_MAX_MS) n = HK_MAX_MS / HK_UNITS[unit][0];
  return { id: /^hk_[a-z0-9]{4,12}$/.test(b.id || "") ? b.id : hkId(), combo: hkNormCombo(b.combo), act, n: A.val === "dur" ? Math.round(n * 1000) / 1000 : 0, unit: A.val === "dur" ? unit : "m",
    val: A.val === "widgets" ? (Array.isArray(b.val) ? b.val.map(String).filter(Boolean).slice(0, 12) : []) : (["alert", "sound", "widget"].includes(A.val) ? String(b.val || "").slice(0, 200) : ""),
    repeat: !!b.repeat, override: act === "sa_sub" && !!b.override, on: b.on !== false, note: String(b.note || "").slice(0, 60) };
}
export const hkMs = b => Math.round((+b.n || 0) * (HK_UNITS[b.unit] || HK_UNITS.m)[0]);
export function hkDefaults() { return { v: 1, enabled: true, toast: true, sound: true, active: "main", sets: [{ id: "main", name: "مجموعتي", keys: [] }] } }
export function hkCfg(c) {
  const d = hkDefaults(); c = c && typeof c === "object" ? c : {};
  const sets = (Array.isArray(c.sets) ? c.sets : d.sets).slice(0, 10).map(s => ({ id: /^[\w-]{1,24}$/.test(s && s.id || "") ? s.id : hkId(), name: String(s && s.name || "مجموعة").slice(0, 30), keys: (Array.isArray(s && s.keys) ? s.keys : []).slice(0, 80).map(hkBinding).filter(b => b.combo) }));
  if (!sets.length) sets.push(d.sets[0]);
  return { v: 1, enabled: c.enabled !== false, toast: c.toast !== false, sound: c.sound !== false, active: sets.some(s => s.id === c.active) ? c.active : sets[0].id, sets };
}
export const hkActive = c => { c = hkCfg(c); return c.sets.find(s => s.id === c.active) || c.sets[0] };
/** التعارضات داخل نفس المجموعة (نفس الزر لوظيفتين) */
export function hkConflicts(set) { const seen = {}, out = new Set(); for (const b of (set && set.keys) || []) { if (!b.on || !b.combo) continue; if (seen[b.combo]) { out.add(b.id); out.add(seen[b.combo]) } else seen[b.combo] = b.id } return out }
export function hkFind(cfg, combo) { const c = hkNormCombo(combo); const s = hkActive(cfg); return s.keys.find(b => b.on && b.combo === c) || null }
/** وصف قصير للاختصار — يظهر في القائمة والإشعار */
export function hkDesc(b, names) {
  const A = HK_ACT[b.act]; if (!A) return "";
  if (A.val === "dur") { const n = +b.n, u = HK_UNITS[b.unit][1]; return `${b.act === "sa_add" ? "+" : "−"}${n} ${u}${b.override ? " (تجاوز الحماية)" : ""}` }
  if (A.val === "none") return A.label;
  const nm = v => (names && names[v]) || v;
  return A.label + (A.val === "widgets" ? `: ${(b.val || []).map(nm).join("، ")}` : b.val ? `: ${nm(b.val)}` : "");
}
/** تصدير/استيراد مجموعة اختصارات (بدون أي معلومات سرية) */
export function hkExport(set) { return JSON.stringify({ b6o6: "hotkeys", v: 1, name: set.name, keys: set.keys.map(({ id, ...k }) => k) }) }
export function hkImport(text) { let j; try { j = JSON.parse(text) } catch (e) { return null } if (!j || j.b6o6 !== "hotkeys" || !Array.isArray(j.keys)) return null; return { id: hkId(), name: String(j.name || "مجموعة مستوردة").slice(0, 30), keys: j.keys.slice(0, 80).map(hkBinding).filter(b => b.combo) } }
