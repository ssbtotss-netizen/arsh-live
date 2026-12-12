// غرفة صانع المحتوى: اتصالات TikTok و Streamlabs الدائمة على الخادم، توزيع الأحداث على محرك اللعبة،
// منع التكرار، تخزين الأحداث مؤقتاً عند غياب الشاشة، قوائم الدعم، الحالة المحفوظة، والمراقبة.
import { WebSocket } from 'ws';
import { TikTokConnection, StreamlabsConnection } from './providers.mjs';

export const VERSION = '0.3.0';
const MAX_PENDING = 3000;
const PENDING_TTL = 30 * 60_000;
const emptyBoard = () => ({ help: {}, sabotage: {}, top: {}, recent: [], startedAt: Date.now() });

export class CreatorHub {
  constructor(ctx, row) {
    this.ctx = ctx;
    this.userId = row.user_id;
    this.load(row);
    this.clients = new Set();
    this.primary = null;
    this.pending = [];
    this.inflight = new Map();
    this.seen = new Map();
    this.stats = { received: 0, executed: 0, duplicates: 0, lastGift: null, lastDonation: null, lastEventAt: 0, errors: [], since: Date.now() };
    this.engineState = null;
    this.handover = null;
    this.tiktok = new TikTokConnection(
      (e) => this.realEvent(e),
      (s) => this.onConn('tiktok', s),
      {
        getKey: () => ctx.getCentralKey?.() ?? null,
        // أثناء فتح صانع المحتوى للوحة أو اللعبة نعيد المحاولة كل 30 ث، وإلا كل دقيقتين
        activeDelay: () => Number(process.env.TIKTOK_WAIT_RETRY_MS) || ([...this.clients].some((c) => c.role === 'control' || c.role === 'screen') ? 30_000 : 120_000),
        log: (m) => console.log(`[tiktok:${this.userId.slice(0, 8)}] ${m}`),
      },
    );
    this.streamlabs = new StreamlabsConnection(
      (e) => this.realEvent(e),
      (s) => this.onConn('streamlabs', s),
      ctx.streamlabsBase,
    );
    this.integrations = {};
    this.watchdog = setInterval(() => this.tick(), 15_000);
    this.watchdog.unref?.();
  }
  load(row) {
    this.streamKey = row.stream_key;
    this.viewerSlug = row.viewer_slug;
    this.relayKey = row.relay_key;
    this.tiktokUsername = row.tiktok_username ?? '';
    this.settings = row.settings ?? null;
    this.state = row.state ?? {};
    this.board = this.state.board ?? emptyBoard();
    this.onboarding = row.onboarding ?? {};
  }

  /* ───── العملاء ───── */
  add(ws) {
    this.clients.add(ws);
    const send = (m) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(m));
    if (ws.role === 'control') {
      send({ t: 'hello', settings: this.settings, tiktok: this.tiktok.status, streamlabs: this.streamlabs.status, monitor: this.snapshot(), board: this.board, state: this.engineState });
    } else if (ws.role === 'screen') {
      send({ t: 'hello', settings: this.settings, live: !!this.tiktok.status.live, restore: this.state.game ?? null });
      this.mark('streamSeenAt');
    } else if (ws.role === 'overlay') {
      send({ t: 'hello', overlay: this.settings?.overlay ?? null, board: this.board, live: !!this.tiktok.status.live, event: this.settings?.event ?? null, gifts: this.publicGifts() });
    } else if (ws.role === 'viewer') {
      send({ t: 'hello', ...this.publicView() });
    }
    this.elect();
    // فتح اللوحة أو اللعبة يعيد ربط تيك توك تلقائياً إذا كان مفعلاً (ويُسرّع المحاولة أثناء انتظار البث)
    if (ws.role === 'screen' || ws.role === 'control') void this.autoConnect();
  }
  remove(ws) {
    this.clients.delete(ws);
    if (this.primary === ws) {
      this.primary = null;
      // أحداث لم يؤكدها المحرك تعود للانتظار
      const back = [...this.inflight.values()];
      this.inflight.clear();
      this.pending.unshift(...back.map((e) => ({ e, at: Date.now() })));
    }
    this.elect();
  }
  engines() {
    const list = [...this.clients].filter((c) => c.readyState === WebSocket.OPEN && (c.role === 'screen' || c.engineCapable));
    // أولوية: رابط البث (الأقدم) ثم صفحة اللعب
    return list.sort((a, b) => (a.role === 'screen' ? 0 : 1) - (b.role === 'screen' ? 0 : 1) || a.connectedAt - b.connectedAt);
  }
  elect() {
    const best = this.engines()[0] ?? null;
    if (best === this.primary) return this.announce();
    const old = this.primary;
    this.primary = best;
    if (old && old.readyState === WebSocket.OPEN) {
      // تسليم: نطلب من المحرك القديم حالة طازجة قبل أن يتوقف
      this.handover = { from: old, to: best, timer: setTimeout(() => this.finishHandover(), 1500) };
      old.send(JSON.stringify({ t: 'handover' }));
      const back = [...this.inflight.values()];
      this.inflight.clear();
      this.pending.unshift(...back.map((e) => ({ e, at: Date.now() })));
    } else this.finishHandover();
  }
  finishHandover() {
    if (this.handover) clearTimeout(this.handover.timer);
    this.handover = null;
    if (this.primary) {
      this.primary.ready = false;
      this.primary.send(JSON.stringify({ t: 'engine', primary: true, restore: this.state.game ?? null }));
    }
    this.announce();
  }
  announce() {
    for (const c of this.clients) {
      if (c.readyState !== WebSocket.OPEN) continue;
      if (c.role === 'screen' || c.engineCapable) c.send(JSON.stringify({ t: 'role', primary: c === this.primary, engineRole: this.primary?.role ?? null }));
      else if (c.role === 'control') c.send(JSON.stringify({ t: 'role', engineRole: this.primary?.role ?? null, engineReady: !!this.primary?.ready }));
    }
  }
  broadcast(m, filter) {
    const s = JSON.stringify(m);
    for (const c of this.clients) if (c.readyState === WebSocket.OPEN && filter(c)) c.send(s);
  }

  /* ───── رسائل العملاء ───── */
  message(ws, m) {
    if (!m || typeof m.t !== 'string') return;
    const isEngine = ws === this.primary;
    switch (m.t) {
      case 'ready':
        if (!isEngine) return;
        ws.ready = true;
        this.flush();
        this.announce();
        return;
      case 'ack':
        if (!isEngine || !Array.isArray(m.ids)) return;
        for (const id of m.ids.slice(0, 500)) {
          const e = this.inflight.get(id);
          if (!e) continue;
          this.inflight.delete(id);
          if (!e.test && m.r?.[id] === 'accepted') {
            this.stats.executed++;
            if (e.type === 'gift') this.mark('realGiftAt');
            if (e.platform === 'streamlabs') this.mark('realDonationAt');
          }
        }
        return;
      case 'fx':
        if (isEngine && m.fx) this.fx(m.fx);
        return;
      case 'state':
        if (!isEngine || !m.s) return;
        this.engineState = m.s;
        this.broadcast({ t: 'state', s: m.s }, (c) => c.role === 'control' && c !== ws);
        if (Date.now() - (this.gameBT ?? 0) > 1000) {
          this.gameBT = Date.now();
          this.broadcast({ t: 'game', ...this.gameBrief() }, (c) => c.role === 'viewer');
        }
        return;
      case 'save':
        if (!(isEngine || this.handover?.from === ws) || !m.game) return;
        this.state.game = m.game;
        this.saveState();
        if (this.handover?.from === ws) this.finishHandover();
        return;
      case 'library':
        if (!isEngine || !Array.isArray(m.gifts) || !this.settings) return;
        this.settings.gifts = m.gifts.slice(0, 400);
        this.saveSettings();
        this.broadcast({ t: 'library', gifts: this.settings.gifts }, (c) => c.role === 'control');
        return;
    }
    if (ws.role !== 'control') return;
    // أوامر لوحة التحكم (صاحب الحساب فقط)
    switch (m.t) {
      case 'settings':
        if (!m.s || typeof m.s !== 'object') return;
        if (JSON.stringify(m.s).length > 400_000) return;
        this.settings = m.s;
        this.saveSettings();
        this.broadcast({ t: 'settings', s: m.s }, (c) => c !== ws && (c.role === 'screen' || c.role === 'control'));
        this.broadcast({ t: 'overlay', overlay: m.s.overlay ?? null, event: m.s.event ?? null, gifts: this.publicGifts() }, (c) => c.role === 'overlay');
        this.broadcast({ t: 'hello', ...this.publicView() }, (c) => c.role === 'viewer');
        return;
      case 'cmd':
      case 'test':
      case 'input':
        this.broadcast(m, (c) => c !== ws && (c.role === 'screen' || c.engineCapable));
        return;
      case 'manual': {
        // إدخال يدوي من صانع المحتوى (دعم خارج المنصات) — يُعلَّم «يدوي» ولا يُحتسب كحدث TikTok حقيقي
        const name = String(m.name ?? 'داعم').slice(0, 40);
        const gift = String(m.gift ?? '').slice(0, 60);
        const count = Math.max(1, Math.min(500, Number(m.count) || 1));
        const e = { id: `manual:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`, platform: 'simulator', type: 'gift', manual: true, test: true, user: { id: `manual:${name}`, name }, occurredAt: Date.now(), gift: { id: gift, name: gift, count, unitValue: Math.max(0, Number(m.coins) || 0) } };
        this.deliver(e);
        return;
      }
      case 'board.reset':
        this.board = emptyBoard();
        this.state.board = this.board;
        this.saveState();
        this.broadcast({ t: 'board', board: this.board }, (c) => c.role !== 'screen');
        return;
      case 'tiktok.reconnect':
        this.connectTikTok();
        return;
      case 'streamlabs.reconnect':
        this.connectStreamlabs();
        return;
    }
  }

  /* ───── الأحداث الحقيقية ───── */
  isSeen(id) {
    const now = Date.now();
    if (this.seen.has(id)) return true;
    this.seen.set(id, now);
    if (this.seen.size > 30000) for (const [k, t] of this.seen) if (now - t > 15 * 60_000 || this.seen.size > 20000) this.seen.delete(k);
    return false;
  }
  realEvent(e) {
    if (!e || typeof e.id !== 'string') return false;
    if (this.isSeen(e.id)) {
      this.stats.duplicates++;
      return false;
    }
    this.stats.received++;
    if (!e.test) {
      this.stats.lastEventAt = Date.now();
      if (e.platform === 'tiktok') this.mark('realTikTokAt');
      if (e.type === 'gift') {
        if (e.platform === 'tiktok') console.log(`[tiktok:${this.userId.slice(0, 8)}] real gift ${String(e.gift.name).slice(0, 40)} x${e.gift.count} (${e.gift.unitValue} coins)`);
        this.stats.lastGift = { name: e.user.name, gift: e.gift.name, count: e.gift.count, coins: e.gift.unitValue, image: e.gift.imageUrl, at: Date.now() };
        // هدية حقيقية غير موجودة في المكتبة ← قسم الهدايا المكتشفة + إشعار صانع المحتوى
        void this.ctx.discoverGift?.({ id: e.gift.id, name: e.gift.name, coins: e.gift.unitValue, image: e.gift.imageUrl }).then((isNew) => {
          if (isNew) this.broadcast({ t: 'catalog.new', gift: { id: e.gift.id, name: e.gift.name, coins: e.gift.unitValue, image: e.gift.imageUrl } }, (c) => c.role === 'control');
        });
      }
      if (e.type === 'donation') this.stats.lastDonation = { name: e.user.name, amount: e.amount.value, currency: e.amount.currency, text: e.text, at: Date.now() };
      if (e.type === 'gift' || e.type === 'donation' || e.type === 'follow')
        this.ctx.logEvent(this.userId, {
          source: e.platform,
          kind: e.type,
          name: e.user.name,
          summary: e.type === 'gift' ? `${e.gift.name} ×${e.gift.count} (${e.gift.unitValue} عملة)` : e.type === 'donation' ? `${e.amount.value} ${e.amount.currency}${e.text ? ` — ${e.text.slice(0, 80)}` : ''}` : 'متابعة',
          real: true,
        });
    }
    this.deliver(e);
    return true;
  }
  deliver(e) {
    if (this.primary?.ready && !this.handover) this.send(e);
    else {
      this.pending.push({ e, at: Date.now() });
      if (this.pending.length > MAX_PENDING) {
        // نحذف التكبيسات أولاً ثم الأقدم
        const i = this.pending.findIndex((p) => p.e.type === 'like' || p.e.type === 'comment' || p.e.type === 'join');
        this.pending.splice(i >= 0 ? i : 0, 1);
      }
    }
  }
  send(e) {
    const s = JSON.stringify({ t: 'event', e });
    this.inflight.set(e.id, e);
    if (this.inflight.size > 5000) this.inflight.delete(this.inflight.keys().next().value);
    this.primary.send(s);
    // النسخ الإضافية من رابط البث تعرض التأثيرات أيضاً (لا تُحتسب تقاريرها)
    for (const c of this.clients) if (c !== this.primary && c.role === 'screen' && c.readyState === WebSocket.OPEN) c.send(s);
  }
  flush() {
    const now = Date.now();
    const list = this.pending.filter((p) => now - p.at < PENDING_TTL);
    this.pending = [];
    for (const p of list) this.send({ ...p.e, replayed: now - p.at > 5000 ? true : undefined });
  }
  fx(fx) {
    const name = String(fx.name ?? 'داعم').slice(0, 40);
    const key = String(fx.userId ?? name).slice(0, 80);
    const avatar = typeof fx.avatar === 'string' && /^https:\/\//.test(fx.avatar) ? fx.avatar.slice(0, 700) : undefined;
    const value = Math.max(0, Math.min(1e7, Number(fx.points) || 0));
    const cat = fx.category === 'sabotage' ? 'sabotage' : fx.category === 'help' ? 'help' : null;
    const test = !!fx.test;
    const bump = (map) => {
      const r = (map[key] ??= { name, avatar, points: 0, count: 0, test });
      r.points += value;
      r.count += 1;
      r.name = name;
      if (avatar) r.avatar = avatar;
      r.test = r.test && test;
      r.at = Date.now();
    };
    if (cat) bump(this.board[cat]);
    if (value > 0) bump(this.board.top);
    this.board.recent.unshift({ name, avatar, label: String(fx.label ?? '').slice(0, 80), image: typeof fx.image === 'string' ? fx.image.slice(0, 700) : undefined, icon: fx.icon, category: cat, points: value, unit: fx.unit, test, at: Date.now() });
    if (this.board.recent.length > 30) this.board.recent.length = 30;
    for (const k of ['help', 'sabotage', 'top']) {
      const entries = Object.entries(this.board[k]);
      if (entries.length > 300) this.board[k] = Object.fromEntries(entries.sort((a, b) => b[1].points - a[1].points).slice(0, 200));
    }
    this.state.board = this.board;
    this.saveState();
    clearTimeout(this.boardT);
    this.boardT = setTimeout(() => this.broadcast({ t: 'board', board: this.board }, (c) => c.role !== 'screen'), 150);
  }

  /* ───── الاتصالات ───── */
  onConn(kind, s) {
    if (s.state === 'error' && s.message) this.error(`${kind === 'tiktok' ? 'TikTok' : 'Streamlabs'}: ${s.message}`);
    this.broadcast({ t: 'conn', kind, s }, (c) => c.role === 'control');
    if (kind === 'tiktok') this.broadcast({ t: 'live', live: !!s.live }, (c) => c.role !== 'control');
  }
  error(msg) {
    this.stats.errors.unshift({ at: Date.now(), msg: String(msg).slice(0, 300) });
    if (this.stats.errors.length > 50) this.stats.errors.length = 50;
  }
  async connectTikTok() {
    const cfg = (await this.ctx.getIntegration(this.userId, 'tiktok')) ?? {};
    const username = this.tiktokUsername || cfg.username;
    if (!username && cfg.provider !== 'relay') return this.tiktok.set({ state: 'error', live: false, message: 'اكتب يوزر تيك توك ثم اضغط اتصال' });
    // الربط الموحد: مفتاح المنصة المركزي. مفتاح قديم لصانع المحتوى يُستخدم فقط إن لم يُضبط المفتاح المركزي
    const central = await this.ctx.getCentralKey?.();
    this.tiktok.connect({ provider: cfg.provider === 'relay' ? 'relay' : 'central', username, apiKey: !central && cfg.provider === 'tiktool' ? cfg.apiKey : undefined });
    this.lastTikTokTry = Date.now();
  }
  async connectStreamlabs() {
    const cfg = await this.ctx.getIntegration(this.userId, 'streamlabs');
    if (!cfg?.token) return this.streamlabs.set({ state: 'error', message: 'أدخل Socket API Token أولاً' });
    this.streamlabs.connect(cfg.token);
  }
  async autoConnect() {
    const en = await this.ctx.enabledIntegrations(this.userId);
    if (en.tiktok) {
      if (this.tiktok.closed && this.tiktok.status.state !== 'error' && Date.now() - (this.lastTikTokTry ?? 0) > 5_000) void this.connectTikTok();
      else if (!this.tiktok.closed && this.tiktok.status.state === 'waiting') this.tiktok.kick();
    }
    if (en.streamlabs && this.streamlabs.closed) void this.connectStreamlabs();
  }
  tick() {
    const now = Date.now();
    this.pending = this.pending.filter((p) => now - p.at < PENDING_TTL);
    if ([...this.clients].some((c) => c.role === 'control')) this.broadcast({ t: 'monitor', m: this.snapshot() }, (c) => c.role === 'control');
  }

  /* ───── الحالة والحفظ ───── */
  mark(k) {
    if (this.onboarding[k]) return;
    this.onboarding[k] = new Date().toISOString();
    this.ctx.saveOnboarding(this.userId, this.onboarding);
    this.broadcast({ t: 'readiness', r: this.readiness() }, (c) => c.role === 'control');
  }
  readiness() {
    const o = this.onboarding;
    const checks = { tiktok: !!o.realTikTokAt, stream: !!o.streamSeenAt, gift: !!o.realGiftAt, streamlabs: !!o.realDonationAt };
    return { ...checks, ready: checks.tiktok && checks.stream && checks.gift };
  }
  saveSettings() {
    clearTimeout(this.setT);
    this.setT = setTimeout(() => this.ctx.saveSettings(this.userId, this.settings), 400);
  }
  saveState() {
    clearTimeout(this.stT);
    this.stT = setTimeout(() => this.ctx.saveState(this.userId, this.state), 2000);
  }
  gameBrief() {
    const s = this.engineState;
    return s ? { level: s.level, levelName: s.levelName, nextName: s.nextName, dirtPct: s.dirtPct, wins: s.wins, phase: s.phase, helpers: s.helpers?.length ?? 0, running: !!this.primary?.ready } : { running: !!this.primary?.ready };
  }
  /** الهدايا المفعّلة للعرض العام (المشاهدون وقوائم البث): القيمة تظهر فقط إذا كانت مؤكدة */
  publicGifts() {
    return (this.settings?.gifts ?? [])
      .filter((g) => g.enabled)
      .sort((a, b) => (Number(a.coins) || 0) - (Number(b.coins) || 0))
      .slice(0, 80)
      .map((g) => ({ name: g.name, nameEn: g.nameEn, coins: g.verified ? g.coins : null, image: g.image, icon: g.icon, category: g.category, effect: g.effect, params: g.params, multiplier: g.multiplier ?? 1 }));
  }
  publicView() {
    const s = this.settings ?? {};
    const gifts = this.publicGifts();
    return {
      game: 'المكنسة الخارقة',
      store: s.branding?.storeName ?? '',
      live: !!this.tiktok.status.live,
      ...this.gameBrief(),
      gifts,
      board: this.board,
      donations: s.donations ? { enabled: !!s.donations.enabled, tipUrl: s.donations.tipUrl || null, helpWords: s.donations.helpWords, sabotageWords: s.donations.sabotageWords, x2: !!s.donations.x2, multiplier: s.donations.multiplier } : null,
      event: s.event ?? null,
    };
  }
  snapshot() {
    const es = this.engineState;
    return {
      tiktok: this.tiktok.status,
      streamlabs: this.streamlabs.status,
      engine: this.primary ? { role: this.primary.role, ready: !!this.primary.ready, since: this.primary.connectedAt, fps: es?.fps ?? null, helpers: es?.helpers?.length ?? 0, level: es?.level ?? null, dirtPct: es?.dirtPct ?? null } : null,
      screens: [...this.clients].filter((c) => c.role === 'screen').length,
      overlays: [...this.clients].filter((c) => c.role === 'overlay').length,
      viewers: [...this.clients].filter((c) => c.role === 'viewer').length,
      pending: this.pending.length,
      inflight: this.inflight.size,
      executed: this.stats.executed,
      received: this.stats.received,
      duplicates: this.stats.duplicates,
      lastGift: this.stats.lastGift,
      lastDonation: this.stats.lastDonation,
      lastEventAt: this.stats.lastEventAt,
      errors: this.stats.errors.slice(0, 20),
      server: { version: VERSION, uptime: Math.round(process.uptime()), db: this.ctx.dbKind },
      readiness: this.readiness(),
    };
  }
  close() {
    clearInterval(this.watchdog);
    this.tiktok.disconnect(true);
    this.streamlabs.disconnect(true);
    for (const c of this.clients) c.close();
  }
}
