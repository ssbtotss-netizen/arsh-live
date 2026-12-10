/* B6O6 Studio Control — إضافة Stream Deck (SDK 2, HTML)
   تتصل ببرنامج B6O6 Studio على نفس الجهاز فقط: ws://127.0.0.1:<port> + الرمز السري من إعدادات البرنامج. */
"use strict";
let SD = null, UUID = "", G = { token: "", port: 47821 }, B6 = null, AUTH = false, STATE = null, retry = null;
const ctx = new Map(); // context → { action, settings }
const NAME = (u) => u.split(".").pop();
const sd = (m) => { try { SD && SD.readyState === 1 && SD.send(JSON.stringify(m)); } catch (e) {} };
function connectElgatoStreamDeckSocket(port, uuid, reg) { UUID = uuid; SD = new WebSocket("ws://127.0.0.1:" + port);
  SD.onopen = () => { sd({ event: reg, uuid }); sd({ event: "getGlobalSettings", context: uuid }); };
  SD.onmessage = (e) => { const m = JSON.parse(e.data), c = m.context, p = m.payload || {};
    if (m.event === "didReceiveGlobalSettings") { const s = p.settings || {}; const changed = s.token !== G.token || +s.port !== +G.port; G = { token: s.token || "", port: +s.port || 47821 }; if (changed) b6connect(); }
    else if (m.event === "willAppear") { ctx.set(c, { action: NAME(m.action), settings: p.settings || {} }); paint(c); }
    else if (m.event === "willDisappear") ctx.delete(c);
    else if (m.event === "didReceiveSettings") { const x = ctx.get(c); if (x) { x.settings = p.settings || {}; paint(c); } }
    else if (m.event === "keyDown") press(c, NAME(m.action), p.settings || {});
    else if (m.event === "propertyInspectorDidAppear") toPI(c);
    else if (m.event === "sendToPlugin" && p.t === "refresh") toPI(c); }; }
function toPI(c) { sd({ event: "sendToPropertyInspector", context: c, payload: { t: "info", connected: AUTH, scenes: (STATE && STATE.scenes) || [], sources: (STATE && STATE.sources) || [] } }); }
function b6connect() { clearTimeout(retry); try { B6 && B6.close(); } catch (e) {} AUTH = false; paintAll(); if (!G.token) return;
  B6 = new WebSocket("ws://127.0.0.1:" + G.port);
  B6.onopen = () => B6.send(JSON.stringify({ t: "auth", token: G.token }));
  B6.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.t === "hello") { AUTH = !!m.ok; if (m.state) STATE = m.state; paintAll(); for (const c of ctx.keys()) toPI(c); }
    if (m.t === "state") { STATE = m.state; paintAll(); } };
  B6.onclose = () => { AUTH = false; paintAll(); retry = setTimeout(b6connect, 3000); }; B6.onerror = () => {}; }
function act(a) { if (!AUTH) return false; B6.send(JSON.stringify({ t: "act", act: a })); return true; }
function press(c, name, s) { let a = null;
  if (name === "stream" || name === "record" || name === "panic") a = name;
  else if (name === "mic") a = "muteMic"; else if (name === "chat") a = "chatTop"; else if (name === "avatar") a = "avatar";
  else if (name === "scene") a = s.sceneId ? "scene:" + s.sceneId : null;
  else if (name === "src") a = s.srcId ? "src:" + s.srcId : null;
  else if (name === "micvol") a = "micVol:" + (+s.step || 3);
  else if (name === "subathon") a = s.op || "sa_add1";
  else if (name === "alert") a = "alert:" + (s.kind || "follow");
  if (!a) return sd({ event: "showAlert", context: c });
  if (!act(a)) return sd({ event: "showAlert", context: c });
  if (["micvol", "subathon", "alert"].includes(name)) sd({ event: "showOk", context: c }); }
function isOn(name, s) { const S = STATE || {}; switch (name) {
  case "stream": return S.streaming; case "record": return S.recording; case "panic": return S.panic; case "chat": return S.chatTop; case "avatar": return S.avatar;
  case "mic": return S.mic && S.mic.mute; case "scene": return S.program && S.program === s.sceneId;
  case "src": return (S.sources || []).some((x) => x.id === s.srcId && x.on); default: return false; } }
function title(name, s) { const S = STATE || {}; if (!AUTH) return G.token ? "غير متصل" : "أدخل الرمز";
  if (name === "scene") { const x = (S.scenes || []).find((y) => y.id === s.sceneId); return x ? x.name.slice(0, 12) : "اختر مشهد"; }
  if (name === "src") { const x = (S.sources || []).find((y) => y.id === s.srcId); return x ? x.name.slice(0, 12) : "اختر مصدر"; }
  if (name === "stream") return S.streaming ? "مباشر" : "بث"; if (name === "record") return S.recording ? "يسجّل" : "تسجيل";
  if (name === "mic") return S.mic ? (S.mic.mute ? "مكتوم" : "المايك") : "لا مايك";
  if (name === "micvol") return ((+s.step || 3) > 0 ? "+" : "") + (+s.step || 3) + " dB";
  if (name === "subathon") return { sa_add1: "+1 دقيقة", sa_add5: "+5 دقائق", sa_sub1: "−1 دقيقة", sa_pause: S.subathon && S.subathon.paused ? "استكمال" : "إيقاف", sa_shield: "حماية" }[s.op || "sa_add1"];
  if (name === "alert") return { follow: "فولو", donation: "دونيشن", gift: "هدية", likes: "لايكات", tts: "صوت" }[s.kind || "follow"];
  return { panic: "خصوصية", chat: "شات عائم", avatar: "الشخصية" }[name] || ""; }
function paint(c) { const x = ctx.get(c); if (!x) return; const n = x.action; sd({ event: "setState", context: c, payload: { state: AUTH && isOn(n, x.settings) ? 1 : 0 } }); sd({ event: "setTitle", context: c, payload: { title: title(n, x.settings) } }); }
function paintAll() { for (const c of ctx.keys()) paint(c); }
window.connectElgatoStreamDeckSocket = connectElgatoStreamDeckSocket;
