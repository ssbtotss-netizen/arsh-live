import { PricingTable } from '@/components/pricing-table';
import { Card, Notice, PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'الاشتراكات | Pricing' };

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <>
      <PageHero
        eyebrow={t('الاشتراكات', 'Pricing')}
        title={<>{t('باقة لكل ', 'A plan for every ')}<span className="grad-text">{t('صانع محتوى', 'creator')}</span></>}
        subtitle={t('الأسعار بالريال السعودي وشاملة ضريبة القيمة المضافة 15%. الدفع عبر بوابة ميسّر (مدى، Apple Pay، Visa، Mastercard حسب تفعيل حساب التاجر) أو تحويل بنكي.', 'Prices in SAR including 15% VAT. Pay via Moyasar (mada, Apple Pay, Visa, Mastercard depending on merchant activation) or bank transfer.')}
      />
      <Section className="pt-10">
        <PricingTable locale={locale} />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            [t('تفعيل آمن', 'Secure activation'), t('لا يُفعَّل أي اشتراك إلا بعد تأكيد الدفع من الخادم مباشرة مع بوابة الدفع — لا نعتمد على صفحة الرجوع وحدها.', 'No plan activates until the server confirms payment directly with the gateway — never on the redirect alone.')],
            [t('كوبونات وفواتير', 'Coupons & invoices'), t('أكواد الخصم والأكواد التسويقية تُطبق عند الدفع، وتصلك فاتورة توضح الصافي والضريبة.', 'Discount and marketing codes apply at checkout, and you get an invoice with net and VAT breakdown.')],
            [t('شهري أو سنوي', 'Monthly or yearly'), t('الاشتراك السنوي يمنحك شهرين مجاناً تقريباً. يمكنك الترقية في أي وقت.', 'Yearly gives you about two months free. Upgrade anytime.')],
          ].map(([h, d]) => (
            <Card key={h}>
              <div className="font-display text-lg font-extrabold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
        <Notice className="mt-6">{t('الأسعار المعروضة هي القيم الأولية المقترحة ويمكن للإدارة تعديلها؛ عند اتصال الخادم تُعرض الأسعار الحالية من قاعدة البيانات.', 'Prices shown are the initial proposed values and can be changed by admins; when the server is connected, live prices from the database are shown.')}</Notice>
      </Section>
    </>
  );
}
