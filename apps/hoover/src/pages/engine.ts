/** تشغيل محرك اللعبة داخل صفحة متصلة بالخادم: الأحداث الحقيقية، التأكيد، الحفظ الدوري، التسليم بين الشاشات */
import { HooverGame, type GameState, type SavedGame } from '../game';
import { mergeSettings, type HooverSettings, type GiftEntry } from '../config';
import type { ServerLink, Msg } from '../net';

export class EngineHost {
  game: HooverGame | null = null;
  primary = false;
  private acks: Record<string, string> = {};
  private ackT = 0;
  private saveT = 0;
  private starting: Promise<void> | null = null;
  onState?: (s: GameState) => void;
  onLibrary?: (g: GiftEntry[]) => void;
  constructor(
    private container: HTMLElement,
    private link: ServerLink,
    public settings: HooverSettings,
  ) {}

  start(restore: SavedGame | null) {
    if (this.game || this.starting) return this.starting ?? Promise.resolve();
    const g = new HooverGame(this.container, this.settings);
    this.game = g;
    (window as unknown as { __game: HooverGame }).__game = g;
    g.onState = (s) => {
      this.onState?.(s);
      if (this.primary) this.link.send({ t: 'state', s });
    };
    g.onLibrary = (gifts) => {
      this.settings.gifts = gifts;
      this.onLibrary?.(gifts);
      if (this.primary) this.link.send({ t: 'library', gifts });
    };
    g.onFx = (fx) => {
      if (this.primary) this.link.send({ t: 'fx', fx });
    };
    g.onReady = () => {
      if (this.primary) this.link.send({ t: 'ready' });
      clearInterval(this.saveT);
      this.saveT = window.setInterval(() => this.primary && this.save(), 10_000);
    };
    g.sfx.start();
    this.starting = g.start(restore).finally(() => (this.starting = null));
    return this.starting;
  }
  setPrimary(v: boolean) {
    const was = this.primary;
    this.primary = v;
    if (v && !was && this.game?.ready) this.link.send({ t: 'ready' });
  }
  ingest(e: { id: string }) {
    if (!this.game) return;
    const r = this.game.ingest(e);
    if (!this.primary) return;
    this.acks[e.id] = r;
    if (!this.ackT) this.ackT = window.setTimeout(() => this.flushAcks(), 60);
  }
  flushAcks() {
    this.ackT = 0;
    const ids = Object.keys(this.acks);
    if (!ids.length) return;
    this.link.send({ t: 'ack', ids, r: this.acks });
    this.acks = {};
  }
  save() {
    const st = this.game?.exportState();
    if (st) this.link.send({ t: 'save', game: st }, true);
  }
  /** رسائل مشتركة بين صفحة اللعب ورابط البث */
  handle(m: Msg) {
    const g = this.game;
    switch (m.t) {
      case 'event':
        this.ingest(m.e as { id: string });
        return true;
      case 'handover':
        this.flushAcks();
        this.save();
        return true;
      case 'settings':
        this.applySettings(mergeSettings(m.s));
        return true;
      case 'cmd':
        g?.command(String(m.c), m.v);
        if (m.c === 'restartGame' || m.c === 'restartLevel' || m.c === 'level') window.setTimeout(() => this.primary && this.save(), 300);
        return true;
      case 'test':
        if (!g) return true;
        if (m.kind === 'gift') g.testGift(m.entry as GiftEntry, Number(m.count) || 1, m.user as { name: string }, !!m.combo);
        else g.testEvent(m.kind as 'like', m.user as { name: string }, m.extra as object);
        return true;
      case 'input':
        g?.setRemote(Number(m.f), Number(m.r), !!m.b);
        return true;
    }
    return false;
  }
  applySettings(next: HooverSettings) {
    const reload = !!this.game && next.graphics.quality !== this.settings.graphics.quality;
    this.settings = next;
    if (!this.game) return;
    if (reload) {
      const st = this.game.exportState();
      const prim = this.primary;
      this.destroy();
      this.primary = prim;
      void this.start(st);
    } else this.game.setSettings(next);
  }
  destroy() {
    this.flushAcks();
    clearInterval(this.saveT);
    this.game?.destroy();
    this.game = null;
  }
}
