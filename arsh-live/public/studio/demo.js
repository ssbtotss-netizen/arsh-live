/* B6O6 STUDIO — بيانات المعاينة التجريبية واختبار الإضافات.
   تعمل فقط داخل معاينة بطوط ستوديو (صفحة الإضافة بخطاف studio=1). لا تُرسل أي شيء للخادم، ولا تدخل البث الفعلي
   ولا الدعم ولا الإحصائيات ولا السابثون الحقيقي. لا تستبدل البيانات الحقيقية: تملأ القوائم الفارغة فقط. */
(function (G) {
  const NAMES = ["نورة", "فهد", "سارة", "عبدالله", "ريم", "خالد"];
  const COLORS = [["#f59e0b", "#b45309"], ["#38bdf8", "#1d4ed8"], ["#f472b6", "#be185d"], ["#34d399", "#047857"], ["#a78bfa", "#6d28d9"], ["#fb7185", "#9f1239"]];
  const avatar = (i) => { const [a, b] = COLORS[i % COLORS.length], n = NAMES[i % NAMES.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="96" height="96" rx="48" fill="url(#g)"/><text x="48" y="62" font-family="Tahoma,Arial" font-size="44" font-weight="700" fill="#fff" text-anchor="middle">${n[0]}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); };
  const user = (i) => ({ id: "pvdemo_u" + i, name: NAMES[i % NAMES.length], avatar: avatar(i), uniqueId: "demo" + i });
  let seq = 0; const id = (k) => "pvdemo:" + k + ":" + Date.now().toString(36) + ":" + (seq++);
  const ev = { like: (i, n) => ({ type: "like", id: id("lk"), user: user(i), count: n, t: Date.now() }),
    gift: (i, v, g) => ({ type: "gift", id: id("gf"), user: user(i), gift: g || "Rose", giftId: g ? "pv_" + g : "pv_rose", diamonds: Math.max(1, Math.round(v / Math.max(1, 1))), count: 1, value: v, t: Date.now() }),
    follow: (i) => ({ type: "follow", id: id("fl"), user: user(i), t: Date.now() }),
    share: (i) => ({ type: "share", id: id("sh"), user: user(i), t: Date.now() }),
    comment: (i, text) => ({ type: "comment", id: id("cm"), user: user(i), text, platform: "tiktok", t: Date.now() }),
    donation: (i, amount, message) => ({ type: "donation", id: id("dn"), provider: "test", status: "confirmed", amount, currency: "USD", name: NAMES[i % NAMES.length], avatar: avatar(i), message: message || "", t: Date.now() }) };
  const empty = (o) => !o || !Object.keys(o).length;
  const CHAT = ["السلام عليكم 👋", "بث أسطوري 🔥", "كمّل يا بطل", "متى التحدي الجاي؟", "دعم من السعودية 🇸🇦"];
  const SA_DEMO_MS = 2 * 3600e3 + 13 * 60e3 + 27e3;
  function saReal(C) { const s = C && C.subathon; return !!(s && (s.status === "running" || (s.status === "paused" && +s.remainingMs > 0))); }
  function saDemo(h) { const st = h.st; if (saReal(st.C) && !h.__saDemo) return false; const now = Date.now(), s = st.C.subathon || {};
    if (!h.__saDemo) h.__saDemo = { endsAt: now + SA_DEMO_MS };
    st.C = { ...st.C, subathon: { ...s, status: "running", startedAt: now - 3600e3, endsAt: h.__saDemo.endsAt, remainingMs: Math.max(0, h.__saDemo.endsAt - now), pvdemo: true } }; return true; }
  /** تعبئة المعاينة: القوائم الفارغة فقط (الحقيقية تبقى كما هي) */
  function fill(h) { if (!h || !h.st) return; const st = h.st, D = st.D || {}; h.__demo = true;
    const feed = (e) => h.feed({ t: "event", ev: e });
    if (empty(D.likes)) [52600, 41000, 33800, 20300, 9800].forEach((n, i) => feed(ev.like(i, n)));
    if (empty(D.gifts)) [[13000, "Universe"], [7600, "Lion"], [5400, "Rose"], [2100, "Galaxy"], [900, "Perfume"]].forEach(([v, g], i) => feed(ev.gift(i, v, g)));
    if (empty(D.shares)) [0, 1, 2].forEach((i) => feed(ev.share(i)));
    if (!(D.recentFollows && D.recentFollows.length)) [3, 4].forEach((i) => feed(ev.follow(i)));
    if (!(st.DN && st.DN.list && st.DN.list.length)) [[25, "استمر يا أسطورة"], [10, ""], [50, "أحلى بث 🔥"]].forEach(([a, m], i) => feed(ev.donation(i, a, m)));
    // الشات آخر شيء حتى تظهر رسائل الشات نفسها في أعلى القائمة
    if (empty(D.comments) && !(st.CHAT || []).some((m) => m && m.kind === "msg")) CHAT.forEach((t, i) => feed(ev.comment(i, t)));
    saDemo(h); h.redraw(); }
  /** بعد كل رسالة حقيقية من الخادم: لقطة جديدة تمسح القوائم الفارغة ← نعيد التعبئة؛ المؤقت التجريبي يبقى ما دام الحقيقي غير نشط */
  function after(h, m) { if (!h.__demo || !m) return; if (m.t === "snapshot") { setTimeout(() => fill(h), 0); return; } if (m.t === "clock" && saDemo(h)) h.redraw(); }
  let likeN = 0;
  /** اختبار الإضافات — داخل المعاينة فقط */
  function test(h, kind) { if (!h || !h.st) return false; const feed = (e) => h.feed({ t: "event", ev: e }), st = h.st;
    switch (kind) {
      case "follow": feed(ev.follow(5)); break;
      case "donation": case "goal": feed(ev.donation(kind === "goal" ? 2 : 1, kind === "goal" ? 100 : 20, kind === "goal" ? "" : "تجربة دونيشن من المعاينة 💛")); break;
      case "gift": feed(ev.gift(4, 5000, "Lion")); break;
      case "likes": { const order = [4, 3, 2, 1, 0]; order.forEach((i, k) => setTimeout(() => feed(ev.like(i, 9000 + (likeN++ % 3) * 7000 + k * 1500)), k * 350)); break; }
      case "supporters": [3, 1].forEach((i, k) => setTimeout(() => feed(ev.gift(i, 6000 + k * 4000, k ? "Galaxy" : "Universe")), k * 500)); break;
      case "chat": ["تجربة رسالة من المعاينة ✨", "هلا والله 👋", "🔥🔥🔥"].forEach((t, k) => setTimeout(() => feed(ev.comment(k + 2, t)), k * 400)); break;
      case "sa_add": case "sa_sub": { saDemo(h) || (st.C = { ...st.C, subathon: { ...st.C.subathon } }); const s = st.C.subathon, d = kind === "sa_add" ? 60000 : -60000; if (h.__saDemo) h.__saDemo.endsAt += d; if (s.status === "running" && s.endsAt) s.endsAt += d; else s.remainingMs = Math.max(0, (+s.remainingMs || 0) + d); h.feed({ t: "clock", C: st.C, now: Date.now(), logs: [] }); break; }
      case "shield": { saDemo(h) || (st.C = { ...st.C, subathon: { ...st.C.subathon } }); const s = st.C.subathon; s.shield = { ...(s.shield || {}), on: !(s.shield && s.shield.on), pvdemo: true }; h.feed({ t: "clock", C: st.C, now: Date.now(), logs: [] }); break; }
      default: return false;
    }
    return true; }
  G.B6Demo = { fill, after, test, user, avatar, NAMES };
})(typeof window !== "undefined" ? window : globalThis);
