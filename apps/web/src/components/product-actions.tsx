'use client';
import { useEffect, useState } from 'react';
import type { Product } from '@batoot/shared';
import { api, errorText } from '@/lib/api';
import { href, tr, type Locale } from '@/i18n';
import { Btn, Notice } from './ui';

interface Rating {
  avg: number;
  count: number;
  mine: number | null;
}

/** أزرار المنتج + التقييمات الحقيقية من الخادم (لا تقييمات وهمية) */
export function ProductActions({ p, locale }: { p: Product; locale: Locale }) {
  const t = (ar: string, en: string) => tr(locale, { ar, en });
  const [rating, setRating] = useState<Rating | null | 'offline'>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    api<Rating>(`/catalog/${p.id}/rating`)
      .then(setRating)
      .catch(() => setRating('offline'));
  }, [p.id]);
  const rate = async (stars: number) => {
    setMsg('');
    try {
      setRating(await api<Rating>(`/catalog/${p.id}/rating`, { body: { stars } }));
    } catch (e) {
      setMsg(errorText(e, locale === 'ar'));
    }
  };
  const primary =
    p.kind === 'game' ? (
      <Btn href={href(locale, `/play?g=${p.id}`)} size="lg">▶ {t('العب / افتح كمصدر متصفح', 'Play / open as browser source')}</Btn>
    ) : p.kind === 'preset' ? (
      <Btn href={href(locale, `/studio?preset=${p.id.replace('preset-', '')}`)} size="lg">{t('افتحها في الاستوديو', 'Open in studio')}</Btn>
    ) : p.kind === 'overlay' ? (
      <Btn href={href(locale, `/studio?overlay=${p.id}#overlays`)} size="lg">{t('خصّصه واحصل على الرابط', 'Customize & get the link')}</Btn>
    ) : p.kind === 'mod' ? (
      <Btn href={href(locale, '/download')} size="lg">{t('ثبّته من البرنامج', 'Install from the app')}</Btn>
    ) : (
      <Btn href={href(locale, `/studio?alert=${p.id}#alerts`)} size="lg">{t('استخدمه في تنبيهاتي', 'Use in my alerts')}</Btn>
    );
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3">
        {primary}
        {p.access !== 'free' && (
          <Btn href={href(locale, '/pricing')} variant="ghost" size="lg">
            {t('الاشتراكات', 'Plans')}
          </Btn>
        )}
      </div>
      <div className="mt-6 flex items-center gap-3">
        <div className="flex" dir="ltr">
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s} onClick={() => rate(s)} aria-label={`${s}`} className={`text-2xl transition hover:scale-110 ${rating && rating !== 'offline' && (rating.mine ?? Math.round(rating.avg)) >= s ? 'text-gold' : 'text-white/20'}`}>
              ★
            </button>
          ))}
        </div>
        <span className="text-sm text-muted">
          {rating === null && '…'}
          {rating === 'offline' && t('التقييمات تحتاج اتصالاً بالخادم', 'Ratings need the server')}
          {rating && rating !== 'offline' && (rating.count ? `${rating.avg.toFixed(1)} • ${rating.count} ${t('تقييم', 'ratings')}` : t('لا توجد تقييمات بعد — كن أول من يقيّم', 'No ratings yet — be the first'))}
        </span>
      </div>
      {msg && <Notice tone="danger" className="mt-3">{msg}</Notice>}
    </div>
  );
}
