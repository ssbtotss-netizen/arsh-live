/* V28.1 — مشغّل صوت بطوط داخل رابط البث (OBS / TikTok LIVE Studio / الرابط الموحد)
   • رابط واحد فقط يشغّل (يطالب الخادم بالدور) ⇒ لا يتكرر الصوت إذا كان الرابط الموحد ورابط الأليرت مفتوحين معاً
   • التوقيت مع مقطع الأليرت: قبل / أثناء / بعد (الافتراضي) / بعد ثوانٍ / بدون أليرت
   • قائمة منظمة (الدعم الكبير أولاً بدون تجاهل البقية) + خفض أصوات المنصة أثناء القراءة */
import { audCur, audTtsOk } from "./audioctl.js";
import { View } from "./view.js";
import { TYPES } from "./defs.js";

const TTP = { pid: "tp" + Math.random().toString(36).slice(2, 10), lead: "", cap: false, q: [], cur: null, paused: false, muted: false, al: new Map(), seen: new Set() };
View.ttsState = TTP;
/* مفتاح التحكم تغيّر ← حذف القراءات المعطّلة من الطابور وإيقاف الجارية فوراً */
if (typeof window !== "undefined") window.addEventListener("b6o6-aud", () => { const A = audCur(); TTP.q = TTP.q.filter(x => { const ok = x.replay || audTtsOk(A, x.kind); if (!ok) ttpSt(x.id, "skipped"); return ok }); const c = TTP.cur; if (c && c.x && !c.x.replay && !audTtsOk(A, c.x.kind)) { try { c.a.pause() } catch (e) { } c.fin && c.fin("skipped") } });
const ttpSend = m => { try { View.ttsSend && View.ttsSend(m) } catch (e) { } };
const ttpSt = (id, s) => ttpSend({ t: "ttsp", op: "pstate", pid: TTP.pid, id, st: s });
/** يُستدعى من رابط البث: إعلان أن هذا الرابط يحتوي صندوق أليرتات ويستطيع تشغيل الصوت */
View.ttsClaim = () => { if (TTP.cap) ttpSend({ t: "ttsp", op: "claim", pid: TTP.pid }) };
const tpApply = View.prototype.apply;
View.prototype.apply = function (w, a) { const r = tpApply.call(this, w, a); try { if (TYPES[w.type] && TYPES[w.type].abox && !this.opts.editor && !this.opts.mute && !TTP.cap) { TTP.cap = true; setTimeout(View.ttsClaim, 300) } } catch (e) { } return r };

/* ---------- خفض الأصوات (Smart Audio Ducking) — يشمل روابط البث الأخرى في نفس برنامج البث ---------- */
let ttpBc = null; try { ttpBc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("b6o6-duck") : null } catch (e) { }
const ttpDucked = new Map();
function ttpDuckLocal(on, pct, except) {
  if (typeof document === "undefined") return;
  if (on) { for (const m of document.querySelectorAll("audio,video")) { if (m === except || m.dataset.tts) continue; if (!ttpDucked.has(m)) ttpDucked.set(m, m.volume); m.volume = Math.max(0, ttpDucked.get(m) * (1 - pct / 100)) } }
  else { for (const [m, v] of ttpDucked) { try { m.volume = v } catch (e) { } } ttpDucked.clear() }
}
if (ttpBc) ttpBc.onmessage = e => { const d = e.data || {}; if (d.t === "duck") ttpDuckLocal(!!d.on, +d.pct || 0) };
function ttpDuck(on, it, a) { const D = it && it.duck; if (!D || D.on === false) return; ttpDuckLocal(on, +D.pct || 70, a); try { ttpBc && ttpBc.postMessage({ t: "duck", on, pct: +D.pct || 70 }) } catch (e) { } }

/* ---------- التزامن مع مقاطع الأليرت ---------- */
View.abHook = (ph, it) => { if (!it || !it.id) return; TTP.al.set(it.id, { ph, at: Date.now() }); if (TTP.al.size > 80) TTP.al.delete(TTP.al.keys().next().value); ttpPump() };
View.abBefore = async it => { // «قبل الأليرت»: نقرأ أولاً ثم يبدأ المقطع (ننتظر وصول الصوت 3.5 ث كحد أقصى)
  if (!it || !it.id || TTP.lead !== TTP.pid) return; const t0 = Date.now(); let x;
  while (!(x = TTP.q.find(q => q.alertId === it.id && q.timing === "before")) && Date.now() - t0 < 3500) await new Promise(r => setTimeout(r, 120));
  if (!x) return; TTP.q.splice(TTP.q.indexOf(x), 1); await ttpPlay(x) };
function ttpReady(x) {
  if (x.timing === "now" || !x.alertId) return true;
  const a = TTP.al.get(x.alertId), age = Date.now() - x.got;
  if (x.timing === "before") return !!a || age > 6000; // المقطع بدأ قبل وصول الصوت: نقرأ مباشرة
  if (x.timing === "during") return !!a || age > 4000;
  if (x.timing === "delay") return a ? Date.now() - a.at >= (x.delay || 0) * 1000 || a.ph === "end" : age > 4000 + (x.delay || 0) * 1000;
  return (a && a.ph === "end") || (!a && age > 4000) || age > 90000; // after (الافتراضي)
}
function ttpPick() { // الدعم الكبير أولاً، والبقية بالترتيب، وما يتجاوز أي رسالة أكثر من مرتين
  let best = -1; for (let i = 0; i < TTP.q.length; i++) { const x = TTP.q[i]; if (!ttpReady(x)) continue; if (best < 0) { best = i; continue } const b = TTP.q[best]; if (x.prio > b.prio && (b.jumped || 0) < 2) best = i }
  if (best < 0) return null; for (let i = 0; i < best; i++) TTP.q[i].jumped = (TTP.q[i].jumped || 0) + 1; return TTP.q.splice(best, 1)[0];
}
let ttpPumpT = 0;
function ttpPump() { clearTimeout(ttpPumpT); if (TTP.cur || TTP.paused || !TTP.q.length) return; const x = ttpPick(); if (!x) { ttpPumpT = setTimeout(ttpPump, 400); return } ttpPlay(x).then(() => setTimeout(ttpPump, 300)) }
function ttpPlay(x) {
  return new Promise(res => {
    if (typeof Audio === "undefined") return res();
    const a = new Audio(x.url); a.dataset.tts = "1"; a.volume = Math.max(0, Math.min(1, +x.vol || .9)); a.muted = TTP.muted; TTP.cur = { x, a, res };
    let ended = false; const fin = s => { if (ended) return; ended = true; clearTimeout(wd); ttpDuck(false, x); TTP.cur = null; ttpSt(x.id, s); res() };
    a.onended = () => fin("done"); a.onerror = () => fin("error");
    const wd = setTimeout(() => { try { a.pause() } catch (e) { } fin("done") }, Math.max(8000, (+x.ms || 6000) + 6000));
    ttpDuck(true, x, a); ttpSt(x.id, "playing");
    const p = a.play(); if (p && p.catch) p.catch(e => fin(e && e.name === "NotAllowedError" ? "blocked" : "error"));
    TTP.cur.fin = fin;
  });
}
View.ttsMsg = m => {
  if (m.t === "ttslead") { TTP.lead = m.pid; return }
  if (m.t === "tts") { if (m.pid) TTP.lead = m.pid; if (!TTP.cap || m.pid !== TTP.pid) return; const x = m.it || {}; if (!x.id || !x.url || TTP.seen.has(x.id)) return; if (!x.replay && !audTtsOk(audCur(), x.kind)) { TTP.seen.add(x.id); ttpSt(x.id, "skipped"); return; } TTP.seen.add(x.id); if (TTP.seen.size > 300) TTP.seen.delete(TTP.seen.values().next().value); TTP.q.push({ ...x, got: Date.now() }); ttpPump(); return }
  if (m.t === "ttsctl") {
    const ttpStopCur = s => { if (TTP.cur) { try { TTP.cur.a.pause() } catch (e) { } TTP.cur.fin && TTP.cur.fin(s) } };
    if (m.op === "stop" || m.op === "skip") ttpStopCur("skipped");
    else if (m.op === "pause") { TTP.paused = true; ttpStopCur("skipped") }
    else if (m.op === "resume") { TTP.paused = false; ttpPump() }
    else if (m.op === "mute") { TTP.muted = true; if (TTP.cur) TTP.cur.a.muted = true }
    else if (m.op === "unmute") { TTP.muted = false; if (TTP.cur) TTP.cur.a.muted = false }
    else if (m.op === "clear") { for (const x of TTP.q) ttpSt(x.id, "skipped"); TTP.q.length = 0 }
    else if (m.op === "skipid") { if (TTP.cur && TTP.cur.x.id === m.id) ttpStopCur("skipped"); TTP.q = TTP.q.filter(x => x.id !== m.id) }
  }
};
