/** رابط البث (STREAM URL): اللعبة فقط بدون أي إعدادات — لـ OBS / Streamlabs / TikTok LIVE Studio أو التقاط النافذة */
import { mergeSettings, type HooverSettings } from '../config';
import type { SavedGame } from '../game';
import { ServerLink, type Msg } from '../net';
import { CSS } from '../styles';
import { EngineHost } from './engine';

export function streamMain(key: string) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.body.classList.add('screen');
  const app = document.getElementById('app')!;
  const host = document.createElement('div');
  host.className = 'screen-host';
  app.appendChild(host);
  const note = document.createElement('div');
  note.className = 'screen-note';
  app.appendChild(note);
  const say = (t: string) => {
    note.textContent = t;
    note.style.display = t ? 'block' : 'none';
  };
  say('جارٍ الاتصال بالخادم…');

  let engine: EngineHost | null = null;
  let settings: HooverSettings | null = null;
  let helloRestore: SavedGame | null = null;
  const link = new ServerLink({ role: 'screen', k: key }, onMsg, (up) => {
    if (up) say('');
  });
  const ensure = (restore: SavedGame | null) => {
    if (!engine) engine = new EngineHost(host, link, settings ?? mergeSettings(null));
    return engine.start(restore);
  };
  function onMsg(m: Msg) {
    switch (m.t) {
      case 'hello':
        settings = mergeSettings(m.settings);
        helloRestore = (m.restore as SavedGame) ?? null;
        if (engine) engine.applySettings(settings);
        say('');
        return;
      case 'engine':
        // هذه الشاشة هي المحرك الأساسي: تُستعاد الحالة المحفوظة إن لم تكن اللعبة تعمل
        if (!engine?.game) {
          void ensure((m.restore as SavedGame) ?? helloRestore).then(() => engine!.setPrimary(true));
          engine!.primary = true;
        } else engine.setPrimary(true);
        return;
      case 'role':
        if (m.primary === false) {
          if (!engine?.game) void ensure(helloRestore);
          engine?.setPrimary(false);
        }
        return;
      case 'revoked':
        engine?.destroy();
        say('تم تغيير رابط البث من لوحة التحكم — انسخ الرابط الجديد وضعه في برنامج البث.');
        return;
      case 'unreachable':
        if (!engine?.game) {
          // الخادم غير متاح مؤقتاً: نشغّل اللعبة محلياً ونستمر بمحاولة الاتصال
          void ensure(null);
          say('');
        }
        return;
    }
    engine?.handle(m);
  }
  window.addEventListener('pagehide', () => {
    if (engine?.primary) engine.save();
    engine?.flushAcks();
  });
}
