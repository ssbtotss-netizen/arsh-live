/** صفحة اللعب والتحكم (GAME URL): تحتاج تسجيل دخول. تشغّل اللعبة هنا، أو تتحول لقيادة عن بُعد عندما يعمل رابط البث */
import { mergeSettings, type HooverSettings, type GiftEntry } from '../config';
import { ControlPanel, type ConnStatus, type Monitor, type PanelHost } from '../control';
import type { GameState, SavedGame } from '../game';
import { ServerLink, api, type Msg } from '../net';
import { CSS, CSS_PROD } from '../styles';
import { EngineHost } from './engine';
import { serverCatalog, giftToast } from '../gifts/remote';

interface Me {
  user: { name: string; email: string };
  creator: { links: { game: string; stream: string; overlay: string; viewer: string }; tiktokUsername: string | null };
}

export async function playMain() {
  const style = document.createElement('style');
  style.textContent = CSS + CSS_PROD;
  document.head.appendChild(style);
  document.body.classList.add('play');
  const r = await api<Me>('/api/me');
  if (r.status === 401) {
    location.href = '/login?next=/play';
    return;
  }
  const me = r.data;
  const app = document.getElementById('app')!;
  app.innerHTML = `
  <header class="top">
    <div class="brand"><svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true"><path d="M32 3l25 14v30L32 61 7 47V17z" fill="#12151a" stroke="#2ee6a8" stroke-width="3"/><circle cx="32" cy="34" r="13" fill="#f4f6f8"/><circle cx="32" cy="34" r="5" fill="#2ee6a8"/><path d="M19 22h26" stroke="#f5c542" stroke-width="3" stroke-linecap="round"/></svg><div><b>BATOOT GAMING</b><span>المكنسة الخارقة — صفحة اللعب والتحكم</span></div></div>
    <div class="topacts"><span class="livechip" id="tk">TikTok</span><span class="livechip" id="sl">Streamlabs</span><span class="livechip" id="eng">اللعبة</span><a class="ghost" href="/dashboard">لوحة التحكم</a><a class="ghost" href="/dashboard#live">START LIVE</a></div>
  </header>
  <main class="layout">
    <section class="stagecol">
      <div class="stage" id="stage"></div>
      <div class="bar">
        <button class="btn primary" data-act="auto">تشغيل تلقائي</button>
        <button class="btn" data-act="restartLevel">إعادة المرحلة</button>
        <button class="btn" data-act="restartGame">البدء من لفل 1</button>
        <button class="btn" data-act="pause">إيقاف مؤقت</button>
        <button class="btn" data-act="full">ملء الشاشة</button>
        <button class="btn" data-act="clean">وضع الالتقاط النظيف</button>
        <button class="btn" data-act="stream">فتح رابط البث</button>
      </div>
      <p class="hint">التحكم: W/S للتقدم والرجوع، A/D للالتفاف، Shift للسرعة. عندما تعمل اللعبة في رابط البث (OBS / TikTok LIVE Studio) تبقى هذه الصفحة لوحة قيادة: نفس الأزرار تقود المكنسة هناك.</p>
      <div class="pad" id="pad">
        <button data-p="left" aria-label="التفاف يسار">↶</button><button data-p="up" aria-label="تقدم">↑</button><button data-p="down" aria-label="رجوع">↓</button><button data-p="right" aria-label="التفاف يمين">↷</button><button data-p="boost" class="boost" aria-label="سرعة">⚡ Shift</button>
      </div>
    </section>
    <aside class="paneldock" id="panel"></aside>
  </main>
  <button class="btn exitclean" id="exitclean">إظهار الواجهة</button>`;
  const stage = document.getElementById('stage')!;
  const chip = (id: string, cls: string, text: string) => {
    const el = document.getElementById(id)!;
    el.className = `livechip ${cls}`;
    el.textContent = text;
  };
  let settings: HooverSettings = mergeSettings(null);
  let mode: 'wait' | 'engine' | 'remote' = 'wait';
  let remoteState: GameState | null = null;
  let engineRole: string | null = null;

  const link = new ServerLink({ role: 'control', engine: '1' }, onMsg, (up) => {
    if (!up) chip('eng', 'bad', 'الخادم غير متصل — إعادة المحاولة…');
  });
  const engine = new EngineHost(stage, link, settings);
  engine.onState = (s) => panel.setState(s);
  engine.onLibrary = (g) => panel.setLibrary(g);

  const hostApi: PanelHost = {
    save(next) {
      settings = next;
      link.send({ t: 'settings', s: next }, true);
      engine.applySettings(next);
    },
    cmd(c, v) {
      if (mode === 'engine') engine.handle({ t: 'cmd', c, v });
      else link.send({ t: 'cmd', c, v });
    },
    testGift(entry, count, user, combo) {
      if (mode === 'engine') engine.handle({ t: 'test', kind: 'gift', entry, count, user, combo });
      else link.send({ t: 'test', kind: 'gift', entry, count, user, combo });
    },
    testEvent(type, user, extra) {
      if (mode === 'engine') engine.handle({ t: 'test', kind: type, user, extra });
      else link.send({ t: 'test', kind: type, user, extra });
    },
    serverSend: (m) => link.send(m as Msg),
    serverAvailable: () => true,
    links: () => ({ screen: me.creator.links.stream, control: me.creator.links.game, room: '' }),
    local: false,
    production: { links: me.creator.links, dashboard: '/dashboard' },
    catalog: serverCatalog(),
  };
  const panel = new ControlPanel(document.getElementById('panel')!, hostApi, settings);

  function showRemote() {
    stage.querySelector('.remote')?.remove();
    const s = remoteState;
    const box = document.createElement('div');
    box.className = 'remote';
    box.innerHTML = `
      <h2>اللعبة تعمل الآن في رابط البث</h2>
      <div class="sub">هذه الصفحة لوحة قيادة: W/A/S/D أو الأزرار تقود المكنسة في البث مباشرة</div>
      <div class="big" data-r="pct">${s ? `${s.dirtPct}%` : '—'}</div>
      <div class="sub">DIRT LEFT</div>
      <div class="kv"><span data-r="lvl">${s ? `لفل ${s.level} · ${s.levelName}` : 'بانتظار حالة اللعبة…'}</span><span data-r="wins">فوز × ${s?.wins ?? 0}</span><span data-r="hp">مساعدون ${s?.helpers.length ?? 0}</span><span data-r="fps">FPS ${s?.fps ?? '—'}</span></div>
      <div class="keys"><i></i><i data-k="up">W</i><i></i><i data-k="left">A</i><i data-k="down">S</i><i data-k="right">D</i></div>`;
    stage.appendChild(box);
  }
  function updateRemote() {
    const s = remoteState;
    const box = stage.querySelector('.remote');
    if (!box || !s) return;
    const set = (k: string, v: string) => {
      const el = box.querySelector(`[data-r="${k}"]`);
      if (el) el.textContent = v;
    };
    set('pct', s.phase === 'countdown' && s.countdown != null ? `${s.countdown}` : `${s.dirtPct}%`);
    set('lvl', `لفل ${s.level} · ${s.levelName}`);
    set('wins', `فوز × ${s.wins}`);
    set('hp', `مساعدون ${s.helpers.length}`);
    set('fps', `FPS ${s.fps}`);
  }
  function setMode(next: 'engine' | 'remote', restore: SavedGame | null) {
    if (next === mode && (next !== 'engine' || engine.game)) return;
    mode = next;
    if (next === 'engine') {
      stage.querySelector('.remote')?.remove();
      engine.primary = true;
      void engine.start(restore);
      chip('eng', 'on', 'اللعبة تعمل هنا');
    } else {
      engine.destroy();
      engine.primary = false;
      showRemote();
      chip('eng', 'warn', 'اللعبة تعمل في رابط البث');
    }
  }
  function onMsg(m: Msg) {
    switch (m.t) {
      case 'hello': {
        if (m.settings) settings = mergeSettings(m.settings);
        else link.send({ t: 'settings', s: settings });
        engine.applySettings(settings);
        panel.setSettings(settings);
        panel.setConn(m.tiktok as ConnStatus);
        panel.setStreamlabs(m.streamlabs as ConnStatus);
        if (m.monitor) panel.setMonitor(m.monitor as Monitor);
        if (m.state) remoteState = m.state as GameState;
        tk(m.tiktok as ConnStatus);
        slc(m.streamlabs as ConnStatus);
        return;
      }
      case 'engine':
        setMode('engine', (m.restore as SavedGame) ?? null);
        return;
      case 'role':
        engineRole = (m.engineRole as string) ?? null;
        if (m.primary === false) setMode('remote', null);
        if (m.primary === true && mode !== 'engine') setMode('engine', null);
        return;
      case 'state':
        remoteState = m.s as GameState;
        panel.setState(remoteState);
        if (mode === 'remote') updateRemote();
        return;
      case 'library':
        settings.gifts = m.gifts as GiftEntry[];
        panel.setLibrary(settings.gifts);
        return;
      case 'conn':
        if (m.kind === 'tiktok') {
          panel.setConn(m.s as ConnStatus);
          tk(m.s as ConnStatus);
        } else {
          panel.setStreamlabs(m.s as ConnStatus);
          slc(m.s as ConnStatus);
        }
        return;
      case 'monitor':
        panel.setMonitor(m.m as Monitor);
        tk((m.m as Monitor).tiktok);
        slc((m.m as Monitor).streamlabs);
        return;
      case 'catalog.new':
        giftToast(m.gift as { name: string; image?: string; coins?: number }, () => panel.openAdd());
        return;
      case 'unreachable':
        // الخادم غير متاح: نلعب محلياً حتى يعود الاتصال
        if (mode === 'wait') setMode('engine', null);
        return;
    }
    if (mode === 'engine') engine.handle(m);
    void engineRole;
  }
  const tk = (s?: ConnStatus) => (!s ? undefined : chip('tk', s.live ? 'on' : s.state === 'error' ? 'bad' : s.state === 'idle' ? '' : 'warn', s.live ? 'CONNECTED – LIVE' : s.state === 'idle' ? 'TikTok غير متصل' : s.state === 'error' ? 'TikTok: خطأ' : s.state === 'waiting' ? 'بانتظار بدء البث' : 'TikTok: جارٍ الاتصال…'));
  const slc = (s?: ConnStatus) => (!s ? undefined : chip('sl', s.state === 'connected' ? 'on' : s.state === 'error' ? 'bad' : '', s.state === 'connected' ? 'Streamlabs متصل' : s.state === 'error' ? 'Streamlabs: خطأ' : 'Streamlabs غير متصل'));

  // أزرار الشريط
  document.querySelector('.bar')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    const act = b?.dataset.act;
    if (!act) return;
    if (act === 'auto') {
      settings.vacuum.autoClean = !settings.vacuum.autoClean;
      hostApi.save(structuredClone(settings));
      panel.setSettings(settings);
    } else if (act === 'full') {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      else void stage.requestFullscreen?.().catch(() => undefined);
    } else if (act === 'clean') document.body.classList.add('clean-mode');
    else if (act === 'stream') window.open(me.creator.links.stream, '_blank', 'noopener');
    else hostApi.cmd(act);
  });
  document.getElementById('exitclean')!.addEventListener('click', () => document.body.classList.remove('clean-mode'));

  // القيادة: محلياً أو عن بُعد
  const pad = { up: false, down: false, left: false, right: false, boost: false };
  const keys = new Set<string>();
  let lastSent = 0;
  const vec = () => {
    const f = (pad.up || keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (pad.down || keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const t = (pad.left || keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (pad.right || keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
    return { f, t, b: pad.boost || keys.has('ShiftLeft') || keys.has('ShiftRight') };
  };
  const pushInput = (force = false) => {
    const v = vec();
    if (mode === 'engine') {
      engine.game?.setTouch((pad.up ? 1 : 0) - (pad.down ? 1 : 0), (pad.left ? 1 : 0) - (pad.right ? 1 : 0), pad.boost);
      return;
    }
    if (mode !== 'remote') return;
    const now = performance.now();
    if (!force && now - lastSent < 60) return;
    lastSent = now;
    link.send({ t: 'input', f: v.f, r: v.t, b: v.b });
    const box = stage.querySelector('.remote');
    box?.querySelector('[data-k="up"]')?.classList.toggle('on', v.f > 0);
    box?.querySelector('[data-k="down"]')?.classList.toggle('on', v.f < 0);
    box?.querySelector('[data-k="left"]')?.classList.toggle('on', v.t > 0);
    box?.querySelector('[data-k="right"]')?.classList.toggle('on', v.t < 0);
  };
  window.setInterval(() => {
    const v = vec();
    if (mode === 'remote' && (v.f || v.t || v.b)) pushInput(true);
  }, 150);
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return;
    if (e.type === 'keydown') keys.add(e.code);
    else keys.delete(e.code);
    if (mode === 'remote') {
      pushInput(true);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    }
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', () => {
    keys.clear();
    pushInput(true);
  });
  document.querySelectorAll<HTMLButtonElement>('#pad button').forEach((b) => {
    const k = b.dataset.p as keyof typeof pad;
    const on = (v: boolean) => (e: Event) => {
      e.preventDefault();
      pad[k] = v;
      b.classList.toggle('on', v);
      pushInput(true);
    };
    b.addEventListener('pointerdown', on(true));
    b.addEventListener('pointerup', on(false));
    b.addEventListener('pointerleave', on(false));
    b.addEventListener('pointercancel', on(false));
  });
  window.addEventListener('pagehide', () => {
    if (mode === 'engine') engine.save();
  });
}
