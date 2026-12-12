import { Studio } from '@/components/studio/studio';
import type { Locale } from '@/i18n';

export const metadata = { title: 'الاستوديو | Studio' };

export default async function StudioPage({ params }: { params: Promise<{ locale: string }> }) {
  return <Studio locale={(await params).locale as Locale} />;
}
