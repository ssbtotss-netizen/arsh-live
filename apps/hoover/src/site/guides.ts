import { api } from '../net';
import { header } from './landing';

const FLOW = `<svg viewBox="0 0 860 170" role="img" aria-label="مسار الأحداث" style="width:100%;height:auto">
<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2ee6a8"/></marker></defs>
<g font-family="sans-serif" font-size="15" text-anchor="middle" fill="#eef1f5">
<rect x="10" y="40" width="170" height="80" rx="14" fill="#1c1f26" stroke="#fe2c55"/><text x="95" y="75">بثك في TikTok LIVE</text><text x="95" y="98" font-size="12" fill="#8e96a3">هدايا · تكبيس · متابعة</text>
<rect x="240" y="40" width="170" height="80" rx="14" fill="#1c1f26" stroke="#f5c542"/><text x="325" y="75">مزود الربط</text><text x="325" y="98" font-size="12" fill="#8e96a3">مثل TikTool (بمفتاحك)</text>
<rect x="470" y="40" width="170" height="80" rx="14" fill="#1c1f26" stroke="#2ee6a8"/><text x="555" y="75">خادم BATOOT</text><text x="555" y="98" font-size="12" fill="#8e96a3">منع التكرار · الحفظ</text>
<rect x="700" y="40" width="150" height="80" rx="14" fill="#1c1f26" stroke="#2ee6a8"/><text x="775" y="75">اللعبة في البث</text><text x="775" y="98" font-size="12" fill="#8e96a3">OBS · LIVE Studio</text>
<path d="M182 80H236M412 80H466M642 80H696" stroke="#2ee6a8" stroke-width="3" marker-end="url(#ar)"/></g></svg>`;

const SL_PATH = `<svg viewBox="0 0 860 220" role="img" aria-label="مسار Socket API Token في Streamlabs (رسم توضيحي)" style="width:100%;height:auto">
<g font-family="sans-serif" font-size="14" fill="#eef1f5">
<rect x="10" y="10" width="840" height="200" rx="16" fill="#101317" stroke="rgba(255,255,255,.12)"/>
<rect x="10" y="10" width="180" height="200" rx="16" fill="#171b21"/>
<text x="100" y="50" text-anchor="middle" fill="#8e96a3">Dashboard</text>
<rect x="30" y="70" width="140" height="34" rx="8" fill="#2ee6a8" opacity=".18" stroke="#2ee6a8"/><text x="100" y="92" text-anchor="middle">Settings</text>
<text x="230" y="50" fill="#8e96a3">Settings › </text><text x="315" y="50" fill="#2ee6a8">API Settings</text>
<rect x="230" y="70" width="120" height="30" rx="8" fill="#1c1f26"/><text x="290" y="90" text-anchor="middle" fill="#8e96a3">Register App</text>
<rect x="360" y="70" width="120" height="30" rx="8" fill="#2ee6a8" opacity=".18" stroke="#2ee6a8"/><text x="420" y="90" text-anchor="middle">API Tokens</text>
<text x="230" y="140" fill="#8e96a3">Your Socket API Token</text>
<rect x="230" y="152" width="460" height="34" rx="8" fill="#0b0d10" stroke="#f5c542"/><text x="246" y="174" fill="#c9f7e6" font-family="monospace">eyJ0eXAiOiJKV1QiLCJh••••••••</text>
<rect x="700" y="152" width="120" height="34" rx="8" fill="#f5c542"/><text x="760" y="174" text-anchor="middle" fill="#000">Copy</text>
</g></svg>`;

export async function guide(which: string) {
  const app = document.getElementById('app')!;
  const me = await api('/api/me');
  const top = header(me.ok);
  if (which === 'streamlabs') {
    app.innerHTML = `${top}<article class="gdoc">
      <h1>دليل ربط Streamlabs بالتبرعات داخل اللعبة</h1>
      <p class="muted">الربط عبر Socket API الرسمي من Streamlabs. نقرأ التبرعات فقط — رابط التبرع والتنبيهات الحالية تبقى كما هي.</p>
      <figure><video controls preload="metadata" playsinline src="/media/streamlabs-guide.mp4"></video><figcaption>فيديو: إدخال التوكن في لوحة BATOOT وضبط كلمات المساعدة والتخريب و DONATION X2 (لقطات من منصتنا).</figcaption></figure>
      <section class="card"><h3>1) انسخ Socket API Token</h3><ol>
        <li>سجّل الدخول إلى <b>streamlabs.com</b> وافتح Dashboard.</li>
        <li>من القائمة الجانبية: <b>Settings</b> ← <b>API Settings</b>.</li>
        <li>افتح تبويب <b>API Tokens</b> وانسخ <b>Your Socket API Token</b>.</li></ol>
        <figure>${SL_PATH}<figcaption>رسم توضيحي لمكان التوكن — قد يختلف شكل الواجهة قليلاً حسب تحديثات Streamlabs.</figcaption></figure>
        <p class="warn">هذا التوكن خاص بك: لا تنشره في البث أو الدردشة. إذا انتشر، أعد توليده من نفس الصفحة في Streamlabs ثم أدخله من جديد هنا.</p></section>
      <section class="card"><h3>2) أدخله في BATOOT</h3><ol>
        <li>لوحة التحكم ← <b>الربط</b> ← بطاقة Streamlabs.</li>
        <li>الصق التوكن واضغط <b>حفظ واتصال</b> — يُخزن مشفراً على الخادم ولا يظهر مرة أخرى.</li>
        <li>تظهر الحالة «Streamlabs: متصل».</li></ol>
        <figure><img src="/media/guide-streamlabs.jpg" alt="بطاقة Streamlabs في لوحة BATOOT" loading="lazy"><figcaption>بطاقة Streamlabs في لوحة التحكم بعد الاتصال.</figcaption></figure></section>
      <section class="card"><h3>3) اضبط تأثير التبرعات</h3><ol>
        <li>لوحة التحكم ← <b>إعدادات اللعبة</b> ← تبويب <b>التبرعات Streamlabs</b>.</li>
        <li>كلمات المساعدة الافتراضية: <span class="kbd">مساعدة</span> <span class="kbd">نقص</span> <span class="kbd">تنظيف</span> — تزيل نسبة من الأوساخ حسب قيمة التبرع.</li>
        <li>كلمات التخريب الافتراضية: <span class="kbd">تخريب</span> <span class="kbd">زيد</span> <span class="kbd">خرب</span> — تضيف بقع أوساخ حسب القيمة.</li>
        <li><b>DONATION X2</b> مفعّل افتراضياً: يضاعف التأثير داخل اللعبة فقط ولا يغيّر مبلغ التبرع. يُطبَّق مرة واحدة لكل تبرع.</li>
        <li>اختر ماذا يحدث لتبرع بدون كلمة: مساعدة / تخريب / بدون تأثير.</li></ol>
        <figure><img src="/media/guide-donations.jpg" alt="إعدادات التبرعات" loading="lazy"><figcaption>تبويب التبرعات مع أمثلة محسوبة بالإعدادات الحالية.</figcaption></figure></section>
      <section class="card"><h3>4) اختبر</h3><ol>
        <li>تنبيه «Test Donation» من Streamlabs يصل ويُعلَّم <b>تجريبي</b> — لا يُحتسب كتبرع حقيقي.</li>
        <li>للتأكيد الحقيقي: تبرع صغير برسالة فيها «مساعدة» ثم راقب تبويب <b>المراقبة</b> ← «آخر تبرع».</li></ol></section>
      <p class="muted">BATOOT غير تابعة لـ Streamlabs. أسماء القوائم في Streamlabs قد تتغير مع تحديثاتهم.</p></article>`;
    return;
  }
  app.innerHTML = `${top}<article class="gdoc">
    <h1>دليل ربط TikTok LIVE</h1>
    <figure>${FLOW}<figcaption>مسار الهدية من بثك إلى اللعبة.</figcaption></figure>
    <section class="card"><h3>قبل أن تبدأ — بوضوح</h3>
      <p>لا توجد واجهة رسمية عامة من TikTok تسمح لأدوات خارجية بقراءة هدايا البث المباشر. الطريقة المتاحة هي <b>مزود ربط مُدار</b> (مثل TikTool) يتصل بالبث ويرسل الأحداث لخادمنا بمفتاحك أنت.</p>
      <ul><li>المزود خدمة مستقلة غير رسمية وقد تتغير أو تتوقف، وقد لا يتوافق استخدامها مع شروط TikTok — القرار لك.</li><li>لا نطلب أبداً كلمة مرور تيك توك أو مفتاح البث (Stream Key).</li><li>مفتاح المزود يُخزن مشفراً على الخادم، ولا يُرسل إلى صفحات البث أو المشاهدين، ويمكنك حذفه في أي وقت.</li></ul></section>
    <section class="card"><h3>1) احصل على مفتاح من المزود</h3><ol>
      <li>أنشئ حساباً لدى <b>TikTool</b> (الموقع: tik.tools) وانسخ مفتاح API من لوحتهم.</li>
      <li>راجع باقتهم وحدودها قبل البث: وقت البحث وجدنا باقة مجانية محدودة (مثل مدة الاتصال الواحد وعدد الطلبات اليومية) وباقات مدفوعة — تحقق من صفحتهم لأن الأسعار والحدود تتغير.</li></ol></section>
    <section class="card"><h3>2) أدخل البيانات في BATOOT</h3><ol>
      <li>لوحة التحكم ← <b>الربط</b> ← بطاقة TikTok LIVE.</li>
      <li>اختر المزود <b>TikTool</b>، واكتب يوزرك بدون @، والصق المفتاح.</li>
      <li>اضغط <b>حفظ واتصال</b>.</li></ol>
      <figure><img src="/media/guide-tiktok.jpg" alt="بطاقة ربط TikTok" loading="lazy"><figcaption>بطاقة ربط TikTok — الحالة تتغير تلقائياً.</figcaption></figure></section>
    <section class="card"><h3>3) ابدأ البث وتحقق</h3><ol>
      <li>ابدأ البث في TikTok (من الجوال أو LIVE Studio). قبل البث تظهر الحالة «متصل بالمزود — بانتظار البث».</li>
      <li>عند تأكيد البث تظهر <b>CONNECTED – LIVE</b> فقط — لا نعرضها قبل تأكيد حقيقي.</li>
      <li>اطلب من صديق إرسال وردة: يظهر في <b>المراقبة</b> «آخر هدية حقيقية» وتنفذ اللعبة التأثير.</li></ol></section>
    <section class="card"><h3>4) أضف اللعبة للبث</h3><ol>
      <li><b>TikTok LIVE Studio</b>: إضافة مصدر ← «رابط/متصفح» إن توفر في نسختك ← الصق STREAM URL بحجم 1920×1080 أو 1080×1920.</li>
      <li>إن لم يتوفر: افتح STREAM URL في نافذة Chrome مستقلة ← في LIVE Studio أضف <b>Window Capture</b> واختر النافذة.</li>
      <li><b>OBS / Streamlabs Desktop</b>: Browser Source بنفس الرابط، ومصدر ثانٍ لرابط OVERLAY فوقه.</li></ol></section>
    <section class="card"><h3>حل المشاكل</h3><ul>
      <li><b>رفض المزود المفتاح</b>: تحقق من المفتاح أو حدود باقتك لديهم.</li>
      <li><b>انقطاعات متكررة</b>: الخادم يعيد الاتصال تلقائياً. بعض الباقات تقطع الاتصال الواحد بعد مدة محددة ثم يعاد فوراً.</li>
      <li><b>اللعبة لا تتفاعل</b>: تأكد أن رابط البث مفتوح (المراقبة ← «اللعبة تعمل في»). الأحداث تُحفظ مؤقتاً حتى 30 دقيقة إذا كانت الشاشة مغلقة وتُنفذ عند فتحها.</li>
      <li><b>مصدر آخر</b>: يمكنك اختيار «مصدر WebSocket مخصص» لأي مزود يرسل الأحداث بصيغة {event, data}، أو «مصدر مصرّح (Relay)» لأداة ترسل للخادم بمفتاح خاص.</li></ul></section>
  </article>`;
}
