import { AuthForm } from '@/components/auth-form';
import type { Locale } from '@/i18n';

export const metadata = { title: 'تسجيل الدخول | Log in' };
export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  return <AuthForm locale={(await params).locale as Locale} mode="login" />;
}
