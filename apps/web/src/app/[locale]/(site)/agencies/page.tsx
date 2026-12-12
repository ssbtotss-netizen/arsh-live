import { TicketForm } from '@/components/ticket-form';
import { Btn, Card, PageHero, Section } from '@/components/ui';
import { href, tr, type Locale } from '@/i18n';

export const metadata = { title: 'الوكالات | Agencies' };

export default async function AgenciesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const items = [
    [t('إضافة صناع المحتوى ودعوتهم', 'Add & invite creators'), t('أرسل دعوات بالبريد بروابط آمنة منتهية الصلاحية.', 'Send email invites with secure expiring links.')],
    [t('إدارة الاشتراكات والمقاعد', 'Manage plans & seats'), t('10 مقاعد مبدئياً قابلة للزيادة، وكل مقعد يحصل على مميزات ألتيميت.', '10 seats to start, expandable; each seat gets Ultimate features.')],
    [t('إحصائيات مصرّح بها', 'Authorized analytics'), t('تشاهد فقط الإحصائيات التي يسمح صانع المحتوى بمشاركتها.', 'You only see the stats each creator allows you to see.')],
    [t('صلاحيات الموظفين', 'Staff permissions'), t('أدوار مالك ومدير ومشاهد بصلاحيات محددة.', 'Owner, manager and viewer roles with scoped permissions.')],
    [t('أكواد خصم خاصة', 'Private coupon codes'), t('أكواد خصم لصناع المحتوى التابعين لوكالتك.', 'Discount codes for your agency’s creators.')],
    [t('دعم فني مخصص', 'Dedicated support'), t('أولوية في الدعم الفني وطلبات تخصيص بالاتفاق.', 'Priority support and custom requests by agreement.')],
  ];
  return (
    <>
      <PageHero
        eyebrow={t('الوكالات', 'Agencies')}
        title={<>{t('أدر صناع المحتوى ', 'Manage your creators ')}<span className="grad-text">{t('من لوحة واحدة', 'from one dashboard')}</span></>}
        subtitle={t('باقة الوكالات بـ 299 ر.س شهرياً تشمل 10 حسابات، لوحة خاصة، إدارة الاشتراكات والدعوات، والإحصائيات المصرّح بها.', 'The 299 SAR/month Agency plan includes 10 accounts, a private dashboard, subscription & invite management, and authorized analytics.')}
      >
        <div className="flex gap-3">
          <Btn href={href(locale, '/pricing')}>{t('اشترك بباقة الوكالات', 'Get the Agency plan')}</Btn>
          <Btn href={href(locale, '/dashboard#agency')} variant="ghost">{t('لوحة الوكالة', 'Agency dashboard')}</Btn>
        </div>
      </PageHero>
      <Section>
        <div className="grid gap-4 md:grid-cols-3">
          {items.map(([h, d]) => (
            <Card key={h}>
              <div className="font-display text-lg font-extrabold">{h}</div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </Section>
      <Section title={t('تواصل مع فريق الوكالات', 'Talk to the agency team')}>
        <div className="max-w-2xl">
          <TicketForm locale={locale} category="agency" />
        </div>
      </Section>
    </>
  );
}
