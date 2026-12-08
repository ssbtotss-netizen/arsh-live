// مركز البث: غرفة لكل صانع محتوى. الخادم هو المرجع للوقت والبيانات.
// استقبال الأحداث (tiktok.ts) ← غرفة (engine/room.js: منع التكرار → محرك القوائم + محرك السبثون/المؤقتات) ← العملاء
import type { WebSocketServer, WebSocket } from "ws";
import { audCtl, audTtsOk } from "../engine/audioctl.js";
import { roomHotkey, roomTtsOp, newRoom, roomEvent, roomClockOp, roomTick, roomLive, roomSnapshot, roomBots, roomMusicSetLib, roomMusicRequest, roomMusicCfg, roomMusicFound, roomSessionConnect, roomSessionEnd, roomSessionOp, roomStats } from "../lib/core";
import type { Layout, LiveEvent } from "../lib/core";
import { startTikTok, type TikTokHandle, type TkInfo } from "./tiktok";
import { perfNew, perfPrio, perfTick, perfLag, perfPublic, perfGlobal, dbTimed, type RoomPerf } from "./perf";
/** حالة الربط للواجهة وروابط البث — ملاحظة المشرف (اسم المتغير ومكانه) لا تُرسل هنا بل تظهر في لوحة الإدارة */
const tkPublic = (i: TkInfo) => { const { admin, ...rest } = i; return { ...rest, server: !!admin }; };

type Client = WebSocket & { room?: string; canEdit?: boolean; alive?: boolean; b?: boolean };
type Room = ReturnType<typeof newRoom> & { clients: Set<Client>; layouts: Map<string, Layout>; tiktok?: TikTokHandle; gifts?: any[]; dirty?: boolean; closeTimer?: any };

export type HubOptions = {
  authorize(room: string, key: string | undefined): Promise<boolean>;
  /** يعيد حالة الغرفة المحفوظة: السبثون والمؤقتات وسجل الهدايا وآخر العمليات */
  loadRoom?(room: string): Promise<{ C?: any; H?: any[]; logs?: any[]; DN?: any; bots?: { cfg: any; ctx: any } | null } | null>;
  saveClock?(room: string, C: any): Promise<void>;
  saveLogs?(room: string, logs: any[]): Promise<void>;
  persistGift?(room: string, e: { k: string; name: string; av: string; v: number; c: number; t: number }): Promise<void>;
  persistLayout?(room: string, layout: Layout): Promise<void>;
  /** إدارة الشات على المنصة الأصلية عبر الربط الرسمي (YouTube/Twitch/Kick). TikTok لا يدعم ذلك. */
  moderate?(room: string, a: { act: string; platform: string; uid: string; name?: string; msgId?: string; sec?: number }): Promise<{ ok: boolean; error?: string }>;
  onLiveStatus?(room: string, live: boolean, text: string): void;
  onNotify?(room: string, m: any): void;
  onReport?(room: string, report: any): void;
  onDonationDispatch?(room: string, ev: any, info: { dup: boolean; overlays: number }): void;
  /** مكتبة الأغاني (بيانات فقط) من قاعدة البيانات عند تحميل الغرفة */
  loadMusic?(room: string): Promise<any[]>;
  /** رد بوت يجب إرساله في شات المنصة نفسها (YouTube / Twitch / Kick) */
  onChatReply?(room: string, platform: string, text: string): void;
  /** بحث YouTube لطلب أغنية من الشات (غير متزامن) */
  ytFind?(q: string, opts: { maxDurSec: number; region: string }): Promise<any>;
  ttsSynth?(it: any): Promise<{ ok: boolean; url?: string; ms?: number; error?: string }>;
};

/** الحفظ فقط: حالة الغرفة + قائمة هدايا TikTok (لا تُرسل مع كل تحديث للروابط) */
/** يضيف/يحدّث هدية في كتالوج الغرفة من حدث حقيقي — لا يستبدل بيانات صحيحة بأخرى ناقصة */
function seenGift(r: any, e: any): boolean {
  const name = e.gift && e.gift !== "هدية" ? String(e.gift) : "", img = /^https:\/\//.test(String(e.image || "")) ? String(e.image) : "", dia = +e.diamonds > 0 ? +e.diamonds : 0;
  if (!name && !img) return false;
  r.gifts = Array.isArray(r.gifts) ? r.gifts : [];
  const g = r.gifts.find((x: any) => String(x.id) === String(e.giftId));
  if (!g) { r.gifts.push({ id: e.giftId, name: name || "هدية #" + e.giftId, diamonds: dia, image: img, seen: Date.now() }); }
  else { let ch = false; if (!g.image && img) { g.image = img; ch = true; } if ((!g.name || /^هدية #/.test(g.name)) && name) { g.name = name; ch = true; } if (!(+g.diamonds > 0) && dia) { g.diamonds = dia; ch = true; } if (!ch) return false; }
  r.gifts.sort((a: any, b: any) => (+a.diamonds || 0) - (+b.diamonds || 0)); r.dirty = true;
  return true;
}
/** نسخة مضغوطة من بيانات البث الحالي (أعلى 3000 لكل قائمة) — تُحفظ مع معرّف الجلسة لتُستعاد بعد إعادة تشغيل الخادم */
const topN = (o: any, n = 3000) => { const a = Object.values(o || {}) as any[]; if (a.length <= n) return o || {}; a.sort((x, y) => (y.v || 0) - (x.v || 0)); const m: any = {}; for (const x of a.slice(0, n)) m[x.k] = x; return m; };
const compactD = (D: any) => ({ ...D, likes: topN(D.likes), gifts: topN(D.gifts), comments: topN(D.comments), interact: topN(D.interact), giftBy: {}, feed: (D.feed || []).slice(0, 30) });
const withCatalog = (r: any) => { const live = r.C?.live; const C: any = { ...r.C };
  if (r.gifts?.length) C.giftCatalog = { at: Date.now(), list: r.gifts };
  // بيانات البث (قد تكون كبيرة جداً في الإكسبلور): تُضغط مرة كل 10 ث على الأكثر ويُعاد استخدامها في الحفظات بينها
  if (live?.sid) { const now = Date.now(), c = r.ldC; if (!c || c.sid !== live.sid || now - c.at > 10000) r.ldC = { sid: live.sid, at: now, D: compactD(r.D) }; C.liveD = r.ldC; }
  return C; };
export function createHub(wss: WebSocketServer, opt: HubOptions) {
  const rooms = new Map<string, Room>();
  const loading = new Map<string, Promise<Room>>();

  function getRoom(id: string): Promise<Room> {
    const r = rooms.get(id); if (r) return Promise.resolve(r);
    if (!loading.has(id)) loading.set(id, (async () => {
      const room = Object.assign(newRoom(), { clients: new Set<Client>(), layouts: new Map<string, Layout>() }) as Room;
      const saved = await opt.loadRoom?.(id).catch(() => null);
      if (saved?.C) room.C = saved.C;
      if ((room.C as any)?.giftCatalog) { const gc = (room.C as any).giftCatalog; if (gc.list?.length) room.gifts = gc.list; delete (room.C as any).giftCatalog; } // آخر قائمة هدايا من TikTok حتى خارج البث
      // بيانات البث الحالي: تُستعاد فقط إذا كانت لنفس الجلسة (نفس معرّف الجلسة) — بيانات بث سابق لا تنتقل لبث جديد
      if ((room.C as any)?.liveD) { const ld = (room.C as any).liveD; delete (room.C as any).liveD; if (ld?.D && ld.sid && (room.C as any).live?.sid === ld.sid) room.D = { ...room.D, ...ld.D }; }
      if (saved?.H) room.H = saved.H;
      if (saved?.logs) room.logs = saved.logs;
      if (saved?.DN) room.DN = saved.DN;
      if (saved?.bots) roomBots(room as any, saved.bots.cfg, saved.bots.ctx);
      // المكتبة من قاعدة البيانات: طلبات الشات وصفحة الطلب تعمل حتى بعد إعادة تشغيل الخادم (كانت تضيع سابقاً)
      const lib = await opt.loadMusic?.(id).catch(() => null); if (lib) roomMusicSetLib(room as any, lib);
      // معرّفات الأحداث المحتسبة سابقاً: تمنع إعادة احتسابها بعد إعادة تشغيل الخادم
      for (const l of room.logs || []) if (l.eventId) room.seen.set(l.eventId, l.at);
      rooms.set(id, room); loading.delete(id); return room;
    })());
    return loading.get(id)!;
  }
  const send = (c: Client, m: unknown) => { if (c.readyState === 1) c.send(JSON.stringify(m)); };
  const broadcast = (r: Room, m: unknown) => { const s = JSON.stringify(m); r.clients.forEach(c => c.readyState === 1 && c.send(s)); };
  /* ---- معالجة الأحداث عالية الأداء ----
     الاستقبال منفصل عن المعالجة والعرض: كل حدث يدخل طابوراً بثلاث أولويات ويُعالج فوراً ضمن ميزانية وقت؛
     إذا وصلت دفعة ضخمة تُكمل المعالجة في الدورة التالية (setImmediate) فلا يتوقف اتصال TikTok ولا الـ WebSocket.
     لا يُحذف أي حدث من الطابور، والتكرار يمنعه المحرك (room.seen)، وفشل حدث واحد لا يوقف البقية. */
  const PUMP_MS = 12;
  const perfOf = (r: Room): RoomPerf => ((r as any).P ||= perfNew());
  const lanes = (r: Room): { ev: LiveEvent; at: number }[][] => ((r as any).inQ ||= [[], [], []]);
  const pendingOf = (r: Room) => { const L = (r as any).inQ; return L ? L[0].length + L[1].length + L[2].length : 0; };
  function ingest(id: string, r: Room, ev: LiveEvent) {
    const P = perfOf(r); P.recv++; P.win++; const ty = String((ev as any)?.type || "?"); P.by[ty] = (P.by[ty] || 0) + 1;
    lanes(r)[perfPrio(ty)].push({ ev, at: Date.now() }); const n = pendingOf(r); if (n > P.maxPending) P.maxPending = n;
    // الاستقبال لا ينتظر المعالجة: دفعة TikTok كاملة تدخل الطابور أولاً ثم تُعالج حسب الأولوية في الدورة التالية
    if (!(r as any).pumping && !(r as any).pumpS) { (r as any).pumpS = true; setImmediate(() => { (r as any).pumpS = false; if (!(r as any).pumping) pump(id, r); }); }
  }
  /** V15: قبل تجديد العدادات تُعالج كل الأحداث المستلمة سابقاً (تنتمي للدورة القديمة) — فلا يتسرب حدث قديم للدورة الجديدة ولا يضيع حدث */
  function drainNow(id: string, r: Room) {
    const L = lanes(r), P = perfOf(r); let n = 0;
    while (pendingOf(r) && n < 200000) { const q = L[0].length ? L[0] : L[1].length ? L[1] : L[2]; const it = q.shift(); if (!it) break; n++;
      try { if (dispatch(id, r, it.ev) === "dup") P.dup++; else P.done++; } catch (e: any) { P.failed++; } }
    return n;
  }
  function pump(id: string, r: Room) {
    const L = lanes(r), P = perfOf(r); (r as any).pumping = true; const t0 = performance.now();
    while (true) {
      // الأولوية للدعم ثم المتابعات ثم البقية — مع منع التجويع: حدث عادي ينتظر أكثر من 1.5 ث يُعالج قبل غيره
      const now = Date.now(); const q = L[2].length && now - L[2][0].at > 1500 ? L[2] : L[0].length ? L[0] : L[1].length ? L[1] : L[2];
      const it = q.shift(); if (!it) break;
      try { if (dispatch(id, r, it.ev) === "dup") P.dup++; else P.done++; }
      catch (e: any) { P.failed++; P.lastErr = `${(it.ev as any)?.type}: ${String(e?.message || e).slice(0, 160)}`; P.lastErrAt = now; if (now - ((r as any).errLogAt || 0) > 10000) { (r as any).errLogAt = now; console.error("[hub] event failed", P.lastErr); } }
      perfLag(P, Date.now() - it.at);
      if (performance.now() - t0 > PUMP_MS && pendingOf(r)) { setImmediate(() => pump(id, r)); return; } // إفساح المجال للشبكة ثم المتابعة
    }
    (r as any).pumping = false;
  }
  /** البث للواجهات: الروابط الحديثة تستلم دفعات (رسالة واحدة لكل 40ms، أو 100ms في وضع الإكسبلور) بنفس الترتيب — بدون دمج للبيانات.
      الروابط القديمة (قبل التحديث) تستلم كل رسالة منفردة كما كانت */
  function bcast(r: Room, m: any) {
    const s = JSON.stringify(m); let anyB = false;
    r.clients.forEach(c => { if (c.readyState !== 1) return; if (c.b) anyB = true; else c.send(s); });
    if (!anyB) return; const Q: (string | null)[] = ((r as any).outQ ||= []);
    if (m.t === "stats") { const i = (r as any).outStats; if (i != null && i < Q.length) Q[i] = null; (r as any).outStats = Q.length; } // الإحصائيات حالة كاملة: آخر نسخة تكفي
    Q.push(s); if (Q.length >= 400) return flushOut(r);
    if (!(r as any).outT) (r as any).outT = setTimeout(() => flushOut(r), perfOf(r).explore ? 100 : 40);
  }
  function flushOut(r: Room) {
    clearTimeout((r as any).outT); (r as any).outT = 0; const Q: (string | null)[] = (r as any).outQ; (r as any).outStats = null; if (!Q || !Q.length) return;
    (r as any).outQ = []; const list = Q.filter(Boolean) as string[]; if (!list.length) return; const s = '{"t":"batch","ms":[' + list.join(",") + "]}";
    const P = perfOf(r); P.batches++; P.sent += list.length; r.clients.forEach(c => c.readyState === 1 && c.b && c.send(s));
  }

  /** نشر نتائج المحرك + الحفظ */
  function commit(id: string, r: Room, res: { out: any[]; logs: any[] }) {
    for (const m of res.out) {
      // طلب أغنية يحتاج بحث YouTube: لا يُبث — يُبحث على الخادم ثم تُضاف النتيجة للقائمة ويُبث الرد
      if (m.t === "musicsearch") { const find = opt.ytFind ? opt.ytFind(m.q, m.cfg) : Promise.resolve({ ok: false, message: "البحث في YouTube غير متاح على هذا الخادم" });
        find.catch(() => ({ ok: false, message: "تعذر البحث في YouTube" })).then(yr => commit(id, r, { out: roomMusicFound(r as any, m, yr, Date.now()).out, logs: [] })); continue; }
      // إدارة الشات على المنصة الأصلية: لا تُبث — تُنفَّذ عبر الربط الرسمي فقط (الخادم يتحقق من الربط والصلاحيات) والنتيجة الحقيقية للوحة
      // V28.1 صوت بطوط: التوليد على الخادم (المفتاح لا يغادره) ثم التشغيل في رابط بث واحد فقط (المشغّل المختار) — والتجربة للوحة التحكم فقط
      if (m.t === "ttsreq") { const it = m.it || {}; const run = opt.ttsSynth ? opt.ttsSynth(it) : Promise.resolve({ ok: false, error: "خدمة الصوت غير متاحة على هذا الخادم" });
        run.catch((e: any) => ({ ok: false, error: String(e?.message || e) })).then((res: any) => {
          if (it.local) { const s = JSON.stringify({ t: "ttspv", id: it.id, ok: !!res.ok, url: res.url, error: res.error, text: it.text, blocked: !!it.blocked, reason: it.reason || "" }); r.clients.forEach(c => c.readyState === 1 && c.canEdit && c.send(s)); return; }
          commit(id, r, roomTtsOp(r as any, { target: "tts", op: res.ok ? "synthok" : "synthfail", id: it.id, url: res.url, ms: res.ms, why: res.error }, Date.now()));
          if (res.ok && audTtsOk(audCtl((r as any).botCfg?.sounds?.ctl), it.kind)) bcast(r, { t: "tts", pid: (r as any).TTSP?.pid || "", it: { id: it.id, kind: it.kind || "", url: res.url, ms: res.ms, timing: it.timing || "now", delay: it.delay || 0, alertId: it.alertId || "", vol: it.vol ?? .9, duck: it.duck || null, prio: it.prio || 0, test: !!it.test } });
        }); continue; }
      if (m.t === "ttsq") { const s = JSON.stringify(m); r.clients.forEach(c => c.readyState === 1 && c.canEdit && c.send(s)); continue; } // أسماء ورسائل الداعمين للوحة التحكم فقط
      if (m.t === "modnative") { const a = m.a; const run = opt.moderate ? opt.moderate(id, a) : Promise.resolve({ ok: false, error: "الإدارة على المنصات غير متاحة على هذا الخادم" });
        run.catch((e: any) => ({ ok: false, error: String(e?.message || e).slice(0, 160) })).then((res: any) => { const s = JSON.stringify({ t: "modres", a, ok: !!res?.ok, error: res?.error || "", local: true }); r.clients.forEach(c => c.readyState === 1 && c.canEdit && c.send(s)); }); continue; }
      bcast(r, m); if (m.t === "notify") opt.onNotify?.(id, m); if (m.t === "report") opt.onReport?.(id, m.report); if (m.t === "bot") for (const it of m.items || []) if (it.chat && it.text) opt.onChatReply?.(id, it.chat, it.text); }
    if (res.out.some(m => m.t === "session")) (r as any).ldC = null;
    if (res.out.some(m => m.t === "clock" || m.t === "glog" || m.t === "session")) { r.dirty = true; } else if (res.out.some(m => m.t === "stats")) (r as any).dirtyD = true; // glog: حالة سلاسل الهدايا + سجل الهدايا تُحفظ مع حالة السبثون
    if (res.logs.length) opt.saveLogs?.(id, res.logs).catch(() => {});
  }
  /** تشخيص الشات لكل منصة: استقبال ← الاسم ← النص ← الخادم ← البث للواجهات (أعداد وأسباب فقط — بدون نصوص المحادثات) */
  function chatDiagIn(r: any, ev: any) {
    const D = (r.chatDiag ||= {}); const P = (D[ev.platform || "tiktok"] ||= { recv: 0, name: 0, text: 0, emote: 0, empty: 0, sent: 0, dup: 0, field: "", fail: "", failAt: 0, okAt: 0 });
    P.recv++; const nm = String(ev.user?.name ?? ev.user?.id ?? "").trim(); const tx = String(ev.text ?? "").trim(); const em = Array.isArray(ev.emotes) && ev.emotes.length > 0;
    if (nm) P.name++; else { P.fail = "وصل الحدث بدون اسم مرسل"; P.failAt = Date.now(); }
    if (tx) { P.text++; P.field = ev.diag?.field || P.field || "text"; } else if (em) P.emote++;
    else { P.empty++; P.fail = "وصل الحدث بدون نص رسالة" + (ev.diag?.keys ? ` — الحقول المتاحة: ${String(ev.diag.keys).slice(0, 300)}` : ""); P.failAt = Date.now(); console.log(`[chat] ${ev.platform || "tiktok"} empty message keys=${ev.diag?.keys ?? "?"}`); }
    return P;
  }
  function dispatch(id: string, r: Room, ev: LiveEvent) {
    const cd = (ev as any).type === "comment" ? chatDiagIn(r, ev) : null;
    const before = r.H.length;
    // اسم/صورة الهدية من قائمة هدايا TikTok الحقيقية إن لم يرسلها الحدث (بالمعرّف فقط — لا نخمّن)
    if (ev.type === "gift" && r.gifts?.length && (ev as any).giftId != null) { const g = r.gifts.find((x: any) => String(x.id) === String((ev as any).giftId));
      if (g) { const e: any = ev; if (!e.gift || e.gift === "هدية") e.gift = g.name; if (!e.image && g.image) e.image = g.image; if (!(+e.diamonds > 0) && +g.diamonds > 0) { e.diamonds = +g.diamonds; e.value = e.diamonds * Math.max(1, +e.count || 1); } } }
    // كتالوج الصور الحقيقية: كل هدية تصل من TikTok (اتصال حقيقي، ليست تجربة) تُحفظ بصورتها واسمها وقيمتها كما أرسلها TikTok
    if (ev.type === "gift" && !(ev as any).sim && !(ev as any).test && (ev as any).streak && (ev as any).giftId != null && seenGift(r, ev as any)) broadcast(r, { t: "gifts", gifts: r.gifts });
    if (ev.type === "reset" || ev.type === "shuffle") (r as any).ldC = null; // تصفير يدوي: الحفظ التالي يكتب البيانات الجديدة فوراً
    const res = roomEvent(r, ev, Date.now());
    if (cd) { if (res.out.some((m: any) => m.t === "event" && m.ev?.type === "comment")) { cd.sent++; cd.okAt = Date.now(); } else if ((res as any).dup) cd.dup++; }
    if (!(res as any).dup && !(res as any).stale && !(res as any).bad) (r as any).dirtyD = true;
    if ((res as any).dup) { if (ev.type === "donation") opt.onDonationDispatch?.(id, ev, { dup: true, overlays: 0 }); return "dup"; }
    if (ev.type === "donation") { const ov = [...r.clients].filter(c => c.readyState === 1 && !c.canEdit).length; (r as any).lastDon = { id: ev.id, at: Date.now(), test: !!(ev as any).test, overlays: ov, acks: new Set() }; opt.onDonationDispatch?.(id, ev, { dup: false, overlays: ov }); }
    // أحداث التجربة لا تدخل سجل الهدايا الحقيقي في قاعدة البيانات
    if (ev.type === "gift" && !(ev as any).sim && r.H.length > before) opt.persistGift?.(id, r.H[r.H.length - 1]).catch(() => {});
    commit(id, r, res); return "ok";
  }

  wss.on("connection", (ws: Client) => {
    ws.alive = true;
    ws.on("pong", () => (ws.alive = true));
    ws.on("error", e => console.error("[ws]", (e as any)?.code || e?.message));
    ws.on("message", async raw => {
      let m: any; try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m || typeof m !== "object") return;
      if (m.t === "join" && typeof m.room === "string" && m.room.length >= 6 && m.room.length <= 80) {
        if (ws.room) rooms.get(ws.room)?.clients.delete(ws);
        const r = await getRoom(m.room);
        clearTimeout(r.closeTimer);
        ws.room = m.room;
        ws.canEdit = await opt.authorize(m.room, m.key).catch(() => false);
        ws.b = m.b === 1; // يدعم استلام الدفعات
        flushOut(r); // الأحداث المعلقة تصل للآخرين قبل اللقطة — فلا تُحتسب مرتين عند العميل الجديد
        r.clients.add(ws);
        send(ws, roomSnapshot(r, Date.now())); // لقطة كاملة: لا تكرار احتساب بعد إعادة الاتصال
        r.layouts.forEach(layout => send(ws, { t: "layout", layout }));
        if (r.gifts) send(ws, { t: "gifts", gifts: r.gifts });
        send(ws, { t: "status", live: !!r.tiktok?.connected, canEdit: ws.canEdit, ...(r.tiktok ? { tk: tkPublic(r.tiktok.info), text: r.tiktok.info.text } : {}) }); // حالة الربط الحالية بعد إعادة تحميل الواجهة
        return;
      }
      if (m.t === "hb") return send(ws, { t: "hb", now: Date.now() }); // نبضة من رابط OBS/LIVE Studio لاكتشاف الانقطاع
      // تأكيد استلام من رابط البث: يثبت أن تحديث الدعم وصل فعلاً للمصدر (لوحة «فحص اتصال الدونيشن»)
      if (m.t === "ack" && ws.room && typeof m.id === "string") { const r = rooms.get(ws.room); if (r && (r as any).lastDon && (r as any).lastDon.id === m.id) { (r as any).lastDon.acks.add(ws); (r as any).lastDon.goal = m.goal ?? (r as any).lastDon.goal; } return; }
      if (!ws.room) return;
      const id = ws.room, r = rooms.get(id)!;
      // مشغل الأغاني (رابط OBS للقراءة فقط): يُسمح فقط بتقارير حالته — تولّي التشغيل، الحالة، الانتهاء، الخطأ
      if (m.t === "mplayer" && ["claim", "pstate", "pended", "perror"].includes(m.op)) { if (r) commit(id, r, roomClockOp(r, { target: "music", op: m.op, pid: m.pid, kind: m.kind, qid: m.qid, status: m.status, pos: m.pos, why: m.why, embed: !!m.embed, force: ws.canEdit ? !!m.force : false }, Date.now())); return; }
      // مشغّل صوت بطوط في رابط البث: إعلان القدرة (واحد فقط يشغّل) وحالة التشغيل
      if (m.t === "ttsp" && ["claim", "pstate"].includes(m.op)) { if (r) commit(id, r, roomTtsOp(r as any, { target: "tts", op: m.op, pid: String(m.pid || ""), id: m.id, st: m.st }, Date.now())); return; }
      if (!ws.canEdit) return send(ws, { t: "status", text: "هذا الاتصال للقراءة فقط" });
      // «مزامنة الهدف»: لقطة كاملة جديدة لكل روابط البث المتصلة (نفس القيمة في كل مكان)
      if (m.t === "resync") { const r = rooms.get(ws.room); if (r) { flushOut(r); const snap = roomSnapshot(r, Date.now()); r.clients.forEach(c => send(c, snap)); r.layouts.forEach(layout => r.clients.forEach(c => send(c, { t: "layout", layout }))); send(ws, { t: "status", text: `🔄 تمت المزامنة مع ${[...r.clients].filter(c => !c.canEdit).length} رابط بث` }); } return; }

      if (m.t === "sim" && m.ev) {
        m.ev.sim = true; delete m.ev.verified; // «مؤكد» يأتي من الخادم فقط (خدمة الدونيشن) — لا من المتصفح
        // التبرعات من لوحة التجربة تُعلَّم تجريبية دائماً ولا تُحفظ في قاعدة البيانات
        if (m.ev.type === "donation") { m.ev.test = true; m.ev.provider = "test"; m.ev.id = "test:" + String(m.ev.id || Date.now()); }
        if (m.ev.type === "donation_refund" && !String(m.ev.id || "").startsWith("test:") && !String(m.ev.id || "").startsWith("sim_")) return;
        return ingest(id, r, m.ev);
      }
      // عرض فوري (حساب عند الطلب...) يُبث لكل روابط الغرفة
      if (m.t === "fx" && m.fx && typeof m.fx.kind === "string") { const f = m.fx; return broadcast(r, { t: "fx", fx: { kind: String(f.kind).slice(0, 20), accountId: String(f.accountId ?? "").slice(0, 40), at: +f.at || Date.now(), until: Math.min(+f.until || 0, Date.now() + 120000) } }); }
      // تجربة التراكبات: عرض فقط لروابط الغرفة — لا تمر على محرك البيانات ولا تُحفظ في أي قائمة أو إحصائية
      if (m.t === "kitdemo" && m.ev && typeof m.ev.type === "string") { const e = m.ev, u = e.user || {}; const str = (v: any, n: number) => String(v ?? "").slice(0, n);
        return broadcast(r, { t: "kitdemo", wid: str(m.wid, 60), ev: { type: str(e.type, 16), id: "demo:" + Date.now(), test: true, user: { id: str(u.id, 60), name: str(u.name, 40), avatar: /^(https:|\/|data:image\/svg)/.test(str(u.avatar, 4000)) ? str(u.avatar, 4000) : "" }, gift: str(e.gift, 40), image: /^(https:|\/)/.test(str(e.image, 500)) ? str(e.image, 500) : "", count: Math.max(1, Math.min(9999, +e.count || 1)), value: Math.max(0, Math.min(1e6, +e.value || 0)), ...(e.type === "alertdemo" ? { alertId: str(e.alertId, 80), screen: str(e.screen, 60), text: str(e.text, 120), dur: Math.max(0, Math.min(600, +e.dur || 0)) } : {}) } }); }
      // بطوط ستوديو: تجربة أليرت داخل معاينة البرنامج فقط — النتيجة ترجع لهذا الاتصال وحده (لا تُبث لروابط البث ولا تُحتسب)
      if (m.t === "studio-sim" && m.ev && typeof m.ev.type === "string") {
        const e = m.ev, now = Date.now(); if (!["gift", "donation", "like", "follow", "subscribe", "comment", "share"].includes(e.type)) return;
        const pick = (res: any) => ((res && res.out) || []).filter((x: any) => x && x.t === "alert").flatMap((x: any) => x.items || []);
        let items: any[] = []; try { items = pick(roomClockOp(r, { target: "alerts", op: "trigsim", ev: e }, now)); } catch {}
        if (!items.length && e.type === "donation") { try { items = pick(roomClockOp(r, { target: "alerts", op: "testdon", amount: +e.amount || 25, currency: String(e.currency || "USD"), name: String(e.name || ""), message: String(e.message || "") }, now)); } catch {} }
        return send(ws, { t: "studio-alert", rid: String(m.rid || "").slice(0, 40), type: String(e.type), items });
      }
      if (m.t === "clock-op" && typeof m.target === "string" && typeof m.op === "string") return commit(id, r, roomClockOp(r, m, Date.now()));
      // V27.2 اختصارات الكيبورد (من المتصفح أو تطبيق ويندوز عبر لوحة التحكم المصرّح لها): التنفيذ هنا على الخادم بالتسلسل
      if (m.t === "hk" && typeof m.combo === "string") return commit(id, r, roomHotkey(r as any, m, Date.now()));
      // جلسات البث من لوحة التحكم: إعدادات التصفير، «تصفير التكبيس الآن»، «بدء جلسة بث جديدة»
      if (m.t === "chatdiag-get") return send(ws, { t: "chatdiag", D: (r as any).chatDiag || {} });
      if (m.t === "session-op" && typeof m.op === "string") {
        if (["reset", "resetNow", "newSession"].includes(m.op)) drainNow(id, r);
        const res = roomSessionOp(r as any, m, Date.now()); commit(id, r, res);
        if ((res as any).reset15) { flushOut(r); (r as any).savedAt = 0; r.dirty = true; } // يصل لكل الروابط فوراً ويُحفظ في الدورة التالية (لا تعود الأرقام القديمة بعد إعادة التشغيل)
        return;
      }
      if (m.t === "layout" && m.layout && typeof m.layout.id === "string" && Array.isArray(m.layout.widgets)) {
        r.layouts.set(m.layout.id, m.layout);
        // البوتات تعمل هنا فقط (مصدر واحد) — الإعدادات والسياق من آخر تخطيط أرسلته لوحة التحكم
        if (m.layout.bots && typeof m.layout.bots === "object") roomBots(r as any, m.layout.bots, { layout: m.layout, socials: m.layout.socials, donCfg: m.layout.donCfg });
        broadcast(r, { t: "layout", layout: m.layout });
        opt.persistLayout?.(id, m.layout).catch(() => {});
        return;
      }
      if (m.t === "tiktok" && typeof m.username === "string") {
        const username = m.username.replace(/^@/, "").trim();
        if (!/^[\w.]{2,40}$/.test(username)) return send(ws, { t: "status", text: "اسم مستخدم غير صالح" });
        // منع التكرار: نفس الحساب قيد الاتصال/الانتظار/متصل ← لا طلب توقيع جديد (ضغط متكرر أو إعادة تحميل الواجهة)
        const cur = r.tiktok;
        if (cur && cur.username.toLowerCase() === username.toLowerCase() && ["connecting", "waiting", "connected"].includes(cur.info.state)) {
          console.log(`[tiktok] duplicate start ignored @${username} room=${id.slice(0, 6)}… state=${cur.info.state}`);
          return send(ws, { t: "status", live: cur.connected, text: cur.info.text, tk: tkPublic(cur.info), dup: true });
        }
        console.log(`[tiktok] start @${username} room=${id.slice(0, 6)}… canEdit=${ws.canEdit}`);
        r.tiktok?.stop();
        let h: TikTokHandle | undefined;
        const it0: any = m.intent && typeof m.intent === "object" ? m.intent : null;
        const intent = it0 && ["new", "keep", "custom"].includes(it0.mode) ? { mode: it0.mode, keys: Array.isArray(it0.keys) ? it0.keys.map(String).slice(0, 20) : undefined } : null;
        h = r.tiktok = startTikTok(username, {
          onEvent: ev => { if (h && r.tiktok !== h) return; ingest(id, r, ev); }, // أحداث اتصال قديم بعد استبداله لا تصل للجلسة الحالية
          onGifts: gifts => { r.gifts = gifts; r.dirty = true; broadcast(r, { t: "gifts", gifts }); }, // قائمة هدايا TikTok الحقيقية: تُحفظ مع حالة الغرفة (خارج البث المرسل للروابط)
          onFollowers: n => commit(id, r, roomClockOp(r, { target: "followers", op: "official", platform: "tiktok", value: n, source: "tiktok_live" }, Date.now())),
          onStats: s => { if (h && r.tiktok !== h) return; commit(id, r, roomStats(r as any, "tiktok", s, Date.now())); },
          onStatus: (live, text, info) => {
            if (h && r.tiktok !== h) return; // اتصال قديم بعد الإيقاف أو الاستبدال
            const was = r.live;
            broadcast(r, { t: "status", live, text, ...(info ? { tk: tkPublic(info) } : {}) });
            // جلسات البث: roomId مختلف = بث جديد (تصفير بيانات الجلسة)، نفس roomId = إعادة اتصال (استمرار) — الانقطاع وحده لا يصفّر شيئاً
            if (info?.state === "connected") { const itx = (h as any).intent; (h as any).intent = null; if (itx && itx.mode !== "keep") drainNow(id, r); // اختيار الاتصال يُطبق مرة واحدة — إعادة الاتصال التلقائية بعد انقطاع لا تصفّر
              const sr = roomSessionConnect(r as any, info.liveRoomId ?? null, Date.now(), { startAt: info.liveStartAt, intent: itx }); if ((sr as any).reset15) { (r as any).savedAt = 0; } if ((sr as any).act !== "same") console.log(`[session] ${id.slice(0, 6)}… ${(sr as any).act} roomId=${info.liveRoomId ?? "?"}`); commit(id, r, sr); }
            if (info?.ended) commit(id, r, roomSessionEnd(r as any, Date.now(), "stream_end"));
            if (was && !live) commit(id, r, roomStats(r as any, "tiktok", { offline: true }, Date.now()));
            if (was !== live) commit(id, r, roomLive(r, live, Date.now())); // إيقاف/استكمال السبثون تلقائياً حسب الإعداد
            opt.onLiveStatus?.(id, live, text);
          },
        });
        (h as any).intent = intent;
        return;
      }
      if (m.t === "tiktok-stop") {
        r.tiktok?.stop(); r.tiktok = undefined; // يلغي أي إعادة محاولة أو انتظار
        broadcast(r, { t: "status", live: false, text: "تم إيقاف الربط", tk: { state: "stopped", username: "", attempt: 0, maxAttempts: 0, text: "تم إيقاف الربط", at: Date.now() } });
        if (r.live) commit(id, r, roomLive(r, false, Date.now()));
      }
    });
    ws.on("close", () => {
      if (!ws.room) return;
      const id = ws.room, r = rooms.get(id); if (!r) return;
      r.clients.delete(ws);
      if (r.clients.size === 0) r.closeTimer = setTimeout(() => {
        if (r.clients.size) return;
        r.tiktok?.stop();
        if (r.dirty) dbTimed(opt.saveClock?.(id, withCatalog(r))).catch(() => {});
        rooms.delete(id);
      }, 10 * 60 * 1000);
    });
  });

  // ساعة الخادم: انتهاء السبثون/المؤقتات + البدء المجدول + حفظ الحالة
  let tickN = 0;
  const tick = setInterval(() => {
    const now = Date.now(); tickN++; const G = tickN % 2 === 0 ? perfGlobal() : null;
    rooms.forEach((r, id) => {
      try { commit(id, r, roomTick(r, now)); } catch (e: any) { console.error("[hub] tick", e?.message); }
      const P = perfOf(r);
      const chg = perfTick(P, pendingOf(r), now); (r as any).explore = P.explore; // مكتبة الأصوات: تجميع الأصوات الخفيفة عند الضغط
      if (chg) { broadcast(r, { t: "perf", explore: P.explore }); console.log(`[perf] room=${id.slice(0, 6)}… explore=${P.explore} rate=${P.rate}/s pending=${P.pending}`); }
      // بيانات البث (تكبيس/دعم) تتغير كثيراً: تُحفظ كل 15 ثانية على الأكثر لتتحمل إعادة تشغيل الخادم
      if (!r.dirty && (r as any).dirtyD && now - ((r as any).savedAt || 0) > 15000) r.dirty = true;
      // حالة السبثون/المؤقتات: حفظ كل 3 ث على الأكثر (كان كل ثانية أثناء الهدايا — ضغط كبير على قاعدة البيانات في الإكسبلور)
      if (r.dirty && now - ((r as any).savedAt || 0) >= 3000 && !(r as any).saving) { r.dirty = false; (r as any).dirtyD = false; (r as any).savedAt = now; (r as any).saving = true;
        dbTimed(opt.saveClock?.(id, withCatalog(r))).catch(() => { r.dirty = true; }).finally(() => { (r as any).saving = false; }); }
      // لوحة «مراقبة الأداء»: للوحات التحكم فقط (أرقام فقط)
      if (G) { const eds = [...r.clients].filter(c => c.readyState === 1 && c.canEdit); if (eds.length) { const tk = r.tiktok?.info;
        const s = JSON.stringify(perfPublic(P, { state: tk?.state || "stopped", live: !!r.tiktok?.connected, text: tk?.text }, { overlays: [...r.clients].filter(c => c.readyState === 1 && !c.canEdit).length, dashboards: eds.length }, G, now));
        eds.forEach(c => c.send(s)); } }
    });
  }, 1000);
  const ping = setInterval(() => wss.clients.forEach((c: Client) => { if (!c.alive) return c.terminate(); c.alive = false; c.ping(); }), 30000);
  wss.on("close", () => { clearInterval(ping); clearInterval(tick); });

  /** للتشخيص: عدد روابط البث (قراءة فقط) واللوحات المتصلة بالغرفة */
  function stats(room: string) { const r = rooms.get(room); if (!r) return { loaded: false, overlays: 0, dashboards: 0 }; const cs = [...r.clients].filter(c => c.readyState === 1); const ld = (r as any).lastDon; return { loaded: true, overlays: cs.filter(c => !c.canEdit).length, dashboards: cs.filter(c => c.canEdit).length, donations: (r.DN?.list || []).filter((d: any) => !d.test).length, lastDon: ld ? { id: ld.id, at: ld.at, test: ld.test, sentTo: ld.overlays, confirmed: [...ld.acks].filter((c: any) => c.readyState === 1).length, goal: ld.goal ?? null } : null }; }
  /** طلب أغنية من صفحة المشاهد: يحمّل الغرفة إن لزم، يطبق القيود، ويبث القائمة لكل الروابط فوراً */
  async function musicRequest(room: string, trackId: string, user: { id: string; name: string }) {
    const r = await getRoom(room); const res = roomMusicRequest(r as any, trackId, user, Date.now());
    commit(room, r, { out: res.out, logs: [] }); return res.res;
  }
  /** تحديث المكتبة بعد رفع/حذف أغنية */
  function musicLib(room: string, lib: any[]) { const r = rooms.get(room); if (r) roomMusicSetLib(r as any, lib); }
  function musicState(room: string) { const r = rooms.get(room); return r ? (r.C as any)?.music || null : null; }
  /** حالة القائمة + الإعدادات الفعلية للغرفة (لصفحة الطلب العامة) */
  async function musicInfo(room: string) { const r = await getRoom(room); return { M: (r.C as any)?.music || null, cfg: roomMusicCfg(r as any) }; }
  /** أرقام المشاهدين من موصلات المنصات المصرح بها (YouTube/Twitch/Kick) */
  const liveStats = (room: string, platform: string, data: any) => { const r = rooms.get(room); if (r) commit(room, r, roomStats(r as any, platform, data, Date.now())); };
  /** القوائم المتناوبة من خارج لوحة التحكم (Stream Deck / رابط تحكم): نفس عملية لوحة التحكم */
  async function rotCmd(room: string, wid: string, op: string, item?: string) { const r = await getRoom(room); const res = roomClockOp(r as any, { target: "rot", wid, op, item }, Date.now()); if (!res.out.length) return false; commit(room, r, res); return true; }
  return { rotCmd, rooms, stats, liveStats, musicRequest, musicLib, musicState, musicInfo, dispatch: (room: string, ev: LiveEvent) => { const r = rooms.get(room); if (r) ingest(room, r, ev); else if (ev.type === "donation") opt.onDonationDispatch?.(room, ev, { dup: false, overlays: 0 }); } };
}
