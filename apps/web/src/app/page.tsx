export const metadata = { title: 'Batoot Gaming | بطوط قيمنق' };

/** الصفحة الجذرية تحوّل للنسخة العربية (أو الإنجليزية حسب لغة المتصفح) */
export default function Root() {
  const script = `try{var l=(navigator.language||'ar').toLowerCase().startsWith('ar')?'ar':(localStorage.getItem('batoot.locale')||'ar');location.replace('/'+l+'/')}catch(e){location.replace('/ar/')}`;
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta httpEquiv="refresh" content="1;url=/ar/" />
        <link rel="icon" href="/favicon.svg" />
      </head>
      <body style={{ background: '#06070B', color: '#E8EAF2', fontFamily: 'system-ui', display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <a href="/ar/" style={{ color: '#39FF88' }}>
          بطوط قيمنق — Batoot Gaming
        </a>
        <script dangerouslySetInnerHTML={{ __html: script }} />
      </body>
    </html>
  );
}
