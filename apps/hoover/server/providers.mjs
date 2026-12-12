// مزودات البث: TikTok LIVE (عبر مزود مُدار يختاره صانع المحتوى — لا توجد واجهة رسمية عامة) و Streamlabs (Socket API الرسمي)
import { WebSocket } from 'ws';

const str = (v, n = 120) => (v === undefined || v === null || v === '' ? undefined : String(v).slice(0, n));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const httpsUrl = (v) => {
  const s = Array.isArray(v) ? v[0] : typeof v === 'object' && v ? (v.url?.[0] ?? v.urls?.[0] ?? v.url_list?.[0]) : v;
  return typeof s === 'string' && /^https:\/\//.test(s) ? s.slice(0, 700) : undefined;
};

/** صيغة {event, data} المتوافقة مع TikTok-Live-Connector (وتستخدمها مزودات مُدارة مثل TikTool) */
export function normalizeTlc(event, d) {
  if (!d || typeof d !== 'object') return null;
  const u = d.user && typeof d.user === 'object' ? d.user : d;
  const user = {
    id: str(u.userId ?? u.id ?? d.senderUserId ?? u.uniqueId ?? 'unknown', 64),
    name: str(u.nickname || u.uniqueId || d.nickname || d.uniqueId || 'مشاهد', 40),
    avatarUrl: httpsUrl(u.profilePictureUrl ?? u.profilePicture ?? d.profilePictureUrl),
  };
  const at = num(d.createTime ?? d.timestamp, Date.now());
  const occurredAt = at < 1e12 ? at * 1000 : at;
  const baseId = str(d.msgId ?? d.messageId ?? d.transactionId ?? d.eventId, 80);
  if (event === 'gift') {
    const giftId = str(d.giftId ?? d.gift?.id, 32) ?? 'gift';
    const streak = Number(d.giftType ?? d.gift?.type) === 1;
    const count = Math.max(1, num(d.repeatCount, 1));
    const streakId = streak ? `${user.id}:${giftId}:${str(d.groupId, 32) ?? ''}` : undefined;
    return {
      id: `tiktok:gift:${baseId ?? `${streakId ?? user.id}:${occurredAt}`}:${count}`,
      platform: 'tiktok',
      type: 'gift',
      user,
      occurredAt,
      gift: {
        id: giftId,
        name: str(d.giftName ?? d.gift?.name, 60) ?? giftId,
        count,
        unitValue: Math.max(0, num(d.diamondCount ?? d.gift?.diamondCount, 1)),
        imageUrl: httpsUrl(d.giftPictureUrl ?? d.gift?.image ?? d.giftImage),
        streakId,
        streakEnd: streak ? Boolean(d.repeatEnd) : undefined,
      },
    };
  }
  if (event === 'like') return { id: `tiktok:like:${baseId ?? `${user.id}:${occurredAt}:${num(d.totalLikeCount ?? d.totalLikes)}`}`, platform: 'tiktok', type: 'like', user, occurredAt, likes: Math.max(1, num(d.likeCount, 1)) };
  if (event === 'chat') return { id: `tiktok:chat:${baseId ?? `${user.id}:${occurredAt}`}`, platform: 'tiktok', type: 'comment', user, occurredAt, text: str(d.comment, 200) ?? '' };
  if (event === 'follow' || (event === 'social' && /follow/i.test(String(d.displayType ?? d.label ?? '')))) return { id: `tiktok:follow:${user.id}`, platform: 'tiktok', type: 'follow', user, occurredAt };
  if (event === 'share' || event === 'social') return { id: `tiktok:share:${baseId ?? `${user.id}:${occurredAt}`}`, platform: 'tiktok', type: 'share', user, occurredAt };
  if (event === 'member') return { id: `tiktok:join:${user.id}:${Math.floor(occurredAt / 60000)}`, platform: 'tiktok', type: 'join', user, occurredAt };
  return null;
}

export const TIKTOK_PROVIDERS = {
  central: { name: 'ربط المنصة (يوزر فقط)' },
};
export const TIKTOOL_WS = () => process.env.TIKTOOL_WS_BASE || 'wss://api.tik.tools';
export const TIKTOOL_API = () => process.env.TIKTOOL_API_BASE || 'https://api.tik.tools';
const OFFLINE_RE = /offline|not\s*live|no\s*live|live\s*(has\s*)?ended|not\s*currently\s*live|room.*(not|no).*(found|exist)|user_not_live|LIVE_NOT_FOUND/i;
const LIMIT_RE = /limit|quota|too\s*many|concurren|429/i;
const AUTH_RE = /api\s*key|unauthor|forbidden|invalid\s*key|401|403/i;

/**
 * اتصال TikTok LIVE لصانع محتوى واحد باليوزر فقط — عبر مزود الربط المُدار (TikTool) بمفتاح المنصة المركزي.
 * - لا «CONNECTED – LIVE» إلا بعد تأكيد المزود الانضمام للبث أو وصول حدث حقيقي.
 * - إذا كان الحساب غير مباشر: «بانتظار بدء البث» مع إعادة محاولة تلقائية بلا توقف.
 * - انقطاع الإنترنت أو انتهاء مدة الجلسة لدى المزود: إعادة اتصال تلقائية.
 */
export class TikTokConnection {
  constructor(onEvent, onStatus, opts = {}) {
    this.onEvent = onEvent;
    this.onStatus = onStatus;
    this.getKey = opts.getKey ?? (async () => null);
    this.activeDelay = opts.activeDelay ?? (() => 30_000);
    this.log = opts.log ?? (() => undefined);
    this.status = { state: 'idle', live: false };
    this.ws = null;
    this.closed = true;
    this.retry = 0;
    this.attempt = 0;
  }
  set(patch) {
    const prev = this.status;
    this.status = { ...this.status, ...patch, at: Date.now() };
    if (prev.state !== this.status.state || prev.live !== this.status.live) this.log(`state=${this.status.state} live=${!!this.status.live}`);
    this.onStatus(this.status);
  }
  connect(cfg) {
    this.disconnect(true);
    const username = String(cfg?.username ?? '').trim().replace(/^@/, '');
    if (cfg?.provider === 'relay') {
      this.closed = false;
      this.username = username;
      return this.set({ state: 'waiting', provider: 'relay', username, live: false, message: 'بانتظار أحداث من المصدر المصرّح (Relay)' });
    }
    if (!/^[A-Za-z0-9._]{2,24}$/.test(username)) return this.set({ state: 'error', live: false, message: 'اكتب يوزر تيك توك صحيحاً' });
    this.username = username;
    this.ownKey = cfg?.apiKey || null;
    this.closed = false;
    this.retry = 0;
    void this.open();
  }
  /** إعادة محاولة فورية (زر «اتصال» أو حفظ مفتاح المنصة) */
  kick() {
    if (this.closed || !this.username) return;
    clearTimeout(this.timer);
    if (this.ws) return;
    this.retry = 0;
    void this.open();
  }
  schedule(ms) {
    clearTimeout(this.timer);
    if (this.closed) return;
    this.timer = setTimeout(() => void this.open(), ms);
    this.timer.unref?.();
  }
  waiting(detail) {
    this.set({ state: 'waiting', live: false, message: 'بانتظار بدء البث', detail: detail ? String(detail).slice(0, 160) : undefined });
    this.schedule(this.activeDelay());
  }
  async open() {
    if (this.closed || this.ws) return;
    const key = this.ownKey || (await this.getKey());
    if (this.closed) return;
    if (!key) return this.set({ state: 'error', live: false, username: this.username, message: 'الربط غير مفعّل بعد على المنصة — مفتاح الربط المركزي يُضبط مرة واحدة من لوحة الإدارة' });
    const myAttempt = ++this.attempt;
    if (this.status.state !== 'waiting') this.set({ state: this.retry ? 'reconnecting' : 'connecting', live: false, username: this.username, message: undefined, detail: undefined });
    const url = `${TIKTOOL_WS()}?uniqueId=${encodeURIComponent(this.username)}&apiKey=${encodeURIComponent(key)}`;
    let ws;
    try {
      ws = new WebSocket(url, { handshakeTimeout: 15000 });
    } catch (e) {
      return this.failed(`تعذر فتح الاتصال: ${e.message}`);
    }
    this.ws = ws;
    let joined = false;
    let offline = false;
    let confirmT = null;
    const markLive = (extra = {}) => {
      if (myAttempt !== this.attempt) return;
      joined = true;
      this.retry = 0;
      if (!this.status.live || this.status.state !== 'connected') this.set({ state: 'connected', live: true, message: 'CONNECTED – LIVE', detail: undefined, since: Date.now(), ...extra });
      else if (Object.keys(extra).length) this.set(extra);
    };
    ws.on('unexpected-response', (_req, res) => {
      const code = res.statusCode;
      if (code === 401 || code === 403) {
        this.closed = true;
        this.set({ state: 'error', live: false, message: 'مزود الربط رفض مفتاح المنصة — يجب تحديثه من لوحة الإدارة' });
      } else if (code === 429) this.set({ state: 'error', live: false, message: 'بلغت المنصة حد الاتصالات المتزامنة لدى مزود الربط — إعادة المحاولة تلقائياً' });
      else this.set({ state: 'reconnecting', live: false, message: `رد المزود: ${code}` });
    });
    ws.on('message', (buf) => {
      let m;
      try {
        m = JSON.parse(String(buf));
      } catch {
        return;
      }
      for (const item of Array.isArray(m) ? m : [m]) {
        const ev = item?.event ?? item?.type;
        const data = item?.data ?? item ?? {};
        if (ev === 'connected' || ev === 'roomInfo' || ev === 'roomUser') {
          const owner = data.roomInfo?.owner ?? data.owner ?? {};
          const extra = { nickname: str(owner.nickname, 40) ?? this.status.nickname, avatar: httpsUrl(owner.avatar_thumb ?? owner.profilePictureUrl) ?? this.status.avatar };
          if (data.roomId || data.room_id || ev !== 'connected') markLive(extra);
          else {
            // نؤكد البث بعد لحظات إن لم يصل خطأ (بعض المزودات ترسل connected قبل التحقق من الغرفة)
            clearTimeout(confirmT);
            confirmT = setTimeout(() => !offline && markLive(extra), 2500);
          }
          continue;
        }
        if (ev === 'streamEnd' || (ev === 'streamStatus' && data.live === false)) {
          offline = true;
          this.log('stream ended');
          try {
            ws.close();
          } catch {
            /* */
          }
          continue;
        }
        if (ev === 'error' || ev === 'disconnected') {
          const msg = String(data.error ?? data.message ?? data.reason ?? data.msg ?? (typeof data === 'string' ? data : '') ?? '');
          if (OFFLINE_RE.test(msg) || (!joined && ev === 'disconnected')) offline = true;
          else if (AUTH_RE.test(msg) && !joined) {
            this.closed = true;
            this.set({ state: 'error', live: false, message: 'مزود الربط رفض مفتاح المنصة — يجب تحديثه من لوحة الإدارة', detail: msg.slice(0, 160) });
          } else if (LIMIT_RE.test(msg)) this.set({ state: 'error', live: false, message: 'بلغت المنصة حد الاتصالات لدى مزود الربط — إعادة المحاولة تلقائياً', detail: msg.slice(0, 160) });
          else if (msg) this.lastError = msg.slice(0, 160);
          continue;
        }
        const e = normalizeTlc(ev, data);
        if (e) {
          markLive();
          this.onEvent(e);
        }
      }
    });
    ws.on('error', (err) => (this.lastError = err.message));
    ws.on('close', () => {
      clearTimeout(confirmT);
      if (this.ws === ws) this.ws = null;
      if (this.closed || myAttempt !== this.attempt) return;
      if (offline || !joined) return this.waiting(this.lastError);
      // كان مباشراً وانقطع (إنترنت/انتهاء جلسة المزود): إعادة اتصال سريعة
      const wait = Math.min(30000, 1000 * 2 ** this.retry++) * (0.7 + Math.random() * 0.6);
      this.set({ state: 'reconnecting', live: false, message: `انقطع الاتصال — إعادة الاتصال خلال ${Math.max(1, Math.round(wait / 1000))} ث` });
      this.schedule(wait);
    });
  }
  failed(msg) {
    this.ws = null;
    this.set({ state: 'reconnecting', live: false, message: msg });
    this.schedule(Math.min(60000, 2000 * 2 ** this.retry++));
  }
  /** حدث من مصدر مصرّح عبر HTTP */
  relay(e) {
    if (!this.status.live) this.set({ state: 'connected', live: true, provider: 'relay', message: 'CONNECTED – LIVE (Relay)' });
    this.onEvent(e);
  }
  disconnect(silent = false) {
    this.closed = true;
    this.attempt++;
    clearTimeout(this.timer);
    try {
      this.ws?.close();
    } catch {
      /* */
    }
    this.ws = null;
    if (!silent) this.set({ state: 'idle', live: false, message: undefined, detail: undefined });
  }
}

/** اختبار استقبال حقيقي مؤقت من بث مباشر (للإدارة): يعد الأحداث والهدايا خلال مدة قصيرة دون تنفيذ أي تأثير */
export function probeLive(username, key, ms = 25000) {
  return new Promise((resolve) => {
    const out = { username, connected: false, live: false, events: 0, byType: {}, gifts: [], error: null, ms };
    const gifts = new Map();
    let ws;
    const done = () => {
      clearTimeout(t);
      try {
        ws?.close();
      } catch {
        /* */
      }
      out.gifts = [...gifts.values()].sort((a, b) => b.count - a.count).slice(0, 8);
      resolve(out);
    };
    const t = setTimeout(done, ms);
    try {
      ws = new WebSocket(`${TIKTOOL_WS()}?uniqueId=${encodeURIComponent(username)}&apiKey=${encodeURIComponent(key)}`, { handshakeTimeout: 15000 });
    } catch (e) {
      out.error = e.message;
      return done();
    }
    ws.on('unexpected-response', (_q, res) => ((out.error = `HTTP ${res.statusCode}`), done()));
    ws.on('error', (e) => (out.error = e.message));
    ws.on('close', () => done());
    ws.on('message', (buf) => {
      let m;
      try {
        m = JSON.parse(String(buf));
      } catch {
        return;
      }
      const ev = m?.event ?? m?.type;
      const data = m?.data ?? {};
      if (ev === 'connected' || ev === 'roomInfo') {
        out.connected = true;
        return;
      }
      if (ev === 'error' || ev === 'disconnected' || ev === 'streamEnd') {
        out.error = String(data.error ?? data.message ?? data.reason ?? ev).slice(0, 200);
        return;
      }
      const e = normalizeTlc(ev, data);
      if (!e) return;
      out.live = true;
      out.events++;
      out.byType[e.type] = (out.byType[e.type] ?? 0) + 1;
      if (e.type === 'gift') {
        const k = e.gift.id;
        const g = gifts.get(k) ?? { id: k, name: e.gift.name, coins: e.gift.unitValue, image: e.gift.imageUrl, count: 0, events: 0 };
        g.events++;
        g.count = Math.max(g.count, 0) + 1;
        gifts.set(k, g);
      }
    });
  });
}

/** Streamlabs Socket API (الرسمي) عبر بروتوكول Socket.IO (EIO=3) فوق WebSocket مباشرة */
export class StreamlabsConnection {
  constructor(onEvent, onStatus, base = 'wss://sockets.streamlabs.com') {
    this.onEvent = onEvent;
    this.onStatus = onStatus;
    this.base = base;
    this.status = { state: 'idle' };
    this.closed = true;
    this.retry = 0;
  }
  set(patch) {
    this.status = { ...this.status, ...patch, at: Date.now() };
    this.onStatus(this.status);
  }
  connect(socketToken) {
    this.disconnect(true);
    if (!socketToken || socketToken.length < 20) return this.set({ state: 'error', message: 'أدخل Socket API Token من إعدادات Streamlabs' });
    this.tokenValue = socketToken;
    this.closed = false;
    this.open();
  }
  open() {
    if (this.closed) return;
    this.set({ state: this.retry ? 'reconnecting' : 'connecting', message: undefined });
    const ws = new WebSocket(`${this.base}/socket.io/?EIO=3&transport=websocket&token=${encodeURIComponent(this.tokenValue)}`, { handshakeTimeout: 10000 });
    this.ws = ws;
    ws.on('message', (buf) => {
      const s = String(buf);
      if (s[0] === '0') {
        try {
          const hs = JSON.parse(s.slice(1));
          clearInterval(this.ping);
          this.ping = setInterval(() => ws.readyState === 1 && ws.send('2'), Math.max(5000, hs.pingInterval || 25000));
        } catch {
          /* */
        }
      } else if (s === '40') {
        this.retry = 0;
        this.set({ state: 'connected', message: 'متصل بـ Streamlabs' });
      } else if (s.startsWith('44')) {
        this.set({ state: 'error', message: 'رفض Streamlabs التوكن' });
        this.closed = true;
        ws.close();
      } else if (s === '2') ws.send('3');
      else if (s.startsWith('42')) {
        try {
          const [name, data] = JSON.parse(s.slice(2));
          if (name === 'event') this.handle(data);
        } catch {
          /* */
        }
      }
    });
    ws.on('unexpected-response', (_q, res) => this.set({ state: 'error', message: `رد Streamlabs: ${res.statusCode}` }));
    ws.on('error', (err) => this.set({ state: 'error', message: `تعذر الاتصال بـ Streamlabs: ${err.message}` }));
    ws.on('close', () => {
      clearInterval(this.ping);
      if (this.closed) return;
      const wait = Math.min(30000, 1000 * 2 ** this.retry++);
      this.set({ state: 'reconnecting', message: `إعادة الاتصال خلال ${Math.round(wait / 1000)} ث` });
      this.timer = setTimeout(() => this.open(), wait);
    });
  }
  handle(data) {
    if (!data || data.type !== 'donation' || data.for) return;
    for (const m of Array.isArray(data.message) ? data.message : []) {
      const e = normalizeDonation(m, data.event_id);
      if (e) this.onEvent(e);
    }
  }
  disconnect(silent = false) {
    this.closed = true;
    clearTimeout(this.timer);
    clearInterval(this.ping);
    try {
      this.ws?.close();
    } catch {
      /* */
    }
    if (!silent) this.set({ state: 'idle', message: undefined });
  }
}

export function normalizeDonation(m, eventId) {
  const amount = num(m.amount, NaN);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const id = str(m._id ?? m.id ?? m.donation_id ?? eventId, 80);
  if (!id) return null;
  const name = str(m.from || m.name || 'داعم', 40);
  return {
    id: `streamlabs:${id}`,
    platform: 'streamlabs',
    type: 'donation',
    user: { id: str(m.from_user_id ?? m.name ?? name, 64), name },
    occurredAt: Date.now(),
    amount: { value: Math.min(1_000_000, amount), currency: (str(m.currency, 3) ?? 'USD').toUpperCase() },
    text: str(m.message, 255) ?? '',
    test: Boolean(m.isTest),
  };
}
