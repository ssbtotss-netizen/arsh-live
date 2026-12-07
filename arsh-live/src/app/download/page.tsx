// V28 — صفحة تحميل B6O6 Streaming Desktop: كل الأرقام من آخر إصدار فعلي على GitHub (الحجم، الإصدار، التاريخ) — لا معلومات وهمية
import { SITE } from "../site";
import { desktopRelease } from "@/server/release";
import { WIN_LOGO, DL_ICON } from "@/components/WinButton";
export const dynamic = "force-dynamic";
export const metadata = { title: "تحميل بطوط ستريم للويندوز — B6O6 Streaming Desktop", description: "حمّل برنامج بطوط ستريم لويندوز 10 و11: لوحة التحكم، اختصارات البث أثناء اللعب، الشات العائم فوق الألعاب، وتحديث تلقائي." };
const FEAT = [
  ["🔐", "تسجيل الدخول بنفس حساب المنصة", "كل تصاميمك وإعداداتك وروابطك متزامنة — نفس الحساب في المتصفح والبرنامج."],
  ["⌨️", "اختصارات البث أثناء اللعب", "اختصارات عامة في ويندوز للسابثون والحماية والأليرتات والأصوات والطبقات والأغاني — بدون ما تطلع من اللعبة."],
  ["💬", "الشات الموحد فوق الألعاب", "نافذة شات شفافة فوق الألعاب بوضع النافذة / ملء الشاشة بدون حواف، مع وضع اللعب لتمرير الماوس."],
  ["⏱", "السابثون والأهداف والقوائم", "تحكم كامل بالمؤقت وحماية الدقائق الأخيرة والأهداف والقوائم والطبقات."],
  ["🔔", "الأليرتات والأصوات ومساعد بطوط", "نفس صفحات المنصة كاملة، ونسخ روابط OBS وTikTok LIVE Studio بضغطة."],
  ["🕐", "بجانب ساعة ويندوز", "يصغر لشريط المهام وتبقى الاختصارات شغالة، مع التشغيل التلقائي مع الجهاز (اختياري)."],
  ["🔄", "تحديث تلقائي آمن", "ينزل التحديث بالخلفية ويتحقق من سلامة الملف (SHA-512)، وما يعيد التشغيل إلا بموافقتك."],
];
export default async function Download() {
  const R: any = await desktopRelease();
  const size = R.ok ? (R.size / 1048576).toFixed(1) + " MB" : null;
  const date = R.ok ? new Date(R.date).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "long" }) : null;
  const card: any = { background: "#0b111e", border: "1px solid #ffffff14", borderRadius: 18, padding: 22 };
  return (<main dir="rtl" style={{ minHeight: "100vh", background: "radial-gradient(900px 500px at 80% -10%,#10275c 0%,transparent 60%),#05070d", color: "#eef2fb", padding: "34px 18px 60px", fontFamily: "Readex Pro,'IBM Plex Sans Arabic',sans-serif" }}>
    <div style={{ maxWidth: 1080, margin: "auto" }}>
      <a href="/" style={{ color: "#9bb8ff", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8 }}><img src="/logo-160.png" alt="" width={28} height={28} /> بطوط ستريم</a>
      <section style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1.2fr)", gap: 28, alignItems: "center", margin: "26px 0 30px" }} className="dl-hero">
        <div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 12px", borderRadius: 999, background: "#1f6feb22", border: "1px solid #1f6feb66", color: "#9bc1ff", fontSize: 13 }}>{WIN_LOGO} Windows 10 / 11 — 64 بت</div>
          <h1 style={{ fontSize: 40, lineHeight: 1.25, margin: "14px 0 10px" }}>B6O6 Streaming Desktop</h1>
          <p style={{ fontSize: 18, lineHeight: 1.9, color: "#c9d2e6", margin: "0 0 20px" }}>«كل أدوات بثك في برنامج واحد، تحكم ببثك وأنت تلعب بدون ما تطلع من اللعبة.»</p>
          {R.ok ? <a href={R.url} style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "15px 26px", borderRadius: 14, background: "linear-gradient(180deg,#2b7cff,#1556c4)", border: "1px solid #5b98ff", color: "#fff", fontWeight: 800, fontSize: 18, textDecoration: "none", boxShadow: "0 14px 30px -12px #1f6febcc" }}>{WIN_LOGO} تحميل بطوط ستريم للويندوز {DL_ICON}</a>
            : <div style={{ ...card, borderColor: "#e9b94966", color: "#f5d98b" }}>تعذر جلب آخر إصدار الآن ({R.error}). جرّب بعد قليل أو افتح <a href="https://github.com/ssbtotss-netizen/arsh-live/releases/latest" style={{ color: "#9bb8ff" }}>صفحة الإصدارات</a>.</div>}
          {R.ok && <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginTop: 16, fontSize: 14, color: "#8c97b2" }}><span>الإصدار <b style={{ color: "#eef2fb" }} dir="ltr">{R.version}</b></span><span>الحجم <b style={{ color: "#eef2fb" }} dir="ltr">{size}</b></span><span>آخر تحديث <b style={{ color: "#eef2fb" }}>{date}</b></span><span dir="ltr">B6O6-Streaming-Setup.exe</span></div>}
        </div>
        <figure style={{ margin: 0 }}><div style={{ borderRadius: 14, overflow: "hidden", border: "1px solid #ffffff26", boxShadow: "0 30px 80px -20px #000" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 12px", background: "#0d1322", fontSize: 12, color: "#8c97b2" }}><span>بطوط ستريم — B6O6 Streaming</span><span style={{ letterSpacing: 8 }}>— ▢ ✕</span></div>
          <img src="/desktop/preview.png" alt="واجهة البرنامج: لوحة تحكم بطوط ستريم" style={{ display: "block", width: "100%" }} /></div>
          <figcaption style={{ fontSize: 12.5, color: "#8c97b2", marginTop: 8 }}>البرنامج يفتح نفس لوحة تحكم المنصة (الصورة من الواجهة الحالية) في نافذة مستقلة على سطح المكتب.</figcaption></figure>
      </section>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 14, marginBottom: 26 }}>{FEAT.map(([i, t, d]) => <div key={t} style={card}><div style={{ fontSize: 24 }}>{i}</div><b style={{ display: "block", margin: "8px 0 6px", fontSize: 16 }}>{t}</b><span style={{ color: "#a7b2cc", fontSize: 14, lineHeight: 1.8 }}>{d}</span></div>)}</section>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 14 }}>
        <div style={card}><h2 style={{ marginTop: 0, fontSize: 19 }}>متطلبات التشغيل</h2><ul style={{ lineHeight: 2.1, color: "#c9d2e6", margin: 0, paddingInlineStart: 20 }}><li>Windows 10 أو Windows 11 — 64 بت (x64)</li><li>اتصال بالإنترنت (البرنامج يتصل بحسابك على المنصة)</li><li>حساب بطوط ستريم</li><li>الشات العائم فوق الألعاب: اللعبة بوضع النافذة أو «ملء الشاشة بدون حواف» — ملء الشاشة الحصري لا يسمح لأي نافذة بالظهور فوقه</li></ul></div>
        <div style={card}><h2 style={{ marginTop: 0, fontSize: 19 }}>طريقة التثبيت</h2><ol style={{ lineHeight: 2.1, color: "#c9d2e6", margin: 0, paddingInlineStart: 20 }}><li>حمّل <span dir="ltr">B6O6-Streaming-Setup.exe</span> وافتحه.</li><li>البرنامج غير موقّع رقمياً بعد، فقد يظهر «Windows protected your PC» — اضغط «More info» ثم «Run anyway».</li><li>اختر مكان التثبيت واضغط «تثبيت»، ويظهر اختصار «بطوط ستريم» على سطح المكتب.</li><li>سجّل دخولك بنفس حسابك — كل إعداداتك موجودة.</li><li>من «اختصارات الكيبورد» في السابثون أضف أزرارك، وتشتغل حتى والبرنامج بجانب الساعة.</li></ol></div>
      </section>
      <p style={{ color: "#8c97b2", fontSize: 13, marginTop: 20, lineHeight: 1.9 }}>بدون أي حقن داخل الألعاب: الاختصارات عبر واجهة ويندوز الرسمية للاختصارات العامة، والشات نافذة عادية فوق اللعبة — لا يتعارض مع أنظمة مكافحة الغش. التحديثات من صفحة الإصدارات الرسمية للمشروع فقط مع تحقق SHA-512.</p>
    </div>
    <style>{`@media(max-width:820px){.dl-hero{grid-template-columns:1fr!important}}`}</style>
  </main>);
}
