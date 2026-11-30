// V15 Smart Connection & Reset — المسار الكامل: TikTok (مكتبة وهمية) → tiktok.ts → live-hub → الغرفة → اللوحة وروابط OBS
import { createHub } from "../arsh-live/src/server/live-hub.ts";
import { TK_BACKOFF } from "../arsh-live/src/server/tiktok.ts";
import { EventEmitter } from "node:events";
let pass = 0, fail = 0; const ok = (c: any, m: string) => { c ? (pass++, process.stdout.write("PASS " + m + "\n")) : (fail++, process.stdout.write("FAIL " + m + "\n")); };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
TK_BACKOFF.dropped = [20, 20, 20, 20, 20];
let ROOM_ID = "R1"; const made: any[] = [];
class FakeConn extends EventEmitter { constructor(public user: string, public opts: any) { super(); made.push(this); }
  async connect() { await sleep(5); return { roomId: ROOM_ID }; } disconnect() {} async fetchRoomInfo() { return {}; } async fetchAvailableGifts() { return []; } }
(globalThis as any).__tkTestMod = { TikTokLiveConnection: FakeConn, WebcastEvent: { LIKE: "like", GIFT: "gift", CHAT: "chat", FOLLOW: "follow", SHARE: "share", MEMBER: "member", SUBSCRIBE: "subscribe", STREAM_END: "streamEnd", DISCONNECTED: "disconnected" } };
const store: any = {};
const mkHub = () => { const wss: any = new EventEmitter(); const hub = createHub(wss, { authorize: async (_r: string, key?: string) => !!key, loadRoom: async (id: string) => store[id] ? JSON.parse(JSON.stringify(store[id])) : null, saveClock: async (id: string, C: any) => { store[id] = { ...(store[id] || {}), C: JSON.parse(JSON.stringify(C)) }; } } as any); return { wss, hub }; };
const client = (wss: any) => { const ws: any = new EventEmitter(); ws.readyState = 1; ws.msgs = [] as any[]; ws.send = (s: string) => { const x = JSON.parse(s); if (x.t === "batch") ws.msgs.push(...x.ms); else ws.msgs.push(x); }; ws.close = () => {}; ws.ping = () => {}; ws.terminate = () => {}; wss.emit("connection", ws); return ws; };
const msg = (ws: any, m: any) => ws.emit("message", Buffer.from(JSON.stringify(m)));
const ol = console.log; console.log = () => {};
let mid = 0;
const like = (c: any, user: string, n: number, total?: number) => c.emit("like", { common: { msgId: String(++mid) }, user: { uniqueId: user, nickname: user }, likeCount: n, ...(total ? { totalLikeCount: total } : {}) });
const gift = (c: any, user: string, n: number) => c.emit("gift", { common: { msgId: String(++mid) }, user: { uniqueId: user, nickname: user }, giftId: 5655, repeatCount: n, repeatEnd: 1, giftDetails: { diamondCount: 10, giftType: 1 } });
const follow = (c: any, user: string) => c.emit("follow", { common: { msgId: String(++mid) }, user: { uniqueId: user, nickname: user } });
const RID = "room_v15", RID2 = "room_v15_other";
try {
  let { wss, hub } = mkHub();
  const dash = client(wss); msg(dash, { t: "join", room: RID, key: "k" }); await sleep(20);
  const obs = client(wss); msg(obs, { t: "join", room: RID }); await sleep(20);
  const room = () => hub.rooms.get(RID) as any;
  msg(dash, { t: "clock-op", room: RID, target: "subathon", op: "config", config: { initialMs: 3600_000, rules: { list: [{ id: "rg", kind: "gift", giftId: 5655, enabled: true, dir: 1, ms: 1000, cooldownMs: 0, userCooldownMs: 0, perMin: 0, maxMs: 0 }] } } });
  msg(dash, { t: "clock-op", room: RID, target: "subathon", op: "start" }); await sleep(10);
  // بث: 150,000 تكبيسة + هدايا + متابع
  msg(dash, { t: "tiktok", room: RID, username: "streamer" }); await sleep(40); let c = made[made.length - 1];
  for (let i = 0; i < 150; i++) like(c, "u" + (i % 7), 1000); gift(c, "g1", 5); follow(c, "f1"); await sleep(60);
  ok(room().D.tot.likes === 150000, "setup: 150,000 likes counted");
  const addA = room().C.subathon.totalAddedMs, donBefore = JSON.stringify(room().DN), hBefore = room().H.length;
  // 2) الفصل ثم الاتصال مع تجديد العدادات → 1000 تظهر 1000 وليس 151,000
  msg(dash, { t: "tiktok-stop", room: RID }); await sleep(10);
  msg(dash, { t: "tiktok", room: RID, username: "streamer", intent: { mode: "new" } }); await sleep(40); c = made[made.length - 1];
  ok(room().D.tot.likes === 0 && Object.keys(room().D.likes).length === 0, "2) reconnect + renew: counters start from zero (same stream)");
  for (let i = 0; i < 10; i++) like(c, "u" + i, 100); await sleep(40);
  ok(room().D.tot.likes === 1000, "2) 1,000 new likes show 1,000 (not 151,000): " + room().D.tot.likes);
  ok(obs.msgs.some((m: any) => m.t === "snapshot" && m.D?.tot?.likes === 0), "12) OBS link receives the reset instantly (snapshot, no reload)");
  ok(room().C.live.resets[0]?.why === "reconnect" && room().C.live.resets[0]?.mode === "manual" && room().C.live.resets[0]?.prev?.likes === 150000, "9) reset log: reason, manual, previous cycle stats saved");
  // 11) السابثون والدونيشن وسجل الهدايا لا تُلمس
  ok(room().C.subathon.totalAddedMs === addA && JSON.stringify(room().DN) === donBefore && room().H.length === hBefore, "11) subathon time, donations and gift history untouched " + JSON.stringify([room().C.subathon.totalAddedMs, addA, JSON.stringify(room().DN) === donBefore, room().H.length, hBefore]));
  // 3) الفصل والاتصال مع الاستكمال
  msg(dash, { t: "tiktok-stop", room: RID }); await sleep(10);
  msg(dash, { t: "tiktok", room: RID, username: "streamer", intent: { mode: "keep" } }); await sleep(40); c = made[made.length - 1];
  like(c, "u1", 500); await sleep(30);
  ok(room().D.tot.likes === 1500, "3) reconnect + continue: counters kept (1000 + 500)");
  // 4) تجديد التكبيس أثناء البث بدون فصل
  gift(c, "g2", 3); await sleep(30); const giftsBefore = room().D.tot.giftCount, sub4 = room().C.subathon.endsAt;
  msg(dash, { t: "session-op", room: RID, op: "reset", keys: "likes" }); await sleep(20);
  ok(room().D.tot.likes === 0 && room().D.tot.giftCount === giftsBefore && room().tiktok?.connected, "4) renew likes only while connected (gifts kept, still connected)");
  ok(Math.abs(room().C.subathon.endsAt - sub4) < 5, "4) no subathon time added or removed by reset");
  ok(dash.msgs.some((m: any) => m.t === "session" && m.reset15?.keys?.includes("likesTotal")), "9) success message sent to dashboard");
  // 6) تجديد الداعمين بدون المكبسين
  like(c, "u2", 300); await sleep(20);
  msg(dash, { t: "session-op", room: RID, op: "reset", keys: ["gifters", "lastGifter", "giftsCount"] }); await sleep(20);
  ok(room().D.tot.likes === 300 && Object.keys(room().D.gifts).length === 0 && room().D.tot.giftCount === 0 && !room().C.latest?.gift, "6) renew supporters without likers");
  // 5) تجديد التنبيهات فقط
  room().AL = { once: { a: 1 }, last: { r: 5 }, ul: { u: 3 }, tl: 999, gifted: {}, commented: {}, uc: {}, n: 7 };
  msg(dash, { t: "session-op", room: RID, op: "reset", keys: ["alerts"] }); await sleep(20);
  ok(room().AL.tl === 0 && !room().AL.once.a && room().AL.last.r === 5 && room().D.tot.likes === 300, "5) alerts counters only (cooldowns/files kept, likes kept)");
  // 9/10) تكبيس ودعم يصلان أثناء التجديد: ما وصل قبل الأمر للدورة القديمة، وبعده للجديدة — لا ضياع ولا تسرب
  const sub10 = room().C.subathon.endsAt;
  like(c, "late", 777); gift(c, "g3", 2); // في الطابور لحظة الضغط
  msg(dash, { t: "session-op", room: RID, op: "reset", keys: "likes" });
  like(c, "fresh", 50); await sleep(40);
  ok(room().D.tot.likes === 50 && !room().D.likes.late, "9) likes received during reset: queued ones belong to old cycle, new cycle = 50");
  ok(room().D.gifts.g3 && room().C.subathon.endsAt > sub10, "10) gift during reset counted once and still adds subathon time " + JSON.stringify([!!room().D.gifts.g3, room().C.subathon.endsAt - sub10, room().C.subathon.status]));
  const g3v = room().D.gifts.g3.v; msg(dash, { t: "session-op", room: RID, op: "reset", keys: "likes" }); await sleep(20);
  ok(room().D.gifts.g3.v === g3v, "14) no gift recounted after another reset");
  // 14) منع تكرار احتساب نفس الحدث بعد التجديد
  const dupId = String(++mid); c.emit("like", { common: { msgId: dupId }, user: { uniqueId: "d", nickname: "d" }, likeCount: 10 }); await sleep(10);
  msg(dash, { t: "session-op", room: RID, op: "reset", keys: "likes" }); await sleep(10);
  c.emit("like", { common: { msgId: dupId }, user: { uniqueId: "d", nickname: "d" }, likeCount: 10 }); await sleep(20);
  ok(room().D.tot.likes === 0, "14) duplicate (already processed) event not counted again in the new cycle");
  // 7) انقطاع الإنترنت وإعادة الاتصال التلقائية → لا تصفير
  like(c, "u3", 400); await sleep(20); c.emit("disconnected"); await sleep(120); c = made[made.length - 1];
  ok(room().tiktok?.connected && room().D.tot.likes === 400, "7) auto reconnect after drop: no reset (" + room().D.tot.likes + ")");
  // 8) تحديث الصفحة: لوحة جديدة تستلم نفس الأرقام
  const dash2 = client(wss); msg(dash2, { t: "join", room: RID, key: "k" }); await sleep(20);
  ok(dash2.msgs.some((m: any) => m.t === "snapshot" && m.D?.tot?.likes === 400), "8) page refresh: same numbers, nothing reset");
  // 13) لا تعود الأرقام القديمة بعد إعادة تشغيل الخادم
  await sleep(3200); ({ wss, hub } = mkHub()); const d3 = client(wss); msg(d3, { t: "join", room: RID, key: "k" }); await sleep(30);
  ok(room().D.tot.likes === 400 && !room().D.likes.late, "13) after server restart old numbers do not return (" + room().D.tot.likes + ")");
  // 1) إنهاء البث وفتح بث جديد → تجديد تلقائي (الافتراضي)
  msg(d3, { t: "tiktok", room: RID, username: "streamer" }); await sleep(40); c = made[made.length - 1]; like(c, "x", 10); await sleep(20);
  c.emit("streamEnd"); await sleep(10); ROOM_ID = "R2"; await sleep(150); c = made[made.length - 1];
  ok(room().C.live.roomId === "R2" && room().D.tot.likes === 0 && room().C.live.resets[0]?.mode === "auto", "1) stream ended → new stream: counters renewed automatically (logged as auto)");
  // سياسة «الاحتفاظ دائماً»: بث جديد لا يصفّر
  msg(d3, { t: "session-op", room: RID, op: "config", config: { policy: "keep" } }); like(c, "y", 90); await sleep(20);
  c.emit("streamEnd"); await sleep(10); ROOM_ID = "R3"; await sleep(150);
  ok(room().C.live.roomId === "R3" && room().D.tot.likes === 90 && room().C.live.policy === "keep", "policy keep: new stream keeps counters (cumulative)");
  // مخصص عند الاتصال
  msg(d3, { t: "tiktok-stop", room: RID }); await sleep(10);
  msg(d3, { t: "tiktok", room: RID, username: "streamer", intent: { mode: "custom", keys: ["likers"] } }); await sleep(40);
  ok(room().D.tot.likes === 90 && Object.keys(room().D.likes).length === 0, "custom reconnect: only the chosen counter (top likers) renewed");
  // TikTok total: baseline saved, increments only
  c = made[made.length - 1]; like(c, "z", 5, 200000); await sleep(20);
  msg(d3, { t: "session-op", room: RID, op: "reset", keys: "likes" }); await sleep(10); like(c, "z", 7, 200007); await sleep(20);
  ok(room().C.live.tkBase === 200000 && room().D.tot.likes === 7, "TikTok cumulative total saved as cycle base; only new increments counted");
  // قراءة فقط (OBS) لا يستطيع التجديد
  const ro = client(wss); msg(ro, { t: "join", room: RID }); await sleep(5); msg(ro, { t: "session-op", room: RID, op: "reset", keys: "full" }); await sleep(10);
  ok(room().D.tot.likes === 7, "read-only link cannot reset");
  // 15) كل صانع محتوى مستقل
  const other = client(wss); msg(other, { t: "join", room: RID2, key: "k2" }); await sleep(20);
  msg(other, { t: "session-op", room: RID2, op: "reset", keys: "full" }); await sleep(20);
  ok(room().D.tot.likes === 7, "15) another creator's reset does not touch this room");
} finally { console.log = ol; }
console.log(`v15-reset: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
