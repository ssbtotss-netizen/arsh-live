/** الوضع المحلي/التجريبي (ملف واحد بدون خادم أو مع خادم التطوير): #play · #screen · #control عبر BroadcastChannel */
import { HooverGame, type GameState } from '../game';
import { ControlPanel, type ConnStatus, type PanelHost } from '../control';
import { Link, type Msg } from '../link';
import { mergeSettings, type HooverSettings, type GiftEntry } from '../config';
import { CSS } from '../styles';

const KEY = 'batoot-hoover-settings-v1';
const load = (): HooverSettings => {
  try {
    return mergeSettings(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    return mergeSettings(null);
  }
};
const persist = (s: HooverSettings) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* التخزين غير متاح */
  }
};

export function legacyMain() {
  const params = new URLSearchParams(location.search);
  const route = location.hash.replace('#', '') || params.get('view') || 'play';
  const room = params.get('room') || 'main';
  const key = params.get('key') || '';

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const app = document.getElementById('app')!;

  let settings = load();

  function links() {
    const base = `${location.origin}${location.pathname}`;
    const q = room !== 'main' ? `?room=${encodeURIComponent(room)}` : '';
    return { screen: `${base}${q}#screen`, control: `${base}${q}${key ? `${q ? '&' : '?'}key=${encodeURIComponent(key)}` : ''}#control`, room };
  }

  function createGame(container: HTMLElement, onState: (s: GameState) => void, onLib: (g: GiftEntry[]) => void) {
    const g = new HooverGame(container, settings);
    g.onState = onState;
    g.onLibrary = onLib;
    void g.start();
    return g;
  }

  if (route === 'screen') {
    document.body.classList.add('screen');
    const host = document.createElement('div');
    host.className = 'screen-host';
    app.appendChild(host);
    let game: HooverGame;
    const link = new Link(room, 'screen', onMsg, key);
    const sendState = (s: GameState) => link.send({ t: 'state', s });
    const sendLib = (gifts: GiftEntry[]) => {
      settings.gifts = gifts;
      persist(settings);
      link.send({ t: 'library', gifts });
    };
    game = createGame(host, sendState, sendLib);
    (window as unknown as { __game: HooverGame }).__game = game;
    game.sfx.start();
    window.addEventListener('pointerdown', () => game.sfx.start(), { once: true });
    function onMsg(m: Msg) {
      if (m.t === 'settings') {
        const next = mergeSettings(m.s);
        const reload = next.graphics.quality !== settings.graphics.quality;
        settings = next;
        persist(settings);
        if (reload) {
          game.destroy();
          game = createGame(host, sendState, sendLib);
          (window as unknown as { __game: HooverGame }).__game = game;
        } else game.setSettings(settings);
      } else if (m.t === 'cmd') game.command(String(m.c), m.v);
      else if (m.t === 'test') {
        if (m.kind === 'gift') game.testGift(m.entry as GiftEntry, Number(m.count) || 1, m.user as { name: string }, !!m.combo);
        else game.testEvent(m.kind as 'like', m.user as { name: string }, m.extra as object);
      } else if (m.t === 'event') game.ingest(m.e);
      else if (m.t === 'hello') link.send({ t: 'library', gifts: settings.gifts });
    }
    link.send({ t: 'hello-screen' });
  } else if (route === 'control') {
    document.body.classList.add('control');
    const wrap = document.createElement('div');
    wrap.className = 'control-wrap';
    wrap.innerHTML = `<header class="top"><div class="brand"><b>BATOOT GAMING</b><span>لوحة تحكم المكنسة الخارقة</span></div><a class="ghost" href="#screen" target="_blank" rel="noopener">فتح شاشة اللعبة</a></header>`;
    const root = document.createElement('div');
    wrap.appendChild(root);
    app.appendChild(wrap);
    let link: Link;
    const hostApi: PanelHost = {
      save(next) {
        settings = next;
        persist(next);
        link.send({ t: 'settings', s: next });
      },
      cmd: (c, v) => link.send({ t: 'cmd', c, v }),
      testGift: (entry, count, user, combo) => link.send({ t: 'test', kind: 'gift', entry, count, user, combo }),
      testEvent: (type, user, extra) => link.send({ t: 'test', kind: type, user, extra }),
      serverSend: (m) => link.send(m as Msg),
      serverAvailable: () => link?.serverAvailable ?? false,
      links,
      local: false,
    };
    const panel = new ControlPanel(root, hostApi, settings);
    link = new Link(
      room,
      'control',
      (m) => {
        if (m.t === 'state') panel.setState(m.s as GameState);
        else if (m.t === 'library') {
          settings.gifts = m.gifts as GiftEntry[];
          persist(settings);
          panel.setLibrary(settings.gifts);
        } else if (m.t === 'conn') panel.setConn(m as unknown as ConnStatus);
        else if (m.t === 'keys') panel.setKeys(m as { relay?: string; room?: string });
        else if (m.t === 'server') panel.setSettings(settings);
        else if (m.t === 'hello-screen') link.send({ t: 'settings', s: settings });
      },
      key,
    );
    link.send({ t: 'hello' });
    setTimeout(() => link.send({ t: 'settings', s: settings }), 400);
  } else {
    // صفحة اللعب الكاملة (تجربة + تحكم)
    document.body.classList.add('play');
    app.innerHTML = `
    <header class="top">
      <div class="brand"><svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true"><path d="M32 3l25 14v30L32 61 7 47V17z" fill="#12151a" stroke="#2ee6a8" stroke-width="3"/><circle cx="32" cy="34" r="13" fill="#f4f6f8"/><circle cx="32" cy="34" r="5" fill="#2ee6a8"/><path d="M19 22h26" stroke="#f5c542" stroke-width="3" stroke-linecap="round"/></svg><div><b>BATOOT GAMING</b><span>مركز الألعاب التفاعلية</span></div></div>
      <div class="topacts"><span class="ver">المكنسة الخارقة · نسخة البث v0.2</span><a class="ghost" href="#screen" target="_blank" rel="noopener">شاشة البث</a><a class="ghost" href="#control" target="_blank" rel="noopener">لوحة التحكم</a></div>
    </header>
    <main class="layout">
      <section class="stagecol">
        <div class="hero"><h1>اللعب بيدك. والتحدي بيد جمهورك.</h1><p>نظّف المكان بالكامل — المشاهدون يرسلون مكانس مساعدة أو أوساخاً إضافية بهداياهم.</p></div>
        <div class="stage" id="stage"><button class="startbtn" id="start"><i>▶</i><b>العب الآن</b><small>المكنسة الخارقة قابلة للعب — تحكم يدوي أو تنظيف تلقائي</small></button></div>
        <div class="bar">
          <button class="btn primary" data-act="auto">تشغيل تلقائي</button>
          <button class="btn" data-act="restartLevel">إعادة المرحلة</button>
          <button class="btn" data-act="restartGame">البدء من لفل 1</button>
          <button class="btn" data-act="full">ملء الشاشة</button>
          <button class="btn" data-act="pause">إيقاف مؤقت</button>
        </div>
        <p class="hint">التحكم: W/S للتقدم والرجوع، A/D للالتفاف، اضغط Shift باستمرار للسرعة، أو أزرار اللمس. الكاميرا تتبع المكنسة من الخلف. الأرقام 1–9 ترسل هدايا تجريبية سريعة.</p>
        <div class="pad" id="pad">
          <button data-p="left" aria-label="التفاف يسار">↶</button><button data-p="up" aria-label="تقدم">↑</button><button data-p="down" aria-label="رجوع">↓</button><button data-p="right" aria-label="التفاف يمين">↷</button><button data-p="boost" class="boost" aria-label="سرعة">⚡ Shift</button>
        </div>
      </section>
      <aside class="paneldock" id="panel"></aside>
    </main>
    <section class="library">
      <h2>مكتبة الألعاب</h2>
      <div class="cards" id="cards"></div>
    </section>`;
    const stage = document.getElementById('stage')!;
    let game: HooverGame | null = null;
    let panel: ControlPanel;
    const link = new Link(room, 'control', (m) => {
      if (m.t === 'hello-screen') link.send({ t: 'settings', s: settings });
      if (m.t === 'event') game?.ingest(m.e);
      if (m.t === 'conn') panel.setConn(m as unknown as ConnStatus);
      if (m.t === 'keys') panel.setKeys(m as { relay?: string; room?: string });
      if (m.t === 'server') panel.setSettings(settings);
    }, key);
    const onState = (s: GameState) => panel.setState(s);
    const onLib = (g: GiftEntry[]) => {
      settings.gifts = g;
      persist(settings);
      panel.setLibrary(g);
    };
    const hostApi: PanelHost = {
      save(next) {
        const reload = next.graphics.quality !== settings.graphics.quality;
        settings = next;
        persist(next);
        link.send({ t: 'settings', s: next });
        if (!game) return;
        if (reload) {
          game.destroy();
          game = createGame(stage, onState, onLib);
          game.sfx.start();
        } else game.setSettings(next);
      },
      cmd(c, v) {
        game?.command(c, v);
        link.send({ t: 'cmd', c, v });
      },
      testGift(entry, count, user, combo) {
        game?.testGift(entry, count, user, combo);
        link.send({ t: 'test', kind: 'gift', entry, count, user, combo });
      },
      testEvent(type, user, extra) {
        game?.testEvent(type, user, extra);
        link.send({ t: 'test', kind: type, user, extra });
      },
      serverSend: (m) => link.send(m as Msg),
      serverAvailable: () => link.serverAvailable,
      links,
      local: true,
    };
    panel = new ControlPanel(document.getElementById('panel')!, hostApi, settings);
    const start = () => {
      if (game) return;
      document.getElementById('start')?.remove();
      game = createGame(stage, onState, onLib);
      game.sfx.start();
      (window as unknown as { __game: HooverGame }).__game = game;
    };
    document.getElementById('start')!.addEventListener('click', start);
    document.querySelector('.bar')!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      const act = b.dataset.act;
      if (!game && act !== 'full') start();
      if (act === 'auto') {
        settings.vacuum.autoClean = !settings.vacuum.autoClean;
        hostApi.save(structuredClone(settings));
        panel.setSettings(settings);
        b.classList.toggle('primary', settings.vacuum.autoClean);
      } else if (act === 'full') {
        const el = stage as HTMLElement & { webkitRequestFullscreen?: () => void };
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
        else void el.requestFullscreen?.().catch(() => undefined);
      } else if (act) hostApi.cmd(act);
    });
    const pad = { up: false, down: false, left: false, right: false, boost: false };
    const applyPad = () => game?.setTouch((pad.up ? 1 : 0) - (pad.down ? 1 : 0), (pad.left ? 1 : 0) - (pad.right ? 1 : 0), pad.boost);
    document.querySelectorAll<HTMLButtonElement>('#pad button').forEach((b) => {
      const k = b.dataset.p as keyof typeof pad;
      const on = (v: boolean) => (e: Event) => {
        e.preventDefault();
        pad[k] = v;
        b.classList.toggle('on', v);
        applyPad();
      };
      b.addEventListener('pointerdown', on(true));
      b.addEventListener('pointerup', on(false));
      b.addEventListener('pointerleave', on(false));
      b.addEventListener('pointercancel', on(false));
    });
    // اختصارات الهدايا (من الإصدار 22): الأرقام 1–9 ترسل هدية تجريبية من الهدايا المفعّلة مرتبة من الأرخص
    window.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement | null;
      if (!game || (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
      const m = /^Digit([1-9])$/.exec(e.code);
      if (!m) return;
      const list = settings.gifts.filter((g) => g.enabled).sort((a, b) => a.coins - b.coins);
      const g = list[Number(m[1]) - 1];
      if (g) hostApi.testGift(g, 1, { name: 'اختبار سريع' }, false);
    });
    // مكتبة الألعاب (اللعبة الأولى متاحة، البقية حسب خطة التطوير)
    const games: [string, string, string][] = [
      ['المكنسة الخارقة', 'Super Hoover', 'متاحة الآن'],
      ['حلبة الجليد', 'Super Ice Rink', 'قيد التطوير'],
      ['سباق القنبلة', 'Bomb Run', 'قيد التطوير'],
      ['الحلاق', 'Hair Cutter', 'قيد التطوير'],
      ['تنظيف شعار النادي', 'Flag Stadium', 'قيد التطوير'],
      ['تجفيف البحيرة', 'Drain the Lagoon', 'قيد التطوير'],
      ['تحطيم الذهب', 'Shred a Gold Billion', 'قيد التطوير'],
      ['قص العشب', 'Cut The Grass', 'قيد التطوير'],
      ['سباق الهجن', 'Camel Racing', 'قيد التطوير'],
      ['الحشود', 'Crowd Rush', 'قيد التطوير'],
      ['صراع القمة', 'Battle for the Top', 'قيد التطوير'],
      ['المصارعة', 'Wrestling', 'قيد التطوير'],
      ['حرب الشاحنات', 'Truck War', 'قيد التطوير'],
    ];
    document.getElementById('cards')!.innerHTML = games
      .map(([ar, en, st], i) => `<article class="gcard ${i === 0 ? 'live' : ''}"><div class="cover c${i % 6}"><span class="pro">${i === 0 ? 'مجانية للتجربة' : 'PRO'}</span><b>${en}</b></div><h3>${ar}</h3><p>${en}</p><span class="status">${st}</span></article>`)
      .join('');
  }
}
