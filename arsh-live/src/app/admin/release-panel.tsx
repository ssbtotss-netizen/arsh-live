"use client";
// V28 — «إدارة التحديثات»: إصدار المنصة، تطبيق ويندوز، حالة النشر الحقيقية، سجل التحديثات، التحميلات، البرامج المتصلة، وإعلان التحديث
import { useEffect, useState } from "react";
const dt = (s: any) => s ? new Date(s).toLocaleString("ar-SA-u-ca-gregory-nu-latn", { dateStyle: "medium", timeStyle: "short" }) : "—";
const mb = (n: number) => (n / 1048576).toFixed(1) + " MB";
const ST: Record<string, [string, string]> = { success: ["✅ ناجح", "#22c55e"], failure: ["❌ فشل", "#ef4444"], error: ["❌ خطأ", "#ef4444"], in_progress: ["⏳ قيد النشر", "#e9b949"], queued: ["⏳ في الانتظار", "#e9b949"], pending: ["⏳ معلّق", "#e9b949"], inactive: ["⏸ سابق", "#8c97b2"] };
export default function ReleasePanel() {
  const [d, setD] = useState<any>(null), [a, setA] = useState<any>(null), [msg, setMsg] = useState(""), [open, setOpen] = useState(true);
  const load = async () => { const r = await fetch("/api/admin/release"); if (!r.ok) return; const j = await r.json(); setD(j); setA((x: any) => x || { ...j.ann, notesText: (j.ann.notes || []).join("\n") }); };
  useEffect(() => { load(); }, []);
  const save = async (extra: any = {}) => { const r = await fetch("/api/admin/release", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: a.title, text: a.text, updateMsg: a.updateMsg, notes: String(a.notesText || "").split("\n").map((x: string) => x.trim()).filter(Boolean), active: !!a.active, ...extra }) }); setMsg(r.ok ? (extra.republish ? "✅ نُشر الإعلان — يظهر مرة واحدة لكل صانع محتوى" : "✅ حُفظت الرسالة") : "تعذر الحفظ"); load(); };
  if (!d || !a) return <div className="card" style={{ marginBottom: 12 }}><h3>🚀 إدارة التحديثات</h3><div className="mut small">جارٍ التحميل…</div></div>;
  const D = d.desktop, P = d.deploy, last = P.ok && P.latest, s = last ? (ST[last.state] || [last.state, "#8c97b2"]) : null;
  return (<div className="card" style={{ marginBottom: 12 }}>
    <div className="row" style={{ justifyContent: "space-between" }}><h3 style={{ margin: 0 }}>🚀 إدارة التحديثات</h3><button className="btn sm" onClick={() => setOpen(!open)}>{open ? "طي" : "عرض"}</button></div>
    {open && <>
    <div className="grid g4" style={{ gap: 10, margin: "12px 0" }}>
      <div className="card"><div className="mut small">إصدار المنصة الحالي</div><b style={{ fontSize: 20 }}>{d.platform.version}</b><div className="mut small" dir="ltr">build {d.platform.build}</div></div>
      <div className="card"><div className="mut small">تطبيق ويندوز</div><b style={{ fontSize: 20 }}>{D.ok ? D.version : "—"}</b><div className="mut small">{D.ok ? `${mb(D.size)} · ${dt(D.date)}` : D.error}</div></div>
      <div className="card"><div className="mut small">آخر نشر</div><b style={{ fontSize: 16, color: s ? s[1] : undefined }}>{s ? s[0] : "غير متاح"}</b><div className="mut small">{last ? `${last.sha} · ${dt(last.at)}` : P.error}</div>{P.ok && P.lastSuccess && P.lastSuccess !== last && <div className="small">آخر نشر ناجح: {P.lastSuccess.sha} · {dt(P.lastSuccess.at)}</div>}</div>
      <div className="card"><div className="mut small">تحميلات ملف التثبيت (كل الإصدارات)</div><b style={{ fontSize: 20 }}>{D.ok ? D.downloads.toLocaleString("en-US") : "—"}</b><div className="mut small">من إحصائيات GitHub الفعلية</div></div>
    </div>
    {D.ok && <div className="small" style={{ marginBottom: 8 }}>رابط التحميل: <a href={D.url} dir="ltr" style={{ color: "#9bb8ff" }}>{D.url}</a></div>}
    <div className="small" style={{ marginBottom: 10 }}>البرامج المتصلة آخر 7 أيام (منذ {dt(d.clients.since)}): <b>{d.clients.users}</b> {Object.entries(d.clients.by).map(([v, n]: any) => <span key={v} className="tag" style={{ marginInlineStart: 6 }}>v{v}: {n}</span>)}</div>
    {P.ok && <details style={{ marginBottom: 8 }}><summary>آخر عمليات النشر</summary><table style={{ width: "100%", fontSize: 13 }}><tbody>{P.list.map((x: any) => <tr key={x.sha + x.at}><td dir="ltr">{x.sha}</td><td>{(ST[x.state] || [x.state])[0]}</td><td>{dt(x.at)}</td></tr>)}</tbody></table></details>}
    <details style={{ marginBottom: 10 }}><summary>سجل التحديثات</summary>{d.log.map((c: any) => <div key={c.sha} className="small"><span dir="ltr" className="mut">{c.sha}</span> · {dt(c.at)} — {c.msg}</div>)}</details>
    <h4 style={{ margin: "8px 0" }}>إعلان التحديث (نافذة الترحيب)</h4>
    <div className="grid" style={{ gap: 8 }}>
      <div className="fld"><label>العنوان</label><input className="inp" value={a.title} onChange={e => setA({ ...a, title: e.target.value })} /></div>
      <div className="fld"><label>النص</label><textarea className="inp" rows={3} value={a.text} onChange={e => setA({ ...a, text: e.target.value })} /></div>
      <div className="fld"><label>مميزات التحديث (سطر لكل ميزة — اذكر فقط ما هو منشور فعلاً)</label><textarea className="inp" rows={5} value={a.notesText} onChange={e => setA({ ...a, notesText: e.target.value })} /></div>
      <div className="fld"><label>رسالة تحديث تطبيق ويندوز</label><input className="inp" value={a.updateMsg} onChange={e => setA({ ...a, updateMsg: e.target.value })} /></div>
      <label className="row small"><input type="checkbox" checked={!!a.active} onChange={e => setA({ ...a, active: e.target.checked })} /> إظهار نافذة الترحيب لصناع المحتوى</label>
    </div>
    <div className="row" style={{ marginTop: 8, gap: 8 }}><button className="btn" onClick={() => save()}>حفظ الرسالة</button><button className="btn pri" onClick={() => confirm("نشر الإعلان من جديد؟ سيظهر مرة واحدة لكل صانع محتوى حتى من شاهده سابقاً.") && save({ republish: true, active: true })}>نشر إعلان التحديث</button><span className="mut small">{msg || `معرّف الإعلان الحالي: ${d.ann.id}`}</span></div>
    </>}
  </div>);
}
