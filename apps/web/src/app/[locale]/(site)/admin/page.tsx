import { Admin } from '@/components/admin';
import type { Locale } from '@/i18n';

export const metadata = { title: 'Super Admin', robots: { index: false } };
export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  return <Admin locale={(await params).locale as Locale} />;
}
