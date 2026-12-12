import { Dashboard } from '@/components/dashboard';
import type { Locale } from '@/i18n';

export const metadata = { title: 'لوحة التحكم | Dashboard' };
export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  return <Dashboard locale={(await params).locale as Locale} />;
}
