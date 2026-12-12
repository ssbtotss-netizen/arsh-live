export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 128 128" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lm-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#39FF88" />
          <stop offset="1" stopColor="#B46BFF" />
        </linearGradient>
        <linearGradient id="lm-h" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#20243A" />
          <stop offset="1" stopColor="#0C0E16" />
        </linearGradient>
        <linearGradient id="lm-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C792FF" />
          <stop offset="1" stopColor="#7A2FE8" />
        </linearGradient>
      </defs>
      <path d="M64 5 L115 34.5 V93.5 L64 123 L13 93.5 V34.5 Z" fill="#0A0C14" stroke="url(#lm-s)" strokeWidth="5" strokeLinejoin="round" />
      <path d="M38 103 L33 77 L37 56 L48 41 L63 34 L78 36 L88 44 L92 53 L86 65 L79 71 L73 78 L72 103 Z" fill="url(#lm-h)" stroke="url(#lm-s)" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M87 46 L110 55.5 L107 60 L89 64.5 Z" fill="url(#lm-b)" />
      <path d="M56 47 L81 43 L83 48 L59 53 Z" fill="#39FF88" />
      <path d="M44 103 L55 94 L66 103" fill="none" stroke="#B46BFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ locale, size = 40 }: { locale: 'ar' | 'en'; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} className="drop-shadow-[0_0_12px_rgba(57,255,136,0.35)]" />
      <span className="flex flex-col leading-none">
        <span className="font-tech text-[17px] font-bold tracking-[0.18em] text-white">
          BATOOT<span className="grad-text"> GAMING</span>
        </span>
        <span className="mt-1 font-display text-[12px] font-bold text-muted">{locale === 'ar' ? 'بطوط قيمنق' : 'بطوط قيمنق · Saudi made'}</span>
      </span>
    </span>
  );
}
