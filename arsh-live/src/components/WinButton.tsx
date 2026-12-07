// V28 — زر «تحميل بطوط ستريم للويندوز» (شعار Windows + أيقونة تحميل) — يفتح صفحة التحميل الحقيقية
export const WIN_LOGO = <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 5.1 10.4 4v7.2H3zm8.3-1.2L21 2.5v8.7h-9.7zM3 12.2h7.4v7.2L3 18.3zm8.3 0H21v8.8l-9.7-1.4z"/></svg>;
export const DL_ICON = <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>;
export default function WinButton({ compact, style }: { compact?: boolean; style?: any }) {
  return <a href="/download" className="win-dl" style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: compact ? "9px 14px" : "12px 20px", borderRadius: 12, background: "linear-gradient(180deg,#1f6feb,#1556c4)", border: "1px solid #4c8dff", color: "#fff", fontWeight: 700, fontSize: compact ? 14 : 15.5, textDecoration: "none", boxShadow: "0 8px 22px -10px #1f6febcc", ...style }}>{WIN_LOGO}<span>تحميل بطوط ستريم للويندوز</span>{DL_ICON}</a>;
}
