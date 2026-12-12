import { notFound } from 'next/navigation';
import { Notice, PageHero, Section } from '@/components/ui';
import { tr, type L, type Locale } from '@/i18n';

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ doc: 'privacy' }, { doc: 'terms' }];
}

const DOCS: Record<string, { title: L; sections: [L, L][] }> = {
  privacy: {
    title: { ar: 'سياسة الخصوصية', en: 'Privacy policy' },
    sections: [
      [{ ar: 'البيانات التي نجمعها', en: 'Data we collect' }, { ar: 'بيانات الحساب (الاسم، البريد، كلمة مرور مشفّرة بخوارزمية Argon2id)، بيانات الاشتراك والفواتير، إعداداتك (قواعد الهدايا والأوفرلاي)، وسجلات تقنية لازمة للأمان. لا نخزن بيانات بطاقات الدفع — تتم معالجتها لدى بوابة الدفع.', en: 'Account data (name, email, password hashed with Argon2id), subscription & invoice data, your settings (gift rules, overlays), and technical logs needed for security. We never store card data — it is processed by the payment gateway.' }],
      [{ ar: 'بيانات منصات البث', en: 'Streaming platform data' }, { ar: 'نستقبل أحداث البث (الهدايا، التعليقات، المتابعات) عبر وسائل الربط الرسمية أو المصرّح بها فقط لتشغيل الألعاب والأوفرلاي. أسماء المشاهدين وصورهم تُعرض فقط عند توفرها وسماحك بذلك، ولا نبيعها أو نشاركها. لا نطلب ولا نخزن كلمات مرور منصات البث.', en: 'We receive stream events (gifts, comments, follows) through official or authorized connections only, to power games and overlays. Viewer names and avatars are shown only when available and allowed by you, and are never sold or shared. We never ask for or store platform passwords.' }],
      [{ ar: 'الأحداث التجريبية', en: 'Test events' }, { ar: 'أحداث المحاكي معلَّمة كتجريبية ولا تدخل الإحصائيات الحقيقية.', en: 'Simulator events are flagged as test and never enter real statistics.' }],
      [{ ar: 'الحماية', en: 'Security' }, { ar: 'اتصالات مشفرة (HTTPS)، عزل بيانات كل مستخدم، تشفير الأسرار الحساسة، روابط أوفرلاي بمفاتيح وصول قابلة للتغيير، ونسخ احتياطي دوري.', en: 'Encrypted connections (HTTPS), per-user data isolation, encrypted secrets, overlay links with rotatable access keys, and regular backups.' }],
      [{ ar: 'حذف البيانات', en: 'Data deletion' }, { ar: 'يمكنك طلب حذف حسابك وكل بياناتك من لوحة التحكم أو عبر الدعم الفني، ويتم الحذف خلال 30 يوماً عدا ما يلزم نظاماً الاحتفاظ به (مثل الفواتير).', en: 'You can request deletion of your account and all data from the dashboard or via support; it is deleted within 30 days except what the law requires us to keep (such as invoices).' }],
      [{ ar: 'نظام حماية البيانات الشخصية', en: 'Personal Data Protection Law' }, { ar: 'نلتزم بنظام حماية البيانات الشخصية في المملكة العربية السعودية، ولك حق الاطلاع والتصحيح والحذف.', en: 'We comply with Saudi Arabia’s Personal Data Protection Law; you have rights to access, correct and delete your data.' }],
    ],
  },
  terms: {
    title: { ar: 'شروط الاستخدام', en: 'Terms of use' },
    sections: [
      [{ ar: 'الاستخدام المقبول', en: 'Acceptable use' }, { ar: 'تلتزم باستخدام المنصة وفق شروط منصات البث التي تبث عليها، وعدم استخدام المودات في أطوار اللعب التي تمنعها أو لتجاوز أنظمة مكافحة الغش.', en: 'You agree to use the platform in line with your streaming platforms’ terms, and not to use mods in modes that forbid them or to bypass anti-cheat systems.' }],
      [{ ar: 'الاشتراكات', en: 'Subscriptions' }, { ar: 'تُفعَّل الاشتراكات بعد تأكيد الدفع من الخادم، وتتجدد حسب المدة المختارة. الأسعار شاملة ضريبة القيمة المضافة.', en: 'Plans activate after server-side payment confirmation and renew per the chosen period. Prices include VAT.' }],
      [{ ar: 'المحتوى والإضافات', en: 'Content & add-ons' }, { ar: 'جميع الألعاب والتصاميم والأصوات في المنصة أصلية ومملوكة لبطوط قيمنق أو لمطوري الإضافات. يُمنع إعادة توزيعها دون إذن. الإضافات تخضع للمراجعة ويمكن إيقافها إذا ثبت أنها غير آمنة.', en: 'All games, designs and sounds are original and owned by Batoot Gaming or add-on developers. Redistribution without permission is prohibited. Add-ons are reviewed and can be disabled if found unsafe.' }],
      [{ ar: 'عدم الارتباط', en: 'No affiliation' }, { ar: 'بطوط قيمنق مستقلة وغير تابعة لـ TikTok أو ByteDance أو YouTube أو Twitch أو Kick.', en: 'Batoot Gaming is independent and not affiliated with TikTok, ByteDance, YouTube, Twitch or Kick.' }],
      [{ ar: 'المسؤولية', en: 'Liability' }, { ar: 'نبذل أقصى جهد لاستقرار الخدمة، لكن الخدمة تُقدَّم «كما هي» ولا نتحمل مسؤولية انقطاع منصات البث الخارجية أو تغيير واجهاتها.', en: 'We work hard to keep the service stable, but it is provided “as is” and we are not liable for outages or API changes of external platforms.' }],
    ],
  },
};

export default async function LegalPage({ params }: { params: Promise<{ locale: string; doc: string }> }) {
  const { locale: l, doc } = await params;
  const locale = l as Locale;
  const d = DOCS[doc];
  if (!d) notFound();
  return (
    <>
      <PageHero title={tr(locale, d.title)} subtitle={tr(locale, { ar: 'آخر تحديث: 11 ديسمبر 2026', en: 'Last updated: 11 December 2026' })} />
      <Section className="pt-10">
        <div className="mx-auto max-w-3xl space-y-8">
          {d.sections.map(([h, b]) => (
            <div key={h.en}>
              <h2 className="font-display text-2xl font-extrabold">{tr(locale, h)}</h2>
              <p className="mt-3 leading-loose text-muted">{tr(locale, b)}</p>
            </div>
          ))}
          <Notice tone="gold">{tr(locale, { ar: 'هذه صياغة أولية ويجب مراجعتها من مستشار قانوني قبل الإطلاق التجاري.', en: 'This is an initial draft and must be reviewed by legal counsel before commercial launch.' })}</Notice>
        </div>
      </Section>
    </>
  );
}
