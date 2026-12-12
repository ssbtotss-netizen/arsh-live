/** لوحة صانع المحتوى: البداية، START LIVE، الربط، إعدادات اللعبة، قوائم الدعم، المراقبة، الحساب */
import { mergeSettings, type HooverSettings, type GiftEntry, type OverlaySettings } from '../config';
import { ControlPanel, h, type ConnStatus, type Monitor, type PanelHost } from '../control';
import type { GameState } from '../game';
import { ServerLink, api, esc, type Msg } from '../net';
import { BRAND_SVG, gameCards } from './landing';
import { serverCatalog, giftToast } from '../gifts/remote';

export interface Me {
  user: { id: string; email: string; name: string };
  creator: {
    tiktokUsername: string | null;
    links: { game: string; stream: string; overlay: string; viewer: string };
    relay: { url: string; key: string };
    onboarding: Record<string, string>;
    readiness: Monitor['readiness'];
  };
  integrations: { tiktok?: { provider: string; username: string; hasKey: boolean; keyHint: string | null; urlTemplate?: string; enabled: boolean }; streamlabs?: { hasToken: boolean; tokenHint: string | null; enabled: boolean } };
  providers: Record<string, string>;
  version: string;
}

const TABS: [string, string][] = [
  ['overview', 'البداية'],
  ['live', 'START LIVE'],
  ['connect', 'الربط'],
  ['game', 'إعدادات اللعبة'],
  ['overlay', 'قوائم الدعم'],
  ['monitor', 'المراقبة'],
  ['account', 'الحساب'],
];

export function dashboard(me0: Me) {
  let me = me0;
  let settings: HooverSettings = mergeSettings(null);
  let haveSettings = false;
  let tiktok: ConnStatus = { state: 'idle' };
  let streamlabs: ConnStatus = { state: 'idle' };
  let monitor: Monitor | null = null;
  let state: GameState | null = null;
  let panel: ControlPanel | null = null;
  const app = document.getElementById('app')!;
  app.innerHTML = `<header class="top"><a class="brand" href="/" style="color:inherit;text-decoration:none">${BRAND_SVG}<div><b>BATOOT GAMING</b><span>لوحة صانع المحتوى</span></div></a>
    <div class="topacts"><span class="livechip" id="tk">TikTok</span><span class="livechip" id="sl">Streamlabs</span><span class="livechip" id="eng">اللعبة</span><a class="btn primary" href="/play" target="_blank" rel="noopener">فتح صفحة اللعب</a><button class="ghost" id="logout" type="button">خروج</button></div></header>
    <div class="dash"><nav class="side">${TABS.map(([id, l]) => `<a href="#${id}" data-t="${id}">${l}</a>`).join('')}</nav><main class="main" id="main"></main></div>`;
  const main = document.getElementById('main')!;
  document.getElementById('logout')!.onclick = async () => {
    await api('/api/auth/logout', {});
    location.href = '/';
  };
  const chip = (id: string, cls: string, text: string) => {
    const el = document.getElementById(id)!;
    el.className = `livechip ${cls}`;
    el.textContent = text;
  };
  const chips = () => {
    chip('tk', tiktok.live ? 'on' : tiktok.state === 'error' ? 'bad' : tiktok.state === 'idle' ? '' : 'warn', tiktok.live ? 'CONNECTED – LIVE' : tiktok.state === 'idle' ? 'TikTok غير متصل' : tiktok.state === 'error' ? 'TikTok: خطأ' : 'TikTok: بانتظار البث');
    chip('sl', streamlabs.state === 'connected' ? 'on' : streamlabs.state === 'error' ? 'bad' : '', streamlabs.state === 'connected' ? 'Streamlabs متصل' : streamlabs.state === 'error' ? 'Streamlabs: خطأ' : 'Streamlabs غير متصل');
    const e = monitor?.engine;
    chip('eng', e ? (e.ready ? 'on' : 'warn') : '', e ? (e.role === 'screen' ? 'اللعبة تعمل في رابط البث' : 'اللعبة تعمل في صفحة اللعب') : 'اللعبة لا تعمل');
  };
  const refreshMe = async () => {
    const r = await api<Me>('/api/me');
    if (r.ok) me = r.data;
  };

  const link = new ServerLink({ role: 'control' }, (m: Msg) => {
    switch (m.t) {
      case 'hello':
        if (m.settings) {
          settings = mergeSettings(m.settings);
          haveSettings = true;
        }
        tiktok = (m.tiktok as ConnStatus) ?? tiktok;
        streamlabs = (m.streamlabs as ConnStatus) ?? streamlabs;
        monitor = (m.monitor as Monitor) ?? monitor;
        state = (m.state as GameState) ?? state;
        if (!haveSettings) {
          link.send({ t: 'settings', s: settings });
          haveSettings = true;
        }
        panel?.setSettings(settings);
        rerenderSoft();
        break;
      case 'settings':
        settings = mergeSettings(m.s);
        panel?.setSettings(settings);
        break;
      case 'library':
        settings.gifts = m.gifts as GiftEntry[];
        panel?.setLibrary(settings.gifts);
        break;
      case 'conn':
        if (m.kind === 'tiktok') tiktok = m.s as ConnStatus;
        else streamlabs = m.s as ConnStatus;
        panel?.setConn(tiktok);
        panel?.setStreamlabs(streamlabs);
        rerenderSoft();
        break;
      case 'monitor':
        monitor = m.m as Monitor;
        tiktok = monitor.tiktok;
        streamlabs = monitor.streamlabs;
        me.creator.readiness = monitor.readiness;
        panel?.setMonitor(monitor);
        rerenderSoft();
        break;
      case 'readiness':
        me.creator.readiness = m.r as Monitor['readiness'];
        rerenderSoft();
        break;
      case 'state':
        state = m.s as GameState;
        panel?.setState(state);
        break;
      case 'catalog.new':
        giftToast(m.gift as { name: string; image?: string; coins?: number }, () => {
          location.hash = '#game';
          setTimeout(() => panel?.openAdd(), 100);
        });
        break;
    }
    chips();
  });

  /* ───── التنقل ───── */
  let tab = 'overview';
  const soft: Record<string, () => void> = {};
  function go() {
    tab = TABS.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
    document.querySelectorAll<HTMLAnchorElement>('.side a').forEach((a) => a.classList.toggle('on', a.dataset.t === tab));
    panel = null;
    for (const k of Object.keys(soft)) delete soft[k];
    main.replaceChildren(...(VIEWS[tab]?.() ?? []));
    window.scrollTo(0, 0);
  }
  function rerenderSoft() {
    soft[tab]?.();
  }
  window.addEventListener('hashchange', go);

  const card = (title: string, ...kids: (Node | string | null | false)[]) => h('section', { class: 'card' }, h('h3', {}, title), ...(kids.filter(Boolean) as (Node | string)[]));
  const copyBtn = (v: () => string, label = 'نسخ', after?: () => void) => {
    const b = h('button', { type: 'button', class: 'btn sm' }, label);
    b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(v());
        b.textContent = 'تم النسخ ✓';
      } catch {
        b.textContent = 'انسخ يدوياً';
      }
      after?.();
      setTimeout(() => (b.textContent = label), 2000);
    };
    return b;
  };
  const linkRow = (label: string, url: string, hint: string, after?: () => void) => h('div', { class: 'linkrow' }, h('b', {}, label), h('code', {}, url), h('div', { class: 'row wrap' }, copyBtn(() => url, 'نسخ', after), h('a', { class: 'btn sm', href: url, target: '_blank', rel: 'noopener' }, 'فتح')), h('small', { class: 'muted' }, hint));
  const mark = (step: string) => void api('/api/creator/onboarding', { step }).then((r) => r.ok && ((me.creator.onboarding = (r.data as { onboarding: Record<string, string> }).onboarding), rerenderSoft()));
  const readyBadge = () => (me.creator.readiness.ready ? h('span', { class: 'badge ready' }, 'LIVE – READY TO PLAY') : h('span', { class: 'badge beta' }, 'بانتظار الاختبار الحقيقي'));

  /* ───── الصفحات ───── */
  const VIEWS: Record<string, () => Node[]> = {
    overview() {
      const ob = me.creator.onboarding ?? {};
      const R = me.creator.readiness;
      const u = h('input', { type: 'text', value: me.creator.tiktokUsername ?? '', placeholder: 'يوزر تيك توك بدون @', dir: 'ltr' }) as HTMLInputElement;
      const steps: [boolean, string, string, Node | null][] = [
        [true, 'إنشاء الحساب', me.user.email, null],
        [!!me.creator.tiktokUsername, 'يوزر TikTok', 'اسم المستخدم فقط — لا كلمة مرور ولا مفتاح بث', h('div', { class: 'row' }, u, h('button', { type: 'button', class: 'btn sm primary', onclick: async () => { const r = await api<{ error?: string }>('/api/creator/profile', { tiktokUsername: u.value }); if (r.ok) { await refreshMe(); go(); } else alert(r.data.error); } }, 'حفظ'))],
        [!!ob.step_game, 'اختيار المكنسة الخارقة', 'اللعبة المتاحة الآن', h('button', { type: 'button', class: 'btn sm', onclick: () => mark('game') }, ob.step_game ? 'تم الاختيار' : 'اختيار')],
        [!!ob.step_gifts, 'تخصيص الهدايا', 'ماذا تفعل كل هدية داخل اللعبة', h('a', { class: 'btn sm', href: '#game', onclick: () => mark('gifts') }, 'فتح مكتبة الهدايا')],
        [!!me.integrations.streamlabs?.hasToken, 'ربط Streamlabs (اختياري)', 'للتبرعات مع كلمات المساعدة والتخريب', h('a', { class: 'btn sm', href: '#connect' }, 'ربط')],
        [!!ob.step_overlay, 'تصميم قائمة الدعم', 'عمودي يمين/يسار أو أفقي', h('a', { class: 'btn sm', href: '#overlay' }, 'تصميم')],
        [R.stream, 'تشغيل اللعبة', 'افتح رابط البث في OBS أو TikTok LIVE Studio', h('a', { class: 'btn sm', href: me.creator.links.stream, target: '_blank', rel: 'noopener' }, 'تشغيل')],
        [!!ob.step_copy, 'نسخ رابط البث', 'لإضافته كمصدر في برنامج البث', copyBtn(() => me.creator.links.stream, 'نسخ الرابط', () => mark('copy'))],
      ];
      const list = h('div', { class: 'ob' }, ...steps.map(([done, t, d, act], i) => h('div', { class: `obi ${done ? 'done' : ''}` }, h('span', { class: 'n' }, done ? '✓' : String(i + 1)), h('div', {}, h('b', {}, t), h('small', {}, d)), act ?? h('span', {}))));
      const checks = h(
        'div',
        { class: 'mgrid' },
        ...([
          ['حدث حقيقي من TikTok', R.tiktok],
          ['تشغيل رابط البث', R.stream],
          ['هدية حقيقية نُفذت', R.gift],
          ['تبرع Streamlabs حقيقي (اختياري)', R.streamlabs],
        ] as [string, boolean][]).map(([k, v]) => h('div', { class: `mcell ${v ? 'ok' : ''}` }, h('small', {}, k), h('b', {}, v ? 'تم ✓' : 'لم يتم بعد'))),
      );
      soft.overview = () => {
        if (tab !== 'overview') return;
        const fresh = VIEWS.overview();
        main.replaceChildren(...fresh);
      };
      return [
        h('div', { class: 'row wrap' }, h('h2', { style: 'margin:0' }, `أهلاً ${me.user.name}`), readyBadge()),
        card('خطوات البداية', list),
        card('روابطك', linkRow('GAME URL — اللعب والتحكم', me.creator.links.game, 'صفحة اللعب والتحكم (تحتاج تسجيل دخول).'), linkRow('STREAM URL — للبث', me.creator.links.stream, 'اللعبة فقط بدون أي إعدادات — لبرنامج البث. لا تشاركه علناً.', () => mark('copy')), linkRow('OVERLAY URL — قوائم الدعم', me.creator.links.overlay, 'شفاف — ضعه فوق اللعبة في برنامج البث.'), linkRow('VIEWER URL — صفحة المشاهدين', me.creator.links.viewer, 'شاركها مع جمهورك: الهدايا وتأثيراتها بدون أي تحكم.')),
        card('اختبار الجاهزية الحقيقي', h('p', { class: 'muted' }, 'شارة LIVE – READY TO PLAY تظهر فقط بعد وصول حدث حقيقي من بثك وتنفيذ هدية حقيقية داخل اللعبة. نتائج المحاكاة لا تُحتسب.'), checks, h('a', { class: 'btn primary', href: '#live' }, 'افتح معالج START LIVE')),
        card('مكتبة الألعاب', h('div', { class: 'cards', html: '' })),
      ].map((n) => {
        if (n instanceof HTMLElement && n.querySelector('.cards')) n.querySelector('.cards')!.innerHTML = gameCards(me.creator.readiness.ready ? '<span class="badge ready">LIVE – READY TO PLAY</span>' : '<span class="badge beta">متاحة — بانتظار اختبارك الحقيقي</span>');
        return n;
      });
    },

    live() {
      const R = me.creator.readiness;
      const m = monitor;
      const ago = (t?: number | null) => (t ? `قبل ${Math.max(0, Math.round((Date.now() - t) / 1000))} ث` : '');
      const st = (ok: boolean, wait: string, okText: string) => h('span', { class: `st ${ok ? 'ok' : 'wait'}` }, ok ? okText : wait);
      const configured = !!me.integrations.tiktok;
      const steps: [boolean, string, (Node | string)[]][] = [
        [!!tiktok.live, 'اربط TikTok', [st(!!tiktok.live, tiktok.state === 'error' ? `خطأ: ${tiktok.message ?? ''}` : configured ? 'بانتظار تأكيد البث المباشر' : 'لم يُضبط الربط بعد', 'CONNECTED – LIVE'), configured ? h('button', { type: 'button', class: 'btn sm primary', onclick: () => void api('/api/integrations/tiktok/connect', {}) }, 'اتصال الآن') : h('a', { class: 'btn sm primary', href: '#connect' }, 'إعداد الربط'), h('p', { class: 'muted' }, 'ابدأ البث في TikTok أولاً، ثم اضغط اتصال. لا تظهر علامة LIVE إلا بعد تأكيد حقيقي.')]],
        [!!m?.lastEventAt, 'تحقق من وصول الأحداث', [st(!!m?.lastEventAt, 'لم يصل أي حدث حقيقي بعد', `آخر حدث حقيقي ${ago(m?.lastEventAt)}`), h('p', { class: 'muted' }, 'اطلب من صديق (أو حساب ثانٍ) إرسال تكبيس أو وردة في بثك — يجب أن يظهر هنا خلال ثوانٍ.'), m?.lastGift ? h('p', {}, `آخر هدية: ${m.lastGift.name} — ${m.lastGift.gift} ×${m.lastGift.count}`) : null].filter(Boolean) as Node[]],
        [!!m?.engine?.ready, 'شغّل اللعبة', [st(!!m?.engine?.ready, 'اللعبة لا تعمل الآن', m?.engine?.role === 'screen' ? 'تعمل في رابط البث' : 'تعمل في صفحة اللعب'), h('div', { class: 'row wrap' }, h('a', { class: 'btn sm primary', href: me.creator.links.stream, target: '_blank', rel: 'noopener' }, 'فتح رابط البث'), h('a', { class: 'btn sm', href: '/play', target: '_blank', rel: 'noopener' }, 'فتح صفحة اللعب'))]],
        [!!me.creator.onboarding?.step_copy, 'انسخ رابط البث', [h('code', { class: 'kbd' }, me.creator.links.stream), copyBtn(() => me.creator.links.stream, 'نسخ', () => mark('copy'))]],
        [false, 'TikTok LIVE Studio: مصدر رابط (إن توفر)', [h('p', { class: 'muted' }, 'في LIVE Studio اضغط إضافة مصدر ← إن وجدت خيار «رابط/متصفح ويب» الصق رابط البث واضبط الحجم 1920×1080 (أو 1080×1920 للعمودي). هذه الميزة تختلف حسب النسخة والمنطقة وقد لا تتوفر لديك.')]],
        [false, 'البديل: التقاط النافذة', [h('p', { class: 'muted' }, 'افتح رابط البث في نافذة متصفح مستقلة (Chrome أو Edge) واجعلها بحجم كبير، ثم في LIVE Studio أضف «التقاط نافذة / Window Capture» واختر تلك النافذة. لا تصغّر النافذة أثناء البث.'), h('a', { class: 'btn sm', href: me.creator.links.stream, target: '_blank', rel: 'noopener' }, 'فتح النافذة')]],
        [R.gift, 'اختبر الهدايا', [st(R.gift, 'لم تُنفذ هدية حقيقية بعد', 'نُفذت هدية حقيقية ✓'), h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn sm', onclick: () => { const g = settings.gifts.find((x) => x.enabled); if (g) link.send({ t: 'test', kind: 'gift', entry: g, count: 1, user: { name: 'اختبار' }, combo: false }); } }, 'هدية تجريبية (محاكاة)')), h('p', { class: 'muted' }, 'الهدية التجريبية تُعلَّم «تجريبي» ولا تُحتسب. الاختبار الحقيقي: وردة من حساب آخر في بثك.')]],
        [R.ready, 'ابدأ البث', [R.ready ? h('span', { class: 'badge ready' }, 'LIVE – READY TO PLAY') : h('span', { class: 'st wait' }, 'أكمل الخطوات بالأعلى'), h('p', { class: 'muted' }, 'أثناء البث: صفحة اللعب تبقى لوحة قيادة، والمراقبة تعرض آخر هدية وآخر تبرع والأحداث المعلقة.')]],
      ];
      soft.live = () => tab === 'live' && main.replaceChildren(...VIEWS.live());
      return [
        h('div', { class: 'row wrap' }, h('h2', { style: 'margin:0' }, 'START LIVE — معالج بدء البث'), readyBadge()),
        h('div', { class: 'wiz' }, ...steps.map(([ok, t, kids], i) => h('div', { class: `wst ${ok ? 'ok' : ''}` }, h('h4', {}, h('i', {}, ok ? '✓' : String(i + 1)), t), ...kids))),
        card('OBS / Streamlabs Desktop', h('p', { class: 'muted' }, 'أضف Browser Source ← الصق رابط البث ← العرض 1920 والارتفاع 1080 (أو 1080×1920). فعّل «Control audio via OBS» إن أردت صوت اللعبة، وأطفئ «Shutdown source when not visible» حتى تستمر اللعبة. أضف مصدراً ثانياً لرابط OVERLAY فوقه.')),
      ];
    },

    connect() {
      const ti = me.integrations.tiktok;
      const prov = h('select', {}, ...Object.entries(me.providers).map(([k, v]) => h('option', { value: k, selected: (ti?.provider ?? 'tiktool') === k }, v)), h('option', { value: 'relay', selected: ti?.provider === 'relay' }, 'مصدر مصرّح (Relay) — أداة ترسل للخادم')) as HTMLSelectElement;
      const user = h('input', { type: 'text', value: ti?.username ?? me.creator.tiktokUsername ?? '', placeholder: 'username', dir: 'ltr' }) as HTMLInputElement;
      const key = h('input', { type: 'password', placeholder: ti?.hasKey ? `محفوظ ${ti.keyHint} — اتركه فارغاً للإبقاء` : 'الصق مفتاح API من حسابك لدى المزود', dir: 'ltr', autocomplete: 'off' }) as HTMLInputElement;
      const tpl = h('input', { type: 'text', value: ti?.urlTemplate ?? '', placeholder: 'wss://provider.example/ws?user={username}', dir: 'ltr' }) as HTMLInputElement;
      const msg = h('p', { class: 'err' });
      const fields = h('div', { class: 'grid' });
      const syncFields = () => {
        fields.replaceChildren(
          h('label', { class: 'fld' }, h('span', {}, 'يوزر TikTok'), user),
          prov.value === 'tiktool' ? h('label', { class: 'fld' }, h('span', {}, 'مفتاح API (يُخزن مشفراً على الخادم ولا يظهر مرة أخرى)'), key, h('small', {}, 'أنشئ حساباً لدى TikTool وانسخ مفتاحك من لوحتهم — التفاصيل في دليل TikTok.')) : '',
          prov.value === 'custom' ? h('label', { class: 'fld' }, h('span', {}, 'رابط المصدر (يحتوي {username})'), tpl, h('small', {}, 'أي مزود يرسل أحداث البث بصيغة {event, data}.')) : '',
          prov.value === 'relay' ? h('div', { class: 'linkrow' }, h('b', {}, 'POST'), h('code', {}, me.creator.relay.url), h('b', {}, 'Authorization: Bearer'), h('code', {}, me.creator.relay.key), h('div', { class: 'row' }, copyBtn(() => me.creator.relay.key, 'نسخ المفتاح'), h('button', { type: 'button', class: 'btn sm danger', onclick: async () => { if (confirm('توليد مفتاح جديد يوقف المفتاح القديم فوراً. متابعة؟')) { await api('/api/creator/regenerate', { what: 'relay' }); await refreshMe(); go(); } } }, 'مفتاح جديد'))) : '',
        );
      };
      prov.onchange = syncFields;
      syncFields();
      const slTok = h('input', { type: 'password', placeholder: me.integrations.streamlabs?.hasToken ? `محفوظ ${me.integrations.streamlabs.tokenHint} — اتركه فارغاً للإبقاء` : 'Socket API Token', dir: 'ltr', autocomplete: 'off' }) as HTMLInputElement;
      const slMsg = h('p', { class: 'err' });
      const statusBox = (label: string, s: ConnStatus) =>
        h('div', { class: `conn ${s.live || (label === 'Streamlabs' && s.state === 'connected') ? 'connected' : s.state}` }, s.avatar ? h('img', { class: 'thumb', src: s.avatar, alt: '', referrerpolicy: 'no-referrer' }) : null, h('div', {}, h('b', {}, `${label}: ${s.live ? 'CONNECTED – LIVE' : ({ idle: 'غير متصل', connecting: 'جارٍ الاتصال…', connected: label === 'TikTok' ? 'متصل بالمزود — بانتظار البث' : 'متصل', reconnecting: 'إعادة الاتصال…', error: 'خطأ', waiting: 'بانتظار المصدر', offline: 'غير متاح' } as Record<string, string>)[s.state] ?? s.state}`), s.message ? h('small', {}, s.message) : null));
      const tkBox = h('div', {}, statusBox('TikTok', tiktok));
      const slBox = h('div', {}, statusBox('Streamlabs', streamlabs));
      soft.connect = () => {
        tkBox.replaceChildren(statusBox('TikTok', tiktok));
        slBox.replaceChildren(statusBox('Streamlabs', streamlabs));
      };
      return [
        h('h2', { style: 'margin:0' }, 'الربط'),
        card(
          'TikTok LIVE',
          tkBox,
          h('label', { class: 'fld' }, h('span', {}, 'مزود الربط'), prov),
          fields,
          msg,
          h(
            'div',
            { class: 'row wrap' },
            h('button', { type: 'button', class: 'btn primary', onclick: async () => { msg.textContent = ''; const r = await api<{ error?: string }>('/api/integrations/tiktok', { provider: prov.value, username: user.value, apiKey: key.value, urlTemplate: tpl.value }); if (!r.ok) msg.textContent = r.data.error ?? 'تعذر الحفظ'; else { key.value = ''; await refreshMe(); } } }, 'حفظ واتصال'),
            h('button', { type: 'button', class: 'btn', onclick: () => void api('/api/integrations/tiktok/connect', {}) }, 'إعادة الاتصال'),
            h('button', { type: 'button', class: 'btn danger', onclick: () => void api('/api/integrations/tiktok/disconnect', {}) }, 'قطع الاتصال'),
            h('a', { class: 'ghost', href: '/guide/tiktok', target: '_blank' }, 'دليل TikTok'),
          ),
          h('div', { class: 'note' }, h('b', {}, 'بوضوح: '), 'لا توجد واجهة رسمية عامة من TikTok لقراءة هدايا البث المباشر لأدوات خارجية. مزودات الربط (مثل TikTool) خدمات مستقلة غير رسمية بمفتاحك وحسابك لديها، وقد تتغير أو تتوقف، وقد لا يتوافق استخدامها مع شروط TikTok — القرار لك. لا نطلب أبداً كلمة مرور تيك توك أو مفتاح البث، والمفاتيح تُخزن مشفرة على الخادم ولا تُرسل لصفحات البث أو المشاهدين.'),
        ),
        card(
          'Streamlabs (Socket API الرسمي)',
          slBox,
          h('label', { class: 'fld' }, h('span', {}, 'Socket API Token'), slTok, h('small', {}, 'Streamlabs ← Settings ← API Settings ← API Tokens ← Your Socket API Token. يُخزن مشفراً ولا يظهر مرة أخرى.')),
          slMsg,
          h(
            'div',
            { class: 'row wrap' },
            h('button', { type: 'button', class: 'btn primary', onclick: async () => { slMsg.textContent = ''; const r = await api<{ error?: string }>('/api/integrations/streamlabs', { token: slTok.value }); if (!r.ok) slMsg.textContent = r.data.error ?? 'تعذر الحفظ'; else { slTok.value = ''; await refreshMe(); } } }, 'حفظ واتصال'),
            h('button', { type: 'button', class: 'btn danger', onclick: () => void api('/api/integrations/streamlabs/disconnect', {}) }, 'قطع الاتصال'),
            h('a', { class: 'ghost', href: '/guide/streamlabs', target: '_blank' }, 'دليل Streamlabs'),
            h('a', { class: 'ghost', href: '#game', onclick: () => setTimeout(() => document.querySelector<HTMLButtonElement>('.tabs button[data-tab="donations"]')?.click(), 50) }, 'إعدادات التبرعات (X2)'),
          ),
          h('p', { class: 'muted' }, 'رابط التبرع وتنبيهات Streamlabs الحالية تبقى كما هي — نقرأ التبرعات فقط ولا نغيّر أي إعداد في حسابك.'),
        ),
      ];
    },

    game() {
      const root = h('div', {});
      const host: PanelHost = {
        save(next) {
          settings = next;
          link.send({ t: 'settings', s: next }, true);
          if (!me.creator.onboarding?.step_gifts) mark('gifts');
        },
        cmd: (c, v) => link.send({ t: 'cmd', c, v }),
        testGift: (entry, count, user, combo) => link.send({ t: 'test', kind: 'gift', entry, count, user, combo }),
        testEvent: (type, user, extra) => link.send({ t: 'test', kind: type, user, extra }),
        serverSend: (m) => link.send(m as Msg),
        serverAvailable: () => true,
        links: () => ({ screen: me.creator.links.stream, control: me.creator.links.game, room: '' }),
        local: false,
        production: { links: me.creator.links, dashboard: '/dashboard' },
        catalog: serverCatalog(),
      };
      panel = new ControlPanel(root, host, settings);
      panel.setConn(tiktok);
      panel.setStreamlabs(streamlabs);
      if (monitor) panel.setMonitor(monitor);
      if (state) panel.setState(state);
      return [h('div', { class: 'row wrap' }, h('h2', { style: 'margin:0' }, 'إعدادات المكنسة الخارقة'), h('span', { class: 'muted' }, 'التغييرات تُحفظ على الخادم وتصل للعبة فوراً')), root];
    },

    overlay() {
      const o = (): OverlaySettings => settings.overlay;
      const frame = h('iframe', { src: `${me.creator.links.overlay}?preview=1`, title: 'معاينة قوائم الدعم' }) as HTMLIFrameElement;
      const push = () => {
        link.send({ t: 'settings', s: settings }, true);
        frame.contentWindow?.postMessage({ t: 'overlay-preview', overlay: o() }, location.origin);
        if (!me.creator.onboarding?.step_overlay) mark('overlay');
      };
      const choice = (label: string, key: 'layout' | 'style', opts: [string, string][]) => {
        const wrap = h('div', { class: 'choice' });
        const draw = () => wrap.replaceChildren(...opts.map(([v, l]) => h('button', { type: 'button', class: o()[key] === v ? 'on' : '', onclick: () => ((o()[key] as string) = v, draw(), push()) }, l)));
        draw();
        return h('div', { class: 'fld' }, h('span', {}, label), wrap);
      };
      const rng = (label: string, key: 'scale' | 'opacity' | 'x' | 'y' | 'rows' | 'giftRows', min: number, max: number, step: number) => {
        const out = h('output', {}, String(o()[key]));
        return h('label', { class: 'fld' }, h('span', {}, label), h('div', { class: 'rng' }, h('input', { type: 'range', min, max, step, value: String(o()[key]), oninput: (e: Event) => { o()[key] = Number((e.target as HTMLInputElement).value); out.textContent = String(o()[key]); push(); } }), out));
      };
      const col = (label: string, key: 'accent' | 'helpColor' | 'sabotageColor' | 'textColor') => h('label', { class: 'fld' }, h('span', {}, label), h('input', { type: 'color', value: o()[key], oninput: (e: Event) => { o()[key] = (e.target as HTMLInputElement).value; push(); } }));
      const tg = (label: string, key: keyof OverlaySettings['show']) => {
        const b = h('button', { type: 'button', class: `tgl ${o().show[key] ? 'on' : ''}`, onclick: () => { o().show[key] = !o().show[key]; b.classList.toggle('on', o().show[key]); push(); } }, h('i'), label);
        return b;
      };
      const title = h('input', { type: 'text', value: o().title, maxlength: 40, oninput: (e: Event) => { o().title = (e.target as HTMLInputElement).value; push(); } });
      return [
        h('h2', { style: 'margin:0' }, 'قوائم الدعم (OVERLAY)'),
        h(
          'div',
          { class: 'ovwrap' },
          h('div', { class: 'grid' }, h('div', { class: 'ovprev' }, frame), linkRow('OVERLAY URL', me.creator.links.overlay, 'أضفه كمصدر متصفح فوق اللعبة بنفس المقاس (1920×1080). الخلفية شفافة.'), h('button', { type: 'button', class: 'btn danger', onclick: () => confirm('تصفير قوائم الدعم لهذه الجلسة؟') && link.send({ t: 'board.reset' }) }, 'تصفير القوائم (جلسة جديدة)')),
          card(
            'التصميم',
            choice('الاتجاه', 'layout', [['right', 'عمودي يمين'], ['left', 'عمودي يسار'], ['bottom', 'أفقي أسفل']]),
            choice('النمط', 'style', [['basic', 'Basic'], ['minimal', 'Minimal'], ['neon', 'Neon'], ['gaming', 'Gaming'], ['gold', 'Gold PRO'], ['livefast', 'LIVE FAST']]),
            h('label', { class: 'fld' }, h('span', {}, 'العنوان'), title),
            h('div', { class: 'grid4' }, rng('الحجم', 'scale', 0.6, 1.8, 0.05), rng('الشفافية', 'opacity', 0.2, 1, 0.02), rng('بعد أفقي (px)', 'x', 0, 400, 2), rng('بعد رأسي (px)', 'y', 0, 400, 2), rng('عدد الأسماء', 'rows', 1, 10, 1), rng('عدد الهدايا في كل قائمة', 'giftRows', 1, 12, 1)),
            h('div', { class: 'grid4' }, col('اللون الرئيسي', 'accent'), col('فريق المساعدة', 'helpColor'), col('فريق التخريب', 'sabotageColor'), col('لون النص', 'textColor')),
            h('h4', {}, 'قوائم الهدايا (صورة الهدية + تأثيرها + قيمتها)'),
            h('div', { class: 'row wrap' }, tg('هدايا المساعدة', 'giftsHelp'), tg('هدايا التخريب', 'giftsSabotage'), tg('اسم الهدية', 'giftNames'), tg('القيمة بالكوينز', 'giftCoins')),
            h('p', { class: 'muted' }, 'أخفِ اسم الهدية لتوفير مساحة: تبقى الصورة والتأثير. القيمة تظهر فقط للهدايا المؤكدة. تتحدث القوائم تلقائياً عند إضافة أو تعديل أو حذف أي هدية.'),
            h('h4', {}, 'قوائم الداعمين'),
            h('div', { class: 'row wrap' }, tg('العنوان', 'title'), tg('الصور', 'avatars'), tg('القيم', 'values'), tg('أعلى الداعمين', 'top'), tg('فريق المساعدة', 'help'), tg('فريق التخريب', 'sabotage'), tg('آخر الهدايا', 'recent'), tg('شارة LIVE', 'live'), tg('إظهار التجريبي (معلَّم)', 'tests')),
          ),
        ),
      ];
    },

    monitor() {
      const grid = h('div', { class: 'grid' });
      const log = h('div', { class: 'log', style: 'max-height:420px' });
      const draw = () => {
        const m = monitor;
        if (!m) return grid.replaceChildren(h('p', { class: 'muted' }, 'بانتظار الخادم…'));
        const cell = (k: string, v: string, cls = '') => h('div', { class: `mcell ${cls}` }, h('small', {}, k), h('b', {}, v));
        const ago = (t?: number) => (t ? `قبل ${Math.max(0, Math.round((Date.now() - t) / 1000))} ث` : '');
        grid.replaceChildren(
          h(
            'div',
            { class: 'mgrid' },
            cell('TikTok', m.tiktok.live ? 'CONNECTED – LIVE' : m.tiktok.state, m.tiktok.live ? 'ok' : m.tiktok.state === 'error' ? 'bad' : ''),
            cell('Streamlabs', m.streamlabs.state, m.streamlabs.state === 'connected' ? 'ok' : m.streamlabs.state === 'error' ? 'bad' : ''),
            cell('آخر هدية حقيقية', m.lastGift ? `${m.lastGift.name}: ${m.lastGift.gift} ×${m.lastGift.count} ${ago(m.lastGift.at)}` : '—'),
            cell('آخر تبرع', m.lastDonation ? `${m.lastDonation.name}: ${m.lastDonation.amount} ${m.lastDonation.currency} ${ago(m.lastDonation.at)}` : '—'),
            cell('أحداث نُفذت', String(m.executed), 'ok'),
            cell('معلقة', String(m.pending + m.inflight), m.pending + m.inflight > 20 ? 'bad' : ''),
            cell('مكررة رُفضت', String(m.duplicates)),
            cell('مكانس نشطة', String(m.engine?.helpers ?? 0)),
            cell('FPS', m.engine?.fps != null ? String(m.engine.fps) : '—', m.engine?.fps != null && m.engine.fps < 40 ? 'bad' : ''),
            cell('اللعبة', m.engine ? (m.engine.role === 'screen' ? 'رابط البث' : 'صفحة اللعب') : 'لا تعمل', m.engine ? 'ok' : 'bad'),
            cell('شاشات / قوائم / مشاهدون', `${m.screens} / ${m.overlays} / ${m.viewers}`),
            cell('الخادم', `v${m.server.version} · ${Math.round(m.server.uptime / 60)} دقيقة · ${m.server.db}`),
          ),
          h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn primary', onclick: () => link.send({ t: 'tiktok.reconnect' }) }, 'إعادة اتصال TikTok'), h('button', { type: 'button', class: 'btn', onclick: () => link.send({ t: 'streamlabs.reconnect' }) }, 'إعادة اتصال Streamlabs'), h('span', { class: 'muted' }, 'لا تعيد ضبط اللعبة')),
          h('h4', {}, 'سجل الأخطاء'),
          m.errors.length ? h('div', { class: 'log' }, ...m.errors.map((e) => h('div', { class: 'hrow' }, h('span', { class: 'tag' }, new Date(e.at).toLocaleTimeString('ar')), h('span', {}, e.msg)))) : h('p', { class: 'muted' }, 'لا أخطاء.'),
        );
      };
      const loadLog = async () => {
        const r = await api<{ events: { at: string; source: string; kind: string; name: string; summary: string; real: boolean }[] }>('/api/events');
        log.replaceChildren(...(r.data.events?.length ? r.data.events.map((e) => h('div', { class: 'hrow' }, h('span', { class: 'tag ok' }, e.source), h('b', {}, e.name), h('span', {}, e.summary), h('span', { class: 'muted' }, new Date(e.at).toLocaleString('ar')))) : [h('p', { class: 'muted' }, 'لا أحداث حقيقية مسجلة بعد.')]));
      };
      draw();
      void loadLog();
      soft.monitor = draw;
      return [h('h2', { style: 'margin:0' }, 'مراقبة البث'), card('الحالة الآن', grid), card('سجل الهدايا والتبرعات الحقيقية', h('button', { type: 'button', class: 'btn sm', onclick: loadLog }, 'تحديث'), log)];
    },

    account() {
      const pw = h('input', { type: 'password', placeholder: 'كلمة المرور للتأكيد', autocomplete: 'current-password' }) as HTMLInputElement;
      const err = h('p', { class: 'err' });
      return [
        h('h2', { style: 'margin:0' }, 'الحساب'),
        card('بياناتك', h('p', {}, `${esc(me.user.name)} — ${me.user.email}`), h('p', { class: 'muted' }, `الإصدار ${me.version}`)),
        card('رابط البث', h('p', { class: 'muted' }, 'إذا انتشر رابط البث أو OVERLAY بالخطأ، ولّد رابطاً جديداً — القديم يتوقف فوراً ويجب تحديث برنامج البث.'), h('button', { type: 'button', class: 'btn danger', onclick: async () => { if (confirm('توليد رابط بث جديد؟ سيتوقف الرابط الحالي في OBS / LIVE Studio.')) { await api('/api/creator/regenerate', { what: 'stream' }); await refreshMe(); go(); } } }, 'توليد رابط بث جديد')),
        card('حذف الحساب', h('p', { class: 'muted' }, 'يحذف الحساب والإعدادات والمفاتيح المشفرة وسجل الأحداث نهائياً.'), pw, err, h('button', { type: 'button', class: 'btn danger', onclick: async () => { if (!confirm('حذف الحساب نهائياً؟')) return; const r = await api<{ error?: string }>('/api/account', { password: pw.value }, 'DELETE'); if (r.ok) location.href = '/'; else err.textContent = r.data.error ?? 'تعذر الحذف'; } }, 'حذف الحساب')),
      ];
    },
  };
  go();
  chips();
  setInterval(() => {
    if (tab === 'live' || tab === 'monitor') rerenderSoft();
  }, 5000);
}
