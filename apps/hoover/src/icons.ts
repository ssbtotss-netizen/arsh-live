/** أيقونات هدايا أصلية (SVG) — لا تُستخدم صور TikTok إلا إذا جاءت من مصدر مصرح به عبر مزود الاتصال */
const S = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${body}</svg>`;

export const ICONS: Record<string, string> = {
  rose: S(`<path d="M32 60V30" stroke="#2e7d32" stroke-width="4"/><path d="M32 44c-8-2-12-8-12-8s8-1 12 4" fill="#43a047"/><circle cx="32" cy="22" r="14" fill="#e53950"/><path d="M32 10c6 4 6 14 0 18-6-4-6-14 0-18z" fill="#ff8aa0"/><path d="M20 20c6 0 10 4 12 8-6 2-12-2-12-8z" fill="#c2185b"/>`),
  badge: S(`<path d="M32 4l7 6 9-1 2 9 8 5-4 8 4 8-8 5-2 9-9-1-7 6-7-6-9 1-2-9-8-5 4-8-4-8 8-5 2-9 9 1z" fill="#ffca28"/><circle cx="32" cy="32" r="13" fill="#fff8e1"/><path d="M26 32l4 4 8-9" stroke="#f57f17" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  glasses: S(`<path d="M6 26h52" stroke="#263238" stroke-width="4"/><rect x="8" y="24" width="20" height="16" rx="7" fill="#263238"/><rect x="36" y="24" width="20" height="16" rx="7" fill="#263238"/><path d="M12 29l6-3M40 29l6-3" stroke="#90a4ae" stroke-width="3" stroke-linecap="round"/>`),
  heart: S(`<path d="M32 56S8 42 8 24a12 12 0 0124-4 12 12 0 0124 4c0 18-24 32-24 32z" fill="#fe2c55"/><path d="M20 20a6 6 0 016 2" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`),
  star: S(`<circle cx="32" cy="32" r="26" fill="#3949ab"/><path d="M32 12l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#ffd54f"/>`),
  cup: S(`<path d="M14 18h30l-4 38H18z" fill="#fff"/><path d="M14 18h30l-1 8H15z" fill="#8d6e63"/><path d="M44 26h4a7 7 0 010 14h-6" stroke="#fff" stroke-width="4" fill="none"/><path d="M24 12c0-4 4-4 4-8M32 12c0-4 4-4 4-8" stroke="#bcaaa4" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  yogurt: S(`<path d="M12 22h40l-6 34H18z" fill="#e3f2fd"/><path d="M14 30h36l-2 12H16z" fill="#1e88e5"/><ellipse cx="32" cy="22" rx="20" ry="6" fill="#fff"/><path d="M26 20c4 6 8-4 12 2" stroke="#90caf9" stroke-width="3" fill="none"/>`),
  rocket: S(`<path d="M32 4c12 10 14 26 8 40H24C18 30 20 14 32 4z" fill="#eceff1"/><circle cx="32" cy="24" r="6" fill="#29b6f6"/><path d="M24 44l-10 8 4-16zM40 44l10 8-4-16z" fill="#e53935"/><path d="M26 46h12l-6 14z" fill="#ffa000"/>`),
  bolt: S(`<circle cx="32" cy="32" r="27" fill="#ffd600"/><path d="M36 8L18 36h12l-4 20 20-30H34z" fill="#ff6f00"/>`),
  cat: S(`<path d="M12 26L16 6l12 12h8L48 6l4 20v10c0 12-9 20-20 20S12 48 12 36z" fill="#f0a14a"/><circle cx="24" cy="32" r="3.5" fill="#111"/><circle cx="40" cy="32" r="3.5" fill="#111"/><path d="M29 40h6l-3 3z" fill="#ff8fab"/><path d="M8 38h12M8 44h12M44 38h12M44 44h12" stroke="#5d4037" stroke-width="1.5"/>`),
  lion: S(`<circle cx="32" cy="32" r="28" fill="#e6a020"/><circle cx="32" cy="34" r="17" fill="#ffcc66"/><circle cx="26" cy="31" r="2.6" fill="#3e2723"/><circle cx="38" cy="31" r="2.6" fill="#3e2723"/><path d="M28 40h8l-4 4z" fill="#5d4037"/><path d="M32 44v4M26 48c3 2 9 2 12 0" stroke="#5d4037" stroke-width="2" fill="none"/>`),
  universe: S(`<circle cx="32" cy="32" r="28" fill="#1a1046"/><circle cx="32" cy="32" r="10" fill="#7c4dff"/><ellipse cx="32" cy="32" rx="26" ry="8" fill="none" stroke="#ffd54f" stroke-width="3" transform="rotate(-20 32 32)"/><circle cx="14" cy="16" r="2" fill="#fff"/><circle cx="50" cy="48" r="2" fill="#fff"/><circle cx="48" cy="14" r="1.5" fill="#fff"/>`),
  tap: S(`<circle cx="32" cy="32" r="27" fill="#fe2c55"/><path d="M26 46V22a4 4 0 018 0v12l8 2c3 1 4 3 4 6l-2 10H30z" fill="#fff"/>`),
  follow: S(`<circle cx="32" cy="32" r="27" fill="#25f4ee"/><circle cx="28" cy="26" r="8" fill="#fff"/><path d="M14 48c2-8 8-12 14-12s12 4 14 12z" fill="#fff"/><path d="M46 20v12M40 26h12" stroke="#111" stroke-width="4" stroke-linecap="round"/>`),
  gift: S(`<rect x="10" y="24" width="44" height="32" rx="4" fill="#e53935"/><rect x="6" y="18" width="52" height="10" rx="3" fill="#ef5350"/><path d="M32 18v38" stroke="#ffd54f" stroke-width="6"/><path d="M32 18c-6-10-18-8-12 0zM32 18c6-10 18-8 12 0z" fill="#ffd54f"/>`),
};

export const iconUrl = (k?: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ICONS[k ?? 'gift'] ?? ICONS.gift)}`;

const cache = new Map<string, HTMLImageElement>();
/** صورة جاهزة للرسم على Canvas (أيقونة أو رابط صورة من المزود) */
export function img(src: string | undefined, fallbackIcon = 'gift') {
  const key = src || `icon:${fallbackIcon}`;
  let im = cache.get(key);
  if (!im) {
    im = new Image();
    im.crossOrigin = 'anonymous';
    im.src = src && /^(https?:|data:|blob:)/.test(src) ? src : iconUrl(src && ICONS[src] ? src : fallbackIcon);
    cache.set(key, im);
    if (cache.size > 400) cache.delete(cache.keys().next().value as string);
  }
  return im;
}
