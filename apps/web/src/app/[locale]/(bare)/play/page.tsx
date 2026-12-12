import { PlayClient } from '@/components/play-client';
import type { Locale } from '@/i18n';

export const metadata = { title: 'Batoot Gaming — Play' };
export default async function PlayPage({ params }: { params: Promise<{ locale: string }> }) {
  return <PlayClient locale={(await params).locale as Locale} />;
}
