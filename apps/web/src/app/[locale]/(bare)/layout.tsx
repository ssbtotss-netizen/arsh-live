import type { ReactNode } from 'react';

/** صفحات مصادر المتصفح (OBS / Streamlabs / TikTok LIVE Studio) بدون رأس أو تذييل */
export default function BareLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
