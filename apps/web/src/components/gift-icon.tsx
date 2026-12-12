/** أيقونات هدايا أصلية مرسومة خصيصاً لبطوط قيمنق (ليست صور هدايا أي منصة) */
export function GiftIcon({ icon, size = 40 }: { icon: string; size?: number }) {
  const id = `g-${icon}`;
  const common = { width: size, height: size, viewBox: '0 0 64 64', 'aria-hidden': true } as const;
  switch (icon) {
    case 'rose':
      return (
        <svg {...common}>
          <defs>
            <radialGradient id={id} cx="0.45" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#FF8FB0" />
              <stop offset="1" stopColor="#E0124F" />
            </radialGradient>
          </defs>
          <path d="M32 36 C30 46 28 52 31 60" stroke="#39C46B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M30 48 C22 44 18 48 16 52 C22 54 27 52 30 48Z" fill="#39C46B" />
          <circle cx="32" cy="24" r="16" fill={`url(#${id})`} />
          <path d="M24 22 C26 14 38 14 40 22 C38 18 30 18 28 26 C32 30 38 28 38 24" stroke="#9E0A36" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FF7AA8" />
              <stop offset="1" stopColor="#FF2E63" />
            </linearGradient>
          </defs>
          <path d="M32 56 C10 40 6 30 10 20 C14 10 26 8 32 18 C38 8 50 10 54 20 C58 30 54 40 32 56Z" fill={`url(#${id})`} />
          <path d="M18 20 C20 16 24 15 27 17" stroke="#fff" strokeOpacity=".7" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFF08A" />
              <stop offset="1" stopColor="#FFB020" />
            </linearGradient>
          </defs>
          <path d="M32 5 L39.5 23 L59 24.5 L44 37 L48.5 56 L32 46 L15.5 56 L20 37 L5 24.5 L24.5 23Z" fill={`url(#${id})`} stroke="#FFE27A" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFE58A" />
              <stop offset="1" stopColor="#E09A16" />
            </linearGradient>
          </defs>
          <path d="M8 22 L20 34 L32 14 L44 34 L56 22 L52 50 H12Z" fill={`url(#${id})`} stroke="#FFF1B8" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="12" y="50" width="40" height="7" rx="2" fill="#C98510" />
          <circle cx="32" cy="38" r="4" fill="#B46BFF" />
          <circle cx="20" cy="42" r="3" fill="#39FF88" />
          <circle cx="44" cy="42" r="3" fill="#4FD1FF" />
        </svg>
      );
    case 'rocket':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#E8EAF2" />
              <stop offset="1" stopColor="#9AA2C4" />
            </linearGradient>
          </defs>
          <path d="M32 4 C44 14 46 30 42 44 H22 C18 30 20 14 32 4Z" fill={`url(#${id})`} />
          <circle cx="32" cy="24" r="6" fill="#4FD1FF" stroke="#1E2233" strokeWidth="2" />
          <path d="M22 36 L12 48 L22 46Z M42 36 L52 48 L42 46Z" fill="#B46BFF" />
          <path d="M25 44 C26 54 30 60 32 62 C34 60 38 54 39 44Z" fill="#FF8A3D" />
          <path d="M29 44 C30 50 31 54 32 56 C33 54 34 50 35 44Z" fill="#FFE27A" />
        </svg>
      );
    case 'dragon':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FF6A2B" />
              <stop offset="1" stopColor="#B4224A" />
            </linearGradient>
          </defs>
          <path d="M8 40 L20 18 L26 26 L34 8 L38 24 L56 20 L46 34 L58 44 L40 44 L34 58 L28 44 Z" fill={`url(#${id})`} stroke="#FFB08A" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M30 32 L38 30 L37 34 Z" fill="#FFE27A" />
        </svg>
      );
    case 'lion':
      return (
        <svg {...common}>
          <defs>
            <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0.55" stopColor="#FFB020" />
              <stop offset="1" stopColor="#C05A10" />
            </radialGradient>
          </defs>
          {Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return <path key={i} d={`M${32 + Math.cos(a) * 14} ${32 + Math.sin(a) * 14} L${32 + Math.cos(a + 0.22) * 29} ${32 + Math.sin(a + 0.22) * 29} L${32 + Math.cos(a + 0.45) * 14} ${32 + Math.sin(a + 0.45) * 14}Z`} fill="#E07A12" />;
          })}
          <circle cx="32" cy="32" r="20" fill={`url(#${id})`} />
          <circle cx="32" cy="34" r="12" fill="#FFD27A" />
          <circle cx="27" cy="30" r="2" fill="#2A1606" />
          <circle cx="37" cy="30" r="2" fill="#2A1606" />
          <path d="M29 36 H35 L32 40Z" fill="#7A3B12" />
        </svg>
      );
    case 'galaxy':
      return (
        <svg {...common}>
          <defs>
            <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff" />
              <stop offset="0.3" stopColor="#C9A2FF" />
              <stop offset="1" stopColor="#4FD1FF" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="28" fill={`url(#${id})`} />
          <path d="M32 32 C40 20 56 26 54 36 M32 32 C24 44 8 38 10 28 M32 32 C44 40 40 56 30 54 M32 32 C20 24 24 8 34 10" stroke="#E6D6FF" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="10" y="22" width="44" height="34" rx="6" fill="#B46BFF" />
          <rect x="6" y="16" width="52" height="10" rx="3" fill="#39FF88" />
          <rect x="29" y="16" width="6" height="40" fill="#fff" opacity=".8" />
        </svg>
      );
  }
}
