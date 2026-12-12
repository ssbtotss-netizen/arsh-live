import { AuthForm } from '@/components/auth-form';
import type { Locale } from '@/i18n';

export const metadata = { title: 'إنشاء حساب | Sign up' };
export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  return <AuthForm locale={(await params).locale as Locale} mode="register" />;
}
