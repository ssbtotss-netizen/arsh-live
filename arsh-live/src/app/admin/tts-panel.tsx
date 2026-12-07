"use client";
// V28.1 — صوت بطوط الذكي: حالة الخدمة، الاستهلاك الشهري الفعلي، والتكلفة التقديرية (للمالك فقط)
import { useEffect, useState } from "react";
export default function TtsPanel() {
  const [d, setD] = useState<any>(null), [price, setPrice] = useState(""), [msg, setMsg] = useState("");
  const load = async () => { const r = await fetch("/api/admin/tts"); if (r.ok) { const j = await r.json(); setD(j); setPrice(String(j.usage.price)); } };
  useEffect(() => { load(); }, []);
  if (!d) return null; const U = d.usage;
  return (<div className="card" style={{ marginBottom: 12 }}><h3 style={{ marginTop: 0 }}>🔊 صوت بطوط الذكي</h3>
    {!U.configured ? <div className="note">الخدمة غير مفعّلة: أضف <b dir="ltr">AZURE_SPEECH_KEY</b> و<b dir="ltr">AZURE_SPEECH_REGION</b> في متغيرات الخادم على Render. المفتاح يبقى على الخادم ولا يظهر لأي مستخدم.</div>
      : <div className="small">الخدمة مفعّلة — المنطقة <b dir="ltr">{U.region}</b> · الأصوات المتاحة فعلاً: <b>{d.voices}</b>{d.voiceError ? <span style={{ color: "#fbbf24" }}> · {d.voiceError}</span> : null}</div>}
    <div className="grid g4" style={{ gap: 10, margin: "10px 0" }}>
      <div className="card"><div className="mut small">الحروف هذا الشهر ({U.month})</div><b style={{ fontSize: 20 }}>{(U.chars || 0).toLocaleString("en-US")}</b></div>
      <div className="card"><div className="mut small">طلبات التوليد</div><b style={{ fontSize: 20 }}>{U.req || 0}</b><div className="mut small">من الذاكرة المؤقتة: {U.hits || 0}</div></div>
      <div className="card"><div className="mut small">أخطاء الخدمة</div><b style={{ fontSize: 20, color: U.err ? "#f87171" : undefined }}>{U.err || 0}</b></div>
      <div className="card"><div className="mut small">التكلفة التقديرية</div><b style={{ fontSize: 20 }}>${U.cost}</b><div className="mut small">على سعر ${U.price} لكل مليون حرف</div></div>
    </div>
    <div className="row" style={{ gap: 8, alignItems: "center" }}><span className="small">سعر المليون حرف حسب خطتك في Azure ($):</span><input className="inp" style={{ width: 90 }} value={price} onChange={e => setPrice(e.target.value)} /><button className="btn sm" onClick={async () => { const r = await fetch("/api/admin/tts", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ perMillion: +price }) }); setMsg(r.ok ? "✅ حُفظ" : "تعذر"); load(); }}>حفظ</button><span className="mut small">{msg}</span></div>
  </div>);
}
