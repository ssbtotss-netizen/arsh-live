import { RemoteClient } from '@/components/remote-client';
import type { Locale } from '@/i18n';

export const metadata = { title: 'Batoot Gaming — Remote' };
export default async function RemotePage({ params }: { params: Promise<{ locale: string }> }) {
  return <RemoteClient locale={(await params).locale as Locale} />;
}
