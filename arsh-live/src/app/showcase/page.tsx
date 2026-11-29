"use client";
// Live Design Showcase — صفحة عامة للزوار: جرّب تصاميم بطوط ستريم فوق مشهد بث قبل التسجيل.
// كل البيانات هنا تجريبية وواضحة — لا اتصال بحساب ولا ببث حقيقي.
import { useEffect, useRef, useState } from "react";
// @ts-ignore
import { View, newWidget, L7_DESIGNS, L7_COLLECTIONS, KIT_DEFAULTS, l7DemoAvatar } from "@/lib/core";

const NAMES = ["نورة", "فهد", "سارة", "عبدالله", "ريم", "خالد", "لمى"];
const COLS: any[] = [
  { id: "diamond", likes: "l7_diamond", gifts: "l8_diamondElite", c: "#7fd3ff", fx: "diamonds" },
  { id: "royal", likes: "l7_royalGold", gifts: "l7_royalGold", c: "#f2c443", fx: "crown" },
  { id: "ghost", likes: "l8_ghostGlass", gifts: "l8_crystalWings", c: "#ffffff", fx: "flare" },
  { id: "butterfly", likes: "l7_butterfly", gifts: "l7_butterfly", c: "#f5c6e4", fx: "wings" },
  { id: "midnight", likes: "l7_crystalEye", gifts: "l8_midnight", c: "#c9d0de", fx: "flare" },
  { id: "ice", likes: "l8_icePlatinum", gifts: "l8_icePlatinum", c: "#a9e3ff", fx: "diamonds" },
  { id: "black", likes: "l8_black", gifts: "l7_blackViolet", c: "#f2c443", fx: "crown" },
  { id: "rose", likes: "l8_rose", gifts: "l8_rose", c: "#f3a8a0", fx: "wings" },
  { id: "gaming", likes: "l8_gaming", gifts: "l8_gaming", c: "#00e5ff", fx: "shock" },
  { id: "white", likes: "l8_goldSignature", gifts: "l7_pureSilver", c: "#ffe08a", fx: "flare" },
  { id: "cinema", likes: "l7_crystalEye", gifts: "l7_diamond", c: "#9fd0ff", fx: "flare" },
  { id: "b6o6", likes: "l8_b6o6", gifts: "l8_b6o6", c: "#4d8dff", fx: "shock" },
];
const btn: any = { background: "#141a2a", color: "#fff", border: "1px solid #26304a", borderRadius: 10, padding: "8px 12px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
const on: any = { ...btn, background: "#1d4ed8", borderColor: "#3b82f6" };

function demoData() {
  const mk = (base: number[]) => Object.fromEntries(NAMES.slice(0, 6).map((n, i) => ["s" + i, { k: "s" + i, name: n, av: l7DemoAvatar(i), v: base[i] }]));
  return { D: { likes: mk([52600, 41000, 33800, 20300, 9800, 4200]), gifts: mk([13000, 7600, 5400, 2100, 900, 300]), shares: {}, recentGifts: [] }, H: [], skew: 0 };
}

export default function Showcase() {
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const api = useRef<any>({});
  const [scene, setScene] = useState("game");
  const [vert, setVert] = useState(false);
  const [lk, setLk] = useState("l7_crystalEye");
  const [gf, setGf] = useState("l7_royalGold");
  const [col, setCol] = useState("");
  const W = vert ? 720 : 1280, H = vert ? 1280 : 720;

  useEffect(() => {
    document.body.style.background = "#05070d"; document.body.style.margin = "0";
    const stage = stageRef.current!, box = boxRef.current!;
    const st: any = demoData(); const src = () => st;
    stage.innerHTML = "";
    const c = COLS.find((x) => x.id === col);
    const mk = (w: any, x: number, y: number, ww: number, hh: number) => {
      const wd = newWidget(w.type, { ...w, x: 0, y: 0, w: 1, h: 1, visible: true });
      const holder = document.createElement("div"); holder.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${ww}px;height:${hh}px`; stage.appendChild(holder);
      const v = new View(wd, { w: ww, h: hh }, { data: src, mute: false }); holder.appendChild(v.el); v.refresh(st, true); return v;
    };
    const lay = vert
      ? { a: [20, 120, 680, 420], b: [20, 560, 680, 420], w: [0, 260, 720, 600] }
      : { a: [20, 40, 520, 420], b: [740, 40, 520, 420], w: [240, 120, 800, 480] };
    const va = mk({ type: "rank", rkSrc: "likes", rkD: lk, rkN: 5 }, ...(lay.a as [number, number, number, number]));
    const vb = mk({ type: "rank", rkSrc: "gifts", rkD: gf, rkN: 5 }, ...(lay.b as [number, number, number, number]));
    const vw = mk({ type: "kit", kind: "wow", ...KIT_DEFAULTS.wow, color: c ? c.c : "#f2c443", wowTopFx: c ? (c.fx === "diamonds" ? "crown" : c.fx) : "crown", wowGiftFx: c ? c.fx : "diamonds", wowGiftMin: 1000, wowLikesStep: 100000 }, ...(lay.w as [number, number, number, number]));
    const refresh = () => { va.refresh(st); vb.refresh(st); vw.refreshKit && vw.refreshKit(st); };
    const fit = () => { const pw = (box.parentElement as any).clientWidth; const s = Math.min(pw / W, (window.innerHeight * (vert ? 0.8 : 0.72)) / H); stage.style.transform = `scale(${s})`; box.style.width = W * s + "px"; box.style.height = H * s + "px"; box.style.margin = "0 auto"; stage.style.left = "0px"; };
    fit(); window.addEventListener("resize", fit);
    const pick = (o: any) => { const a = Object.values(o) as any[]; return a[Math.floor(Math.random() * a.length)]; };
    api.current = {
      tap: () => { const r = pick(st.D.likes); r.v += 150 + Math.floor(Math.random() * 400); vw.kitPush({ type: "like", count: 200, user: { name: r.name } }, false); refresh(); },
      support: () => { const r = pick(st.D.gifts); const add = [100, 500, 1000, 5000][Math.floor(Math.random() * 4)]; r.v += add; vw.kitPush({ type: "gift", value: add, gift: add >= 1000 ? "أسد" : "وردة", user: { name: r.name, avatar: r.av }, test: true }, add >= 1000); refresh(); },
      follow: () => { vw.kitPush({ type: "wowdemo", kind: "likes", name: pick(st.D.likes).name, test: true }, true); },
      shuffle: () => { for (const sc of ["likes", "gifts"]) { const a = Object.values(st.D[sc]).sort((x: any, y: any) => y.v - x.v) as any[]; const last = a[Math.min(4, a.length - 1)]; last.v = a[0].v + Math.round(a[0].v * 0.06); } refresh(); },
    };
    const t = setInterval(() => { const r = pick(st.D.likes); r.v += 20 + Math.floor(Math.random() * 80); va.refresh(st); }, 2500);
    return () => { clearInterval(t); window.removeEventListener("resize", fit); stage.innerHTML = ""; };
  }, [lk, gf, col, vert]);

  const bg: any = scene === "checker" ? { background: "conic-gradient(#2a2d36 25%,#1d2027 0 50%,#2a2d36 0 75%,#1d2027 0) 0 0/28px 28px" }
    : scene === "cam" ? { background: "radial-gradient(circle at 78% 32%,#ffd9a055,transparent 18%),radial-gradient(circle at 14% 28%,#9fb8ff44,transparent 14%),radial-gradient(circle at 70% 40%,#6b4a3a,#2a1e22 55%,#0d0a10)" }
    : { background: "linear-gradient(180deg,#0b1030,#3b1d5e 55%,#c2477a 80%,#ffb35c)" };
  const chip = (id: string, cur: string, set: (s: string) => void) => { const d = (L7_DESIGNS as any[]).find((x) => x.id === id); return <button key={id} onClick={() => { setCol(""); set(id); }} style={cur === id ? on : btn}>{d ? d.name.split(" — ")[0] : id}</button>; };

  return (
    <main dir="rtl" style={{ fontFamily: "Alexandria, 'IBM Plex Sans Arabic', sans-serif", color: "#e8ecf6", maxWidth: 1320, margin: "0 auto", padding: "22px 16px 60px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div><h1 style={{ margin: 0, fontSize: 26 }}>✨ Live Design Showcase</h1><p style={{ margin: "6px 0 0", color: "#9aa4bd", fontSize: 14 }}>جرّب تصاميم بطوط ستريم فوق مشهد بث قبل التسجيل — كل الأسماء والأرقام هنا <b>تجريبية</b>.</p></div>
        <div style={{ display: "flex", gap: 8 }}><a href="/try" style={{ ...btn, textDecoration: "none" }}>جرّب لوحة التحكم</a><a href="/login" style={{ ...on, textDecoration: "none" }}>ابدأ الآن</a></div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "16px 0 8px" }}>
        <b style={{ fontSize: 13, alignSelf: "center", marginLeft: 6 }}>الباقات:</b>
        {COLS.map((c) => <button key={c.id} onClick={() => { setCol(c.id); setLk(c.likes); setGf(c.gifts); }} style={{ ...(col === c.id ? on : btn), borderColor: c.c }}>{(L7_COLLECTIONS as any)[c.id]}</button>)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "8px 0" }}><b style={{ fontSize: 13, alignSelf: "center", marginLeft: 6 }}>قائمة المكبسين:</b>{(L7_DESIGNS as any[]).map((d) => chip(d.id, lk, setLk))}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "8px 0" }}><b style={{ fontSize: 13, alignSelf: "center", marginLeft: 6 }}>قائمة الداعمين:</b>{(L7_DESIGNS as any[]).map((d) => chip(d.id, gf, setGf))}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "12px 0" }}>
        <button style={scene === "game" ? on : btn} onClick={() => setScene("game")}>🎮 بث ألعاب</button>
        <button style={scene === "cam" ? on : btn} onClick={() => setScene("cam")}>📷 بث كاميرا</button>
        <button style={scene === "checker" ? on : btn} onClick={() => setScene("checker")}>▦ الشفافية الحقيقية</button>
        <button style={!vert ? on : btn} onClick={() => setVert(false)}>🖥️ أفقي</button>
        <button style={vert ? on : btn} onClick={() => setVert(true)}>📱 عمودي</button>
        <span style={{ width: 12 }} />
        <button style={btn} onClick={() => api.current.tap && api.current.tap()}>❤️ محاكاة تكبيس</button>
        <button style={btn} onClick={() => api.current.support && api.current.support()}>🎁 محاكاة دعم</button>
        <button style={btn} onClick={() => api.current.follow && api.current.follow()}>👥 محاكاة متابعين</button>
        <button style={btn} onClick={() => api.current.shuffle && api.current.shuffle()}>🔀 تغيّر المراكز</button>
      </div>
      <div ref={boxRef} style={{ position: "relative", width: "100%", borderRadius: 16, overflow: "hidden", ...bg }}>
        <div ref={stageRef} style={{ position: "absolute", top: 0, width: W, height: H, transformOrigin: "0 0" }} />
        <span style={{ position: "absolute", bottom: 10, right: 12, fontSize: 12, background: "#000a", color: "#fff", padding: "4px 10px", borderRadius: 8, zIndex: 5 }}>بيانات تجريبية</span>
      </div>
    </main>
  );
}
