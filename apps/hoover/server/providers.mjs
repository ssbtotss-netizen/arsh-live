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
  tiktool: { name: 'TikTool (مزود مُدار — غير رسمي)', url: (u, k) => `wss://api.tik.tools?uniqueId=${encodeURIComponent(u)}&apiKey=${encodeURIComponent(k)}`, needsKey: true },
  custom: { name: 'مصدر WebSocket مخصص', url: (u, _k, tpl) => String(tpl || '').replaceAll('{username}', encodeURIComponent(u)), needsKey: false },
};

/** اتصال TikTok لكل صانع محتوى: إعادة اتصال تلقائية، لا «LIVE» قبل تأكيد المزود أو وصول حدث حقيقي */
export class TikTokConnection {
  constructor(onEvent, onStatus) {
    this.onEvent = onEvent;
    this.onStatus = onStatus;
    this.status = { state: 'idle', live: false };
    this.ws = null;
    this.retry = 0;
    this.closed = true;
    this.failures = [];
  }
  set(patch) {
    this.status = { ...this.status, ...patch, at: Date.now() };
    this.onStatus(this.status);
  }
  connect(cfg) {
    this.disconnect(true);
    const p = TIKTOK_PROVIDERS[cfg.provider];
    if (cfg.provider === 'relay') {
      this.closed = false;
      this.set({ state: 'waiting', provider: 'relay', username: cfg.username, live: false, message: 'بانتظار أحداث من المصدر المصرّح (Relay)' });
      return;
    }
    if (!p) return this.set({ state: 'error', message: 'مزود غير معروف' });
    if (!cfg.username) return this.set({ state: 'error', message: 'أدخل يوزر تيك توك' });
    if (p.needsKey && !cfg.apiKey) return this.set({ state: 'error', message: 'هذا المزود يحتاج مفتاح API من حسابك لديه' });
    let url;
    try {
      url = new URL(p.url(cfg.username, cfg.apiKey, cfg.urlTemplate));
      if (!/^wss?:$/.test(url.protocol)) throw new Error('protocol');
    } catch {
      return this.set({ state: 'error', message: 'رابط المصدر غير صالح (يجب أن يبدأ بـ wss:// أو ws://)' });
    }
    this.cfg = cfg;
    this.closed = false;
    this.failures = [];
    this.open(url.toString());
  }
  open(url) {
    if (this.closed) return;
    this.set({ state: this.retry ? 'reconnecting' : 'connecting', provider: this.cfg.provider, username: this.cfg.username, live: false, message: undefined });
    const ws = new WebSocket(url, { handshakeTimeout: 10000 });
    this.ws = ws;
    ws.on('open', () => {
      this.retry = 0;
      this.set({ state: 'connected', message: 'متصل بالمزود — بانتظار تأكيد البث المباشر' });
    });
    ws.on('unexpected-response', (_req, res) => {
      const code = res.statusCode;
      this.set({ state: 'error', message: code === 401 || code === 403 ? 'رفض المزود المفتاح أو تجاوزت حدود باقتك' : `رد المزود: ${code}` });
      if (code === 401 || code === 403) this.closed = true;
    });
    ws.on('message', (buf) => {
      let m;
      try {
        m = JSON.parse(String(buf));
      } catch {
        return;
      }
      for (const item of Array.isArray(m) ? m : [m]) {
        const ev = item.event ?? item.type;
        const data = item.data ?? item;
        if (ev === 'connected' || ev === 'roomInfo' || ev === 'roomUser') {
          const owner = data.roomInfo?.owner ?? data.owner ?? data;
          this.set({ live: true, state: 'connected', message: 'CONNECTED – LIVE', nickname: str(owner.nickname, 40) ?? this.status.nickname, avatar: httpsUrl(owner.avatar_thumb ?? owner.profilePictureUrl) ?? this.status.avatar });
          continue;
        }
        if (ev === 'streamEnd' || ev === 'disconnected' || (ev === 'streamStatus' && data.live === false)) {
          this.set({ live: false, message: 'انتهى البث أو انقطع — سنعيد المحاولة تلقائياً' });
          continue;
        }
        if (ev === 'error' || ev === 'unknown') continue;
        const e = normalizeTlc(ev, data);
        if (e) {
          if (!this.status.live) this.set({ live: true, state: 'connected', message: 'CONNECTED – LIVE' });
          this.onEvent(e);
        }
      }
    });
    ws.on('error', (err) => this.set({ state: 'error', message: `تعذر الاتصال بالمزود: ${err.message}` }));
    ws.on('close', () => {
      this.ws = null;
      if (this.closed) return;
      const now = Date.now();
      this.failures = this.failures.filter((t) => now - t < 5 * 60_000);
      this.failures.push(now);
      if (this.failures.length > 8) {
        this.closed = true;
        return this.set({ state: 'error', live: false, message: 'انقطاعات متكررة — تحقق من اليوزر والمفتاح وأن البث مباشر، ثم اضغط إعادة الاتصال' });
      }
      const wait = Math.min(30000, 1500 * 2 ** this.retry++) * (0.7 + Math.random() * 0.6);
      this.set({ state: 'reconnecting', live: false, message: `إعادة الاتصال خلال ${Math.round(wait / 1000)} ث` });
      this.timer = setTimeout(() => this.open(this.ws ? '' : this.lastUrl), wait);
    });
    this.lastUrl = url;
  }
  /** حدث من مصدر مصرّح عبر HTTP */
  relay(e) {
    if (!this.status.live) this.set({ state: 'connected', live: true, provider: 'relay', message: 'CONNECTED – LIVE (Relay)' });
    this.onEvent(e);
  }
  disconnect(silent = false) {
    this.closed = true;
    clearTimeout(this.timer);
    try {
      this.ws?.close();
    } catch {
      /* */
    }
    this.ws = null;
    if (!silent) this.set({ state: 'idle', live: false, message: undefined });
  }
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
