export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export type L = { ar: string; en: string };

export function isLocale(v: string): v is Locale {
  return (LOCALES as readonly string[]).includes(v);
}

export const tr = (l: Locale, s: L) => s[l];

/** رابط داخلي مع اللغة والشرطة الأخيرة (متوافق مع التصدير الثابت) */
export function href(l: Locale, path = '/') {
  const p = path.startsWith('/') ? path : `/${path}`;
  const [base, q] = p.split('?');
  const clean = `/${l}${base === '/' ? '' : base}`.replace(/\/+$/, '');
  return `${clean}/${q ? `?${q}` : ''}`;
}

export const NAV: { path: string; label: L }[] = [
  { path: '/games', label: { ar: 'الألعاب', en: 'Games' } },
  { path: '/mods', label: { ar: 'المودات', en: 'Mods' } },
  { path: '/animations', label: { ar: 'الأنيميشن', en: 'Animations' } },
  { path: '/overlays', label: { ar: 'الأوفرلاي', en: 'Overlays' } },
  { path: '/pricing', label: { ar: 'الاشتراكات', en: 'Pricing' } },
  { path: '/developers', label: { ar: 'المطورون', en: 'Developers' } },
];

export const FOOTER: { title: L; links: { path: string; label: L }[] }[] = [
  {
    title: { ar: 'المنصة', en: 'Platform' },
    links: [
      { path: '/games', label: { ar: 'الألعاب', en: 'Games' } },
      { path: '/mods', label: { ar: 'المودات', en: 'Mods' } },
      { path: '/animations', label: { ar: 'متجر الأنيميشن', en: 'Animation store' } },
      { path: '/videos', label: { ar: 'متجر الفيديوهات', en: 'Video store' } },
      { path: '/overlays', label: { ar: 'أوفرلاي البث', en: 'Stream overlays' } },
      { path: '/studio', label: { ar: 'الاستوديو والمحاكي', en: 'Studio & simulator' } },
    ],
  },
  {
    title: { ar: 'الحساب', en: 'Account' },
    links: [
      { path: '/pricing', label: { ar: 'الاشتراكات', en: 'Pricing' } },
      { path: '/download', label: { ar: 'تحميل البرنامج', en: 'Download' } },
      { path: '/dashboard', label: { ar: 'لوحة التحكم', en: 'Dashboard' } },
      { path: '/agencies', label: { ar: 'الوكالات', en: 'Agencies' } },
    ],
  },
  {
    title: { ar: 'المجتمع', en: 'Community' },
    links: [
      { path: '/community', label: { ar: 'مجتمع صناع المحتوى', en: 'Creator community' } },
      { path: '/developers', label: { ar: 'منصة المطورين', en: 'Developer platform' } },
      { path: '/changelog', label: { ar: 'سجل التحديثات', en: 'Changelog' } },
      { path: '/status', label: { ar: 'حالة السيرفرات', en: 'Server status' } },
      { path: '/support', label: { ar: 'الدعم الفني', en: 'Support' } },
    ],
  },
  {
    title: { ar: 'قانوني', en: 'Legal' },
    links: [
      { path: '/legal/privacy', label: { ar: 'سياسة الخصوصية', en: 'Privacy policy' } },
      { path: '/legal/terms', label: { ar: 'شروط الاستخدام', en: 'Terms of use' } },
    ],
  },
];
