import type { NextConfig } from 'next';

/**
 * الموقع يُبنى كملفات ثابتة (Static Export) ليُستضاف على أي CDN،
 * ويُضمَّن نفس البناء داخل برنامج الكمبيوتر ليعمل محلياً بدون إنترنت.
 * كل البيانات الحية تأتي من الخادم (NEXT_PUBLIC_API_URL) أو من محور البرنامج المحلي.
 */
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ['@batoot/shared', '@batoot/event-engine', '@batoot/games', '@batoot/connectors'],
  reactStrictMode: true,
  poweredByHeader: false,
};
export default config;
