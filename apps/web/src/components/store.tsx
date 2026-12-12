'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@batoot/shared';
import { href, tr, type Locale } from '@/i18n';
import { ACCESS_LABEL, STATUS_LABEL } from '@/lib/labels';
import { AlertStage, sampleAlert, type AlertStageHandle } from './alert-stage';
import { GamePlayer } from './game-player';
import { OverlayView } from './overlay-view';
import { Badge, cx } from './ui';

export { ACCESS_LABEL, STATUS_LABEL };

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setV(e.isIntersecting), { rootMargin: '100px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, v] as const;
}

/** معاينة حية لكل منتج: اللعبة تعمل فعلياً، التنبيه يُشغَّل، الأوفرلاي يُرسم */
export function ProductPreview({ p, locale, big }: { p: Product; locale: Locale; big?: boolean }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const stage = useRef<AlertStageHandle>(null);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!(p.kind === 'animation' || p.kind === 'video') || !(hover || big)) return;
    stage.current?.play(sampleAlert(p.id, locale));
    const iv = setInterval(() => stage.current?.play(sampleAlert(p.id, locale)), p.kind === 'video' ? 13000 : 6000);
    return () => {
      clearInterval(iv);
      stage.current?.clear();
    };
  }, [hover, big, p, locale]);

  return (
    <div
      ref={ref}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => setHover(true)}
      className="relative aspect-video overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_30%,#151a28,#06070b)]"
      style={{ boxShadow: `inset 0 0 0 1px ${p.accent}22` }}
    >
      <div className="pointer-events-none absolute inset-0 opacity-50" style={{ background: `radial-gradient(circle at 50% 120%, ${p.accent}55, transparent 60%)` }} />
      {(p.kind === 'game' || p.kind === 'preset') && inView && <GamePlayer gameId={p.preview.replace('preset-', '')} locale={locale} attract orientation="landscape" />}
      {(p.kind === 'animation' || p.kind === 'video') && (
        <>
          {!hover && !big && (
            <div className="absolute inset-0 grid place-items-center">
              <div className="text-center">
                <div className="mx-auto h-16 w-16 rounded-2xl" style={{ background: `conic-gradient(from 0deg, ${p.accent}, #0000, ${p.accent})`, boxShadow: `0 0 40px ${p.accent}` }} />
                <div className="mt-3 text-xs font-bold text-muted">{tr(locale, { ar: 'مرّر أو اضغط للتشغيل', en: 'Hover or tap to play' })}</div>
              </div>
            </div>
          )}
          {(hover || big) && inView && <AlertStage ref={stage} locale={locale} className="absolute inset-0" muted={!big} />}
        </>
      )}
      {p.kind === 'overlay' && (
        <div className="absolute inset-0 grid place-items-center overflow-hidden p-3">
          <div className={big ? 'scale-100' : 'origin-center scale-[0.72]'}>
            <OverlayView type={p.preview} locale={locale} state={null} preview style={{ primary: p.accent }} />
          </div>
        </div>
      )}
      {p.kind === 'mod' && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="grid grid-cols-6 gap-1 opacity-90">
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} className="h-6 w-6 rounded-sm" style={{ background: i % 7 === 0 ? '#8B5A2B' : i % 5 === 0 ? '#7a7a7a' : i < 12 ? '#5BD45B' : '#6b4a2b', boxShadow: 'inset -3px -3px 0 rgba(0,0,0,.25)' }} />
            ))}
          </div>
          <div className="absolute bottom-3 rounded-full bg-black/60 px-3 py-1 font-tech text-xs font-bold text-neon">RCON + DATAPACK</div>
        </div>
      )}
    </div>
  );
}

export function ProductCard({ p, locale, fav, onFav }: { p: Product; locale: Locale; fav?: boolean; onFav?: () => void }) {
  return (
    <div className="glass neon-frame card-tilt group flex flex-col overflow-hidden rounded-2xl p-3">
      <ProductPreview p={p} locale={locale} />
      <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
        <div className="flex items-start justify-between gap-2">
          <Link href={href(locale, `/store/${p.id}`)} className="font-display text-lg font-extrabold hover:text-neon">
            {tr(locale, p.name)}
          </Link>
          {onFav && (
            <button onClick={onFav} aria-label="favorite" className={cx('text-xl transition', fav ? 'text-danger' : 'text-muted hover:text-white')}>
              {fav ? '♥' : '♡'}
            </button>
          )}
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{tr(locale, p.summary)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
          <Badge tone={p.access === 'free' ? 'neon' : p.access === 'subscription' ? 'violet' : 'gold'}>{tr(locale, ACCESS_LABEL[p.access])}</Badge>
          <Badge tone={p.status === 'available' ? 'cyan' : 'gold'}>{tr(locale, STATUS_LABEL[p.status])}</Badge>
          <span className="ms-auto font-tech text-xs text-muted">v{p.version}</span>
        </div>
      </div>
    </div>
  );
}

export function StoreGrid({ products, locale }: { products: Product[]; locale: Locale }) {
  const [q, setQ] = useState('');
  const [access, setAccess] = useState<'all' | Product['access'] | 'fav'>('all');
  const [favs, setFavs] = useState<string[]>([]);
  useEffect(() => {
    try {
      setFavs(JSON.parse(localStorage.getItem('batoot.favs') || '[]'));
    } catch {
      setFavs([]);
    }
  }, []);
  const toggle = (id: string) => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    setFavs(next);
    localStorage.setItem('batoot.favs', JSON.stringify(next));
  };
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return products.filter((p) => {
      if (access === 'fav' && !favs.includes(p.id)) return false;
      if (access !== 'all' && access !== 'fav' && p.access !== access) return false;
      if (!n) return true;
      return [p.name.ar, p.name.en, p.summary.ar, p.summary.en, ...p.tags].some((s) => s.toLowerCase().includes(n));
    });
  }, [products, q, access, favs]);
  const chips: { k: typeof access; l: { ar: string; en: string } }[] = [
    { k: 'all', l: { ar: 'الكل', en: 'All' } },
    { k: 'free', l: ACCESS_LABEL.free },
    { k: 'subscription', l: ACCESS_LABEL.subscription },
    { k: 'purchase', l: ACCESS_LABEL.purchase },
    { k: 'fav', l: { ar: '♥ المفضلة', en: '♥ Favorites' } },
  ];
  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr(locale, { ar: 'ابحث بالاسم أو الوصف…', en: 'Search by name or description…' })} className="h-11 w-full rounded-xl border border-white/10 bg-black/30 px-4 outline-none focus:border-neon/60 sm:max-w-sm" />
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <button key={c.k} onClick={() => setAccess(c.k)} className={cx('rounded-full border px-3.5 py-1.5 text-sm font-bold transition', access === c.k ? 'border-neon/50 bg-neon/10 text-neon' : 'border-white/10 text-muted hover:text-white')}>
              {tr(locale, c.l)}
            </button>
          ))}
        </div>
        <span className="ms-auto font-tech text-sm text-muted">{list.length}</span>
      </div>
      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-muted">{tr(locale, { ar: 'لا توجد نتائج', en: 'No results' })}</div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} locale={locale} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
