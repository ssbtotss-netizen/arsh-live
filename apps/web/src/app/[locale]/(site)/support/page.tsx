import { TicketForm } from '@/components/ticket-form';
import { PageHero, Section } from '@/components/ui';
import { tr, type Locale } from '@/i18n';

export const metadata = { title: 'الدعم الفني | Support' };

export default async function SupportPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const faq = [
    [t('الهدايا لا تصل للعبة', 'Gifts don’t reach the game'), t('افتح «الاتصالات» في البرنامج وتأكد أن حالة المنصة «متصل». ثم جرّب نفس الهدية من المحاكي: إذا ظهر تأثيرها فالمشكلة في الربط وليس في اللعبة. راجع سجل الأحداث لمعرفة إن كان الحدث مكرراً أو متأخراً.', 'Open “Connections” in the app and make sure the platform shows “connected”. Then send the same gift from the simulator: if it works, the issue is the connection, not the game. Check the event log for duplicate or late events.')],
    [t('الصوت يتقطع أو يسرع', 'Audio stutters or speeds up'), t('بطوط قيمنق لا يغيّر سرعة الأصوات أبداً، ويشغّل التنبيهات واحداً تلو الآخر. إذا سمعت تقطيعاً اختر وضع الأداء «اقتصادي» وتأكد أن OBS لا يكرر نفس المصدر مرتين.', 'Batoot Gaming never changes audio speed and plays alerts one at a time. If you hear stutter, switch to “Economy” performance mode and make sure OBS doesn’t load the same source twice.')],
    [t('الأوفرلاي لا يتحدث', 'Overlay doesn’t update'), t('تأكد أن البرنامج يعمل وأن الرابط يحتوي على مفتاح الوصول k. التعديلات تصل مباشرة عبر WebSocket بدون إعادة إضافة الرابط.', 'Make sure the app is running and the link includes its access key k. Edits arrive live over WebSocket without re-adding the link.')],
    [t('كيف أوقف كل شيء فوراً؟', 'How do I stop everything instantly?'), t('زر الطوارئ في الاستوديو أو لوحة الجوال يوقف كل التأثيرات ويفرغ الطابور دون إغلاق اللعبة أو البث.', 'The emergency button in the studio or phone panel stops all effects and empties the queue without closing the game or stream.')],
  ];
  return (
    <>
      <PageHero eyebrow={t('الدعم الفني', 'Support')} title={t('كيف نقدر نساعدك؟', 'How can we help?')} subtitle={t('ابحث في الأسئلة الشائعة أو افتح تذكرة دعم وسيتواصل معك الفريق عبر البريد.', 'Check the FAQ or open a ticket and the team will reply by email.')} />
      <Section className="pt-10">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            {faq.map(([q, a]) => (
              <details key={q} className="glass group rounded-2xl p-5">
                <summary className="flex items-center justify-between font-display font-bold">
                  {q}
                  <span className="text-neon transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
          <TicketForm locale={locale} />
        </div>
      </Section>
    </>
  );
}
