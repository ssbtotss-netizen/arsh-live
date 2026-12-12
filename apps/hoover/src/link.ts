/**
 * الربط بين شاشة اللعبة ولوحة التحكم:
 *  - BroadcastChannel: نفس المتصفح (تبويبان)
 *  - WebSocket عبر خادم اللعبة (server.mjs): OBS / TikTok LIVE Studio / الجوال + أحداث البث الحقيقية
 */
export type Msg = { t: string; [k: string]: unknown };

export class Link {
  private bc: BroadcastChannel | null = null;
  private ws: WebSocket | null = null;
  private wsUrl: string | null = null;
  private retry = 0;
  private closed = false;
  serverAvailable = false;
  constructor(
    private room: string,
    private role: 'screen' | 'control',
    private onMsg: (m: Msg) => void,
    private key = '',
  ) {
    try {
      this.bc = new BroadcastChannel(`batoot-hoover-${room}`);
      this.bc.onmessage = (e) => this.onMsg(e.data as Msg);
    } catch {
      this.bc = null;
    }
    void this.detectServer();
  }
  private async detectServer() {
    if (!/^https?:$/.test(location.protocol)) return;
    try {
      const r = await fetch('/api/hoover/ping', { cache: 'no-store' });
      if (!r.ok) return;
      const j = (await r.json()) as { ok?: boolean };
      if (!j.ok) return;
      this.serverAvailable = true;
      this.wsUrl = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/hoover?room=${encodeURIComponent(this.room)}&role=${this.role}&key=${encodeURIComponent(this.key)}`;
      this.connect();
      this.onMsg({ t: 'server', available: true });
    } catch {
      /* لا يوجد خادم: العمل محلياً */
    }
  }
  private connect() {
    if (!this.wsUrl || this.closed) return;
    const ws = new WebSocket(this.wsUrl);
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      this.onMsg({ t: 'link', ws: true });
    };
    ws.onmessage = (e) => {
      try {
        this.onMsg(JSON.parse(String(e.data)) as Msg);
      } catch {
        /* تجاهل */
      }
    };
    ws.onclose = () => {
      this.ws = null;
      this.onMsg({ t: 'link', ws: false });
      if (this.closed) return;
      const wait = Math.min(15000, 500 * 2 ** this.retry++) * (0.7 + Math.random() * 0.6);
      setTimeout(() => this.connect(), wait);
    };
  }
  send(m: Msg) {
    this.bc?.postMessage(m);
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }
  close() {
    this.closed = true;
    this.bc?.close();
    this.ws?.close();
  }
}
