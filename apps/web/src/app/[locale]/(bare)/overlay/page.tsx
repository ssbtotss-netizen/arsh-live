import { OverlayClient } from '@/components/overlay-client';
import type { Locale } from '@/i18n';

export const metadata = { title: 'Batoot Gaming — Overlay' };
export default async function OverlayPage({ params }: { params: Promise<{ locale: string }> }) {
  return <OverlayClient locale={(await params).locale as Locale} />;
}
