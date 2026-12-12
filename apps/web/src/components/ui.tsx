import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type BtnProps = {
  href?: string;
  variant?: 'primary' | 'ghost' | 'danger' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children: ReactNode;
} & Omit<ComponentProps<'button'>, 'className' | 'children'>;

export function Btn({ href, variant = 'primary', size = 'md', className, children, ...rest }: BtnProps) {
  const cls = cx(
    'inline-flex items-center justify-center gap-2 rounded-xl font-display font-bold transition-all duration-200 select-none disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
    size === 'sm' && 'h-9 px-3.5 text-sm',
    size === 'md' && 'h-11 px-5 text-[15px]',
    size === 'lg' && 'h-14 px-7 text-lg',
    variant === 'primary' && 'grad-bg text-[#06070B] shadow-[0_8px_30px_-8px_rgba(57,255,136,0.55)] hover:brightness-110 hover:-translate-y-0.5',
    variant === 'ghost' && 'glass text-text hover:border-neon/50 hover:text-white',
    variant === 'soft' && 'bg-white/5 text-text hover:bg-white/10 border border-white/5',
    variant === 'danger' && 'bg-danger/90 text-white hover:bg-danger shadow-[0_8px_30px_-10px_rgba(255,77,109,0.7)]',
    className,
  );
  if (href)
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}

export function Section({ id, eyebrow, title, subtitle, children, className }: { id?: string; eyebrow?: string; title?: ReactNode; subtitle?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cx('relative mx-auto w-full max-w-7xl px-4 sm:px-6 py-16 sm:py-24', className)}>
      {(eyebrow || title) && (
        <div className="mb-10 max-w-3xl">
          {eyebrow && <div className="mb-3 font-tech text-sm font-bold uppercase tracking-[0.2em] text-neon">{eyebrow}</div>}
          {title && <h2 className="text-3xl font-extrabold leading-tight sm:text-5xl">{title}</h2>}
          {subtitle && <p className="mt-4 text-lg leading-relaxed text-muted">{subtitle}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Card({ children, className, glow }: { children: ReactNode; className?: string; glow?: boolean }) {
  return <div className={cx('glass neon-frame rounded-2xl p-5 sm:p-6', glow && 'shadow-[0_0_60px_-25px_rgba(57,255,136,0.5)]', className)}>{children}</div>;
}

const TONES = {
  neon: 'bg-neon/10 text-neon border-neon/25',
  violet: 'bg-violet/10 text-violet border-violet/25',
  gold: 'bg-gold/10 text-gold border-gold/25',
  cyan: 'bg-cyan/10 text-cyan border-cyan/25',
  danger: 'bg-danger/10 text-danger border-danger/25',
  muted: 'bg-white/5 text-muted border-white/10',
} as const;

export function Badge({ children, tone = 'neon', className }: { children: ReactNode; tone?: keyof typeof TONES; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold', TONES[tone], className)}>{children}</span>;
}

export function PageHero({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="noise relative overflow-hidden border-b border-white/5">
      <div className="grid-floor opacity-60" />
      <div className="pointer-events-none absolute -top-40 start-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-violet/20 blur-[120px] rtl:translate-x-1/2" />
      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
        {eyebrow && <div className="mb-4 font-tech text-sm font-bold uppercase tracking-[0.25em] text-neon">{eyebrow}</div>}
        <h1 className="max-w-4xl text-4xl font-black leading-[1.15] sm:text-6xl">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">{subtitle}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </header>
  );
}

export function Field({ label, hint, error, className, ...rest }: { label: string; hint?: string; error?: string } & ComponentProps<'input'>) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-sm font-bold text-text">{label}</span>
      <input
        {...rest}
        className="h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-[15px] text-text outline-none transition placeholder:text-muted/60 focus:border-neon/60 focus:bg-black/40"
      />
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}

export function Notice({ tone = 'muted', children, className }: { tone?: 'neon' | 'danger' | 'gold' | 'muted' | 'violet'; children: ReactNode; className?: string }) {
  const c = { neon: 'border-neon/30 bg-neon/5', danger: 'border-danger/30 bg-danger/5', gold: 'border-gold/30 bg-gold/5', muted: 'border-white/10 bg-white/[0.03]', violet: 'border-violet/30 bg-violet/5' }[tone];
  return <div className={cx('rounded-xl border px-4 py-3 text-sm leading-relaxed', c, className)}>{children}</div>;
}

export function Dot({ ok }: { ok: boolean | null }) {
  return <span className={cx('inline-block h-2.5 w-2.5 rounded-full', ok === null ? 'bg-muted animate-pulse' : ok ? 'bg-neon shadow-[0_0_10px_#39FF88]' : 'bg-danger shadow-[0_0_10px_#FF4D6D]')} />;
}

export { cx };
