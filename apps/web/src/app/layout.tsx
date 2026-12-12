import type { ReactNode } from 'react';
import '@fontsource-variable/alexandria';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/700.css';
import './globals.css';

// التخطيط الجذري الفعلي (html/body) موجود في [locale]/layout.tsx لضبط اللغة والاتجاه
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
