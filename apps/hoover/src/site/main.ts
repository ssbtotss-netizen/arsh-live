/** موقع المنصة: الصفحة الرئيسية، الدخول والتسجيل، لوحة صانع المحتوى، معالج START LIVE، الأدلة */
import { CSS, CSS_PROD } from '../styles';
import { SITE_CSS } from './style';
import { api } from '../net';
import { landing } from './landing';
import { authPage } from './auth';
import { dashboard } from './dashboard';
import { guide } from './guides';
import { admin } from './admin';

const style = document.createElement('style');
style.textContent = CSS + CSS_PROD + SITE_CSS;
document.head.appendChild(style);
document.body.classList.add('site');

async function main() {
  const p = location.pathname;
  if (p === '/login' || p === '/signup') return authPage(p === '/signup' ? 'signup' : 'login');
  if (p.startsWith('/guide/')) return guide(p.slice(7));
  if (p === '/admin') return admin();
  if (p.startsWith('/dashboard') || p === '/live') {
    const r = await api('/api/me');
    if (r.status === 401) {
      location.href = `/login?next=${encodeURIComponent(p + location.hash)}`;
      return;
    }
    return dashboard(r.data as never);
  }
  const r = await api('/api/me');
  return landing(r.ok ? (r.data as never) : null);
}
void main();
