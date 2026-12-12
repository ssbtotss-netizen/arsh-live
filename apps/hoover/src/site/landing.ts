import { api, esc } from '../net';

export const BRAND_SVG = `<svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true"><path d="M32 3l25 14v30L32 61 7 47V17z" fill="#12151a" stroke="#2ee6a8" stroke-width="3"/><circle cx="32" cy="34" r="13" fill="#f4f6f8"/><circle cx="32" cy="34" r="5" fill="#2ee6a8"/><path d="M19 22h26" stroke="#f5c542" stroke-width="3" stroke-linecap="round"/></svg>`;

export const GAMES: [string, string][] = [
  ['المكنسة الخارقة', 'Super Hoover'],
  ['حلبة الجليد', 'Super Ice Rink'],
  ['سباق القنبلة', 'Bomb Run'],
  ['الحلاق', 'Hair Cutter'],
  ['تنظيف شعار النادي', 'Flag Stadium'],
  ['تجفيف البحيرة', 'Drain the Lagoon'],
  ['تحطيم الذهب', 'Shred a Gold Billion'],
  ['قص العشب', 'Cut The Grass'],
  ['سباق الهجن', 'Camel Racing'],
  ['الحشود', 'Crowd Rush'],
  ['صراع القمة', 'Battle for the Top'],
  ['المصارعة', 'Wrestling'],
  ['حرب الشاحنات', 'Truck War'],
];

export function header(loggedIn: boolean) {
  return `<header class="top"><a class="brand" href="/" style="color:inherit;text-decoration:none">${BRAND_SVG}<div><b>BATOOT GAMING</b><span>بطوط قيمنق — ألعاب البث التفاعلية</span></div></a>
  <nav class="nav"><a href="/#games">الألعاب</a><a href="/#how">كيف تعمل</a><a href="/guide/tiktok">دليل TikTok</a><a href="/guide/streamlabs">دليل Streamlabs</a>${loggedIn ? '<a class="cta" href="/dashboard">لوحة التحكم</a>' : '<a href="/login">تسجيل الدخول</a><a class="cta" href="/signup">إنشاء حساب</a>'}</nav></header>`;
}

export function gameCards(hooverBadge: string) {
  return GAMES.map(
    ([ar, en], i) =>
      `<article class="gcard ${i === 0 ? 'live' : ''}"><div class="cover c${i % 6}"><b>${en}</b></div><h3>${ar}</h3><p>${en}</p><div style="margin:8px 12px 12px">${i === 0 ? hooverBadge : '<span class="badge soon">COMING SOON</span>'}</div></article>`,
  ).join('');
}

export async function landing(me: { user: { name: string } } | null) {
  const app = document.getElementById('app')!;
  const st = await api<{ hooverReady: boolean }>('/api/public/status');
  const badge = st.data.hooverReady ? '<span class="badge ready">LIVE – READY TO PLAY</span>' : '<span class="badge beta">BETA — متاحة للتجربة</span>';
  app.innerHTML = `${header(!!me)}
  <main>
    <section class="wrapx hero2">
      <div>
        <span class="badge beta">المكنسة الخارقة · متاحة الآن</span>
        <h1>حوّل بثك المباشر إلى <em>لعبة</em> يشارك فيها جمهورك</h1>
        <p>متابعوك في TikTok LIVE يرسلون الهدايا، واللعبة تتفاعل فوراً: مكانس مساعدة تحمل أسماءهم، أوساخ تخريب، وتنظيف كامل مع عد تنازلي للفوز. والتبرعات عبر Streamlabs تعمل أيضاً.</p>
        <div class="row wrap">${me ? `<a class="btn primary" href="/dashboard">أهلاً ${esc(me.user.name)} — افتح لوحة التحكم</a>` : '<a class="btn primary" href="/signup">ابدأ الآن — أنشئ حسابك</a><a class="btn" href="/login">لدي حساب</a>'}</div>
      </div>
      <div class="heroart">${heroArt()}</div>
    </section>
    <section class="sec" id="how"><div class="wrapx"><h2>كيف تعمل؟</h2><p>ثلاث خطوات وتكون جاهزاً للبث.</p>
      <div class="steps3">
        <div class="step3"><b>1</b><h3>أنشئ حسابك واكتب يوزرك</h3><p class="muted">لا نطلب كلمة مرور تيك توك ولا مفتاح البث — فقط اليوزر ومزود الربط الذي تختاره.</p></div>
        <div class="step3"><b>2</b><h3>اختر اللعبة وخصص الهدايا</h3><p class="muted">حدد ماذا تفعل كل هدية: مكنسة مساعدة، أوساخ، سرعة، قطة توقف المكنسة، أو تنظيف كامل.</p></div>
        <div class="step3"><b>3</b><h3>انسخ رابط البث</h3><p class="muted">ضعه في OBS أو Streamlabs Desktop أو TikTok LIVE Studio — وقوائم الدعم برابط مستقل شفاف.</p></div>
      </div></div></section>
    <section class="sec" id="games"><div class="wrapx"><h2>مكتبة الألعاب</h2><p>المكنسة الخارقة أول لعبة متاحة. بقية الألعاب قيد التطوير.</p><div class="cards">${gameCards(badge)}</div></div></section>
    <section class="sec"><div class="wrapx"><h2>الربط</h2>
      <div class="steps3">
        <div class="step3"><h3>TikTok LIVE</h3><p class="muted">باليوزر عبر مزود ربط مُدار تختاره (مثل TikTool) بمفتاحك الخاص. لا توجد واجهة رسمية عامة من TikTok لقراءة هدايا البث، لذلك نوضح لك المزود وحدوده قبل التفعيل.</p></div>
        <div class="step3"><h3>Streamlabs</h3><p class="muted">عبر Socket API الرسمي. كلمات في رسالة التبرع تحدد المساعدة أو التخريب، مع DONATION X2 داخل اللعبة.</p></div>
        <div class="step3"><h3>برامج البث</h3><p class="muted">OBS · Streamlabs Desktop · TikTok LIVE Studio (مصدر رابط إن توفر في نسختك، أو التقاط نافذة).</p></div>
      </div></div></section>
  </main>
  <footer class="foot2"><div class="wrapx">BATOOT GAMING © ${new Date().getFullYear()} · منصة مستقلة غير تابعة لـ TikTok أو Streamlabs.</div></footer>`;
}

function heroArt() {
  return `<svg viewBox="0 0 400 300" aria-hidden="true"><defs><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a33"/><stop offset="1" stop-color="#13201b"/></linearGradient></defs>
  <path d="M40 210L200 130l160 80-160 80z" fill="url(#fl)"/>
  <g opacity=".85"><ellipse cx="140" cy="215" rx="34" ry="12" fill="#6d5640"/><ellipse cx="250" cy="240" rx="28" ry="10" fill="#7b6249"/><ellipse cx="275" cy="190" rx="22" ry="8" fill="#6d5640"/></g>
  <path d="M150 200l50-25 50 25-50 25z" fill="#3fd9a0" opacity=".25"/>
  <g transform="translate(200 190)"><ellipse rx="30" ry="12" fill="#000" opacity=".35" cy="8"/><ellipse rx="28" ry="12" fill="#f4f6f8"/><ellipse rx="28" ry="12" cy="-6" fill="#ffffff"/><circle r="5" cy="-8" fill="#2ee6a8"/></g>
  <g transform="translate(120 160)"><ellipse rx="18" ry="8" fill="#ffd54f"/><ellipse rx="18" ry="8" cy="-4" fill="#ffe082"/><rect x="-26" y="-40" width="52" height="18" rx="9" fill="#12151a" stroke="#2ee6a8"/><text y="-27" text-anchor="middle" font-size="10" fill="#fff" font-family="sans-serif">نوره 🌹</text></g>
  <g transform="translate(290 150)"><ellipse rx="16" ry="7" fill="#40c4ff"/><ellipse rx="16" ry="7" cy="-4" fill="#80d8ff"/></g>
  <text x="200" y="60" text-anchor="middle" font-size="26" font-weight="900" fill="#a8ff78" stroke="#000" stroke-width="4" paint-order="stroke" font-family="sans-serif">DIRT LEFT 418,230</text></svg>`;
}
