import { AlertBoxClient } from '@/components/overlay-client';
import type { Locale } from '@/i18n';

export const metadata = { title: 'Batoot Gaming — Alerts' };
export default async function AlertBoxPage({ params }: { params: Promise<{ locale: string }> }) {
  return <AlertBoxClient locale={(await params).locale as Locale} />;
}
