/* B6O6 STUDIO — الواجهة: المشاهد، المصادر والطبقات، المعاينة والتحرير المباشر، المكسر، البث والتسجيل، إضافات بطوط ستريم، السابثون، المساعد. */
(function () {
  "use strict";
  const N = window.b6native || null, WEB = !N, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const { uid, clamp, SOURCE_TYPES, TRANSITIONS, BG_PRESETS, PLATFORMS, normState, fitRect } = B6S;
  /* ---------------- اللغة ---------------- */
  const EN = { loading: "Loading…", scenes: "Scenes", sources: "Sources", transition: "Transition", transitionNow: "Apply to Program ⇢", mixer: "Audio Mixer", mixerHint: "Each source is independent — a plugin is heard once however many times it appears", controls: "Controls", startStream: "Start Streaming", stopStream: "Stop Streaming", startRec: "Start Recording", stopRec: "Stop Recording", studioMode: "Studio Mode", settings: "Settings", subathon: "Subathon", chat: "Chat", assistant: "B6O6 AI" };
  let LANG = localStorage.getItem("b6s_lang") || "ar";
  const AR = {}; const t = (k, ar) => (LANG === "en" && EN[k]) || ar || AR[k] || k;
  function applyLang() { document.documentElement.lang = LANG; document.documentElement.dir = LANG === "en" ? "ltr" : "rtl"; $$("[data-i]").forEach((e) => { if (!AR[e.dataset.i]) AR[e.dataset.i] = e.textContent; e.textContent = t(e.dataset.i); }); $("#btnLang").textContent = LANG === "en" ? "ع" : "EN"; }
  /* ---------------- الحالة ---------------- */
  let SES = null, ST = normState(null), REV = 0, dirty = false, saving = false, CV = "h", SEL = null, studio = false, PV = null, LIVE = { streaming: false, recording: false }, STATS = null, METERS = {}, ENC = ["x264"], ENCCAPS = {}, KEYS = {}, ME = null;
  const toast = (m) => { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); };
  const api = (u, o) => fetch(u, { credentials: "same-origin", ...(o || {}), headers: { "content-type": "application/json", ...((o || {}).headers || {}) } });
  const scene = (id) => { const sc = ST.scenes.find((s) => s.id === (id || editScene())) || ST.scenes[0]; return studio && DR ? draftOf(sc) : sc; };
  const editScene = () => (studio ? PV || ST.program : ST.program);
  const items = (sc, cv) => (scene(sc).items[cv || CV] = scene(sc).items[cv || CV] || []);
  const cvOn = () => ["h", "v"].filter((k) => ST.canvases[k].on);

  /* ---------------- المزامنة مع الحساب (المنصة ↔ البرنامج) ---------------- */
  function touch(o) { if (o) o.u = Date.now(); dirty = true; clearTimeout(touch.t); touch.t = setTimeout(save, 700); pushStages(); histMark(); }
  const clean = () => { const c = JSON.parse(JSON.stringify(ST)); delete c.overlayToken; return c; };
  // نسخة احتياطية محلية لكل تعديل: لو انقطع الاتصال أو انقفل البرنامج قبل الحفظ، يرجع الترتيب نفسه عند الفتح
  const backup = (pending) => { try { localStorage.setItem("b6s_backup", JSON.stringify({ at: Date.now(), rev: REV, pending: !!pending, data: clean() })); } catch (e) {} };
  async function save() { if (saving) { touch.t = setTimeout(save, 400); return; } if (!dirty) return; saving = true; dirty = false; backup(true);
    try { const r = await api("/api/studio/profile", { method: "PUT", body: JSON.stringify({ data: clean(), rev: REV }) }); const j = await r.json().catch(() => ({}));
      if (r.ok) { REV = j.rev; if (!dirty) backup(false); } else if (r.status === 409 && j.current) { ST = merge(ST, normState(j.current.data)); REV = j.current.rev; dirty = true; setTimeout(save, 50); toast("تمت مزامنة تعديلات من جهاز آخر"); renderAll(); }
      else { dirty = true; if (r.status === 401) showLogin(); } } catch (e) { dirty = true; setTimeout(save, 4000); } saving = false; }
  /** دمج التعارض: لكل مشهد/مصدر الأحدث يفوز (u)، والعناصر الموجودة في نسخة واحدة تبقى */
  function merge(L, R) { const o = { ...R }; const by = (a, b) => ((a && a.u) || 0) >= ((b && b.u) || 0) ? a : b;
    o.sources = { ...R.sources }; for (const [k, v] of Object.entries(L.sources)) o.sources[k] = R.sources[k] ? by(v, R.sources[k]) : v;
    const ids = new Set([...R.scenes.map((s) => s.id), ...L.scenes.map((s) => s.id)]);
    o.scenes = [...ids].map((id) => { const a = L.scenes.find((s) => s.id === id), b = R.scenes.find((s) => s.id === id); return a && b ? by(a, b) : a || b; });
    o.plugins = { ...R.plugins, widgets: [...new Map([...(R.plugins.widgets || []), ...(L.plugins.widgets || [])].map((w) => [w.id, w])).values()] };
    for (const k of ["outputs", "rec", "audio", "hotkeys", "transition", "canvases", "privacy", "hkRules", "audioSync"]) o[k] = (L.u || 0) > (R.u || 0) ? L[k] : R[k];
    return normState(o); }
  async function pull() { if (dirty || saving) return; try { const r = await api("/api/studio/profile"); if (!r.ok) return; const j = await r.json(); if (j.rev > REV) { ST = normState(j.data); REV = j.rev; HU.length = 0; HR.length = 0; HC = hsnap(); renderAll(); pushStages(); renderHist(); } } catch (e) {} }

  /* ---------------- الأداء والمعاينة (إعدادات محلية لكل جهاز — لا تؤثر على جودة البث) ---------------- */
  const PERF0 = { profile: "auto", fps: null, q: null, paused: false, exclude: "auto" };
  let PERF = (() => { try { return { ...PERF0, ...(JSON.parse(localStorage.getItem("b6s_perf") || "{}")) }; } catch (e) { return { ...PERF0 }; } })();
  let LASTPROG = null;
  let DEV = { cores: navigator.hardwareConcurrency || 4, memGB: navigator.deviceMemory || 8 };
  const savePerf = () => { try { localStorage.setItem("b6s_perf", JSON.stringify(PERF)); } catch (e) {} };
  const autoProfile = () => (DEV.cores >= 8 && DEV.memGB >= 12 ? "high" : DEV.cores >= 4 && DEV.memGB >= 6 ? "balanced" : "low");
  const PROFILES = { high: { mode: "live", fps: 60, q: "full", progFps: 20 }, balanced: { mode: "live", fps: 30, q: "full", progFps: 15 }, low: { mode: "frames", fps: 20, q: "low", progFps: 10 } };
  const PROF_AR = { high: "الأداء العالي", balanced: "متوازن", low: "الأجهزة الضعيفة" };
  function perfEff() { const prof = PERF.profile === "auto" ? autoProfile() : PERF.profile, b = PROFILES[prof] || PROFILES.balanced, fps = +PERF.fps || b.fps, q = PERF.q || b.q;
    // legacy: يحاكي مسار V30 القديم (صور JPEG من محرك البث لكل إطار + إرسال المشهد كاملاً مع كل حركة) — للفحص الذاتي والمقارنة فقط
    if (PERF.legacy && !WEB) return { prof, mode: "legacy", fps: 18, q: "full", maxW: 3840, progFps: 18, paused: false };
    return { prof, mode: WEB ? "live" : b.mode, fps, q, maxW: q === "low" ? 960 : fps >= 60 ? 3840 : 1920, progFps: b.progFps, paused: !!PERF.paused }; }
  // البيانات التجريبية: مفعّلة افتراضياً — تملأ القوائم الفارغة داخل المعاينة فقط (لا تصل للبث ولا تُحتسب)
  let DEMO = localStorage.getItem("b6s_demo") !== "0", PVSOUND = false;
  let PVSTAT = { fps: null }, PGSTAT = {}, BNDS = { h: {}, v: {} }, GUIDES = [];
  const editRole = () => (studio ? "preview" : "program");

  /* ---------------- وضع الاستوديو: تعديلات المعاينة مسودة لا تصل للبث إلا بزر «تطبيق على البث» ---------------- */
  let DR = null; const PX = new WeakMap();
  const cloneDrafts = () => Object.fromEntries(ST.scenes.map((s) => [s.id, JSON.parse(JSON.stringify(s.items))]));
  function draftOf(sc) { if (!DR) return sc; let p = PX.get(sc); if (!p) { p = new Proxy(sc, { get: (t, k) => (k === "items" ? DR[t.id] || (DR[t.id] = JSON.parse(JSON.stringify(t.items))) : t[k]), set: (t, k, v) => { if (k === "items") DR[t.id] = v; else t[k] = v; return true; } }); PX.set(sc, p); } return p; }
  const draftDirty = () => !!DR && ST.scenes.some((s) => DR[s.id] && JSON.stringify(DR[s.id]) !== JSON.stringify(s.items));
  function draftState(base) { if (!DR) return base; for (const s of base.scenes) if (DR[s.id]) s.items = JSON.parse(JSON.stringify(DR[s.id])); return base; }

  /* ---------------- التراجع والإعادة ---------------- */
  const HU = [], HR = []; let HC = null;
  const hsnap = () => JSON.stringify({ scenes: ST.scenes, sources: ST.sources, plugins: ST.plugins, DR });
  function histMark() { const s = hsnap(); if (s === HC) return; if (HC) { HU.push(HC); if (HU.length > 80) HU.shift(); } HC = s; HR.length = 0; renderHist(); }
  function histApply(s) { const o = JSON.parse(s); ST.scenes = o.scenes; ST.sources = o.sources; ST.plugins = o.plugins; ST = normState(ST); DR = studio ? o.DR || cloneDrafts() : null; HC = s;
    if (SEL && !items().some((i) => i.id === SEL)) SEL = null; dirty = true; clearTimeout(touch.t); touch.t = setTimeout(save, 700); renderAll(); pushStages(); renderHist(); }
  function undo() { if (!HU.length) return toast("ما فيه تعديل للتراجع عنه"); HR.push(HC); histApply(HU.pop()); }
  function redo() { if (!HR.length) return toast("ما فيه تعديل لإعادته"); HU.push(HC); const s = HR.pop(); const keep = HR.slice(); histApply(s); HR.push(...keep); renderHist(); }
  function renderHist() { const u = $("#btnUndo"), r = $("#btnRedo"); if (u) u.disabled = !HU.length; if (r) r.disabled = !HR.length; }

  /* ---------------- المسارح (البث الفعلي) ---------------- */
  // أمان: البرنامج يعرض ملفات الجهاز فقط لو كانت مصادر اخترتها أنت (يمنع أي صفحة خارجية من قراءة ملفاتك)
  function allowFiles() { if (!N || !N.allowFiles) return; const L = Object.values(ST.sources).flatMap((s) => [s.settings && s.settings.path, s.settings && s.settings.fbPath]).filter(Boolean), k = L.join("|"); if (k === allowFiles.k) return; allowFiles.k = k; N.allowFiles(L); }
  function pushStages() { allowFiles(); if (typeof avSync === "function") try { avSync(); } catch (e) {} cancelAnimationFrame(pushStages.r); pushStages.r = requestAnimationFrame(() => {
    const d = { state: clean(), overlayToken: SES && SES.overlayToken, program: ST.program };
    const pv = studio ? { state: draftState(clean()), overlayToken: d.overlayToken, program: PV || ST.program } : d;
    for (const cv of cvOn()) { stageSend(cv, "program", "state", d); stageSend(cv, "preview", "state", pv); }
    for (const f of $$("iframe.viewerfr")) if (f.contentWindow) f.contentWindow.postMessage({ b6studio: 1, t: "state", d }, "*");
    if (N) N.config({ canvases: ST.canvases, outputs: ST.outputs, rec: ST.rec, audioSync: syncCfg() }); syncProtect(); }); }
  /** مزامنة الصوت والصورة: تلقائي (من زمن الكاميرا/المايك المقاس) + فرق يدوي عام + فروق لكل مصدر */
  const syncCfg = () => { const a = ST.audioSync || {}; return { raw: !!a.raw, auto: a.auto !== false, offset: +a.offset || 0, minSrc: Math.min(0, ...Object.values(ST.audio || {}).map((x) => +((x && x.sync) || 0))) }; };
  // وضع الأجهزة الضعيفة: بدون بيانات تجريبية ولا وضع استوديو نعرض صور محرك البث نفسه (بدون أي رسم إضافي)؛ معها نحتاج مسرح معاينة منفصل بالتقاط مخفّض
  const offPreview = () => !!N && perfEff().mode === "frames" && !perfEff().paused && (studio || DEMO);
  const frameSrc = () => (offPreview() ? "preview" : "program");
  /** للبث: المسرح المحلي + محرك البث (خارج الشاشة). المعاينة الخارجية تستلم فقط لو كانت مفعلة */
  function stageSend(cv, role, ty, d) { const f = $(`iframe.stagefr[data-cv="${cv}"][data-role="${role}"]`); if (f && f.contentWindow) f.contentWindow.postMessage({ b6studio: 1, t: ty, d }, "*");
    if (N && (role === "program" || offPreview())) N.stage(cv, role, ty, d); }
  /** للمعاينة فقط (بيانات تجريبية، اختبارات، جودة الالتقاط، صوت المعاينة) — لا تصل لمحرك البث أبداً */
  function stageLocal(ty, d) { for (const f of $$('iframe.stagefr[data-edit="1"]')) if (f.contentWindow) f.contentWindow.postMessage({ b6studio: 1, t: ty, d }, "*"); if (offPreview()) for (const cv of cvOn()) N.stage(cv, "preview", ty, d); }
  function localCfg() { const P = perfEff(); stageLocal("demo", { on: DEMO }); stageLocal("pvcfg", { fps: P.fps, maxW: P.maxW }); stageLocal("sound", { on: PVSOUND }); }
  function syncPreviewCfg() { if (!N) return; const P = perfEff(), want = [];
    for (const cv of cvOn()) { if (P.paused) continue; if (P.mode === "legacy") { want.push({ cv, role: "program", fps: 18 }); continue; } if (P.mode === "frames") want.push({ cv, role: frameSrc(), fps: P.fps }); if (studio) want.push({ cv, role: "program", fps: P.progFps }); else if (!(P.mode === "frames" && frameSrc() === "program")) want.push({ cv, role: "program", fps: 1, tiny: true }); }
    if (N.previewCfg) N.previewCfg({ mode: P.mode, fps: P.fps, q: P.q, progFps: P.progFps, paused: P.paused, studio, demo: DEMO, want }); else N.studioMode(studio);
    const mp = P.mode === "frames" && !P.paused && frameSrc() === "program"; for (const cv of cvOn()) N.stage(cv, "program", "measure-on", { on: mp }); }
  function syncProtect() { if (!N || !N.protect) return; const has = ST.scenes.some((s) => ["h", "v"].some((k) => (s.items[k] || []).some((i) => !i.hidden && ST.sources[i.src] && ST.sources[i.src].type === "display")));
    const on = PERF.exclude === "on" || (PERF.exclude === "auto" && has); if (on !== syncProtect.last) { syncProtect.last = on; N.protect(on); } }
  window.addEventListener("message", (e) => { const m = e.data; if (m && m.b6stage) onStage({ canvas: m.canvas, role: m.role, t: m.t, d: m.d, local: true }); });
  if (N) { N.on("enccaps", (c) => { ENCCAPS = c || {}; }); N.on("stage", onStage); N.on("preview", onPreview); N.on("stats", (s) => { STATS = s; LIVE = s.live || LIVE; renderStatus(); renderLiveButtons(); }); N.on("live", (l) => { LIVE = l; renderLiveButtons(); renderOuts(); if (l.warn) toast(l.warn); }); N.on("hotkey", runHotkey); N.on("deeplink", (l) => { try { onDeepLink(l); } catch (e) { toast("ما قدرنا نفتح الرابط"); } }); N.on("encoders", (e) => { ENC = e; }); N.on("update", (u) => { const b = $("#btnUpdate"); if (u && u.done) { b.hidden = true; return toast("✅ تم تحديث بطوط ستوديو إلى " + u.version); } if (u && u.failed) { b.hidden = true; return toast("⚠️ تحديث " + u.version + " ما اكتمل — رجع البرنامج لنسختك الحالية بدون ما يتأثر شي. بنعيد تنزيله ويظهر زر التحديث مرة ثانية"); } b.hidden = false; b.title = "تحديث " + u.version + (u.live ? " — بعد إيقاف البث" : "") + " — البرنامج يقفل ثواني ويفتح لحاله"; }); }
  function onStage(m) { if (m.t === "meters" && m.role === "program") { METERS = m.d; paintMeters(); avMicFwd(); } else if (m.t === "ready") { pushStages(); localCfg(); if (!m.local) syncPreviewCfg(); } else if (m.t === "srcerr" && !WEB) { SRCERR[m.d.id] = { err: m.d.err, at: Date.now() }; const s = ST.sources[m.d.id]; toast(`تعذّر تشغيل «${s ? s.name : m.d.id}»: ${m.d.err}`); }
    else if (m.t === "probe") onProbe(m);
    else if (m.t === "recover" && (m.role === "program" || m.local)) onRecover(m);
    else if (m.t === "findsrc") onFindSrc(m);
    else if (m.t === "camstat" && (m.role === "program" || m.local)) { Object.assign(CAMSTAT, m.d); paintCamStat(); }
    else if (m.t === "nat" && m.canvas && (m.role === editRole() || (m.role === "preview" && offPreview()))) onNat(m.canvas, m.d || {});
    else if (m.t === "bounds" && m.canvas && (m.role === editRole() || (m.role === "preview" && offPreview()) || (m.role === "program" && !m.local && perfEff().mode === "frames" && frameSrc() === "program"))) { BNDS[m.canvas] = m.d || {}; if (!DRAG) drawSel(); }
    else if (m.t === "perf") { if (m.role === editRole() && (m.local || perfEff().mode === "frames") && m.canvas === CV && perfEff().mode === "live") PVSTAT = { fps: m.d.fps }; if (m.role === "program" && (!N || !m.local)) PGSTAT = m.d; } }
  /** الحجم الطبيعي من المسرح: النص يتحجّم كصورة (تكبير الزاوية = تكبير الخط)، والوسائط لـ«استعادة الحجم الأصلي» */
  const MNAT = {};
  function onNat(cv, d) { let ch = false; Object.assign(MNAT, d);
    for (const sc of ST.scenes) { const L = (studio && DR && DR[sc.id] ? DR[sc.id][cv] : sc.items[cv]) || []; for (const it of L) { const n = d[it.id], src = ST.sources[it.src]; if (!n || !src || src.type !== "text" || (DRAG && it.id === SEL)) continue;
      const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
      if (!it.nat) { it.w = Math.round(n[0]); it.h = Math.round(n[1]); }
      else if (Math.abs(it.nat[0] - n[0]) > .5 || Math.abs(it.nat[1] - n[1]) > .5) { it.w = Math.max(4, Math.round(n[0] * it.w / it.nat[0])); it.h = Math.max(4, Math.round(n[1] * it.h / it.nat[1])); } else continue;
      it.x = Math.round(cx - it.w / 2); it.y = Math.round(cy - it.h / 2); it.nat = [n[0], n[1]]; ch = true; } }
    if (ch) { dirty = true; clearTimeout(touch.t); touch.t = setTimeout(save, 700); pushStages(); drawSel(); } }
  const pvBusy = {}, pvCount = {}; setInterval(() => { const md = perfEff().mode; if (perfEff().paused) PVSTAT = { fps: 0 }; else if (md === "frames") PVSTAT = { fps: pvCount[CV + frameSrc()] || 0 }; else if (md === "legacy") PVSTAT = { fps: pvCount[CV + "program"] || 0 }; for (const k in pvCount) pvCount[k] = 0; if (WEB) renderStatus(); }, 1000);
  async function onPreview(p) { const key = p.canvas + p.role; const c = $(`canvas[data-cv="${p.canvas}"][data-src="${p.role}"]${p.tiny ? ".diag" : ":not(.diag)"}`); if (!c || pvBusy[key + p.tiny]) return; pvBusy[key + p.tiny] = 1; pvCount[key] = (pvCount[key] || 0) + (p.tiny ? 0 : 1);
    try { const bm = await createImageBitmap(new Blob([p.jpg], { type: "image/jpeg" })); const x = c.getContext("2d"); if (c.width !== bm.width || c.height !== bm.height) { c.width = bm.width; c.height = bm.height; } x.drawImage(bm, 0, 0); bm.close && bm.close(); } catch (e) {} pvBusy[key + p.tiny] = 0;
    if (!p.tiny && PROBE && PROBE.after && PROBE.src === p.role) { const r = PROBE; PROBE = null; r.done(performance.now() - r.t0); } }
  /* ---------------- قياس زمن ظهور التعديل في المعاينة (للفحص الذاتي على الويندوز) ---------------- */
  let PROBE = null, uiFr = 0, UIFPS = 0; (function f() { uiFr++; requestAnimationFrame(f); })(); setInterval(() => { UIFPS = uiFr; uiFr = 0; }, 1000);
  function probe(dx) { return new Promise((res) => { const it = items().find((i) => i.id === SEL) || items()[items().length - 1]; if (!it) return res(null); const P = perfEff(), role = editRole();
    const t0 = performance.now(); it.x += dx || 1; const to = setTimeout(() => { PROBE = null; res(null); }, 3000);
    PROBE = { t0, id: uid("pb"), src: P.mode === "frames" ? frameSrc() : "program", frames: P.mode !== "live", done: (ms) => { clearTimeout(to); res(Math.round(ms * 10) / 10); } };
    if (P.mode === "legacy") { const d = { state: clean(), overlayToken: SES && SES.overlayToken, program: ST.program }; for (const cv of cvOn()) stageSend(cv, "program", "state", d); } else { const L = [{ id: it.id, x: it.x }]; stageSend(CV, role, "xf", L); if (!studio && offPreview()) N.stage(CV, "preview", "xf", L); }
    const pr = { id: PROBE.id }; if (P.mode === "frames" && frameSrc() === "preview") N.stage(CV, "preview", "probe", pr); else stageSend(CV, P.mode === "legacy" ? "program" : role, "probe", pr); drawSel(); }); }
  function onProbe(m) { if (!PROBE || !m.d || m.d.id !== PROBE.id) return; if (PROBE.frames) PROBE.after = true; else { const r = PROBE; PROBE = null; r.done(performance.now() - r.t0); } }

  /* ---------------- المعاينة + التحرير المباشر ---------------- */
  // نظام إحداثيات واحد: كل شيء بكسل اللوحة الحقيقي (1920×1080 أو 1080×1920). المعاينة = نفس المسرح مصغّراً بمعامل k واحد،
  // ومربع التحديد يحيط بالمحتوى المرئي فعلاً (يقيسه المسرح نفسه) — المساحات الشفافة داخل الإضافة لا تُحسب.
  function renderCanvases() {
    const box = $("#canvases"); const list = cvOn(); if (!list.includes(CV)) CV = list[0] || "h"; const P = perfEff();
    const sig = list.join() + "|" + studio + "|" + list.map((k) => ST.canvases[k].w + "x" + ST.canvases[k].h).join() + "|" + P.mode + "|" + P.paused;
    if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = list.map((cv) => {
      const c = ST.canvases[cv], name = cv === "h" ? "عرضي" : "طولي", one = (role) => { const edit = role === editRole();
        const inner = P.paused ? `<div class="pvpause"><b>⏸ المعاينة متوقفة مؤقتاً</b><span>البث والتسجيل ومؤقت السابثون شغّالة كالعادة</span><button class="btn" data-pvresume>تشغيل المعاينة</button></div>`
          : WEB || (edit && P.mode === "live") ? `<iframe class="stagefr" data-cv="${cv}" data-role="${role}" data-edit="${edit ? 1 : 0}" src="stage.html?canvas=${cv}&role=${role}&audio=${WEB && role === "program" && cv === (ST.canvases.h.on ? "h" : "v") ? 1 : 0}${edit ? "&edit=1" : ""}${edit && DEMO ? "&demo=1" : ""}" style="width:${c.w}px;height:${c.h}px"></iframe>`
          : `<canvas data-cv="${cv}" data-src="${edit && P.mode === "frames" ? frameSrc() : "program"}"></canvas>`;
        return `<div class="cvwrap ${cv === CV ? "act" : ""}" data-cv="${cv}" data-role="${role}"><div class="cvh"><b>${name} <bdi dir="ltr">${c.w}×${c.h}</bdi></b>${studio ? `<span class="tag ${role === "program" ? "p" : "v"}">${role === "program" ? "البث (Program)" : "المعاينة (Preview)"}</span>` : ""}${edit ? `<span class="tag demo" data-demotag hidden>بيانات تجريبية — للمعاينة فقط</span>` : ""}</div><div class="cvbox"><div class="cvs" data-cv="${cv}" data-role="${role}" style="aspect-ratio:${c.w}/${c.h}">${inner}${N && !studio && edit && P.mode === "live" ? `<canvas class="diag" hidden data-cv="${cv}" data-src="program"></canvas>` : ""}${edit && !P.paused ? `<div class="edit" data-cv="${cv}"></div>` : ""}</div></div></div>`; };
      return studio ? one("preview") + one("program") : one("program"); }).join("");
      syncPreviewCfg(); fitCanvases(); }
    $$(".cvwrap").forEach((w) => w.classList.toggle("act", w.dataset.cv === CV)); $$("[data-demotag]").forEach((t) => (t.hidden = !DEMO)); renderPvTools(); drawSel(); }
  function fitCanvases() { $$(".cvs").forEach((s) => { const cv = s.dataset.cv, c = ST.canvases[cv], box = s.parentElement.getBoundingClientRect(); const k = Math.min((box.width - 8) / c.w, (box.height - 8) / c.h); s.style.width = c.w * k + "px"; s.style.height = c.h * k + "px"; s.dataset.k = k; const f = $("iframe", s); if (f) f.style.transform = `scale(${k})`; }); drawSel(); }
  new ResizeObserver(() => fitCanvases()).observe(document.body);
  /** معامل التصغير الفعلي من حجم المعاينة على الشاشة (يشمل تكبير ويندوز DPI وتكبير الواجهة) */
  const kOf = (cv) => { const s = $(`.cvs[data-cv="${cv}"][data-role="${editRole()}"]`); if (!s) return 1; const w = s.getBoundingClientRect().width; return w > 0 ? w / ST.canvases[cv].w : +s.dataset.k || 1; };
  const uOf = (it) => (BNDS[CV] && BNDS[CV][it.id]) || [0, 0, 1, 1];
  /** المستطيل المرئي (بدون تدوير) بإحداثيات اللوحة */
  const vis = (it, u) => { u = u || uOf(it); return { x: it.x + u[0] * it.w, y: it.y + u[1] * it.h, w: (u[2] - u[0]) * it.w, h: (u[3] - u[1]) * it.h, u }; };
  const rotP = (x, y, cx, cy, deg) => { const a = deg * Math.PI / 180, dx = x - cx, dy = y - cy; return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]; };
  function inItem(it, px, py, tol) { let [x, y] = it.rot ? rotP(px, py, it.x + it.w / 2, it.y + it.h / 2, -it.rot) : [px, py]; const r = vis(it); return x >= r.x - tol && x <= r.x + r.w + tol && y >= r.y - tol && y <= r.y + r.h + tol; }
  function hitTest(px, py, k) { const tol = 3 / k, L = items(), cur = L.find((i) => i.id === SEL && !i.hidden); if (cur && inItem(cur, px, py, tol)) return cur; return [...L].reverse().find((i) => !i.hidden && inItem(i, px, py, tol)) || null; }
  function drawSel() { $$(".edit").forEach((ed) => { ed.innerHTML = ""; if (ed.dataset.cv !== CV) return; const k = kOf(CV);
      for (const g of GUIDES) { const e = document.createElement("i"); e.className = "guide " + g.a; if (g.a === "v") e.style.left = g.p * k + "px"; else e.style.top = g.p * k + "px"; ed.appendChild(e); }
      drawZones(ed, k); drawProposal(ed, k); // طبقة تحرير فقط (فوق المعاينة في الواجهة) — ما تدخل محرك البث أبداً
      const it = items().find((i) => i.id === SEL); if (!it) return; const r = vis(it), cx = it.x + it.w / 2, cy = it.y + it.h / 2;
      const s = document.createElement("div"); s.className = "sel" + (it.locked ? " lock" : "") + (CROPM === it.id ? " crop" : ""); s.dataset.id = it.id;
      Object.assign(s.style, { left: r.x * k + "px", top: r.y * k + "px", width: r.w * k + "px", height: r.h * k + "px", transformOrigin: `${(cx - r.x) * k}px ${(cy - r.y) * k}px`, transform: it.rot ? `rotate(${it.rot}deg)` : "" });
      if (!it.locked) { for (const [hx, hy] of [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]]) { const h = document.createElement("i"); h.className = "hdl"; h.dataset.h = hx + "," + hy; h.style.left = hx * 100 + "%"; h.style.top = hy * 100 + "%"; h.style.cursor = (hx === .5 ? "ns" : hy === .5 ? "ew" : hx === hy ? "nwse" : "nesw") + "-resize"; s.appendChild(h); }
        const ro = document.createElement("i"); ro.className = "hdl rot"; ro.dataset.h = "rot"; ro.style.left = "50%"; ro.style.top = "-22px"; ro.style.cursor = "grab"; s.appendChild(ro); }
      ed.appendChild(s); zoneBadge(ed, k, it, s); }); }
  // تحديث مباشر أثناء السحب: رسالة صغيرة للعنصر وحده (بدل إرسال وإعادة بناء المشهد كاملاً مع كل حركة ماوس)
  const XQ = new Map(); let DRAG = false, CROPM = null;
  function liveXf(it) { XQ.set(it.id, it); if (liveXf.r) return; liveXf.r = requestAnimationFrame(() => { liveXf.r = 0; const L = [...XQ.values()].map((i) => ({ id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, rot: i.rot, crop: { ...i.crop }, hidden: i.hidden, opacity: i.opacity, fit: i.fit })); XQ.clear(); stageSend(CV, editRole(), "xf", L); if (!studio && offPreview()) N.stage(CV, "preview", "xf", L); }); }
  function snapSet(skip) { const c = ST.canvases[CV], xs = [0, c.w / 2, c.w], ys = [0, c.h / 2, c.h]; for (const o of items()) { if (o.id === skip || o.hidden || o.rot) continue; const r = vis(o); xs.push(r.x, r.x + r.w / 2, r.x + r.w); ys.push(r.y, r.y + r.h / 2, r.y + r.h); } return { xs, ys }; }
  function snapBest(cands, edges, th) { let b = null; for (const e of edges) for (const v of cands) { const d = v - e; if (Math.abs(d) <= th && (!b || Math.abs(d) < Math.abs(b.d))) b = { d, p: v }; } return b; }
  // سحب/تحجيم/تدوير/قص (Alt) مع خطوط محاذاة ذكية (حواف ومنتصف اللوحة والعناصر الأخرى) — Ctrl يلغي الالتصاق، Shift يلغي قفل النسبة
  document.addEventListener("pointerdown", (e) => { if (e.button !== 0) return; const ed = e.target.closest(".edit"); if (!ed) return; hideCtx(); const cv = ed.dataset.cv; if (cv !== CV) { CV = cv; SEL = null; renderAll(); }
    const k = kOf(cv), rect = ed.getBoundingClientRect(), px = (e.clientX - rect.left) / k, py = (e.clientY - rect.top) / k; const h = e.target.dataset.h;
    let it = h ? items().find((i) => i.id === SEL) : null;
    if (!h) { it = hitTest(px, py, k); SEL = it ? it.id : null; renderSources(); drawSel(); if (!it || it.locked) return; }
    if (!it) return; e.preventDefault();
    const o = { ...it, crop: { ...it.crop } }, r0 = vis(o), u = r0.u, c = ST.canvases[cv], c0x = o.x + o.w / 2, c0y = o.y + o.h / 2, S = snapSet(it.id), th = (+PERF.snapPx || 8) / k, srcT = (ST.sources[it.src] || {}).type, ts = srcT === "text" ? ((ST.sources[it.src].settings) || {}) : null, ts0 = ts ? { size: ts.size, wrap: ts.wrap } : null;
    const LOCK = { camera: 1, image: 1, gif: 1, video: 1, display: 1, window: 1, game: 1, text: 1 }[srcT], snapOn = PERF.snap !== false;
    const loc = (x, y) => (o.rot ? rotP(x, y, c0x, c0y, -o.rot) : [x, y]); const [lpx, lpy] = loc(px, py);
    ed.setPointerCapture(e.pointerId); DRAG = true; let moved = false;
    const mv = (ev) => { const x = (ev.clientX - rect.left) / k, y = (ev.clientY - rect.top) / k; moved = true; GUIDES = [];
      if (!h) { let nx = o.x + (x - px), ny = o.y + (y - py);
        if (snapOn && !ev.ctrlKey && !o.rot) { const rx = nx + u[0] * o.w, ry = ny + u[1] * o.h; const bx = snapBest(S.xs, [rx, rx + r0.w / 2, rx + r0.w], th), by = snapBest(S.ys, [ry, ry + r0.h / 2, ry + r0.h], th);
          if (bx) { nx += bx.d; GUIDES.push({ a: "v", p: bx.p }); } if (by) { ny += by.d; GUIDES.push({ a: "h", p: by.p }); } }
        it.x = Math.round(nx); it.y = Math.round(ny); }
      else if (h === "rot") { let a = Math.atan2(y - c0y, x - c0x) * 180 / Math.PI + 90; if (ev.shiftKey) a = Math.round(a / 15) * 15; else for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(a - s) < 3 || Math.abs(a - 360 - s) < 3) a = s; it.rot = Math.round(((a + 540) % 360) - 180); }
      else { const [hx, hy] = h.split(",").map(Number), [lx, ly] = loc(x, y), dx = lx - lpx, dy = ly - lpy;
        if (ev.altKey || CROPM === it.id) { const cw = o.w / (1 - o.crop.l - o.crop.r), ch = o.h / (1 - o.crop.t - o.crop.b);
          if (hx === 0) { const d = clamp(o.crop.l + dx / cw, 0, .9 - o.crop.r); it.crop.l = d; it.x = Math.round(o.x + (d - o.crop.l) * cw); it.w = Math.round(o.w - (d - o.crop.l) * cw); }
          if (hx === 1) { const d = clamp(o.crop.r - dx / cw, 0, .9 - o.crop.l); it.crop.r = d; it.w = Math.round(o.w - (d - o.crop.r) * cw); }
          if (hy === 0) { const d = clamp(o.crop.t + dy / ch, 0, .9 - o.crop.b); it.crop.t = d; it.y = Math.round(o.y + (d - o.crop.t) * ch); it.h = Math.round(o.h - (d - o.crop.t) * ch); }
          if (hy === 1) { const d = clamp(o.crop.b - dy / ch, 0, .9 - o.crop.t); it.crop.b = d; it.h = Math.round(o.h - (d - o.crop.b) * ch); } }
        else { let x0 = r0.x, y0 = r0.y, x1 = r0.x + r0.w, y1 = r0.y + r0.h; const sn = snapOn && !ev.ctrlKey && !o.rot;
          const sx = (v) => { if (!sn) return v; const b = snapBest(S.xs, [v], th); if (b) { GUIDES.push({ a: "v", p: b.p }); return v + b.d; } return v; }, sy = (v) => { if (!sn) return v; const b = snapBest(S.ys, [v], th); if (b) { GUIDES.push({ a: "h", p: b.p }); return v + b.d; } return v; };
          if (hx === 0) x0 = sx(x0 + dx); if (hx === 1) x1 = sx(x1 + dx); if (hy === 0) y0 = sy(y0 + dy); if (hy === 1) y1 = sy(y1 + dy);
          // الكاميرا والصور والفيديو والنص: الجوانب تحافظ على النسبة أيضاً (بدون تشويه) إلا مع Shift. جانبا النص الأيمن والأيسر = عرض السطر (بدون تغيير الخط)
          const wrapMode = srcT === "text" && hy === .5 && !ev.shiftKey;
          if (LOCK && !ev.shiftKey && !wrapMode && (hx === .5 || hy === .5)) { const ar = r0.w / r0.h; if (hx === .5) { const nh = Math.max(8, y1 - y0), nw = nh * ar, mx = r0.x + r0.w / 2; x0 = mx - nw / 2; x1 = mx + nw / 2; } else { const nw = Math.max(8, x1 - x0), nh = nw / ar, my = r0.y + r0.h / 2; y0 = my - nh / 2; y1 = my + nh / 2; } }
          if (!ev.shiftKey && hx !== .5 && hy !== .5) { const ar = r0.w / r0.h, w = x1 - x0, hh = y1 - y0; if (Math.abs(w) / Math.max(1, Math.abs(hh)) > ar) { const nh = Math.abs(w) / ar * Math.sign(hh || 1); if (hy === 0) y0 = y1 - nh; else y1 = y0 + nh; } else { const nw = Math.abs(hh) * ar * Math.sign(w || 1); if (hx === 0) x0 = x1 - nw; else x1 = x0 + nw; } }
          const vx = Math.min(x0, x1), vy = Math.min(y0, y1), vw = Math.max(8, Math.abs(x1 - x0)), vh = Math.max(8, Math.abs(y1 - y0));
          const bw = vw / Math.max(.01, u[2] - u[0]), bh = vh / Math.max(.01, u[3] - u[1]); let bx = vx - u[0] * bw, by = vy - u[1] * bh;
          if (o.rot) { const [wx, wy] = rotP(bx + bw / 2, by + bh / 2, c0x, c0y, o.rot); bx = wx - bw / 2; by = wy - bh / 2; }
          it.x = Math.round(bx); it.y = Math.round(by); it.w = Math.max(4, Math.round(bw)); it.h = Math.max(4, Math.round(bh));
          if (wrapMode && o.nat) { const sx = o.w / o.nat[0]; ts.wrap = Math.max(40, Math.round(it.w / sx)); it.h = o.h; it.y = o.y; WRAPD = true; } } }
      drawSel(); liveXf(it); if (WRAPD) pushStages(); };
    let WRAPD = false;
    const up = (uev) => { if (moved && !h && (SZ.snap || SZ.block) && !(uev && uev.altKey)) { const hit = zoneHit(it); if (hit.red > .02 && safeNudge(it, SZ.block ? .6 : .12)) { liveXf(it); toast("حرّكناه شوي لمكان آمن — اسحب مع Alt لو تبيه هناك"); } }
      ed.removeEventListener("pointermove", mv); ed.removeEventListener("pointerup", up); ed.removeEventListener("pointercancel", up); DRAG = false; GUIDES = [];
      if (moved && ts && h && h !== "rot" && !WRAPD && o.nat) { const sx = it.w / o.nat[0], sy = it.h / o.nat[1]; // تثبيت التكبير في حجم الخط نفسه
        if (Math.abs(sx - sy) / Math.max(sx, sy) < .02) { const k = (sx + sy) / 2; ts.size = Math.max(6, Math.min(800, Math.round((+ts0.size || 64) * k * 10) / 10)); if (ts0.wrap) ts.wrap = Math.round(ts0.wrap * k); it.nat = [Math.round(it.w * 10) / 10, Math.round(it.h * 10) / 10]; touch(ST.sources[it.src]); } }
      if (WRAPD) touch(ST.sources[it.src]);
      drawSel(); if (moved) { liveXf(it); touch(scene()); } };
    ed.addEventListener("pointermove", mv); ed.addEventListener("pointerup", up); ed.addEventListener("pointercancel", up); });
  document.addEventListener("keydown", (e) => { if (e.target.closest("input,textarea,select") || $("#modal:not([hidden])")) return;
    const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase(); if (PERF.editKeys === false) return; // اختصارات التحرير قابلة للإيقاف من «الأداء والمعاينة»
    if (mod && key === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if (mod && key === "v") { if (CLIP) { e.preventDefault(); pasteItem(); } return; }
    if (mod && (key === "d" || key === "c") && SEL) { e.preventDefault(); if (key === "d") dupItem(SEL); else copyItem(SEL); return; } if (mod && (key === "y" || (key === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
    if (e.key === "Escape") { hideCtx(); SEL = null; renderSources(); drawSel(); return; }
    const it = items().find((i) => i.id === SEL); if (!it) return;
    const st = e.shiftKey ? 10 : 1; if (e.key === "ArrowLeft") it.x -= st; else if (e.key === "ArrowRight") it.x += st; else if (e.key === "ArrowUp") it.y -= st; else if (e.key === "ArrowDown") it.y += st; else if (e.key === "Delete") { delItem(); return; } else return;
    e.preventDefault(); drawSel(); liveXf(it); touch(scene()); });

  /* ---------------- قائمة التحكم بالعنصر (زر يمين) ومحاذاة/ملاءمة ---------------- */
  function alignItem(it, how) { const c = ST.canvases[CV], r = vis(it); let dx = 0, dy = 0;
    if (how === "left") dx = -r.x; if (how === "right") dx = c.w - r.x - r.w; if (how === "hcenter" || how === "center") dx = c.w / 2 - (r.x + r.w / 2);
    if (how === "top") dy = -r.y; if (how === "bottom") dy = c.h - r.y - r.h; if (how === "vcenter" || how === "center") dy = c.h / 2 - (r.y + r.h / 2);
    it.x = Math.round(it.x + dx); it.y = Math.round(it.y + dy); }
  function fitItem(it, mode) { const c = ST.canvases[CV]; it.rot = 0; if (mode === "stretch") { Object.assign(it, { x: 0, y: 0, w: c.w, h: c.h }); return; }
    const u = uOf(it), uw = Math.max(.01, u[2] - u[0]), uh = Math.max(.01, u[3] - u[1]), f = fitRect(it.w * uw, it.h * uh, c.w, c.h, "contain"), bw = f.w / uw, bh = f.h / uh;
    Object.assign(it, { w: Math.round(bw), h: Math.round(bh), x: Math.round(f.x - u[0] * bw), y: Math.round(f.y - u[1] * bh) }); }
  /** تكرار/نسخ/لصق: النص والصور والفيديو والروابط نسخة مستقلة، والكاميرا والالتقاط والإضافات نفس المصدر (مثل «لصق مرجع» في OBS) */
  const REF = { camera: 1, display: 1, window: 1, game: 1, plugin: 1, mic: 1, desktop: 1 };
  let CLIP = null;
  function copyItem(id) { const it = items().find((i) => i.id === id); if (!it) return; CLIP = { it: JSON.parse(JSON.stringify(it)), src: JSON.parse(JSON.stringify(ST.sources[it.src])) }; toast("تم النسخ — Ctrl+V للصق"); }
  function pasteItem(from) { const c = from || CLIP; if (!c) return toast("ما فيه شيء منسوخ"); let srcId = c.src.id;
    if (!REF[c.src.type] || !ST.sources[srcId]) { const ns = { ...JSON.parse(JSON.stringify(c.src)), id: uid("src"), name: c.src.name + (ST.sources[srcId] ? " (نسخة)" : ""), u: Date.now() }; ST.sources[ns.id] = ns; srcId = ns.id; }
    const cv = ST.canvases[CV], it = B6S.normItem({ ...c.it, id: uid("it"), src: srcId, x: Math.min(cv.w - 40, c.it.x + 30), y: Math.min(cv.h - 40, c.it.y + 30), locked: false }, cv); items().push(it); SEL = it.id; touch(scene()); renderAll(); }
  function dupItem(id) { const it = items().find((i) => i.id === id); if (!it) return; pasteItem({ it: JSON.parse(JSON.stringify(it)), src: JSON.parse(JSON.stringify(ST.sources[it.src])) }); toast("تم التكرار"); }
  function natSize(it) { const s = ST.sources[it.src] || {}, st = s.settings || {}; if (s.type === "text") return it.nat || null; if (s.type === "plugin" || s.type === "browser") return [+st.bw || 800, +st.bh || 600]; const n = MNAT[it.id]; return n && n[0] ? n : null; }
  function itemCmd(cmd, id) { const L = items(), i = L.findIndex((x) => x.id === (id || SEL)); if (i < 0) return; const it = L[i];
    if (cmd === "rename") { const s0 = ST.sources[it.src]; const n = s0 && prompt("اسم المصدر", s0.name); if (n && n.trim()) { s0.name = n.trim().slice(0, 60); touch(s0); renderAll(); } return; }
    if (cmd.startsWith("toscene:")) { const sc2 = ST.scenes.find((x) => x.id === cmd.slice(8)); if (!sc2) return; const L2 = sc2.items[CV] = sc2.items[CV] || []; if (L2.some((x) => x.src === it.src)) return toast(`المصدر موجود أصلاً في «${sc2.name}»`); L2.push({ ...JSON.parse(JSON.stringify(it)), id: uid("it") }); touch(sc2); toast(`✓ نسخناه إلى «${sc2.name}» بنفس المكان والحجم`); return; }
    if (cmd === "hide") it.hidden = !it.hidden; else if (cmd === "lock") it.locked = !it.locked;
    else if (cmd === "up" || cmd === "down") { const j = cmd === "up" ? i + 1 : i - 1; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; }
    else if (cmd === "front") { L.splice(i, 1); L.push(it); } else if (cmd === "back") { L.splice(i, 1); L.unshift(it); }
    else if (cmd.startsWith("al:")) { if (it.locked) return toast("العنصر مقفول"); alignItem(it, cmd.slice(3)); }
    else if (cmd === "fit" || cmd === "stretch") { if (it.locked) return toast("العنصر مقفول"); fitItem(it, cmd); }
    else if (cmd === "rcrop") it.crop = { l: 0, t: 0, r: 0, b: 0 }; else if (cmd === "rrot") it.rot = 0;
    else if (cmd === "props") return openProps(it.id); else if (cmd === "del") { SEL = it.id; return delItem(); }
    else if (cmd === "dup") return dupItem(it.id); else if (cmd === "copy") return copyItem(it.id); else if (cmd === "paste") return pasteItem();
    else if (cmd === "rot90") it.rot = ((it.rot || 0) + 90 + 180) % 360 - 180;
    else if (cmd === "crop") { CROPM = CROPM === it.id ? null : it.id; toast(CROPM ? "✂ وضع القص: اسحب حواف الإطار لقص المصدر (أو Alt مع السحب في أي وقت) — اضغط القص مرة ثانية للإنهاء" : "تم إنهاء وضع القص"); }
    else if (cmd === "orig") { const n = natSize(it); if (!n) return toast("الحجم الأصلي غير معروف لهذا المصدر بعد"); const cx = it.x + it.w / 2, cy = it.y + it.h / 2, c = it.crop, w = n[0] * (1 - c.l - c.r), h = n[1] * (1 - c.t - c.b); Object.assign(it, { w: Math.round(w), h: Math.round(h), x: Math.round(cx - w / 2), y: Math.round(cy - h / 2) }); }
    else return;
    SEL = it.id; touch(scene()); renderSources(); drawSel(); }
  function showCtx(x, y, id) { const it = items().find((i) => i.id === id); if (!it) return; hideCtx(); const m = document.createElement("div"); m.className = "ctx"; m.id = "ctx";
    const b = (c, n, dis) => `<button data-cx="${c}" ${dis ? "disabled" : ""}>${n}</button>`;
    m.innerHTML = b("props", "✏️ تعديل المصدر") + b("dup", "⧉ تكرار (Ctrl+D)") + b("copy", "⎘ نسخ (Ctrl+C)") + b("paste", "📋 لصق (Ctrl+V)", !CLIP) + "<hr>" + b("crop", CROPM === it.id ? "✂ إنهاء القص" : "✂ قص المصدر", it.locked) + b("rot90", "⟳ تدوير 90°", it.locked) + b("orig", "↺ استعادة الحجم الأصلي", it.locked) + "<hr>" + b("rename", "✎ إعادة تسمية") + (ST.scenes.length > 1 ? `<div class="cxs">${ST.scenes.filter((x) => x.id !== editScene()).slice(0, 8).map((x) => b("toscene:" + x.id, "⎘ نسخ إلى «" + esc(x.name.slice(0, 18)) + "»")).join("")}</div>` : "") + "<hr>" + b("hide", it.hidden ? "👁 إظهار" : "🙈 إخفاء") + b("lock", it.locked ? "🔓 فك القفل" : "🔒 قفل") + "<hr>" + b("front", "⤒ للأمام كلياً") + b("up", "▲ طبقة لفوق") + b("down", "▼ طبقة لتحت") + b("back", "⤓ للخلف كلياً") + "<hr>"
      + `<div class="cxg">${b("al:left", "⇤", it.locked)}${b("al:hcenter", "↔", it.locked)}${b("al:right", "⇥", it.locked)}${b("al:top", "⤒", it.locked)}${b("al:vcenter", "↕", it.locked)}${b("al:bottom", "⤓", it.locked)}</div>`
      + b("al:center", "⊕ توسيط في الشاشة", it.locked) + b("fit", "⛶ ملاءمة مع الشاشة", it.locked) + b("stretch", "⤢ ملء الشاشة", it.locked) + b("rcrop", "✂ إلغاء القص") + b("rrot", "⟲ إلغاء التدوير") + "<hr>" + b("undo", "↶ تراجع", !HU.length) + b("redo", "↷ إعادة", !HR.length) + b("del", "🗑 حذف من المشهد");
    document.body.appendChild(m); const W = innerWidth, H = innerHeight, r = m.getBoundingClientRect(); m.style.left = Math.min(x, W - r.width - 6) + "px"; m.style.top = Math.min(y, H - r.height - 6) + "px";
    m.onclick = (ev) => { const c = ev.target.closest("[data-cx]"); if (!c || c.disabled) return; hideCtx(); if (c.dataset.cx === "undo") undo(); else if (c.dataset.cx === "redo") redo(); else itemCmd(c.dataset.cx, id); }; }
  function hideCtx() { const m = $("#ctx"); if (m) m.remove(); }
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#ctx")) hideCtx(); }, true);
  document.addEventListener("contextmenu", (e) => { const ed = e.target.closest(".edit"), li = e.target.closest("#sources [data-it]"); if (!ed && !li) return; e.preventDefault();
    let id = li && li.dataset.it; if (ed) { const k = kOf(ed.dataset.cv), r = ed.getBoundingClientRect(), it = hitTest((e.clientX - r.left) / k, (e.clientY - r.top) / k, k); if (!it) return hideCtx(); id = it.id; }
    SEL = id; renderSources(); drawSel(); showCtx(e.clientX, e.clientY, id); });

  /* ---------------- أدوات المعاينة: بيانات تجريبية، اختبار الإضافات، إيقاف مؤقت ---------------- */
  function renderPvTools() { const d = $("#pvDemo"), p = $("#pvPause"); if (d) { d.classList.toggle("on", DEMO); d.title = DEMO ? "البيانات التجريبية ظاهرة في المعاينة فقط — اضغط لإخفائها" : "إظهار بيانات تجريبية في المعاينة (لا تظهر للمشاهدين)"; }
    if (p) { p.classList.toggle("on", !!PERF.paused); p.textContent = PERF.paused ? "▶" : "⏸"; p.title = PERF.paused ? "تشغيل المعاينة" : "إيقاف المعاينة مؤقتاً (البث يستمر)"; } }
  function setDemo(on) { DEMO = !!on; localStorage.setItem("b6s_demo", DEMO ? "1" : "0"); if (N && perfEff().mode === "frames") { $("#canvases").dataset.sig = ""; renderCanvases(); pushStages(); } stageLocal("demo", { on: DEMO }); $$("[data-demotag]").forEach((t) => (t.hidden = !DEMO)); renderPvTools(); syncPreviewCfg(); toast(DEMO ? "🧪 البيانات التجريبية ظاهرة في المعاينة فقط — ما توصل للبث" : "تم إخفاء البيانات التجريبية"); }
  function setPaused(on) { PERF.paused = !!on; savePerf(); renderCanvases(); syncPreviewCfg(); renderStatus(); }
  $("#canvases").addEventListener("click", (e) => { if (e.target.closest("[data-pvresume]")) setPaused(false); });

  /* ---------------- المشاهد ---------------- */
  function renderScenes() { $("#scenes").innerHTML = ST.scenes.map((s, i) => `<li class="${s.id === editScene() ? "on" : ""} ${s.id === ST.program ? "prog" : ""} ${studio && s.id === PV ? "pv" : ""}" data-sc="${s.id}"><span class="ic">${i + 1}</span><span class="nm">${esc(s.name)}</span><span class="t" data-scdup="${s.id}" title="تكرار">⧉</span><span class="t" data-scren="${s.id}" title="إعادة تسمية">✎</span><span class="t" data-scdel="${s.id}" title="حذف">✕</span></li>`).join(""); }
  $("#scenes").addEventListener("click", (e) => { const d = e.target.dataset;
    if (d.scdel) { if (ST.scenes.length < 2) return toast("لازم يبقى مشهد واحد على الأقل"); if (!confirm("حذف المشهد؟")) return; ST.scenes = ST.scenes.filter((s) => s.id !== d.scdel); if (ST.program === d.scdel) ST.program = ST.scenes[0].id; if (PV === d.scdel) PV = null; touch(); renderAll(); return; }
    if (d.scren) { const s = scene(d.scren); const n = prompt("اسم المشهد", s.name); if (n) { s.name = n.slice(0, 60); touch(s); renderScenes(); } return; }
    if (d.scdup) { const s = scene(d.scdup), c = JSON.parse(JSON.stringify(s)); c.id = uid("sc"); c.name = s.name + " (نسخة)"; for (const k of ["h", "v"]) c.items[k] = (c.items[k] || []).map((i) => ({ ...i, id: uid("it") })); ST.scenes.splice(ST.scenes.indexOf(s) + 1, 0, c); touch(c); renderAll(); return; }
    const li = e.target.closest("[data-sc]"); if (li) selectScene(li.dataset.sc); });
  function selectScene(id) { SEL = null; if (studio) { PV = id; pushStages(); } else goProgram(id); renderAll(); }
  function goProgram(id, tr) { if (!scene(id)) return; if (ST.program !== id) LASTPROG = ST.program; ST.program = id; for (const cv of cvOn()) stageSend(cv, "program", "program", { id, transition: tr || ST.transition }); touch(); renderScenes(); }
  $("#addScene").onclick = () => { const s = { id: uid("sc"), name: "مشهد " + (ST.scenes.length + 1), items: { h: [], v: [] }, u: Date.now() }; ST.scenes.push(s); touch(s); selectScene(s.id); };

  /* ---------------- المصادر والطبقات ---------------- */
  const ICON = window.B6_ICONS || { cam: "📷", game: "🎮", screen: "🖥", window: "🗔", mic: "🎙", speaker: "🔈", image: "🖼", gif: "🎞", video: "🎬", text: "T", globe: "🌐", bg: "🌌", b6: "✦", blur: "◍", avatar: "🧸" };
  function renderSources() { const L = [...items()].reverse(); const glob = Object.values(ST.sources).filter((s) => SOURCE_TYPES[s.type] && SOURCE_TYPES[s.type].global);
    $("#sources").innerHTML = L.map((it) => { const s = ST.sources[it.src] || {}; return `<li class="${it.id === SEL ? "on" : ""} ${it.hidden ? "hid" : ""}" data-it="${it.id}"><span class="dg" data-dg="${it.id}" title="اسحب لتغيير الترتيب">⠿</span><span class="ic">${ICON[(SOURCE_TYPES[s.type] || {}).icon] || "•"}</span><span class="nm">${esc(s.name || s.type)}</span><span class="t ${it.hidden ? "off" : ""}" data-eye="${it.id}" title="إظهار/إخفاء">👁</span><span class="t ${it.locked ? "" : "off"}" data-lock="${it.id}" title="قفل">🔒</span></li>`; }).join("")
      + (glob.length ? `<li class="muted small" style="cursor:default">أصوات عامة (كل المشاهد)</li>` + glob.map((s) => `<li data-glob="${s.id}"><span class="ic">${ICON[SOURCE_TYPES[s.type].icon]}</span><span class="nm">${esc(s.name)}</span><span class="t ${s.off ? "off" : ""}" data-goff="${s.id}" title="تشغيل/إيقاف">⏻</span></li>`).join("") : "")
      + (!L.length ? `<li class="muted small" style="cursor:default;white-space:normal">المشهد فاضي — اضغط ＋ لإضافة كاميرا أو شاشة أو لعبة، أو B6 لإضافات بطوط ستريم.</li>` : ""); }
  $("#sources").addEventListener("click", (e) => { const d = e.target.dataset;
    if (d.eye) { const it = items().find((i) => i.id === d.eye); it.hidden = !it.hidden; touch(scene()); renderSources(); return; }
    if (d.lock) { const it = items().find((i) => i.id === d.lock); it.locked = !it.locked; touch(scene()); renderSources(); drawSel(); return; }
    if (d.goff) { const s = ST.sources[d.goff]; s.off = !s.off; touch(s); renderSources(); renderMixer(); return; }
    const li = e.target.closest("[data-it]"); if (li) { SEL = li.dataset.it; renderSources(); drawSel(); }
    const g = e.target.closest("[data-glob]"); if (g) openProps(null, g.dataset.glob); });
  /* سحب وإفلات ترتيب المصادر (مثل OBS): مقبض ⠿ بجانب كل مصدر + خط يوضح مكان الإفلات. فوق القائمة = قدّام في المشهد */
  $("#sources").addEventListener("pointerdown", (e) => { const h = e.target.closest("[data-dg]"); if (!h || e.button !== 0) return; e.preventDefault(); const ul = $("#sources"), id = h.dataset.dg, li = h.closest("li"); h.setPointerCapture(e.pointerId);
    const lis = () => [...ul.querySelectorAll("li[data-it]")]; let line = document.createElement("div"), to = -1; line.className = "dropline"; ul.appendChild(line); li.classList.add("dragging"); const ur = () => ul.getBoundingClientRect();
    const auto = setInterval(() => { const r = ur(); if (h.__y < r.top + 18) ul.scrollTop -= 12; else if (h.__y > r.bottom - 18) ul.scrollTop += 12; }, 30);
    h.onpointermove = (ev) => { h.__y = ev.clientY; const L = lis(); to = L.length; for (let i = 0; i < L.length; i++) { const r = L[i].getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { to = i; break; } }
      const ref = L[to] || L[L.length - 1], r = ref.getBoundingClientRect(), u = ur(); line.style.top = ((L[to] ? r.top : r.bottom) - u.top + ul.scrollTop - 1) + "px"; };
    h.onpointerup = h.onpointercancel = () => { clearInterval(auto); h.onpointermove = h.onpointerup = h.onpointercancel = null; line.remove(); li.classList.remove("dragging"); if (to < 0) return;
      const vis = [...items()].reverse(), from = vis.findIndex((x) => x.id === id); if (from < 0) return; let dst = to > from ? to - 1 : to; if (dst === from) return;
      const [it] = vis.splice(from, 1); vis.splice(dst, 0, it); const L = items(); L.splice(0, L.length, ...vis.reverse()); SEL = id; touch(scene()); renderSources(); drawSel(); }; });
  $("#sources").addEventListener("dblclick", (e) => { const li = e.target.closest("[data-it]"); if (li) openProps(li.dataset.it); });
  $$("[data-z]").forEach((b) => b.onclick = () => { const L = items(), i = L.findIndex((x) => x.id === SEL); if (i < 0) return; if (b.dataset.z === "top" || b.dataset.z === "bottom") { itemCmd(b.dataset.z === "top" ? "front" : "back", SEL); return; } const j = b.dataset.z === "up" ? i + 1 : i - 1; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; touch(scene()); renderSources(); });
  $("#srcProps").onclick = () => SEL && openProps(SEL); $("#srcDel").onclick = () => delItem();
  function delItem() { if (!SEL) return; const sc = scene(), it = items().find((i) => i.id === SEL); if (!it) return; sc.items[CV] = items().filter((i) => i.id !== SEL);
    const used = ST.scenes.some((s) => ["h", "v"].some((k) => (s.items[k] || []).some((i) => i.src === it.src) || (DR && DR[s.id] && (DR[s.id][k] || []).some((i) => i.src === it.src)))); if (!used) { const s = ST.sources[it.src]; delete ST.sources[it.src]; if (s && s.type === "plugin" && !s.settings.lid) ST.plugins.widgets = ST.plugins.widgets.filter((w) => w.id !== s.settings.wid); }
    SEL = null; touch(sc); renderAll(); }
  /** إضافة مصدر للمشهد الحالي في اللوحة الحالية (بحجم مناسب، في المنتصف) */
  function addSource(type, name, settings, size, opts) { opts = opts || {};
    const src = { id: uid("src"), type, name: name || (SOURCE_TYPES[type] || {}).ar || type, settings: settings || {}, u: Date.now() }; ST.sources[src.id] = src;
    if (SOURCE_TYPES[type] && SOURCE_TYPES[type].global) { touch(src); renderAll(); return src; }
    const c = ST.canvases[CV], [nw, nh] = size || [c.w, c.h], fit = opts.full ? { x: 0, y: 0, w: c.w, h: c.h } : nw > c.w * .9 || nh > c.h * .9 ? fitRect(nw, nh, c.w, c.h, "contain") : { x: Math.round((c.w - nw) / 2), y: Math.round((c.h - nh) / 2), w: nw, h: nh };
    const it = B6S.normItem({ id: uid("it"), src: src.id, ...fit }, c); const L = items(); if (opts.bottom) L.unshift(it); else L.push(it); SEL = it.id; touch(scene()); renderAll(); return src; }

  /* ---------------- نافذة إضافة مصدر ---------------- */
  function modal(html, cls) { const mb = $("#mbox"); mb.onclick = mb.oninput = mb.onchange = null; $("#mbox").className = "mbox " + (cls || ""); $("#mbox").innerHTML = html; $("#modal").hidden = false; }
  const closeModal = () => { $("#modal").hidden = true; $("#mbox").innerHTML = ""; };
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal" || e.target.closest("[data-close]")) closeModal(); });
  $("#addSource").onclick = () => modal(`<div class="mh"><h3>إضافة مصدر</h3><button class="ib" data-close>✕</button></div>
    <button class="tcard b6 chatcard" data-add="chat"><b>💬 شات المشاهدين داخل البث</b><small>يظهر للمشاهدين في البث الفعلي — تقدر تحركه وتكبّره بالماوس وتتحكم بكل شكله</small></button>
    <div class="types">${Object.entries(SOURCE_TYPES).map(([k, v]) => `<button class="tcard ${k === "plugin" ? "b6" : ""}" data-add="${k}"><b>${ICON[v.icon]} ${LANG === "en" ? v.en : v.ar}</b><small>${k === "plugin" ? "قوائم، مؤقتات، أليرتات… بضغطة زر" : v.dev && WEB ? "يحتاج برنامج B6O6 Studio" : v.global ? "صوت لكل المشاهد" : ""}</small></button>`).join("")}</div>
    <p class="muted small">صوت تطبيق محدد غير متاح في هذه النسخة — استخدم «صوت الكمبيوتر». التقاط الألعاب يعمل عن طريق النافذة: شغّل اللعبة بوضع Borderless/Windowed.</p>`);
  $("#mbox").addEventListener("click", async (e) => { const a = e.target.closest("[data-add]"); if (!a) return; const k = a.dataset.add;
    if (k === "plugin") return openLib();
    if (k === "chat") return addChat();
    if (SOURCE_TYPES[k].dev && WEB) return toast("هذا المصدر يحتاج برنامج B6O6 Studio على الويندوز");
    if (k === "camera") return pickCamera();
    if (k === "display" || k === "window" || k === "game") return pickCapture(k);
    if (k === "mic") return pickMic();
    if (k === "desktop") { closeModal(); addSource("desktop", "صوت الكمبيوتر", {}); return; }
    if (k === "text") { closeModal(); addSource("text", "نص", { text: "بطوط ستريم", size: 96, color: "#ffffff", weight: 800, shadow: true }, [1200, 220]); openProps(SEL); return; }
    if (k === "avatar") { openAvatars(); return; }
    if (k === "blur") { closeModal(); const c = ST.canvases[CV]; addSource("blur", "منطقة خصوصية", { mode: "blur", strength: 28, radius: 14 }, [Math.round(c.w * .3), Math.round(c.h * .2)]); toast("حرّكها فوق المكان اللي تبي تغبّشه"); return; }
    if (k === "bg") { closeModal(); addSource("bg", "خلفية متحركة", { preset: "gold", speed: 14 }, null, { full: true, bottom: true }); return; }
    if (k === "browser") { const url = prompt("رابط الصفحة (https://…)"); if (!url) return; closeModal(); addSource("browser", "متصفح", { url, bw: 1280, bh: 720 }, [1280, 720]); return; }
    if (k === "image" || k === "gif" || k === "video") { let p = N ? await N.pickFile(k) : null; const s = p ? { path: p } : (() => { const u = prompt("رابط الملف (https://…)"); return u ? { url: u } : null; })(); if (!s) return; closeModal();
      const sz = await mediaSize(k, s); addSource(k, (p || s.url).split(/[\\/]/).pop().slice(0, 40), { ...s, loop: true }, sz); return; } });
  function mediaSize(k, s) { const url = s.url || ("b6o6file:///" + encodeURI(String(s.path).replace(/\\/g, "/"))); return new Promise((r) => { const e = document.createElement(k === "video" ? "video" : "img"); const done = () => r(k === "video" ? [e.videoWidth || 1280, e.videoHeight || 720] : [e.naturalWidth || 800, e.naturalHeight || 600]); e.onload = done; e.onloadedmetadata = done; e.onerror = () => r([800, 600]); e.src = url; setTimeout(() => r([800, 600]), 3000); }); }
  async function pickCamera(edit) { let devs = []; try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
      // نطلب الإذن فقط لو ما عندنا أسماء الأجهزة — فتح الكاميرا هنا وقت البث ممكن يربك جهاز شغّال
      if (!devs.length || !devs.some((d) => d.label)) { const ms = await navigator.mediaDevices.getUserMedia({ video: true }); ms.getTracks().forEach((t) => t.stop()); devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput"); } } catch (e) { return toast("ما قدرنا نوصل للكاميرا — تأكد من صلاحية الكاميرا في ويندوز"); }
    modal(`<div class="mh"><h3>الكاميرا</h3><button class="ib" data-close>✕</button></div><div class="fld"><label>الجهاز</label><select class="inp" id="camDev">${devs.map((d) => `<option value="${esc(d.deviceId)}">${esc(d.label || "كاميرا")}</option>`).join("")}</select></div>
     <div class="grid2"><div class="fld"><label>الدقة</label><select class="inp" id="camRes"><option>1920x1080</option><option>1280x720</option><option>3840x2160</option></select></div><div class="fld"><label>الإطارات</label><select class="inp" id="camFps"><option>30</option><option>60</option></select></div></div>
     <label class="small"><input type="checkbox" id="camMir"> عكس الصورة (مرآة)</label><p></p><button class="btn pri" id="camOk">إضافة</button>`, "sm");
    $("#camOk").onclick = () => { const d = $("#camDev"); const st = { deviceId: d.value, res: $("#camRes").value, fps: +$("#camFps").value, mirror: $("#camMir").checked }; closeModal(); const [w, h] = st.res.split("x").map(Number); addSource("camera", d.options[d.selectedIndex].text.slice(0, 40), st, [w * .5, h * .5]); }; }
  async function pickMic() { let devs = []; try { const ms = await navigator.mediaDevices.getUserMedia({ audio: true }); ms.getTracks().forEach((t) => t.stop()); devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput"); } catch (e) { return toast("ما قدرنا نوصل للمايك — تأكد من صلاحية الميكروفون"); }
    modal(`<div class="mh"><h3>الميكروفون</h3><button class="ib" data-close>✕</button></div><div class="fld"><label>الجهاز</label><select class="inp" id="micDev">${devs.map((d) => `<option value="${esc(d.deviceId)}">${esc(d.label || "ميكروفون")}</option>`).join("")}</select></div><label class="small"><input type="checkbox" id="micNs" checked> إزالة الضوضاء</label><p></p><button class="btn pri" id="micOk">إضافة</button>`, "sm");
    $("#micOk").onclick = () => { const d = $("#micDev"); closeModal(); const s = addSource("mic", d.options[d.selectedIndex].text.slice(0, 40), { deviceId: d.value, ns: $("#micNs").checked }); ST.audio[s.id] = { vol: 1, gate: { on: true, th: -50 }, comp: { on: true, th: -18, ratio: 4 }, lim: { on: true } }; touch(); renderMixer(); }; }
  async function pickCapture(kind, editSrc) { const list = await N.sources(); const L = list.filter((s) => kind === "display" ? s.kind === "screen" : s.kind === "window");
    modal(`<div class="mh"><h3>${kind === "display" ? "اختر الشاشة" : kind === "game" ? "اختر نافذة اللعبة" : "اختر النافذة"}</h3><button class="ib" data-close>✕</button></div>${kind === "game" ? `<p class="muted small">شغّل اللعبة بوضع Borderless أو Windowed. وضع ملء الشاشة الحصري قد يظهر أسود.</p>` : ""}
     <div class="thumbs">${L.map((s) => `<div class="thumb" data-cap="${esc(s.id)}" data-nm="${esc(s.name)}"><img src="${s.thumb}"><div>${s.icon ? `<img src="${s.icon}" style="width:14px;height:14px;display:inline;vertical-align:-2px;aspect-ratio:auto"> ` : ""}${esc(s.name)}</div></div>`).join("") || `<p class="muted">ما فيه نوافذ</p>`}</div>`);
    $("#mbox").onclick = (e) => { const c = e.target.closest("[data-cap]"); if (!c) return; closeModal(); $("#mbox").onclick = null;
      if (editSrc) { editSrc.settings.sourceId = c.dataset.cap; editSrc.settings.winName = c.dataset.nm.slice(0, 120); editSrc.name = c.dataset.nm.slice(0, 40); touch(editSrc); renderAll(); return; }
      addSource(kind, c.dataset.nm.slice(0, 40), { sourceId: c.dataset.cap, winName: c.dataset.nm.slice(0, 120), fps: 60 }, null, { full: kind !== "window" }); }; }
  /* ---------------- B6O6 Smart Recovery (الواجهة): تنبيهات لصانع المحتوى فقط + إيجاد النافذة من جديد ---------------- */
  function restartSrc(id) { stageAll("restartSource", { id }); stageLocal("restartSource", { id }); }
  /* V31.2: حالة الكاميرا الفعلية من محرك البث */
  let CAMSTAT = {}; const CAMWHY = { ended: "الجهاز فصل (سلك/USB/نوم/التعريف)", muted: "الجهاز وقف يرسل صورة", frozen: "الصورة تجمّدت", manual: "إعادة تشغيل يدوية", open: "تعذّر فتح الجهاز" };
  function paintCamStat() { const el = $("#camStat"); if (!el) return; const c = CAMSTAT[el.dataset.cs]; if (!c) { el.innerHTML = `<span class="muted">${N ? "ننتظر قياس محرك البث…" : "حالة الكاميرا الفعلية تظهر داخل برنامج B6O6 Studio"}</span>`; return; }
    const S2 = { live: ["g", "✓ متصلة"], nosignal: ["w", "⚠ متصلة بدون صورة"], recovering: ["w", "↻ جاري الاستعادة"], lost: ["e", "✕ غير متصلة"], "hidden-lost": ["w", "مخفية — تنعاد لما تظهرها"], off: ["", "مخفية/غير مستخدمة في المشهد الحالي"] }[c.state] || ["", c.state];
    const capW = c.cap && c.cap.w, capF = c.cap && c.cap.fps; for (const o of $$('#mbox [data-ps="res"] option')) { const w = +o.value.split("x")[0]; o.textContent = o.value + (capW && w > capW ? " ⚠ غير مدعومة" : ""); } for (const o of $$('#mbox [data-ps="fps"] option')) o.textContent = o.value + (capF && +o.value > capF ? " ⚠ غير مدعومة" : "");
    const last = (c.log || []).filter((x) => x.why !== "manual").pop();
    el.innerHTML = `<table class="qtab"><tr class="${S2[0]}"><td>الحالة</td><td><b>${S2[1]}</b></td></tr>${c.set ? `<tr><td>الفعلي</td><td>${c.set.w}×${c.set.h} @ ${c.set.fps || "—"} · وصل للبث ${c.fps != null ? c.fps + " إطار/ث" : "—"}</td></tr>` : ""}${c.cap ? `<tr><td>أقصى ما يدعمه الجهاز</td><td>${c.cap.w || "—"}×${c.cap.h || "—"} @ ${c.cap.fps || "—"}</td></tr>` : ""}<tr><td>آخر انقطاع</td><td>${last ? `${CAMWHY[last.why] || last.why} — ${new Date(last.at).toLocaleTimeString("ar-SA")}` : "ما فيه انقطاعات"}${c.err ? `<div class="muted">${esc(c.err)}</div>` : ""}</td></tr></table>`; }
  async function fillCamDevs(st) { const el = $("#camDevSel"); if (!el || !navigator.mediaDevices) return; let L = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter((d) => d.kind === "videoinput");
    el.innerHTML = L.map((d) => `<option value="${esc(d.deviceId)}" ${d.deviceId === st.deviceId ? "selected" : ""}>${esc(d.label || "كاميرا")}</option>`).join("") + (st.deviceId && !L.some((d) => d.deviceId === st.deviceId) ? `<option value="${esc(st.deviceId)}" selected>⚠ الجهاز المحفوظ غير موصول</option>` : ""); }
  async function camReconnect(id) { const s = ST.sources[id]; if (!s) return; const st = s.settings || (s.settings = {}), L = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter((d) => d.kind === "videoinput");
    if (st.deviceId && !L.some((d) => d.deviceId === st.deviceId)) { const lab = (CAMSTAT[id] && CAMSTAT[id].set && CAMSTAT[id].set.label) || s.name, hit = L.find((d) => d.label && (d.label === lab || d.label.startsWith(String(lab).slice(0, 12)))); // ويندوز أحياناً يغيّر معرّف الجهاز بعد إعادة التوصيل بمنفذ ثاني
      if (hit) { st.deviceId = hit.deviceId; touch(s); toast(`✓ لقينا الكاميرا «${hit.label}» على منفذ جديد`); return; } return toast("الكاميرا مو موصولة — وصّلها وانتظر ثواني (ترجع تلقائياً)"); }
    restartSrc(id); toast("🔌 جاري إعادة الاتصال بالكاميرا — البث مستمر"); }
  const RECN = {}; function onRecover(m) { const d = m.d || {}, s = ST.sources[d.id]; if (!s) return; const k = d.id + d.state, now = Date.now(); if (RECN[k] && now - RECN[k] < 8000) return; RECN[k] = now; const cam = d.type === "camera", nm = `«${s.name}»`;
    if (d.state === "lost") toast(cam ? `يا عسل، الكاميرا ${nm} فقدت الاتصال. جاري محاولة استعادتها دون إيقاف بثك.` : `التقاط ${nm} توقف — نحاول نرجعه بدون إيقاف البث.`);
    else if (d.state === "ok") toast(`✓ رجع ${nm} يشتغل${d.n ? ` (بعد ${d.n} محاولة)` : ""}.`);
    else if (d.state === "fail") toast(cam ? `ما قدرنا نرجّع الكاميرا ${nm} تلقائياً. تأكد إنها موصولة وما يستخدمها برنامج ثاني، ثم اضغط «إعادة تشغيل الكاميرا» من خصائصها. بنحاول مرة ثانية أول ما توصل أي جهاز.` : `ما لقينا ${nm} — افتح اللعبة/النافذة واضغط «إعادة تشغيل الالتقاط» أو اختر نافذة أخرى.`);
    else if (d.state === "frozen") toast(`صورة ${nm} واقفة — غالباً اللعبة/النافذة مصغّرة. ترجع أول ما تفتحها.`);
    else if (d.state === "resumed") toast(`✓ صورة ${nm} رجعت تتحرك.`);
    else if (d.state === "unstable") toast(`⚠ الكاميرا ${nm} تنقطع بشكل متكرر — وقفنا إعادة تشغيلها التلقائي حتى ما ندخل في حلقة. غالباً السبب سلك/منفذ USB أو توفير الطاقة في ويندوز أو برنامج ثاني يستخدمها. اضغط «إعادة تشغيل الكاميرا» من خصائصها بعد ما تتأكد.`); }
  const FINDING = {}; async function onFindSrc(m) { const d = m.d || {}, s = ST.sources[d.id]; if (!s || !N || FINDING[d.id] && Date.now() - FINDING[d.id] < 4000) return; FINDING[d.id] = Date.now();
    const list = await N.sources().catch(() => []), want = String((s.settings || {}).winName || s.name || "").trim(), cur = (s.settings || {}).sourceId;
    if (list.some((x) => x.id === cur)) return; // نفس النافذة موجودة — الاستعادة العادية تكفي
    const kind = s.type === "display" ? "screen" : "window", L = list.filter((x) => x.kind === kind); let hit = L.find((x) => x.name === want);
    if (!hit && kind === "window") { const app = want.split(/ [-–|] /).pop(); hit = L.find((x) => x.name.split(/ [-–|] /).pop() === app && app.length > 2); }
    if (!hit && kind === "screen") { const i = /^screen:(\d+)/.exec(cur || ""); hit = L[i ? Math.min(+i[1], L.length - 1) : 0]; }
    if (hit && hit.id !== cur) { s.settings.sourceId = hit.id; touch(s); pushStages(); toast(`✓ لقينا ${s.type === "display" ? "الشاشة" : "النافذة"} «${hit.name.slice(0, 40)}» من جديد`); } }

  /* ---------------- خصائص المصدر + التحويل ---------------- */
  function openProps(itemId, srcId) { const it = itemId ? items().find((i) => i.id === itemId) : null, s = ST.sources[srcId || (it && it.src)]; if (!s) return; const st = s.settings || (s.settings = {});
    const f = (k, lab, v, typ, ex) => `<div class="fld"><label>${lab}</label><input class="inp" data-ps="${k}" type="${typ || "text"}" value="${esc(v == null ? "" : v)}" ${ex || ""}></div>`;
    let body = f("__name", "الاسم", s.name);
    const sel = (k, lab, cur, opts, attr) => `<div class="fld"><label>${lab}</label><select class="inp" ${attr || "data-ps"}="${k}">${opts.map(([v, n]) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${n}</option>`).join("")}</select></div>`;
    const cb = (k, lab, on, attr) => `<label class="small ck"><input type="checkbox" ${attr || "data-pc"}="${k}" ${on ? "checked" : ""}> ${lab}</label>`;
    const rg = (k, lab, v, mn, mx, stp, attr) => `<div class="fld"><label>${lab} <b class="rv">${v}</b></label><input class="inp" type="range" ${attr || "data-ps"}="${k}" min="${mn}" max="${mx}" step="${stp}" value="${v}"></div>`;
    if (s.type === "text") { const FONTS = ["Alexandria", "Tajawal", "Cairo", "Almarai", "Noto Kufi Arabic", "Reem Kufi", "Amiri", "Lalezar", "Changa", "El Messiri", "Lemonada", "Rubik"];
      body += `<div class="fld"><label>النص</label><textarea class="inp" data-ps="text" rows="3" dir="auto">${esc(st.text)}</textarea></div>
      <div class="grid3">${sel("font", "نوع الخط", st.font || "Alexandria", FONTS.map((f) => [f, f]))}${f("size", "حجم الخط", st.size || 64, "number", 'min="6" max="800"')}${sel("weight", "السماكة", st.weight || 800, [[400, "عادي"], [600, "متوسط"], [800, "عريض"], [900, "عريض جداً"]])}</div>
      <p class="muted small">تكبير النص من زاوية الإطار في المعاينة يكبّر الخط نفسه. الجانبان الأيمن والأيسر يغيّرون عرض السطر (التفاف الأسطر) بدون تغيير الخط.</p>
      <h4>الألوان</h4><div class="grid3">${f("color", "اللون", st.color || "#ffffff", "color")}${cb("grad", "تدرج لوني", st.grad)}${f("color2", "اللون الثاني", st.color2 || "#ffd166", "color")}</div>${rg("gradAngle", "زاوية التدرج", st.gradAngle || 90, 0, 360, 5)}
      <h4>الحدود والظل والتوهج</h4><div class="grid3">${cb("strokeOn", "حدود الكتابة", st.stroke && st.strokeOn !== false && (st.strokeW == null ? 2 : +st.strokeW) > 0)}${f("stroke", "لون الحدود", st.stroke || "#000000", "color")}${f("strokeW", "سماكة الحدود", st.strokeW == null ? 2 : st.strokeW, "number", 'min="0" max="30"')}</div>
      <div class="grid4">${cb("shadow", "ظل", st.shadow)}${f("shColor", "لون الظل", st.shColor || "#000000", "color")}${f("shBlur", "نعومة", st.shBlur ?? 18, "number")}${f("shY", "إزاحة", st.shY ?? 4, "number")}</div>
      <div class="grid3">${cb("glow", "توهج", st.glow)}${f("glowColor", "لون التوهج", st.glowColor || "#38e0ff", "color")}${f("glowSize", "قوة التوهج", st.glowSize || 14, "number", 'min="1" max="80"')}</div>
      <h4>الخلفية</h4><div class="grid4">${cb("bgOn", "خلفية", st.bgOn)}${f("bgColor", "اللون", st.bgColor || "#000000", "color")}${f("bgOpacity", "الشفافية", st.bgOpacity ?? .6, "number", 'step=".05" min="0" max="1"')}${f("bgRadius", "استدارة", st.bgRadius || 0, "number")}</div>
      <h4>التنسيق</h4><div class="grid4">${sel("align", "المحاذاة", st.align || "center", [["right", "يمين"], ["center", "وسط"], ["left", "يسار"]])}${f("spacing", "المسافة بين الحروف", st.spacing || 0, "number", 'min="-10" max="60"')}${f("lh", "ارتفاع السطر", st.lh || 1.25, "number", 'step=".05" min=".8" max="3"')}${f("wrap", "عرض السطر (0 = تلقائي)", st.wrap || 0, "number", 'min="0" max="5000"')}</div>${cb("italic", "ميلان", st.italic)}
      <h4>الحركة</h4><div class="grid3">${sel("anim", "حركة النص", st.anim || "none", [["none", "بدون"], ["type", "كتابة متحركة"], ["marquee", "شريط متحرك"], ["pulse", "نبض"], ["float", "طفو"]])}${f("animSpeed", "السرعة", st.animSpeed || 1, "number", 'step=".1" min=".2" max="5"')}${cb("animRepeat", "تكرار الحركة", st.animRepeat !== false)}</div>
      <p class="muted small">العربي: المسافة تنطبق بين الكلمات حتى ما تتقطع الحروف.</p>`; }
    if (s.type === "browser") body += f("url", "الرابط", st.url) + `<div class="grid2">${f("bw", "عرض الصفحة", st.bw || 1280, "number")}${f("bh", "ارتفاع الصفحة", st.bh || 720, "number")}</div>`;
    if (s.type === "avatar") { const C = B6A.CH[st.char] || B6A.CH.gamer; body += `<div class="avprev">${B6A.svg(st)}</div><div class="grid3"><div class="fld"><label>الشخصية</label><select class="inp" data-ps="char">${B6A.LIST.map((k) => `<option value="${k}" ${(st.char || "gamer") === k ? "selected" : ""}>${B6A.CH[k].ar}</option>`).join("")}</select></div><div class="fld"><label>الوضع</label><select class="inp" data-ps="mode">${B6A.MODES.map(([k, n]) => `<option value="${k}" ${(st.mode || "desk") === k ? "selected" : ""}>${n}</option>`).join("")}</select></div>${f("speed", "سرعة الحركة", st.speed || 1, "number", 'step=".1" min=".3" max="3"')}</div>
      <div class="grid4">${f("hair", "لون الشعر", st.hair || C.hair, "color")}${f("cloth", "لون الملابس", st.cloth || C.cloth, "color")}${f("eye", "لون العيون", st.eye || C.eye, "color")}${f("kb", "لون الكيبورد", st.kb || "#111827", "color")}</div>
      <div class="cwrow"><label class="small"><input type="checkbox" data-pc="headset" ${(st.headset != null ? st.headset : C.headset) ? "checked" : ""}> سماعة الرأس</label><label class="small"><input type="checkbox" data-pc="celebrate" ${st.celebrate !== false ? "checked" : ""}> احتفال عند الدعم والمتابعة</label><label class="small"><input type="checkbox" data-pc="eco" ${st.eco ? "checked" : ""}> الوضع الاقتصادي (أخف على الجهاز)</label></div>
      <p class="muted small">الخلفية شفافة. تتحرك مع الكيبورد والماوس وصوت المايك والدعم. ما تُسجّل أي ضغطة — نستخدم عددها فقط ومحلياً. ${N && N.avInput ? "" : "التفاعل مع الكيبورد والماوس أثناء اللعب يحتاج برنامج B6O6 Studio."}</p>`; }
    if (s.type === "blur") body += `<div class="grid3"><div class="fld"><label>النوع</label><select class="inp" data-ps="mode">${[["blur", "تغبيش"], ["solid", "لون"], ["image", "صورة"]].map(([k, n]) => `<option value="${k}" ${(st.mode || "blur") === k ? "selected" : ""}>${n}</option>`).join("")}</select></div>${f("strength", "قوة التغبيش", st.strength || 28, "number")}${f("radius", "استدارة الزوايا", st.radius || 0, "number")}</div><div class="grid2">${f("color", "اللون", st.color || "#0b0f19", "color")}<div class="fld"><label>الصورة</label><button class="btn" data-blurimg="${s.id}">${st.path ? "تغيير الصورة" : "اختيار صورة"}</button></div></div><p class="muted small">التغبيش يطبّق فقط على المنطقة اللي تحددها. حرّكها وكبّرها بالماوس.</p>`;
    if (s.type === "bg") body += `<div class="fld"><label>النمط</label><select class="inp" data-ps="preset">${Object.entries(BG_PRESETS).map(([k, v]) => `<option value="${k}" ${st.preset === k ? "selected" : ""}>${v.ar}</option>`).join("")}</select></div>${f("speed", "سرعة الحركة (ث)", st.speed || 12, "number")}`;
    if (s.type === "video") body += `<label class="small"><input type="checkbox" data-pc="loop" ${st.loop !== false ? "checked" : ""}> تكرار</label>`;
    if (s.type === "camera") body += `<label class="small"><input type="checkbox" data-pc="mirror" ${st.mirror ? "checked" : ""}> عكس الصورة (مرآة)</label>
      <h4>📷 الكاميرا</h4><div id="camStat" data-cs="${s.id}" class="small"></div>
      <div class="grid3"><div class="fld"><label>الجهاز</label><select class="inp" data-ps="deviceId" id="camDevSel"><option value="${esc(st.deviceId || "")}">…</option></select></div>${sel("res", "الدقة", st.res || "1920x1080", ["3840x2160", "2560x1440", "1920x1080", "1280x720", "960x540", "640x360"].map((r) => [r, r]))}${sel("fps", "الإطارات", st.fps || 30, [24, 25, 30, 50, 60].map((r) => [r, r]))}</div>
      <p class="muted small">تغيير الجهاز أو الدقة أو الإطارات يعيد تشغيل الكاميرا مرة وحدة. اللي ما يدعمه جهازك فعلياً يتعلّم عليه ⚠. صيغة الفيديو (MJPEG/YUY2/NV12) يختارها تعريف الكاميرا تلقائياً ولا يسمح محرك الالتقاط باختيارها يدوياً.</p>
      <div class="grid3"><button class="btn" data-camrefresh="1">🔄 تحديث قائمة الكاميرات</button><button class="btn" data-camrecon="${s.id}">🔌 إعادة الاتصال بالجهاز</button><button class="btn" data-camfb="${s.id}">🖼 ${st.fbPath ? "تغيير" : "اختيار"} صورة بديلة وقت الانقطاع</button></div>${st.fbPath ? `<p class="small">الصورة البديلة: ${esc(st.fbPath.split(/[\\/]/).pop())} <button class="ib sm" data-camfbx="${s.id}" title="إزالة">✕</button></p>` : `<p class="muted small">اختياري: بدل الشاشة السوداء لو انقطعت الكاميرا، تنعرض الصورة لين ترجع. ما تأثر على اللعبة أو الصوت أو بقية المصادر.</p>`}`;
    if (["camera", "display", "window", "game", "image", "gif", "video"].includes(s.type)) { const fx = st.fx || {}, ck = fx.chroma || {};
      body += `<h4>الصورة</h4><div class="grid3">${rg("bright", "السطوع", fx.bright ?? 1, 0, 2, .05, "data-fx")}${rg("contrast", "التباين", fx.contrast ?? 1, 0, 2, .05, "data-fx")}${rg("sat", "تشبع الألوان", fx.sat ?? 1, 0, 2, .05, "data-fx")}</div>
      <div class="grid3">${rg("sharp", "الحدة", fx.sharp || 0, 0, 5, 1, "data-fx")}${cb("flipH", "عكس أفقي", fx.flipH, "data-fxb")}${cb("flipV", "عكس رأسي", fx.flipV, "data-fxb")}</div>
      <h4>الشكل والإطار</h4><div class="grid4">${sel("shape", "الشكل", fx.shape || "rect", [["rect", "مستطيل"], ["round", "زوايا دائرية"], ["square", "مربع"], ["circle", "دائري"]], "data-fx")}${f("radius", "الاستدارة", fx.radius || 24, "number", 'data-fxn="1" min="0" max="400"').replace('data-ps="radius"', 'data-fx="radius"')}${f("borderW", "سماكة الإطار", fx.borderW || 0, "number").replace('data-ps="borderW"', 'data-fx="borderW"')}${f("borderColor", "لون الإطار", fx.borderColor || "#ffffff", "color").replace('data-ps="borderColor"', 'data-fx="borderColor"')}</div>
      <h4>إزالة الخلفية الخضراء (Chroma Key)</h4><div class="grid4">${cb("on", "تفعيل", ck.on, "data-ck")}${f("color", "لون الخلفية", ck.color || "#00ff00", "color").replace('data-ps="color"', 'data-ck="color"')}${rg("sim", "التشابه", ck.sim ?? .4, 0, 1, .01, "data-ck")}${rg("smooth", "النعومة", ck.smooth ?? .08, 0, 1, .01, "data-ck")}</div>${rg("spill", "إزالة انعكاس اللون", ck.spill ?? .1, 0, 1, .01, "data-ck")}`; }
    if (s.type === "mic") body += `<label class="small"><input type="checkbox" data-pc="ns" ${st.ns ? "checked" : ""}> إزالة الضوضاء</label>`;
    const UW = s.type === "plugin" && (ST.plugins.widgets || []).find((x) => x.id === st.wid && x.type === "uchat");
    if (UW) { const w = UW, U = (k, lab, v, typ, ex) => f(k, lab, v, typ, ex).replace(`data-ps="${k}"`, `data-uc="${k}"`), UCD = [["glass", "زجاجي"], ["neon", "نيون"], ["royal", "ملكي"], ["gaming", "قيمنق"], ["floating", "عائم"], ["minimal", "بسيط"], ["cyber", "سايبر"], ["diamond", "ألماسي"], ["saudi", "سعودي"], ["b6o6", "بطوط"], ["bubble", "فقاعات"], ["fire", "ناري"], ["space", "فضائي"], ["gold", "ذهبي"], ["ocean", "محيط"], ["aurora", "شفق"], ["hud", "HUD"], ["desert", "صحراوي"], ["ice", "جليدي"]];
      body += `<h4>💬 شات المشاهدين داخل البث</h4><p class="muted small">يظهر للمشاهدين في البث الفعلي (تيك توك ويوتيوب وكيك وتويتش حسب حساباتك المربوطة). حرّكه وكبّره بالماوس من المعاينة.</p>
      <div class="grid3">${sel("design", "الشكل", w.design || "glass", UCD, "data-uc")}${sel("font", "نوع الخط", w.font || "", [["", "تلقائي"], ["Alexandria", "Alexandria"], ["Tajawal", "Tajawal"], ["Cairo", "Cairo"], ["Almarai", "Almarai"], ["Changa", "Changa"]], "data-uc")}${rg("fontScale", "حجم الخط", w.fontScale || 1, .5, 3, .05, "data-uc")}</div>
      <div class="grid4">${U("textColor", "لون الكتابة", w.textColor || "#ffffff", "color")}${U("nameColor", "لون الأسماء", w.nameColor || "#ffd166", "color")}${cb("showAv", "صور الحسابات", w.showAv !== false, "data-ucb")}${rg("avSize", "حجم الصور", w.avSize || 2, .6, 4, .1, "data-uc")}</div>
      <div class="grid4">${cb("ucMsgBg", "خلفية الرسائل", w.ucMsgBg !== false, "data-ucb")}${rg("bgOpacity", "شفافية الخلفية", w.bgOpacity ?? .55, 0, 1, .05, "data-uc")}${rg("gap", "المسافة بين الرسائل", w.gap ?? 6, 0, 40, 1, "data-uc")}${rg("max", "عدد الرسائل", w.max || 8, 1, 30, 1, "data-uc")}</div>
      <div class="grid4">${rg("holdSec", "مدة بقاء الرسالة (0 = دائماً)", w.holdSec || 0, 0, 120, 1, "data-uc")}${rg("ucSpeed", "سرعة الظهور", w.ucSpeed || 1, .25, 3, .05, "data-uc")}${sel("dir", "اتجاه الظهور", w.dir || "bottom", [["bottom", "من الأسفل"], ["top", "من الأعلى"]], "data-uc")}${sel("enter", "حركة الدخول", w.enter || "right", [["right", "من اليمين"], ["left", "من اليسار"], ["fade", "ظهور تدريجي"], ["bottom", "انزلاق للأعلى"], ["pop", "تكبير خفيف"], ["neon", "نيون"], ["none", "بدون"]], "data-uc")}</div>
      <div class="grid4">${sel("ucExit", "حركة الخروج", w.ucExit || "fade", [["fade", "اختفاء تدريجي"], ["slide", "انزلاق"], ["shrink", "انكماش"], ["none", "بدون"]], "data-uc")}${cb("showLogo", "شعار المنصة", w.showLogo !== false, "data-ucb")}${cb("highlight", "تمييز الرسائل المهمة والداعمين", w.highlight !== false, "data-ucb")}${cb("showName", "أسماء المشاهدين", w.showName !== false, "data-ucb")}</div>
      ${it ? cb("__hide", "إخفاء الشات من البث", it.hidden, "data-ucb") : ""}`; }
    if (s.type === "plugin") body += `<p class="muted small">إضافة من بطوط ستريم: البيانات حية من حسابك. ${st.lid ? "مرتبطة بعنصر في تخطيطك — أي تعديل في المنصة يظهر هنا تلقائياً." : "تقدر تغيّر التصميم من مكتبة الإضافات."}</p><button class="btn" data-reload="${s.id}">تحديث الإضافة</button> <button class="btn" data-libfor="${s.id}">تغيير التصميم</button>`;
    if (["display", "window", "game"].includes(s.type) && N) body += `<button class="btn" data-recap="${s.id}">اختيار ${s.type === "display" ? "شاشة" : "نافذة"} أخرى</button>`;
    if (["camera", "display", "window", "game"].includes(s.type) && N) body += ` <button class="btn" data-restart="${s.id}" title="يعيد الاتصال بالجهاز بدون إيقاف البث أو إغلاق البرنامج">🔄 إعادة تشغيل ${s.type === "camera" ? "الكاميرا" : "الالتقاط"}</button>${s.type === "game" ? `<p class="muted small">لو صورة اللعبة سوداء: شغّل اللعبة بوضع Borderless أو Windowed (وضع ملء الشاشة الحصري في بعض الألعاب يمنع التقاط النافذة). البديل المدعوم: «التقاط الشاشة» للشاشة اللي عليها اللعبة. لو صغّرت اللعبة تتوقف صورتها وترجع أول ما ترجع للعبة.</p>` : ""}`;
    if (it) body += `<h4 style="margin:14px 0 6px">التحويل</h4><div class="grid4">${f("@x", "X", it.x, "number")}${f("@y", "Y", it.y, "number")}${f("@w", "العرض", it.w, "number")}${f("@h", "الارتفاع", it.h, "number")}</div><div class="grid4">${f("@rot", "تدوير°", it.rot, "number")}${f("@opacity", "الشفافية", it.opacity, "number", 'step=".05" min="0" max="1"')}<div class="fld"><label>الملاءمة</label><select class="inp" data-pi="fit">${[["fill", "تمديد"], ["contain", "احتواء"], ["cover", "تغطية"]].map(([k, n]) => `<option value="${k}" ${it.fit === k ? "selected" : ""}>${n}</option>`).join("")}</select></div></div>
      <div class="grid4">${["l", "t", "r", "b"].map((k) => f("@crop." + k, "قص " + { l: "يسار", t: "أعلى", r: "يمين", b: "أسفل" }[k] + " %", Math.round(it.crop[k] * 100), "number", 'min="0" max="90"')).join("")}</div>
      <div class="row" style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-tx="full">ملء الشاشة</button><button class="btn" data-tx="fit">احتواء</button><button class="btn" data-tx="center">توسيط</button><button class="btn" data-tx="reset">إلغاء القص والتدوير</button></div><p class="muted small">في المعاينة: اسحب للتحريك، الزوايا للتحجيم (Shift حر)، الدائرة للتدوير، Alt مع الحواف للقص، والأسهم للتحريك الدقيق.</p>`;
    modal(`<div class="mh"><h3>${ICON[(SOURCE_TYPES[s.type] || {}).icon] || ""} خصائص ${esc(s.name)}</h3><button class="ib" data-close>✕</button></div>${body}`, "sm");
    if (s.type === "camera") setTimeout(() => { fillCamDevs(st); paintCamStat(); }, 0);
    const box = $("#mbox"), onIn = (e) => { const el = e.target, k = el.dataset.ps, pc = el.dataset.pc, pi = el.dataset.pi, d = el.dataset; if (el.type === "range") { const rv = el.parentElement.querySelector(".rv"); if (rv) rv.textContent = el.value; }
      if (d.fx || d.fxb || d.ck) { const fx = st.fx || (st.fx = {}); if (d.fx) { fx[d.fx] = el.type === "range" || el.type === "number" ? +el.value : el.value; if (d.fx === "shape" && it && (el.value === "circle" || el.value === "square")) { const m = Math.min(it.w, it.h); it.w = it.h = m; it.fit = "cover"; touch(scene()); drawSel(); } }
        else if (d.fxb) fx[d.fxb] = el.checked; else { const c = fx.chroma || (fx.chroma = {}); c[d.ck] = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value; } touch(s); return; }
      if (d.uc || d.ucb) { if (d.ucb === "__hide") { it.hidden = el.checked; touch(scene()); renderSources(); return; } const w = UW; if (d.uc) w[d.uc] = el.type === "range" || el.type === "number" ? +el.value : el.value; else w[d.ucb] = el.checked; ucChanged(s.id); return; }
      if (k === "__name") s.name = el.value.slice(0, 60); else if (k === "text" && s.type === "text") st.text = el.value; else if (k && k.startsWith("@")) { const kk = k.slice(1); if (kk.startsWith("crop.")) it.crop[kk.slice(5)] = clamp((+el.value || 0) / 100, 0, .9); else it[kk] = +el.value; touch(scene()); drawSel(); }
      else if (k) st[k] = el.type === "number" ? +el.value : el.value; else if (pc) st[pc] = el.checked; else if (pi) { it[pi] = el.value; touch(scene()); }
      touch(s); renderSources(); renderMixer(); if (s.type === "avatar") { const pv = $("#mbox .avprev"); if (pv) { pv.innerHTML = B6A.svg(st); B6A.animate(pv.firstChild, { force: true }); } } };
    box.oninput = onIn; box.onchange = onIn;
    box.onclick = (e) => { const d = e.target.dataset; if (d.reload) stageAll("reloadSource", { id: d.reload }); if (d.restart) { restartSrc(d.restart); toast("🔄 جاري إعادة التشغيل — البث مستمر"); }
      if (d.camrefresh) { fillCamDevs(st); toast("تم تحديث قائمة الكاميرات"); }
      if (d.camrecon) camReconnect(d.camrecon);
      if (d.camfb && N) N.pickFile("image").then((f) => { if (f) { st.fbPath = f; touch(s); openProps(SEL, s.id); } });
      if (d.blurimg && N) N.pickFile("image").then((p) => { if (p) { st.path = p; st.mode = "image"; touch(s); pushStages(); openProps(SEL, s.id); } });
      if (d.camfbx) { delete st.fbPath; touch(s); openProps(SEL, s.id); } if (d.libfor) openLib(d.libfor); if (d.recap) pickCapture(s.type, s);
      if (d.tx && it) { const c = ST.canvases[CV]; if (d.tx === "full") Object.assign(it, { x: 0, y: 0, w: c.w, h: c.h }); if (d.tx === "fit") Object.assign(it, fitRect(it.w, it.h, c.w, c.h, "contain")); if (d.tx === "center") { it.x = Math.round((c.w - it.w) / 2); it.y = Math.round((c.h - it.h) / 2); } if (d.tx === "reset") { it.rot = 0; it.crop = { l: 0, t: 0, r: 0, b: 0 }; } touch(scene()); drawSel(); openProps(itemId, srcId); } }; }
  // إعدادات الشات تُحفظ في حسابك ثم تُعاد تحميل الإضافة في المعاينة والبث معاً
  function ucChanged(srcId) { dirty = true; clearTimeout(ucChanged.t); ucChanged.t = setTimeout(async () => { await save(); stageAll("reloadSource", { id: srcId }); }, 500); }
  const stageAll = (ty, d) => { for (const cv of cvOn()) { stageSend(cv, "program", ty, d); if (studio) stageSend(cv, "preview", ty, d); } };

  /* ---------------- إضافات بطوط ستريم (مكتبة) ---------------- */
  let CAT = null;
  const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  const ovBase = () => "/overlay/" + encodeURIComponent(SES.overlayToken);
  async function openLib(replaceSrc) { if (!CAT) CAT = await (await fetch("catalog.json")).json(); if (!ME) ME = await (await api("/api/me")).json().catch(() => ({}));
    const mine = []; for (const l of ME.layouts || []) for (const w of l.widgets || []) mine.push({ l, w });
    modal(`<div class="mh"><h3>✦ إضافات بطوط ستريم <span class="muted small">— اختر التصميم واضغط «إضافة للبث»، بدون نسخ روابط</span></h3><button class="ib" data-close>✕</button></div>
     <div class="lib"><nav class="libnav" id="libnav"><div class="sep">من تخطيطاتك في المنصة</div><button data-lt="mine">عناصري الحالية (${mine.length})</button><div class="sep">الإضافات</div>${CAT.plugins.filter((p) => !p.more).map((p) => `<button data-lt="${p.id}">${esc(p.ar)}${p.designs.length ? ` <small class="muted">${p.designs.length}</small>` : ""}</button>`).join("")}<div class="sep">كل الإضافات</div>${CAT.plugins.filter((p) => p.more).map((p) => `<button data-lt="${p.id}">${esc(p.ar)}</button>`).join("")}</nav><div class="dgrid" id="dgrid"></div></div>`);
    const show = (id) => { $$("#libnav button").forEach((b) => b.classList.toggle("on", b.dataset.lt === id)); const g = $("#dgrid");
      if (id === "mine") g.innerHTML = mine.map(({ l, w }) => card(`${ovBase()}?layout=${encodeURIComponent(l.id)}&only=${encodeURIComponent(w.id)}`, `${esc(w.name || w.type)} <small class="muted">— ${esc(l.name)}</small>`, `data-addmine="${esc(l.id)}|${esc(w.id)}"`, true)).join("") || `<p class="muted">ما عندك عناصر في تخطيطاتك بعد.</p>`;
      else { const p = CAT.plugins.find((x) => x.id === id), ds = p.designs.length ? p.designs : [{ id: "", name: "التصميم الافتراضي" }]; const cv = CV === "v" ? "vertical" : "horizontal";
        g.innerHTML = ds.map((d) => card(`${ovBase()}?layout=studio&only=pv_studio&cv=${cv}&pw=${encodeURIComponent(b64(wOf(p, d, "pv_studio")))}`, esc(d.name), `data-addp="${p.id}" data-d="${esc(d.id)}"`)).join(""); }
      lazy(); };
    const card = (src, title, attr, mine) => `<div class="dcard"><div class="pv"><iframe data-src="${src}" loading="lazy"></iframe></div><div class="ft"><span>${title}</span><button class="btn gold" ${attr}>إضافة للبث</button></div></div>`;
    $("#libnav").onclick = (e) => { const b = e.target.closest("[data-lt]"); if (b) show(b.dataset.lt); };
    $("#dgrid").onclick = async (e) => { const a = e.target.closest("[data-addp],[data-addmine]"); if (!a) return;
      if (a.dataset.addmine) { const [lid, wid] = a.dataset.addmine.split("|"); const m = mine.find((x) => x.w.id === wid); const sz = pxOf(m.w, m.l); addPlugin({ lid, wid, type: m.w.type }, m.w.name || m.w.type, sz, replaceSrc); }
      else { const p = CAT.plugins.find((x) => x.id === a.dataset.addp), d = p.designs.find((x) => x.id === a.dataset.d) || {}; const w = wOf(p, d, "w_" + uid("s").slice(2)); ST.plugins.widgets.push(w);
        dirty = true; await save(); addPlugin({ wid: w.id, type: w.type, global: !!p.global }, p.ar + (d.name ? " — " + d.name : ""), p.size, replaceSrc); }
      closeModal(); toast("تمت الإضافة للبث ✓"); };
    show(replaceSrc ? "topLikes" : "mine"); }
  function wOf(p, d, id) { const w = { id, type: p.type, ...p.base, x: 0, y: 0, w: 1, h: 1, visible: true }; if (p.field && d.id) w[p.field] = d.id; return w; }
  function pxOf(w, l) { const C = { vertical: [1080, 1920], horizontal: [1920, 1080], square: [1080, 1080], hd: [1280, 720], hdv: [720, 1280] }[l.canvas] || [1080, 1920]; return [Math.max(80, Math.round(w.w * C[0])), Math.max(60, Math.round(w.h * C[1]))]; }
  async function addChat() { if (!CAT) CAT = await (await fetch("catalog.json")).json(); const p = CAT.plugins.find((x) => x.id === "uchat"), d = p.designs[0] || {};
    const w = { ...wOf(p, d, "w_" + uid("s").slice(2)), fontScale: 1, bgOpacity: .55, max: 8, holdSec: 0, showAv: true, showLogo: true, enter: "right", dir: "bottom" }; ST.plugins.widgets.push(w); dirty = true; await save();
    const src = addSource("plugin", "شات المشاهدين", { wid: w.id, type: "uchat", bw: p.size[0], bh: p.size[1] }, p.size); const it = items().find((i) => i.src === src.id), c = ST.canvases[CV];
    // الطولي: يسار منتصف الشاشة (بعيد عن أزرار وتعليقات تيك توك)، العرضي: يمين الشاشة
    if (it) { if (CV === "v") Object.assign(it, { x: 30, y: Math.round(c.h * .36) }); else Object.assign(it, { x: c.w - it.w - 40, y: Math.round((c.h - it.h) / 2) }); touch(scene()); }
    closeModal(); toast("💬 تمت إضافة شات المشاهدين للبث"); openProps(it && it.id); }
  /** b6o6studio://add?lid=…&wid=… — إضافة عنصر من تخطيطات المنصة كمصدر (مثل الأذكار الذكية) بضغطة زر */
  async function onDeepLink(link) { const m = /^b6o6studio:\/\/([a-z-]+)\/?\?(.*)$/i.exec(String(link || "")); if (!m) return; const q = new URLSearchParams(m[2]);
    if (m[1].toLowerCase() !== "add") return; const lid = q.get("lid"), wid = q.get("wid"); if (!lid || !wid) return;
    ME = await (await api("/api/me")).json().catch(() => ME || {}); const l = (ME.layouts || []).find((x) => x.id === lid), w = l && (l.widgets || []).find((x) => x.id === wid);
    if (!w) return toast("ما لقينا العنصر في تخطيطاتك — احفظ تعديلاتك في المنصة وجرب مرة ثانية");
    const ex = Object.values(ST.sources).find((s) => s.type === "plugin" && s.settings && s.settings.lid === lid && s.settings.wid === wid);
    if (ex && (scene().items[CV] || []).some((i) => i.src === ex.id)) return toast("✓ " + (w.name || "العنصر") + " موجود في المشهد");
    addPlugin({ lid, wid, type: w.type }, w.name || w.type, pxOf(w, l)); toast("✅ تمت إضافة " + (w.name || "العنصر") + " — حرّكه وكبّره بالماوس"); }
  function addPlugin(st, name, size, replaceSrc) { const [bw, bh] = size || [800, 400]; const settings = { ...st, bw, bh };
    if (replaceSrc && ST.sources[replaceSrc]) { const s = ST.sources[replaceSrc]; s.settings = settings; s.name = name; touch(s); renderAll(); return; }
    addSource("plugin", name, settings, [bw, bh]); }
  function lazy() { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const f = e.target; if (!f.src) f.src = f.dataset.src; const k = f.parentElement.clientWidth / 1280; f.style.transform = `scale(${k})`; io.unobserve(f); } }), { root: $("#dgrid") }); $$("#dgrid iframe").forEach((f) => io.observe(f)); }
  $("#openLib").onclick = () => openLib();

  /* ---------------- المكسر ---------------- */
  function audioSources() { const used = new Set(); for (const s of ST.scenes) for (const k of ["h", "v"]) for (const i of s.items[k] || []) used.add(i.src);
    return Object.values(ST.sources).filter((s) => { const T = SOURCE_TYPES[s.type]; return T && T.audio && (T.global ? !s.off : used.has(s.id)); }); }
  function renderMixer() { const A = ST.audio; const L = audioSources();
    $("#chans").innerHTML = L.map((s) => { const a = A[s.id] || {}; return `<div class="ch" data-ch="${s.id}"><div class="nm" title="${esc(s.name)}">${ICON[SOURCE_TYPES[s.type].icon]} ${esc(s.name)}</div><div class="meter"><i></i><b></b></div>
      <div class="row"><input type="range" min="0" max="1.6" step=".01" value="${a.vol == null ? 1 : a.vol}" data-vol="${s.id}"><span class="db">${dbOf(a.vol == null ? 1 : a.vol)}</span></div>
      <div class="row"><button class="tg ${a.mute ? "on" : ""}" data-mute="${s.id}">كتم</button><button class="tg mon ${a.mon ? "on" : ""}" data-mon="${s.id}" title="سماع في السماعة">مراقبة</button><button class="tg pro" data-flt="${s.id}">فلاتر</button></div></div>`; }).join("")
      + `<div class="ch" data-ch="__master"><div class="nm">🎚 الصوت النهائي (Master)</div><div class="meter"><i></i><b></b></div><div class="row"><input type="range" min="0" max="1.6" step=".01" value="${A.master && A.master.vol != null ? A.master.vol : 1}" data-vol="master"><span class="db">${dbOf(A.master && A.master.vol != null ? A.master.vol : 1)}</span></div></div>`
      + (L.length ? "" : `<p class="muted small" style="align-self:center">أضف ميكروفون أو صوت الكمبيوتر من ＋</p>`); }
  const dbOf = (v) => (v <= 0.0001 ? "-∞" : (20 * Math.log10(v)).toFixed(1)) + " dB";
  function paintMeters() { for (const el of $$(".ch")) { const m = METERS[el.dataset.ch]; const i = $(".meter i", el), b = $(".meter b", el); if (!m) { i.style.width = "0"; continue; } const pct = (db) => clamp((db + 60) / 60, 0, 1) * 100; i.style.width = pct(m.rms) + "%"; b.style.insetInlineStart = pct(m.peak) + "%"; el.style.setProperty("--lv", (pct(m.rms) / 100).toFixed(3)); el.style.setProperty("--pk", (pct(m.peak) / 100).toFixed(3)); } }
  $("#chans").addEventListener("input", (e) => { const id = e.target.dataset.vol; if (!id) return; const v = +e.target.value; if (id === "master") ST.audio.master = { ...(ST.audio.master || {}), vol: v }; else ST.audio[id] = { ...(ST.audio[id] || {}), vol: v }; e.target.nextElementSibling.textContent = dbOf(v); sendAudio(); });
  $("#chans").addEventListener("click", (e) => { const d = e.target.dataset; const id = d.mute || d.mon || d.flt; if (!id) return; const a = ST.audio[id] = ST.audio[id] || {};
    if (d.mute) a.mute = !a.mute; if (d.mon) a.mon = !a.mon; if (d.flt) return openFilters(id); e.target.classList.toggle("on"); sendAudio(); });
  function sendAudio() { ST.u = Date.now(); for (const cv of cvOn()) stageSend(cv, "program", "audio", ST.audio); if (N) N.config({ audioSync: syncCfg() }); dirty = true; clearTimeout(touch.t); touch.t = setTimeout(save, 900); }
  /* ---------------- مزامنة الصوت والصورة ---------------- */
  function openSync() { const A = ST.audioSync = ST.audioSync || { auto: true, offset: 0 }, L = audioSources();
    const row = (s) => `<div class="grid2" style="align-items:end"><div class="small">${ICON[SOURCE_TYPES[s.type].icon]} ${esc(s.name)}</div><div class="fld"><label>فرق التوقيت (ms)</label><input class="inp" type="number" step="10" min="-1000" max="2000" data-sync="${s.id}" value="${+((ST.audio[s.id] || {}).sync || 0)}"></div></div>`;
    modal(`<div class="mh"><h3>⏱ مزامنة الصوت والصورة</h3><button class="ib" data-close>✕</button></div>
      <div id="syncLive" class="ai"></div>
      <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="syncAuto" ${A.auto !== false ? "checked" : ""}> مزامنة تلقائية — لما الكاميرا أبطأ من المايك (قياس فعلي) يتأخر الصوت بنفس الفرق فقط، وبحد 200ms. ما يضيف شي لو الصوت أصلاً متأخر</label>
      <label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="syncRaw" ${A.raw ? "checked" : ""}> اختبار الصوت الخام (Raw Audio Test) — بدون إزالة ضوضاء ولا بوابة ولا ضاغط ولا محدّد ولا مزامنة، لتحديد مصدر أي مشكلة</label>
      <div class="fld"><label>مزامنة يدوية لكل البث (ms) — موجب = تأخير الصوت، سالب = تقديم الصوت (بحدود التعويض الموجود)</label><input class="inp" type="number" step="10" min="-1000" max="2000" id="syncOff" value="${+A.offset || 0}"></div>
      <h4>لكل مصدر</h4><p class="muted small">الميكروفون، صوت الكمبيوتر/اللعبة/الديسكورد (يجون من «صوت الكمبيوتر»)، الأليرتات، الدونيشن والمساعد الصوتي (داخل الإضافات)، والفيديو. القيم تنطبق فوراً أثناء البث.</p>${L.map(row).join("") || `<p class="muted small">ما فيه مصادر صوت في المشاهد.</p>`}
      <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn gold" id="syncTest">🎯 اختبار مزامنة الصوت</button><button class="btn" id="syncClip">⏺ تسجيل مقطع تجريبي 10 ث</button><button class="btn" id="syncReset">استعادة الوضع الافتراضي</button></div><div id="syncRes" class="ai" style="margin-top:8px"></div>
      <p class="muted small">الاختبار يعرض وميض ونغمة بنفس اللحظة ويسجّلها بمحرك البث نفسه، ثم يقيس الفرق من الملف المسجّل (دقة القياس إطار واحد). يحتاج البث يكون متوقف. للتأكد من الكاميرا والمايك: سجّل مقطع 10 ثواني وأنت تصفّق أمام الكاميرا وراجعه.</p>`, "wide");
    const live = () => { const el = $("#syncLive"); if (!el) { clearInterval(openSync.t); return; } const y = STATS && STATS.sync; if (!y) { el.innerHTML = `<div class="it w">${WEB ? "المزامنة تشتغل داخل برنامج B6O6 Studio." : "…"}</div>`; return; }
      el.innerHTML = `<table class="qtab"><tr><td>زمن الكاميرا المقاس</td><td><b>${y.cam != null ? y.cam + " ms" : "غير متاح (ما فيه كاميرا أو ما يدعم القياس)"}</b></td></tr><tr><td>زمن المايك المقاس</td><td><b>${y.mic != null ? y.mic + " ms" : "غير متاح"}</b></td></tr><tr><td>التعويض التلقائي</td><td><b>${y.auto ? y.autoMs + " ms" : "متوقف"}</b></td></tr><tr><td>التأخير المطبّق على الصوت</td><td><b>${y.applied} ms</b>${y.raw ? " (الوضع الخام)" : ""}</td></tr>${y.skew != null ? `<tr class="${Math.abs(y.skew) > 40 ? "w" : "g"}"><td>فرق الصوت عن الصورة في البث الحالي</td><td><b>${y.skew} ms</b></td></tr><tr><td>طابور الصوت في المحرك</td><td><b>${y.queue} ms</b></td></tr><tr><td>تصحيحات (الصوت ما ينلمس)</td><td><b>الصورة: تكرار ${y.vDup} · تخطي ${y.vSkip} إطار · صمت عند انقطاع المكسر ${y.silence} ms</b></td></tr>` : ""}</table>
        <h4>مسار الصوت</h4><table class="qtab"><tr><td>الالتقاط (المايك)</td><td><b>${y.mic != null ? y.mic + " ms" : "غير مقاس"}</b></td></tr><tr><td>المعالجة والفلاتر والدمج</td><td><b>≈ 3 ms</b> (128 عينة)</td></tr><tr><td>النقل للمحرك</td><td><b>20 ms</b> قطع ثابتة</td></tr><tr><td>طابور المحرك</td><td><b>${y.queue != null ? y.queue + " ms" : "—"}</b></td></tr><tr><td>ترميز AAC</td><td><b>≈ 21 ms</b> (1024 عينة)</td></tr><tr><td>الإرسال واستقبال المشاهد</td><td><b>غير مقاس من جهازك</b> — الصوت والصورة يمشون مع بعض بنفس الملف</td></tr></table>`; };
    live(); clearInterval(openSync.t); openSync.t = setInterval(live, 1000);
    const mb = $("#mbox"); mb.onchange = (e) => { const t = e.target; if (t.id === "syncRaw") { A.raw = t.checked; touch(); toast(A.raw ? "🎙 الصوت الخام مفعّل — جرّب وبعدين فعّل الفلاتر وحدة وحدة" : "رجعت الفلاتر والمزامنة"); } else if (t.id === "syncAuto") A.auto = t.checked; else if (t.id === "syncOff") A.offset = clamp(+t.value || 0, -1000, 2000); else if (t.dataset.sync) { const a = ST.audio[t.dataset.sync] = ST.audio[t.dataset.sync] || {}; a.sync = clamp(+t.value || 0, -1000, 2000); } else return; sendAudio(); };
    mb.onclick = async (e) => { const t = e.target; if (t.closest("[data-close]")) { clearInterval(openSync.t); return; }
      if (t.id === "syncReset") { A.auto = true; A.offset = 0; for (const k of Object.keys(ST.audio)) if (ST.audio[k] && ST.audio[k].sync) ST.audio[k].sync = 0; sendAudio(); openSync(); toast("تمت استعادة الوضع الافتراضي"); }
      if (t.id === "syncTest") { if (!N || !N.syncTest) return toast("الاختبار يشتغل داخل برنامج B6O6 Studio"); const R = $("#syncRes"); t.disabled = true; R.innerHTML = `<div class="it">⏳ جاري الاختبار (10 ثواني تقريباً)… لا تقفل البرنامج</div>`;
        const r = await N.syncTest({ n: 6, every: 1000 }); t.disabled = false; if (!r || !r.ok) { R.innerHTML = `<div class="it e">${esc((r && r.error) || "تعذّر الاختبار")}</div>`; return; }
        const good = Math.abs(r.engine) <= 40; R.innerHTML = `<div class="it ${good ? "g" : "w"}"><b>فرق محرك البث: ${r.engine > 0 ? "+" : ""}${r.engine} ms</b> ${good ? "✓ متزامن (الهدف ≤ 40ms)" : "— أكثر من 40ms"}<br><span class="small">القياسات: ${r.offsets.map((x) => (x > 0 ? "+" : "") + x).join("، ")} ms · التعويض المطبّق ${r.applied} ms · دقة القياس ±${Math.round(r.resMs / 2)} ms</span></div><button class="btn sm" data-showf="${esc(r.file)}">فتح المقطع</button>`; }
      if (t.dataset.showf) N.showFile(t.dataset.showf);
      if (t.id === "syncClip") { if (!N) return toast("التسجيل يشتغل داخل برنامج B6O6 Studio"); if (LIVE.recording) return toast("فيه تسجيل شغّال"); t.disabled = true; const r = await N.record(true); if (r && !r.ok) { t.disabled = false; return toast(r.error || "تعذّر التسجيل"); } toast("⏺ صفّق أمام الكاميرا وتكلم… 10 ثواني"); setTimeout(async () => { await N.record(false); t.disabled = false; toast("✓ انحفظ المقطع — افتحه وراجع الصوت مع الصورة"); setTimeout(() => N.openRec && N.openRec(), 1500); }, 10000); } }; }
  function openFilters(id) { const s = ST.sources[id], a = ST.audio[id] = ST.audio[id] || {}; a.gate = a.gate || { on: false, th: -45 }; a.comp = a.comp || { on: false, th: -18, ratio: 4 }; a.lim = a.lim || { on: true, th: -1 };
    modal(`<div class="mh"><h3>فلاتر الصوت — ${esc(s.name)}</h3><button class="ib" data-close>✕</button></div>
      ${s.type === "mic" ? `<label class="small"><input type="checkbox" data-fns ${s.settings.ns ? "checked" : ""}> إزالة الضوضاء (Noise Suppression)</label><p></p>` : ""}
      <div class="fld"><label><input type="checkbox" data-fo="gate" ${a.gate.on ? "checked" : ""}> بوابة الضوضاء (Noise Gate) — العتبة <b id="gth">${a.gate.th}</b> dB</label><input type="range" min="-80" max="-10" value="${a.gate.th}" data-fv="gate.th"></div>
      <div class="fld"><label><input type="checkbox" data-fo="comp" ${a.comp.on ? "checked" : ""}> الضاغط (Compressor) — العتبة <b>${a.comp.th}</b> dB · النسبة ${a.comp.ratio}:1</label><input type="range" min="-50" max="0" value="${a.comp.th}" data-fv="comp.th"><input type="range" min="1" max="20" value="${a.comp.ratio}" data-fv="comp.ratio"></div>
      <div class="fld"><label><input type="checkbox" data-fo="lim" ${a.lim.on !== false ? "checked" : ""}> المحدِّد (Limiter) — السقف <b>${a.lim.th}</b> dB</label><input type="range" min="-12" max="0" step=".5" value="${a.lim.th}" data-fv="lim.th"></div>
      <div class="fld"><label>مزامنة هذا المصدر مع الصورة (ms) — موجب = تأخير، سالب = تقديم</label><input class="inp" type="number" step="10" min="-1000" max="2000" value="${+(a.sync || 0)}" data-fsync></div><button class="btn sm" data-opensync>⏱ كل إعدادات المزامنة</button>`, "sm");
    const box = $("#mbox"); box.oninput = box.onchange = (e) => { const d = e.target.dataset; if (d.fo) a[d.fo].on = e.target.checked; if (d.fv) { const [g, k] = d.fv.split("."); a[g][k] = +e.target.value; const lb = e.target.parentElement.querySelector("b"); if (lb && k === "th") lb.textContent = e.target.value; }
      if (e.target.hasAttribute("data-fns")) { s.settings.ns = e.target.checked; touch(s); } if (e.target.hasAttribute("data-fsync")) a.sync = clamp(+e.target.value || 0, -1000, 2000); sendAudio(); }; box.onclick = (e) => { if (e.target.hasAttribute("data-opensync")) openSync(); }; }

  /* ---------------- البث والتسجيل ---------------- */
  function renderLiveButtons() { const b = $("#btnStream"), r = $("#btnRec"); b.classList.toggle("live", !!LIVE.streaming); b.textContent = LIVE.streaming ? t("stopStream", "إيقاف البث") : t("startStream", "بدء البث"); r.classList.toggle("rec", !!LIVE.recording); r.textContent = LIVE.recording ? t("stopRec", "إيقاف التسجيل") : t("startRec", "بدء التسجيل");
    const fmt = (ms) => { const s = Math.floor(ms / 1000); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((x) => String(x).padStart(2, "0")).join(":"); };
    $("#liveTime").hidden = !LIVE.streaming; if (LIVE.streaming) $("#liveTime").textContent = "● LIVE " + fmt(Date.now() - LIVE.startedAt); $("#recTime").hidden = !LIVE.recording; if (LIVE.recording) $("#recTime").textContent = "● REC " + fmt(Date.now() - LIVE.recAt); }
  $("#btnStream").onclick = async () => { if (WEB) return toast("البث يحتاج برنامج B6O6 Studio على الويندوز"); if (!SES.sub.full && !LIVE.streaming) return toast("اشتراكك منتهي — جدّد اشتراكك في بطوط ستريم لبدء بث جديد");
    if (LIVE.streaming && !confirm("إيقاف البث؟")) return; await save(); const r = await N.stream(!LIVE.streaming); if (r && !r.ok) toast(r.error || "تعذّر البدء"); };
  $("#btnRec").onclick = async () => { if (WEB) return toast("التسجيل يحتاج برنامج B6O6 Studio"); const r = await N.record(!LIVE.recording); if (r && r.file && !LIVE.recording) toast("تم الحفظ: " + r.file); };
  $("#btnStudio").onclick = () => { if (studio && draftDirty()) { if (confirm("فيه تعديلات في المعاينة ما طبّقتها على البث.\nموافق = تطبيقها على البث الآن، إلغاء = تجاهلها")) applyDrafts(); }
    studio = !studio; DR = studio ? cloneDrafts() : null; PV = studio ? ST.program : null; SEL = null; $("#btnStudio").classList.toggle("on", studio); $("#btnTransition").hidden = !studio; HC = hsnap(); renderAll(); pushStages(); syncPreviewCfg(); };
  function applyDrafts() { if (!DR) return; const now = Date.now(); for (const sc of ST.scenes) if (DR[sc.id] && JSON.stringify(DR[sc.id]) !== JSON.stringify(sc.items)) { sc.items = JSON.parse(JSON.stringify(DR[sc.id])); sc.u = now; } }
  $("#btnTransition").onclick = () => doTransition();
  $("#btnUndo").onclick = undo; $("#btnRedo").onclick = redo; $("#srcAlign").onclick = (e) => { if (!SEL) return toast("اختر عنصر أولاً"); const r = e.currentTarget.getBoundingClientRect(); showCtx(r.left, r.top - 330, SEL); };
  $("#btnSync").onclick = () => openSync();
  $("#pvDemo").onclick = () => setDemo(!DEMO); $("#pvTest").onclick = () => openTests(); $("#pvPause").onclick = () => setPaused(!PERF.paused);
  /** «تطبيق على البث»: تعديلات المعاينة (المسودة) تصير هي البث مع الانتقال المختار */
  function doTransition() { if (!studio || !PV) return; applyDrafts(); const prev = ST.program, same = PV === prev;
    if (same) { DR = cloneDrafts(); touch(); toast("✓ تم تطبيق التعديلات على البث"); renderAll(); return; }
    goProgram(PV); PV = prev; DR = cloneDrafts(); pushStages(); renderAll(); }
  function renderOuts() { const L = ST.outputs; const st = (STATS && STATS.outs) || [];
    $("#outsList").innerHTML = L.length ? L.map((o) => { const p = st.find((x) => x.kind === "stream" && x.cv === o.canvas); const on = LIVE.streaming && o.on; return `<div class="out ${on ? (p && p.ok ? "ok" : "bad") : ""}"><span>${esc(PLATFORMS[o.platform] ? PLATFORMS[o.platform].name : o.name)} · ${o.canvas === "v" ? "طولي" : "عرضي"}${o.on ? "" : " (موقوف)"}</span><span class="st">${on ? (p ? `${p.fps.toFixed(0)}fps · ${p.kbps}kbps` : "يتصل…") : KEYS[o.id] ? "جاهز" : "بدون مفتاح"}</span></div>`; }).join("") : `<p class="muted small">ما أضفت منصات بث — من «الإعدادات» أضف تيك توك أو يوتيوب أو كيك أو تويتش.</p>`; }
  function renderStatus() { const s = STATS, el = $("#status"), P = perfEff();
    const pv = `<span>المعاينة <b>${P.paused ? "متوقفة" : PVSTAT.fps != null ? PVSTAT.fps + " fps" : "—"}</b>${P.mode === "frames" && !P.paused ? " (من محرك البث)" : ""}</span>`;
    const lag = PGSTAT.lagMax != null ? `<span title="أطول تأخير في معالجة أحداث الإضافات خلال آخر ثانية (قياس فعلي)">تأخير الإضافات <b class="${PGSTAT.lagMax > 60 ? "w" : ""}">${PGSTAT.lagAvg} / ${PGSTAT.lagMax} ms</b></span>` : "";
    if (!s) { el.innerHTML = (WEB ? `<span>واجهة الويب — للبث والتسجيل والالتقاط شغّل برنامج <b>B6O6 Studio</b> على الويندوز</span>` : "<span>…</span>") + pv + lag; return; }
    const o = s.outs.filter((x) => x.kind === "stream"); const drop = s.outs.reduce((a, x) => a + x.drop, 0), fr = s.outs.reduce((a, x) => a + x.frames, 0) || 1;
    const E = s.eng, EL = { great: ["g", "ممتاز"], ok: ["g", "مستقر"], busy: ["w", "ضغط على الجهاز"], enc: ["w", "مشكلة في الترميز"], net: ["w", "ضعف في الاتصال"], idle: ["", "جاهز"] }, el0 = E ? EL[E.level] || EL.idle : null;
    const engPill = E ? `<span class="engpill" id="engPill" title="مركز جودة البث — اضغط للتفاصيل">جودة البث <b class="${el0[0]}">● ${el0[1]}</b></span>` : "";
    el.innerHTML = engPill + `<span>المعالج <b>${s.cpu}%</b> (البرنامج ${s.appCpu}%)</span><span>كرت الشاشة <b>${s.gpuPct != null ? s.gpuPct + "%" : "غير متاح"}</b></span><span>الرام <b>${(s.ramUsed / 1024).toFixed(1)}/${(s.ramTot / 1024).toFixed(1)} GB</b></span>${pv}${o.length ? o.map((x) => `<span>البث ${x.cv === "v" ? "الطولي" : "العرضي"}: <b>${x.fps.toFixed(0)} fps</b> · <b>${x.kbps} kbps</b> · ${esc(x.enc)} · <span class="${x.ok ? "g" : "w"}">${x.ok ? "اتصال مستقر" : "ضعف في الاتصال/الأداء"}</span></span>`).join("") : `<span>البث <b>غير شغّال</b></span>`}<span>إطارات مفقودة <b class="${drop / fr > .01 ? "w" : ""}">${drop} (${(100 * drop / fr).toFixed(1)}%)</b></span>${lag}${s.mainLag ? `<span title="تأخير استجابة البرنامج نفسه">الاستجابة <b class="${s.mainLag.max > 80 ? "w" : ""}">${s.mainLag.max} ms</b></span>` : ""}`; renderOuts(); }

  /* ---------------- الإعدادات ---------------- */
  $("#btnSettings").onclick = () => openSettings("out");
  /* ---------------- V32 جودة البث: الوضع السهل + الوضع الاحترافي + تنبيهات المنصة ---------------- */
  const LVL = [["eco", "الأداء العالي"], ["balanced", "الجودة المتوازنة"], ["high", "الجودة العالية"], ["ultra", "الجودة القصوى"]];
  const encOf = (want) => want && want !== "auto" && ENC.includes(want) ? want : ["nvenc", "amf", "qsv"].find((k) => ENC.includes(k)) || "x264";
  function codecOpts(enc, allow, cur) { const e = encOf(enc), cap = ENCCAPS[e] || (e === "x264" ? { h264: true } : {}); return [["h264", "H.264 (يشتغل في كل مكان)"], ["hevc", "H.265 / HEVC (جودة أعلى بنفس الـBitrate)"], ["av1", "AV1 (الأحدث، كروت RTX 40 وما فوق)"]].filter(([k]) => allow.includes(k) && (k === "h264" || cap[k])).map(([k, n]) => `<option value="${k}" ${(cur || "h264") === k ? "selected" : ""}>${n}</option>`).join(""); }
  /** يطبّق مستوى جودة — بدون رفع الدقة فوق حجم اللوحة (رفع شكلي ما يضيف تفاصيل) */
  function applyLevel(o, lv) { const P = PLATFORMS[o.platform] || PLATFORMS.custom, L = P.levels[lv]; if (!L) return; const c = ST.canvases[o.canvas] || ST.canvases.h; let [res, fps, br] = L; const [w, h] = res.split("x").map(Number);
    if (w > c.w || h > c.h) { res = ""; br = Math.min(br, P.levels.high[2]); toast(`دقة «${LVL.find((x) => x[0] === lv)[1]}» أكبر من حجم اللوحة (${c.w}×${c.h}) — استخدمنا حجم اللوحة بدون رفع شكلي`); }
    const fast = ["nvenc", "amf", "qsv"].some((k) => ENC.includes(k)); if (fps > 30 && !fast && (DEV.cores || 4) < 8) { fps = 30; toast("جهازك بدون ترميز كرت شاشة — خلّيناها 30 إطار حتى ما يتقطع"); }
    o.res = res; o.fps = fps; o.bitrate = br; o.q = { ...(o.q || {}), level: lv }; }
  function outWarnings(o) { const P = PLATFORMS[o.platform] || PLATFORMS.custom, W = [], c = ST.canvases[o.canvas] || ST.canvases.h, r = /^(\d+)x(\d+)$/.exec(o.res || ""), w = r ? +r[1] : c.w, h = r ? +r[2] : c.h;
    if (o.bitrate > P.max) W.push(`${P.name} أقصى حد ${P.max} kbps — الزيادة ممكن ترفض البث أو تقطّعه`);
    if (Math.max(w, h) > P.maxRes) W.push(`${P.name} ما يدعم أكثر من ${P.maxRes === 1920 ? "1080p" : P.maxRes + "px"}`);
    if (r && (w > c.w || h > c.h)) W.push("الدقة أكبر من اللوحة = رفع شكلي بدون تفاصيل حقيقية. كبّر اللوحة من الإعدادات أو خفّض الدقة");
    if (o.q && o.q.codec && o.q.codec !== "h264" && !P.codecs.includes(o.q.codec)) W.push(`${P.name} يقبل H.264 فقط — بنرسل H.264`);
    if (o.fps > 60) W.push("أغلب المنصات حدها 60 إطار"); return W; }
  function qualityBlock(o, i) { const q = o.q || {}, P = PLATFORMS[o.platform] || PLATFORMS.custom, e = encOf(o.enc), W = outWarnings(o);
    const sel = (k, n, opts, hint) => `<div class="fld"><label>${n} ${hint ? `<span class="muted" title="${esc(hint)}">(?)</span>` : ""}</label><select class="inp" data-oq="${i}.${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(q[k] ?? "") === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select></div>`;
    const presets = e === "nvenc" ? [["", "تلقائي (P5)"], ["p4", "P4 أسرع"], ["p5", "P5 متوازن"], ["p6", "P6 جودة أعلى"], ["p7", "P7 أعلى جودة (أثقل)"]] : e === "amf" ? [["", "تلقائي (جودة)"], ["speed", "سرعة"], ["balanced", "متوازن"], ["quality", "جودة"]] : e === "qsv" ? [["", "تلقائي (medium)"], ["faster", "أسرع"], ["medium", "متوازن"], ["slow", "جودة أعلى"], ["slower", "أعلى (أثقل)"]] : [["", `تلقائي حسب المعالج (${DEV.cores || "?"} نواة)`], ["superfast", "superfast"], ["veryfast", "veryfast"], ["faster", "faster"], ["fast", "fast (يحتاج معالج قوي)"], ["medium", "medium (ثقيل جداً)"]];
    return `<div class="qrow"><label class="small">الجودة:</label>${LVL.map(([k, n]) => `<button class="btn sm ${q.level === k ? "pri" : ""}" data-olevel="${i}.${k}" title="${P.levels[k] ? P.levels[k][0] + " · " + P.levels[k][1] + " إطار · " + P.levels[k][2] + " kbps" : ""}">${n}</button>`).join("")}<label class="small" style="margin-inline-start:auto"><input type="checkbox" data-oq="${i}.adv" ${q.adv ? "checked" : ""}> ⚙ الوضع الاحترافي</label></div>
      ${W.length ? `<div class="qwarn">${W.map((x) => `⚠ ${esc(x)}`).join("<br>")}</div>` : ""}
      ${q.adv ? `<div class="grid4 qadv">${sel("codec", "الصيغة", [["", "H.264 (تلقائي)"], ...[...codecOpts(o.enc, P.codecs, q.codec).matchAll(/value="(\w+)"[^>]*>([^<]+)/g)].filter((m) => m[1] !== "h264").map((m) => [m[1], m[2]])], "HEVC وAV1 تعطي جودة أعلى بنفس السرعة، لكن YouTube فقط من المنصات يقبلها")}
        ${sel("rc", "التحكم بالـBitrate", [["", "CBR ثابت (المطلوب للبث)"], ["vbr", "VBR متغير"]], "المنصات تطلب CBR. VBR ممكن يسبب تقطيع عند المشاهد")}
        ${sel("keyint", "الإطار المفتاحي (ث)", [["", "2 (المطلوب)"], ["1", "1"], ["3", "3"], ["4", "4 (أقصى حد)"]], "كل كم ثانية صورة كاملة. المنصات تطلب 2")}
        ${sel("preset", "سرعة الترميز", presets, "أبطأ = جودة أعلى بنفس الـBitrate، لكن يستهلك أكثر")}
        ${sel("profile", "Profile", [["", "High (الأفضل)"], ["main", "Main"], ["baseline", "Baseline (أجهزة قديمة)"]], "High يعطي أفضل ضغط")}
        ${sel("bf", "B-Frames", [["", "2 (الموصى)"], ["0", "0"], ["1", "1"], ["3", "3"], ["4", "4"]], "إطارات تنبؤية تحسّن الجودة. YouTube يوصي بـ2")}
        ${e === "nvenc" ? sel("lookahead", "Look-ahead", [["", "إيقاف"], ["8", "8 إطارات"], ["16", "16"], ["32", "32"]], "يحلل الإطارات القادمة لتوزيع الجودة. يفيد الحركة السريعة ويزيد التأخير قليلاً") : ""}
        ${e === "nvenc" ? sel("multipass", "Multipass", [["", "إيقاف"], ["qres", "ربع الدقة (متوازن)"], ["fullres", "دقة كاملة (أثقل)"]], "تمريرتين لتوزيع البت بشكل أدق") : ""}
        ${["nvenc", "amf"].includes(e) ? `<div class="fld"><label>Adaptive Quantization <span class="muted" title="يعطي تفاصيل أكثر للمناطق اللي العين تلاحظها">(?)</span></label><label class="small"><input type="checkbox" data-oq="${i}.aq" ${q.aq === false ? "" : "checked"}> مفعّل</label></div>` : ""}
        ${sel("scaler", "التحجيم", [["", "Bicubic (افتراضي)"], ["lanczos", "Lanczos (أوضح للنصوص)"], ["bilinear", "Bilinear (أسرع)"], ["area", "Area"]], "يُستخدم فقط لو دقة البث تختلف عن اللوحة")}
        ${sel("color", "الألوان", [["", "تلقائي (Rec.709)"], ["exact", "Rec.709 دقيق دائماً"], ["fast", "أسرع (NVENC يحوّل)"]], "تلقائي: Rec.709 القياسي. مع NVENC فوق 30 إطار يحوّل كرت الشاشة (BT.601 موسوم صح)")}
        <div class="fld"><label>نطاق الألوان</label><span class="small">Limited (16–235) — المعيار المطلوب للبث</span></div></div>` : ""}`; }
  async function smartQuality(stay) { const out = $("#sqOut"); out.innerHTML = `<p class="muted small">جاري الفحص… (قياس سرعة الرفع يرفع ملف تجريبي 3MB لخادم بطوط ستريم)</p>`;
    const H = N && N.health ? await N.health().catch(() => null) : null, inf = N ? await N.info().catch(() => ({})) : {}; let up = null;
    try { const data = new Uint8Array(3 * 1048576); crypto.getRandomValues(data.subarray(0, 65536)); const t0 = performance.now(); const r = await api("/api/studio/speedtest", { method: "POST", body: data, headers: { "content-type": "application/octet-stream" } }); const ms = performance.now() - t0; if (r.ok) up = Math.round(data.length * 8 / (ms / 1000) / 1000); } catch (e) {}
    const gpuEnc = ["nvenc", "amf", "qsv"].find((k) => ENC.includes(k)), cores = inf.cores || DEV.cores || 4, ram = inf.memGB || DEV.memGB, on = ST.outputs.filter((o) => o.on), budget = up ? up * .7 : null;
    const rows = [`<tr><td>المعالج</td><td>${cores} نواة</td></tr>`, `<tr><td>الرام</td><td>${ram ? ram + " GB" : "—"}</td></tr>`, `<tr><td>كرت الشاشة</td><td>${esc((STATS && STATS.gpu) || inf.gpu || "—")}</td></tr>`, `<tr><td>ترميز كرت الشاشة</td><td>${gpuEnc ? { nvenc: "NVIDIA NVENC", amf: "AMD AMF", qsv: "Intel Quick Sync" }[gpuEnc] + (ENCCAPS[gpuEnc] ? " · " + ["hevc", "av1"].filter((k) => ENCCAPS[gpuEnc][k]).map((k) => k.toUpperCase()).join(" + ") : "") : "غير متوفر — الترميز على المعالج"}</td></tr>`, `<tr><td>سرعة الرفع (قياس تقريبي)</td><td>${up ? (up / 1000).toFixed(1) + " Mbps" : "تعذّر القياس"}</td></tr>`, `<tr><td>المنصات المفعّلة</td><td>${on.length}</td></tr>`];
    const plan = []; let used = 0; for (const o of on) { let lv = gpuEnc ? (cores >= 6 ? "high" : "balanced") : cores >= 8 ? "balanced" : "eco"; const P = PLATFORMS[o.platform] || PLATFORMS.custom;
      if (budget) { const D = ["ultra", "high", "balanced", "eco"], cand = D.slice(D.indexOf(lv)), per = (budget - used) / Math.max(1, on.length - plan.length); lv = cand.find((k) => P.levels[k][2] <= per) || "eco"; }
      used += P.levels[lv][2]; plan.push([o, lv]); }
    out.innerHTML = `<table class="qtab">${rows.join("")}</table>${plan.length ? `<h4>المقترح</h4><table class="qtab">${plan.map(([o, lv]) => { const L = (PLATFORMS[o.platform] || PLATFORMS.custom).levels[lv]; return `<tr><td>${esc(o.name)}</td><td><b>${LVL.find((x) => x[0] === lv)[1]}</b> — ${L[0]} · ${L[1]} إطار · ${L[2]} kbps · ${gpuEnc ? "كرت الشاشة" : "المعالج"}</td></tr>`; }).join("")}</table>
      <p class="small">${gpuEnc ? `يا عسل، جهازك يدعم البث باستخدام كرت الشاشة. ` : ""}${up ? `المجموع ${used} kbps من سرعة رفع ${(up / 1000).toFixed(1)} Mbps (نخلي 30% احتياط).` : "ما قدرنا نقيس سرعة الرفع — الاقتراح على قدرة الجهاز فقط."}</p><button class="btn pri" id="sqApply">✓ اعتماد الإعدادات المقترحة</button>` : `<p class="muted small">أضف منصة بث أول.</p>`}`;
    const ap = $("#sqApply"); if (ap) ap.onclick = () => { for (const [o, lv] of plan) applyLevel(o, lv); ST.u = Date.now(); ST = normState(ST); touch(); renderOuts(); toast("✓ ضبطنا لك أفضل إعدادات ممكنة لجهازك واتصالك"); if (stay === true) { out.innerHTML = `<p class="small">✓ اعتمدنا الإعدادات المقترحة.</p>`; } else openSettings("out"); }; }
  async function openSettings(tab) { if (N) KEYS = await N.keys("list"); const encOpts = ["auto", ...ENC].map((k) => `<option value="${k}">${k === "auto" ? "تلقائي (الأفضل في جهازك)" : { nvenc: "NVIDIA NVENC", amf: "AMD AMF", qsv: "Intel Quick Sync", x264: "x264 (المعالج)" }[k]}</option>`).join("");
    const tabs = [["out", "منصات البث"], ["rec", "التسجيل"], ["cv", "اللوحات (طولي/عرضي)"], ["perf", "الأداء والمعاينة"], ["hk", "الاختصارات والأجهزة"], ["priv", "الخصوصية وحماية البث"], ["obs", "الانتقال من OBS"], ["health", "فحص صحة البرنامج"]];
    modal(`<div class="mh"><h3>الإعدادات</h3><button class="ib" data-close>✕</button></div><div class="tabs" style="margin-bottom:12px">${tabs.map(([k, n]) => `<button data-st="${k}" class="${k === tab ? "on" : ""}">${n}</button>`).join("")}</div><div id="sbody"></div>`);
    $(".tabs", $("#mbox")).onclick = (e) => { const b = e.target.closest("[data-st]"); if (b) openSettings(b.dataset.st); };
    const B = $("#sbody");
    if (tab === "out") { B.innerHTML = ST.outputs.map((o, i) => `<div class="dock" style="padding:10px;margin-bottom:8px"><div class="grid4"><div class="fld"><label>المنصة</label><select class="inp" data-o="${i}.platform">${Object.entries(PLATFORMS).map(([k, p]) => `<option value="${k}" ${o.platform === k ? "selected" : ""}>${p.name}</option>`).join("")}</select></div><div class="fld"><label>اللوحة</label><select class="inp" data-o="${i}.canvas"><option value="h" ${o.canvas === "h" ? "selected" : ""}>عرضي</option><option value="v" ${o.canvas === "v" ? "selected" : ""}>طولي</option></select></div><div class="fld"><label>المرمّز</label><select class="inp" data-o="${i}.enc">${encOpts.replace(`value="${o.enc}"`, `value="${o.enc}" selected`)}</select></div><div class="fld"><label>تشغيل</label><select class="inp" data-o="${i}.on"><option value="1" ${o.on ? "selected" : ""}>مفعّل</option><option value="0" ${o.on ? "" : "selected"}>موقوف</option></select></div></div>
        <div class="grid2"><div class="fld"><label>رابط الخادم (Server URL)</label><input class="inp" data-o="${i}.url" value="${esc(o.url)}" dir="ltr" placeholder="rtmp://…"></div><div class="fld"><label>مفتاح البث (Stream Key) — يُحفظ على جهازك فقط ${KEYS[o.id] ? "✓" : ""}</label><input class="inp" type="password" data-key="${o.id}" placeholder="${KEYS[o.id] ? "محفوظ — اكتب لتغييره" : "الصق المفتاح هنا"}" dir="ltr" ${WEB ? "disabled" : ""}></div></div>
        <div class="grid4"><div class="fld"><label>Bitrate (kbps)</label><input class="inp" type="number" data-o="${i}.bitrate" value="${o.bitrate}"></div><div class="fld"><label>الإطارات</label><select class="inp" data-o="${i}.fps">${[30, 60, 24, 25, 50].map((f) => `<option ${o.fps === f ? "selected" : ""}>${f}</option>`).join("")}</select></div><div class="fld"><label>الدقة (فارغ = حجم اللوحة)</label><input class="inp" data-o="${i}.res" value="${esc(o.res)}" placeholder="1920x1080" dir="ltr"></div><div class="fld"><label>&nbsp;</label><button class="btn" data-odel="${i}">حذف</button></div></div>${qualityBlock(o, i)}${PLATFORMS[o.platform] && PLATFORMS[o.platform].note ? `<p class="muted small">${PLATFORMS[o.platform].note}</p>` : ""}</div>`).join("") + `<div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(PLATFORMS).map(([k, p]) => `<button class="btn" data-oadd="${k}">＋ ${p.name}</button>`).join("")}</div><p class="muted small">تقدر تبث لعدة منصات بنفس الوقت. المنصات بنفس الإعدادات تتشارك ترميزاً واحداً، وإذا فشلت منصة تكمل البقية.</p>`;
      B.insertAdjacentHTML("afterbegin", `<div class="dock" style="padding:10px;margin-bottom:10px"><b>🧠 ضبط الجودة الذكي</b> <span class="muted small">يفحص جهازك وسرعة الرفع ويقترح أفضل إعدادات لكل منصة — تعتمدها بضغطة أو تعدّلها</span> <button class="btn gold sm" id="sqRun">ابدأ الفحص</button><div id="sqOut"></div></div>`); $("#sqRun").onclick = () => smartQuality();
      B.oninput = B.onchange = async (e) => { const el = e.target; if (el.dataset.oq) { const [i, k] = el.dataset.oq.split("."), o = ST.outputs[+i]; o.q = o.q || {}; o.q[k] = el.type === "checkbox" ? (k === "aq" ? (el.checked ? "" : false) : el.checked) : el.value; if (k !== "adv") o.q.level = o.q.level === "custom" || !o.q.level ? o.q.level : o.q.level; ST.u = Date.now(); ST = normState(ST); touch(); if (k === "adv" || k === "codec") openSettings("out"); return; }
        if (el.dataset.key) { if (el.value.trim()) { await N.keys("set", el.dataset.key, el.value.trim()); KEYS = await N.keys("list"); } return; } const p = (el.dataset.o || "").split("."); if (p.length < 2) return; const o = ST.outputs[+p[0]];
        o[p[1]] = p[1] === "on" ? el.value === "1" : ["bitrate", "fps"].includes(p[1]) ? +el.value : el.value; if (p[1] === "platform") { const P = PLATFORMS[el.value]; Object.assign(o, { url: P.url || o.url, canvas: P.canvas, bitrate: P.bitrate, fps: P.fps, name: P.name }); if (P.canvas === "v") ST.canvases.v.on = true; openSettings("out"); }
        ST.u = Date.now(); ST = normState(ST); touch(); renderOuts(); renderCanvases(); };
      B.onclick = async (e) => { const d = e.target.dataset; if (d.olevel) { const [i, lv] = d.olevel.split("."); applyLevel(ST.outputs[+i], lv); ST.u = Date.now(); ST = normState(ST); touch(); renderOuts(); openSettings("out"); return; } if (d.oadd) { const P = PLATFORMS[d.oadd]; ST.outputs.push({ id: uid("out"), platform: d.oadd, name: P.name, url: P.url, on: true, canvas: P.canvas, enc: "auto", bitrate: P.bitrate, fps: P.fps, res: "" }); if (P.canvas === "v") ST.canvases.v.on = true; ST.u = Date.now(); ST = normState(ST); touch(); renderAll(); openSettings("out"); }
        if (d.odel != null) { const o = ST.outputs[+d.odel]; if (N) await N.keys("del", o.id); ST.outputs.splice(+d.odel, 1); ST.u = Date.now(); touch(); renderOuts(); openSettings("out"); } }; }
    if (tab === "rec") { const r = ST.rec; B.innerHTML = `<div class="grid3"><div class="fld"><label>الصيغة</label><select class="inp" data-r="format"><option value="mkv" ${r.format !== "mp4" ? "selected" : ""}>MKV (آمن لو انقطع الجهاز)</option><option value="mp4" ${r.format === "mp4" ? "selected" : ""}>MP4</option></select></div><div class="fld"><label>اللوحة</label><select class="inp" data-r="canvas"><option value="h" ${r.canvas !== "v" ? "selected" : ""}>عرضي</option><option value="v" ${r.canvas === "v" ? "selected" : ""}>طولي</option></select></div><div class="fld"><label>المرمّز</label><select class="inp" data-r="enc">${encOpts.replace(`value="${r.enc || "auto"}"`, `value="${r.enc || "auto"}" selected`)}</select></div></div>
        <div class="grid4"><div class="fld"><label>الجودة</label><select class="inp" data-r="rc"><option value="cqp" ${r.rc === "cqp" ? "selected" : ""}>جودة ثابتة (أفضل للتسجيل)</option><option value="cbr" ${r.rc !== "cqp" && r.rc !== "vbr" ? "selected" : ""}>Bitrate ثابت</option><option value="vbr" ${r.rc === "vbr" ? "selected" : ""}>Bitrate متغير</option></select></div>
          <div class="fld"><label>مستوى الجودة الثابتة <span class="muted" title="رقم أقل = جودة أعلى وحجم أكبر. 16–18 ممتاز جداً، 20–23 عالي">(?)</span></label><input class="inp" type="number" min="10" max="35" data-r="cq" value="${r.cq || 18}"></div>
          <div class="fld"><label>دقة التسجيل (فارغ = اللوحة)</label><input class="inp" data-r="res" value="${esc(r.res || "")}" placeholder="مثال 1920x1080" dir="ltr"></div><div class="fld"><label>الإطارات</label><select class="inp" data-r="fps">${[30, 60, 24, 25, 50].map((f) => `<option ${(r.fps || 30) === f ? "selected" : ""}>${f}</option>`).join("")}</select></div></div>
        <div class="grid4"><div class="fld"><label>الصيغة الضاغطة</label><select class="inp" data-r="codec">${codecOpts(r.enc || "auto", ["h264", "hevc", "av1"], r.codec)}</select></div><div class="fld"><label>التحجيم</label><select class="inp" data-r="scaler">${[["lanczos", "Lanczos (أوضح)"], ["bicubic", "Bicubic"], ["bilinear", "Bilinear (أسرع)"], ["area", "Area (للتصغير الكبير)"]].map(([k, n]) => `<option value="${k}" ${(r.scaler || "lanczos") === k ? "selected" : ""}>${n}</option>`).join("")}</select></div><div class="fld"><label>الألوان</label><select class="inp" data-r="color"><option value="">تلقائي</option><option value="exact" ${r.color === "exact" ? "selected" : ""}>Rec.709 دقيق دائماً</option><option value="fast" ${r.color === "fast" ? "selected" : ""}>أسرع (NVENC)</option></select></div><div class="fld"><label>&nbsp;</label><span class="muted small">التسجيل مستقل عن البث: تقدر تبث 1080p وتسجّل أعلى لو اللوحة أكبر</span></div></div>
        <p class="muted small">MP4 هنا مجزّأ: لو انطفى الجهاز أو البرنامج فجأة يبقى الملف يشتغل. MKV كذلك آمن. المسارات الصوتية المنفصلة غير متوفرة حالياً (مسار صوت واحد مدمج).</p>
        <div class="grid2"><div class="fld"><label>Bitrate (kbps) — لوضع Bitrate فقط</label><input class="inp" type="number" data-r="bitrate" value="${r.bitrate || 12000}"></div><div class="fld"><label>المجلد</label><div style="display:flex;gap:6px"><input class="inp" value="${esc(r.dir || "Videos\\B6O6 Studio")}" disabled dir="ltr"><button class="btn" id="recDir" ${WEB ? "disabled" : ""}>تغيير</button></div></div></div>`;
      B.oninput = B.onchange = (e) => { const k = e.target.dataset.r; if (!k) return; r[k] = ["bitrate", "cq", "fps"].includes(k) ? +e.target.value : e.target.value; ST.u = Date.now(); touch(); }; const rd = $("#recDir"); if (rd) rd.onclick = async () => { const d = await N.pickDir(); if (d) { r.dir = d; touch(); openSettings("rec"); } }; }
    if (tab === "cv") { const C = ST.canvases; B.innerHTML = ["h", "v"].map((k) => `<div class="dock" style="padding:10px;margin-bottom:8px"><label><input type="checkbox" data-c="${k}.on" ${C[k].on ? "checked" : ""}> <b>${k === "h" ? "البث العرضي (يوتيوب، كيك، تويتش)" : "البث الطولي (تيك توك)"}</b></label><div class="grid2" style="margin-top:8px"><div class="fld"><label>العرض</label><input class="inp" type="number" data-c="${k}.w" value="${C[k].w}"></div><div class="fld"><label>الارتفاع</label><input class="inp" type="number" data-c="${k}.h" value="${C[k].h}"></div></div></div>`).join("") + `<p class="muted small">Dual Canvas: كل لوحة لها ترتيب مستقل لكل مشهد، والمصادر مشتركة (نفس الكاميرا واللعبة). فعّل اللوحتين وتظهر المعاينتين جنب بعض.</p><button class="btn" id="copyLayout">انسخ ترتيب المشهد الحالي من العرضي للطولي</button>`;
      B.onchange = (e) => { const p = (e.target.dataset.c || "").split("."); if (p.length < 2) return; C[p[0]][p[1]] = p[1] === "on" ? e.target.checked : +e.target.value; if (!C.h.on && !C.v.on) C.h.on = true; ST.u = Date.now(); ST = normState(ST); touch(); renderAll(); };
      $("#copyLayout").onclick = () => { const sc = scene(), H = ST.canvases.h, V = ST.canvases.v; sc.items.v = (sc.items.h || []).map((i) => { const full = i.w >= H.w * .95 && i.h >= H.h * .95, k = V.w / H.w; return full ? { ...i, id: uid("it"), x: 0, y: 0, w: V.w, h: V.h } : { ...i, id: uid("it"), x: Math.round(i.x * k), y: Math.round(i.y * V.h / H.h), w: Math.round(i.w * k), h: Math.round(i.h * k) }; }); ST.canvases.v.on = true; touch(sc); renderAll(); toast("تم — عدّل الترتيب الطولي بحرية"); }; }
    if (tab === "perf") renderPerf(B);
    if (tab === "hk") { renderHotkeys(B); const R = document.createElement("div"); R.className = "rulesbox"; B.appendChild(R); renderRules(R); const D = document.createElement("div"); D.className = "rulesbox"; D.id = "deckBox"; B.appendChild(D); renderDeck(D); }
    if (tab === "priv") renderPrivacy(B);
    if (tab === "obs") obsImport(B);
    if (tab === "health") renderHealth(B); }

  /* ---------------- إعدادات الأداء والمعاينة ---------------- */
  function renderPerf(B) { const P = perfEff(), o = (v, n, cur) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${n}</option>`;
    B.innerHTML = `<div class="grid2"><div class="fld"><label>ملف الأداء</label><select class="inp" data-pf="profile">${o("auto", "تلقائي حسب الجهاز (" + PROF_AR[autoProfile()] + ")", PERF.profile)}${o("low", "الأجهزة الضعيفة", PERF.profile)}${o("balanced", "متوازن", PERF.profile)}${o("high", "الأداء العالي", PERF.profile)}</select></div>
      <div class="fld"><label>معدل المعاينة</label><select class="inp" data-pf="fps">${o("", "حسب الملف (" + PROFILES[P.prof].fps + " FPS)", PERF.fps || "")}${o(30, "30 FPS", PERF.fps || "")}${o(60, "60 FPS", PERF.fps || "")}</select></div></div>
      <div class="grid2"><div class="fld"><label>جودة المعاينة</label><select class="inp" data-pf="q">${o("", "حسب الملف (" + (PROFILES[P.prof].q === "low" ? "مخفّضة" : "كاملة") + ")", PERF.q || "")}${o("full", "كاملة", PERF.q || "")}${o("low", "مخفّضة — أخف على الجهاز", PERF.q || "")}</select></div>
      <div class="fld"><label>استبعاد نافذة البرنامج من التقاط الشاشة</label><select class="inp" data-pf="exclude" ${WEB ? "disabled" : ""}>${o("auto", "تلقائي — عند وجود التقاط شاشة", PERF.exclude)}${o("on", "دائماً", PERF.exclude)}${o("off", "لا", PERF.exclude)}</select></div></div>
      <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-pf="paused" ${PERF.paused ? "checked" : ""}> إيقاف المعاينة مؤقتاً لتوفير الموارد (البث والتسجيل والسابثون تستمر)</label>
      <h4 style="margin:12px 0 6px">التحرير في المعاينة</h4><div class="grid2"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pf="snap" ${PERF.snap !== false ? "checked" : ""}> المحاذاة الذكية (خطوط إرشادية)</label><div class="fld"><label>حساسية المحاذاة (بكسل)</label><input class="inp" type="number" min="2" max="30" data-pf="snapPx" value="${PERF.snapPx || 8}"></div></div>
      <div class="grid2"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pf="editKeys" ${PERF.editKeys !== false ? "checked" : ""}> اختصارات التحرير (Ctrl+Z/Y/D/C/V، Delete، الأسهم)</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-pf="safe" ${PERF.safe ? "checked" : ""}> إظهار المناطق الآمنة لتيك توك في البث الطولي</label></div>
      <div class="dock" style="padding:10px;margin-top:8px"><b>الحالي:</b> ${PROF_AR[P.prof]} · ${P.mode === "live" ? "معاينة حية بكرت الشاشة داخل البرنامج" : "معاينة من محرك البث نفسه (بدون رسم ثاني)"} · ${P.fps} FPS · جودة ${P.q === "low" ? "مخفّضة" : "كاملة"}${P.paused ? " · المعاينة متوقفة" : ""}</div>
      <p class="muted small">كل هذه الإعدادات للمعاينة فقط — جودة البث والتسجيل الفعلية ما تتغير. «الأداء العالي/المتوازن»: المعاينة ترسم مباشرة بكرت الشاشة (60 FPS على الأجهزة القادرة) والتحريك فوري. «الأجهزة الضعيفة»: المعاينة صور من محرك البث نفسه بجودة أقل بدل رسم المشهد مرتين. معدل 30/60 يحدد إطارات التقاط الكاميرا والشاشة داخل المعاينة وإطارات المعاينة من محرك البث. الاستبعاد من الالتقاط يمنع تكرار صورة البرنامج داخل نفسه (ويندوز 10 إصدار 2004 وأحدث يخفي النافذة كاملاً، والأقدم تظهر سوداء).</p>`;
    B.onchange = (e) => { const k = e.target.dataset.pf; if (!k) return; const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
      if (k === "profile") { PERF.profile = v; PERF.fps = null; PERF.q = null; } else if (k === "fps") PERF.fps = v ? +v : null; else if (k === "q") PERF.q = v || null; else if (k === "snapPx") PERF.snapPx = Math.max(2, Math.min(30, +v || 8)); else PERF[k] = v;
      savePerf(); syncProtect.last = undefined; syncProtect(); renderCanvases(); syncPreviewCfg(); localCfg(); renderStatus(); renderPerf(B); }; }

  /* ---------------- اختبار الإضافات (داخل المعاينة فقط) ---------------- */
  const TESTS = [["follow", "🔔 أليرت الفولو"], ["donation", "💛 أليرت الدونيشن"], ["tts", "🗣 صوت الدونيشن الذكي"], ["gift", "🎁 أليرت الهدايا"], ["likes", "👆 حركة قائمة المكبسين"], ["supporters", "🏆 تحديث قائمة الداعمين"], ["sa_add", "⏱ +1 دقيقة (سابثون تجريبي)"], ["sa_sub", "⏱ −1 دقيقة (سابثون تجريبي)"], ["shield", "🛡 حماية الدقائق الأخيرة"], ["goal", "🎯 حركة الأهداف"], ["chat", "💬 رسائل الشات"]];
  const ALERT_EV = { follow: { type: "follow", name: "سارة" }, donation: { type: "donation", amount: 20, currency: "USD", name: "فهد", message: "تجربة دونيشن من المعاينة 💛" }, gift: { type: "gift", gift: "Lion", diamonds: 29999, count: 1, value: 29999, name: "ريم" } };
  const pend = new Map();
  function hubReq(m, match, ms) { return new Promise((res) => { if (!WS || WS.readyState !== 1) return res(null); const rid = uid("rq"); const t = setTimeout(() => { pend.delete(rid); res(null); }, ms || 4000); pend.set(rid, { match, done: (x) => { clearTimeout(t); pend.delete(rid); res(x); } }); WS.send(JSON.stringify({ ...m, rid })); }); }
  function openTests() { setSound(true);
    modal(`<div class="mh"><h3>اختبار الإضافات</h3><button class="ib" data-close>✕</button></div><p class="muted small">كل الاختبارات تظهر داخل المعاينة فقط — ما توصل للمشاهدين ولا تنحسب في الدعم أو الإحصائيات أو السابثون الحقيقي.</p>
      <div class="tgrid">${TESTS.map(([k, n]) => `<button class="btn" data-test="${k}">${n}</button>`).join("")}</div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="pvSound" ${PVSOUND ? "checked" : ""}> تشغيل أصوات الاختبار في سماعاتك (ما تدخل البث)</label><div id="testLog" class="tlog"></div>`, "wide");
    const mb = $("#mbox"); mb.onclick = (e) => { if (e.target.closest("[data-close]")) { setSound(false); closeModal(); return; } const b = e.target.closest("[data-test]"); if (b) runTest(b.dataset.test, b); };
    mb.onchange = (e) => { if (e.target.id === "pvSound") setSound(e.target.checked); }; }
  function setSound(on) { PVSOUND = !!on; stageLocal("sound", { on: PVSOUND }); }
  function tlog(m, bad) { const l = $("#testLog"); if (!l) return toast(m); const d = document.createElement("div"); d.className = bad ? "w" : ""; d.textContent = m; l.prepend(d); }
  async function runTest(k, btn) { if (!DEMO && !["tts"].includes(k)) tlog("ملاحظة: البيانات التجريبية مخفية — الاختبار يظهر مع بياناتك الحقيقية في المعاينة فقط");
    const n = (TESTS.find((x) => x[0] === k) || [])[1] || k; if (btn) { btn.disabled = true; setTimeout(() => (btn.disabled = false), 1200); }
    if (k === "tts") { const r = await hubReq({ t: "clock-op", target: "tts", op: "test", vars: { name: "نورة", amount: 20, currency: "USD", message: "تجربة من بطوط ستوديو" } }, (m) => m.t === "ttspv" && /^tst_/.test(m.id || ""), 15000);
      if (!r) return tlog("صوت الدونيشن الذكي: ما وصل رد من الخادم (تأكد من الاتصال)", 1); if (!r.ok) return tlog("صوت الدونيشن الذكي: " + (r.error || "تعذّر التوليد") + (r.blocked ? " — " + (r.reason || "") : ""), 1);
      try { const a = new Audio(r.url); a.volume = .9; await a.play(); tlog("🗣 تم تشغيل صوت الدونيشن في سماعاتك فقط: «" + (r.text || "") + "»"); } catch (e) { tlog("تعذّر تشغيل الصوت: " + e.message, 1); } return; }
    stageLocal("test", { kind: k });
    if (ALERT_EV[k]) { const r = await hubReq({ t: "studio-sim", ev: ALERT_EV[k] }, (m) => m.t === "studio-alert");
      if (!r) tlog(n + ": ظهر على القوائم — الأليرت نفسه يحتاج اتصال بالخادم", 1);
      else if (!r.items || !r.items.length) tlog(n + ": ما فيه أليرت مفعّل لهذا النوع في حسابك — فعّله من المنصة (الأليرتات) وجرّب مرة ثانية", 1);
      else { stageLocal("alert", { items: r.items }); tlog("✓ " + n + " ظهر في المعاينة"); } return; }
    tlog("✓ " + n); }

  /* ---------------- الاختصارات ---------------- */
  const HK_ACTS = () => [["stream", "بدء/إيقاف البث"], ["record", "بدء/إيقاف التسجيل"], ["transition", "انتقال (وضع الاستوديو)"], ["muteMic", "كتم/تشغيل المايك"], ["sa_add1", "السابثون +1 دقيقة"], ["sa_add5", "السابثون +5 دقائق"], ["sa_sub1", "السابثون −1 دقيقة"], ["sa_pause", "إيقاف/استكمال السابثون"], ["sa_shield", "تشغيل/إيقاف حماية الدقائق الأخيرة"], ["panic", "🚨 وضع الخصوصية (تشغيل/إيقاف)"], ["prevScene", "استعادة المشهد السابق"], ["chatTop", "📌 الشات العائم فوق الألعاب"], ["chatClick", "🖱 Click Through للشات العائم"], ...ST.scenes.slice(0, 9).map((s, i) => ["scene:" + s.id, "المشهد " + (i + 1) + ": " + s.name]), ...Object.values(ST.sources).filter((s) => s.type === "plugin").slice(0, 20).map((s) => ["src:" + s.id, "إظهار/إخفاء: " + s.name])];
  function renderHotkeys(B) { const H = ST.hotkeys = ST.hotkeys || {}; B.innerHTML = HK_ACTS().map(([k, n]) => `<div class="hk"><span>${esc(n)}</span><kbd data-hk="${k}">${esc(H[k] || "—")}</kbd></div>`).join("") + `<p class="muted small">اضغط على الخانة ثم اضغط الاختصار (مثل Ctrl+Shift+1). تشتغل حتى والبرنامج بالخلفية أثناء اللعب. Delete لمسح الاختصار.</p>`;
    B.onclick = (e) => { const k = e.target.dataset.hk; if (!k) return; e.target.classList.add("rec"); e.target.textContent = "اضغط الاختصار…";
      const on = (ev) => { ev.preventDefault(); if (["Control", "Shift", "Alt", "Meta"].includes(ev.key)) return; document.removeEventListener("keydown", on, true);
        if (ev.key === "Delete" || ev.key === "Backspace") delete H[k]; else { const key = ev.code.startsWith("Key") ? ev.code.slice(3) : ev.code.startsWith("Digit") ? ev.code.slice(5) : ev.code.startsWith("Numpad") ? "num" + ev.code.slice(6) : /^F\d+$/.test(ev.key) ? ev.key : ev.key.length === 1 ? ev.key.toUpperCase() : ev.key; H[k] = [ev.ctrlKey && "Control", ev.altKey && "Alt", ev.shiftKey && "Shift", key].filter(Boolean).join("+"); }
        ST.u = Date.now(); touch(); regHotkeys(); renderHotkeys(B); }; document.addEventListener("keydown", on, true); }; }
  async function regHotkeys() { if (!N) return; const r = await N.hotkeys([...Object.entries(ST.hotkeys || {}).map(([act, accel]) => ({ id: act, act, accel })), ...(Array.isArray(ST.hkRules) ? ST.hkRules : []).filter((x) => x.on !== false && x.accel).map((x) => ({ id: "rule:" + x.id, act: "rule:" + x.id, accel: x.accel }))]); if (r && r.failed && r.failed.length) toast("اختصار مستخدم من برنامج آخر: " + r.failed.join("، ")); }
  function runHotkey(h) { const a = h.act; if (a === "stream") $("#btnStream").click(); else if (a === "record") $("#btnRec").click(); else if (a === "transition") doTransition(); else if (a === "muteMic") { const m = Object.values(ST.sources).find((s) => s.type === "mic"); if (m) { const x = ST.audio[m.id] = ST.audio[m.id] || {}; x.mute = !x.mute; sendAudio(); renderMixer(); toast(x.mute ? "🎙 المايك مكتوم" : "🎙 المايك شغّال"); } }
    else if (a.startsWith("rule:")) runRule(a.slice(5)); else if (a === "panic") panic(); else if (a === "prevScene") { if (LASTPROG && scene(LASTPROG)) goProgram(LASTPROG); } else if (a === "chatTop") chatWinSet({ top: !chatCfg().top }, true); else if (a === "chatClick") chatWinSet({ click: !chatCfg().click }, true);
    else if (a.startsWith("src:")) { const id = a.slice(4); if (ST.sources[id]) srcVis(id, "toggle"); } else if (a.startsWith("scene:")) { const id = a.slice(6); if (studio) { PV = id; pushStages(); renderAll(); } else goProgram(id); } else if (a.startsWith("sa_")) saHot(a); }

  /* ---------------- الانتقال من OBS (قراءة فقط) ---------------- */
  async function obsImport(B) { if (!N) { B.innerHTML = `<p class="muted">يحتاج برنامج B6O6 Studio على نفس جهاز OBS.</p>`; return; } const files = await N.obs();
    if (!files.length) { B.innerHTML = `<p class="muted">ما لقينا مجموعات مشاهد OBS على هذا الجهاز.</p>`; return; }
    B.innerHTML = `<p class="muted small">نقرأ ملفات OBS فقط بدون أي تعديل عليها. اختر مجموعة المشاهد:</p>` + files.map((f, i) => `<button class="btn" data-obs="${i}" style="margin:4px">${esc(f.data.name || f.file)} (${(f.data.sources || []).filter((s) => s.id === "scene").length} مشهد)</button>`).join("") + `<div id="obsRep"></div>`;
    B.onclick = (e) => { const i = e.target.dataset.obs; if (i == null) return; const rep = convertObs(files[+i].data); $("#obsRep").innerHTML = `<h4>تقرير الاستيراد</h4><p>✓ تم استيراد ${rep.scenes} مشهد و ${rep.ok.length} مصدر.</p>${rep.ok.length ? `<p class="muted small">${rep.ok.map(esc).join("، ")}</p>` : ""}${rep.bad.length ? `<p>⚠ غير مدعوم (${rep.bad.length}):</p><p class="muted small">${rep.bad.map(esc).join("، ")}</p>` : ""}<p class="muted small">مصادر الالتقاط (الشاشة/النوافذ/الكاميرا) تحتاج اختيار الجهاز مرة وحدة من خصائصها.</p>`; renderAll(); touch(); }; }
  function convertObs(o) { const srcs = o.sources || [], byName = new Map(srcs.map((s) => [s.name, s])), ok = [], bad = []; let n = 0; const c = ST.canvases.h, map = {};
    const kind = (id) => ({ dshow_input: "camera", monitor_capture: "display", window_capture: "window", game_capture: "game", image_source: "image", ffmpeg_source: "video", text_gdiplus: "text", text_gdiplus_v2: "text", text_gdiplus_v3: "text", browser_source: "browser", wasapi_input_capture: "mic", wasapi_output_capture: "desktop", color_source: "bg", color_source_v3: "bg" })[id];
    const getSrc = (s) => { if (map[s.name]) return map[s.name]; const k = kind(s.id); if (!k) { if (!bad.includes(s.name + " (" + s.id + ")")) bad.push(s.name + " (" + s.id + ")"); return null; } const st = s.settings || {};
      const set = k === "image" ? { path: st.file } : k === "video" ? { path: st.local_file, loop: !!st.looping } : k === "text" ? { text: st.text || "", size: (st.font && st.font.size) || 64, color: "#ffffff" } : k === "browser" ? { url: st.url, bw: st.width || 800, bh: st.height || 600 } : k === "bg" ? { preset: "night" } : {};
      const id = uid("src"); ST.sources[id] = { id, type: k, name: s.name.slice(0, 60), settings: set, u: Date.now() }; map[s.name] = id; ok.push(s.name); return id; };
    for (const sc of srcs.filter((s) => s.id === "scene")) { n++; const ns = { id: uid("sc"), name: sc.name.slice(0, 60), items: { h: [], v: [] }, u: Date.now() };
      for (const it of ((sc.settings || {}).items || [])) { const s = byName.get(it.name); if (!s) continue; const sid = getSrc(s); if (!sid || SOURCE_TYPES[ST.sources[sid].type].global) continue;
        const sx = (it.scale && it.scale.x) || 1, sy = (it.scale && it.scale.y) || 1, bw = (it.bounds && it.bounds.x) || 0, bh = (it.bounds && it.bounds.y) || 0;
        ns.items.h.push(B6S.normItem({ id: uid("it"), src: sid, x: (it.pos || {}).x || 0, y: (it.pos || {}).y || 0, w: bw || (s.settings && s.settings.width ? s.settings.width * sx : c.w * sx / 2), h: bh || (s.settings && s.settings.height ? s.settings.height * sy : c.h * sy / 2), rot: it.rot || 0, hidden: it.visible === false, locked: !!it.locked }, c)); }
      ST.scenes.push(ns); }
    for (const s of srcs) if (["wasapi_input_capture", "wasapi_output_capture"].includes(s.id)) getSrc(s);
    ST = normState(ST); return { scenes: n, ok, bad }; }

  /* ---------------- المشاهد الجاهزة ---------------- */
  const READY = [["start", "بداية البث", "aurora", "البث يبدأ بعد قليل"], ["game", "الألعاب", null, ""], ["subathon", "السابثون", "gold", ""], ["chal", "التحديات", "neon", "التحدي الحالي"], ["talk", "السوالف", "night", ""], ["pod", "البودكاست", "ocean", "بودكاست بطوط"], ["brb", "الاستراحة", "rose", "راجعين بعد شوي"], ["sleep", "النوم", "night", "بث النوم — تصبحون على خير"], ["ads", "الإعلانات والرعاة", "gold", "برعاية"], ["end", "نهاية البث", "aurora", "شكراً لكم — نشوفكم البث الجاي"]];
  $("#readyScenes").onclick = () => modal(`<div class="mh"><h3>✦ مشاهد جاهزة</h3><button class="ib" data-close>✕</button></div><p class="muted small">كل مشهد يُضاف بعناصره (خلفية فاخرة، عنوان، وإضافات بطوط ستريم المناسبة) وكلها قابلة للتعديل بالكامل بعد الإضافة.</p><div class="types">${READY.map(([k, n, bg, tx]) => `<button class="tcard" data-ready="${k}"><b>${n}</b><small>${[bg && "خلفية " + BG_PRESETS[bg].ar, tx && "«" + tx + "»", { subathon: "مؤقت + قوانين السابثون", game: "أعلى الداعمين + الأليرتات", talk: "الشات الموحد + آخر متابع", chal: "هدف الدونيشن", end: "أعلى الداعمين" }[k]].filter(Boolean).join(" · ")}</small></button>`).join("")}</div>`);
  $("#mbox").addEventListener("click", async (e) => { const r = e.target.closest("[data-ready]"); if (!r) return; const [k, n, bg, tx] = READY.find((x) => x[0] === r.dataset.ready); closeModal();
    const s = { id: uid("sc"), name: n, items: { h: [], v: [] }, u: Date.now() }; ST.scenes.push(s); ST.program = studio ? ST.program : s.id; if (studio) PV = s.id; SEL = null;
    if (bg) addSource("bg", "خلفية — " + n, { preset: bg, speed: 14 }, null, { full: true, bottom: true });
    if (tx) addSource("text", "عنوان — " + n, { text: tx, size: CV === "v" ? 84 : 110, color: "#ffffff", weight: 800, shadow: true }, CV === "v" ? [1000, 260] : [1600, 260]);
    if (!CAT) CAT = await (await fetch("catalog.json")).json();
    const plug = async (id, pos) => { const p = CAT.plugins.find((x) => x.id === id); const d = p.designs[0] || {}; const w = wOf(p, d, "w_" + uid("s").slice(2)); ST.plugins.widgets.push(w); dirty = true; await save(); const src = addSource("plugin", p.ar, { wid: w.id, type: w.type, bw: p.size[0], bh: p.size[1] }, p.size); const it = items().find((i) => i.src === src.id); if (it && pos) { const c = ST.canvases[CV]; Object.assign(it, pos(c, it)); touch(scene()); } };
    const tl = (c, it) => ({ x: 40, y: 40 }), tr = (c, it) => ({ x: c.w - it.w - 40, y: 40 }), bl = (c, it) => ({ x: 40, y: c.h - it.h - 40 });
    if (k === "subathon") { await plug("subathon", (c, it) => ({ x: Math.round((c.w - it.w) / 2), y: 60 })); await plug("srules", tr); }
    if (k === "game") { await plug("topGifts", tl); await plug("alerts", (c, it) => ({ x: Math.round((c.w - it.w) / 2), y: 40 })); }
    if (k === "talk") { await plug("uchat", tr); await plug("lastFollow", bl); }
    if (k === "chal") await plug("donGoal", (c, it) => ({ x: Math.round((c.w - it.w) / 2), y: c.h - it.h - 60 }));
    if (k === "end") await plug("topGifts", (c, it) => ({ x: Math.round((c.w - it.w) / 2), y: Math.round((c.h - it.h) / 2) + 60 }));
    goProgram(ST.program); renderAll(); toast("تمت إضافة مشهد «" + n + "»"); });

  /* ---------------- السابثون (نفس محرك المنصة) ---------------- */
  let WS = null, SA = null, SAlogs = [], skew = 0;
  function connectHub() { if (!SES) return; try { WS = new WebSocket((location.protocol === "https:" ? "wss" : "ws") + "://" + location.host + "/ws"); } catch (e) { return; }
    WS.onopen = () => WS.send(JSON.stringify({ t: "join", room: SES.room, key: SES.key, b: 1 }));
    WS.onmessage = (m) => { let x; try { x = JSON.parse(m.data); } catch (e) { return; } for (const y of x.t === "batch" && Array.isArray(x.ms) ? x.ms : [x]) onHub(y); };
    WS.onclose = () => setTimeout(connectHub, 4000); }
  function onHub(m) { for (const [, p] of pend) if (p.match(m)) { p.done(m); break; } if (m.t === "event" && m.ev && m.ev.type && avatarsOn()) { stageAll("avev", { kind: m.ev.type }); stageLocal("avev", { kind: m.ev.type }); } if (m.t === "snapshot" || m.t === "clock") { if (m.C) SA = m.C.subathon; if (m.now) skew = m.now - Date.now(); if (m.t === "snapshot") SAlogs = (m.logs || []).slice(-30).reverse(); else if (m.logs && m.logs.length) SAlogs = [...m.logs.slice().reverse(), ...SAlogs].slice(0, 30); renderSA(); } }
  const saRem = () => { if (!SA) return 0; const now = Date.now() + skew; return SA.status === "running" && SA.endsAt ? Math.max(0, SA.endsAt - now) : Math.max(0, +SA.remainingMs || 0); };
  const hms = (ms) => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 3600)).padStart(2, "0") + ":" + String(Math.floor(s / 60) % 60).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  const saOp = (op, ex) => WS && WS.readyState === 1 && WS.send(JSON.stringify({ t: "clock-op", target: "subathon", op, source: "manual", ...(ex || {}) }));
  function saHot(a) { if (a === "sa_add1") saOp("add", { ms: 60000, reason: "اختصار" }); if (a === "sa_add5") saOp("add", { ms: 300000, reason: "اختصار" }); if (a === "sa_sub1") saOp("add", { ms: -60000, reason: "اختصار", source: "hotkey" }); if (a === "sa_pause") saOp(SA && SA.status === "running" ? "pause" : "resume"); if (a === "sa_shield") saOp("shield", { on: !(SA && SA.shield && SA.shield.on) }); }
  function renderSA() { const el = $("#rt_sa"); if (!SA) { el.innerHTML = `<p class="muted small">جاري الاتصال بمحرك السابثون في حسابك…</p>`; return; } const sh = SA.shield || {};
    el.innerHTML = `<div class="sa-time" id="saT">${hms(saRem())}</div><div class="muted small" style="text-align:center">${SA.status === "running" ? "شغّال" : SA.status === "paused" ? "موقوف مؤقتاً" : SA.status === "ended" ? "انتهى" : "لم يبدأ"}${SA.shieldIn ? " · 🛡️ محمي الآن" : ""}</div>
      <div class="grid4">${[[60000, "+1د"], [300000, "+5د"], [600000, "+10د"], [3600000, "+1س"]].map(([ms, n]) => `<button class="btn" data-sa="${ms}">${n}</button>`).join("")}</div><div class="grid4">${[[-60000, "−1د"], [-300000, "−5د"], [-600000, "−10د"], [-3600000, "−1س"]].map(([ms, n]) => `<button class="btn" data-sa="${ms}">${n}</button>`).join("")}</div>
      <div class="grid2"><button class="btn ${SA.status === "running" ? "" : "pri"}" data-saop="${SA.status === "running" ? "pause" : SA.status === "idle" || SA.status === "ended" ? "start" : "resume"}">${SA.status === "running" ? "⏸ إيقاف مؤقت" : SA.status === "paused" ? "▶ استكمال" : "▶ بدء"}</button><button class="btn ${sh.on ? "gold" : ""}" data-sashield>🛡️ ${sh.on ? "الحماية مفعّلة" : "حماية الدقائق الأخيرة"}</button></div>
      <a class="btn" href="${location.origin}/dashboard" target="_blank" style="text-align:center;text-decoration:none">تعديل القوانين والتصميم والعناصر في المنصة ↗</a>
      <div><b class="small">سجل الزيادة والإنقاص</b>${SAlogs.slice(0, 14).map((l) => `<div class="logl"><span>${esc(l.reason || l.source || "")}</span><b class="${l.deltaMs > 0 ? "p" : l.deltaMs < 0 ? "n" : ""}">${l.deltaMs > 0 ? "+" : l.deltaMs < 0 ? "−" : ""}${hms(Math.abs(l.deltaMs || 0)).replace(/^00:/, "")}${l.shielded ? " 🛡️" : ""}</b></div>`).join("") || `<p class="muted small">لا يوجد</p>`}</div>`; }
  $("#rt_sa").addEventListener("click", (e) => { const d = e.target.dataset; if (d.sa) saOp("add", { ms: +d.sa, reason: "بطوط ستوديو" }); if (d.saop) saOp(d.saop); if ("sashield" in d) saOp("shield", { on: !(SA && SA.shield && SA.shield.on) }); });
  setInterval(() => { const e = $("#saT"); if (e) e.textContent = hms(saRem()); renderLiveButtons(); }, 500);
  $("#rtabs").onclick = (e) => { const b = e.target.closest("[data-rt]"); if (!b) return; $$("#rtabs button").forEach((x) => x.classList.toggle("on", x === b)); $$(".rt").forEach((x) => x.hidden = x.id !== "rt_" + b.dataset.rt); if (b.dataset.rt === "chat") renderChat(); if (b.dataset.rt === "ai") renderAI(); };
  function renderChat() { const el = $("#rt_chat"); if (el.dataset.on) return; el.dataset.on = 1; const w = { id: "pv_chat", type: "uchat", x: 0, y: 0, w: 1, h: 1 };
    const url = (pop) => `${ovBase()}?layout=studio&only=pv_chat&cv=vertical&pw=${encodeURIComponent(b64({ ...w, fontScale: +(localStorage.getItem("b6s_chatfs") || 1) }))}${pop ? "&b6pop=1" : ""}`;
    el.innerHTML = `<p class="muted small">شاتك أنت (يظهر لك فقط داخل البرنامج). لإظهار الشات للمشاهدين: ＋ ← «شات المشاهدين داخل البث».</p><div class="chatbar"><button class="btn sm" id="chatPop" title="فصل الشات في نافذة مستقلة تقدر تحركها وتكبرها">↗ نافذة مستقلة</button><label class="small">الحجم <input type="range" min=".6" max="2" step=".1" value="${localStorage.getItem("b6s_chatfs") || 1}" id="chatFs"></label><label class="small">الشفافية <input type="range" min=".3" max="1" step=".05" value="1" id="chatOp"></label></div><div id="chatOpts" class="chatopts"></div><iframe class="chatfr" src="${chatUrl()}"></iframe>`;
    $("#chatOp").oninput = (e) => { $(".chatfr").style.opacity = e.target.value; };
    $("#chatFs").onchange = (e) => { localStorage.setItem("b6s_chatfs", e.target.value); $(".chatfr").src = chatUrl(); };
    $("#chatPop").onclick = () => openChatPop(); renderChatOpts(); }

  /* ---------------- بطوط الذكي: تشخيص حقيقي من بيانات الجهاز والبث ---------------- */
  function renderAI() { const out = [], s = STATS, push = (k, m) => out.push(`<div class="it ${k}">${m}</div>`);
    if (WEB) push("w", "أنت تستخدم واجهة الويب. التشخيص الكامل (المعالج، الإطارات، الاتصال) يشتغل داخل برنامج B6O6 Studio.");
    const best = ENC.find((k) => k !== "x264"); push(best ? "g" : "w", best ? `جهازك يدعم الترميز بكرت الشاشة (${{ nvenc: "NVIDIA NVENC", amf: "AMD AMF", qsv: "Intel Quick Sync" }[best]}) — اختر «تلقائي» ويستخدمه بدون ما يثقل على اللعبة.` : "ما لقينا ترميز بكرت الشاشة — البث بيكون على المعالج (x264). للألعاب الثقيلة اختر 720p و 30fps.");
    if (s) { if (s.cpu > 85) push("e", `المعالج ${s.cpu}% — قلّل الدقة أو الإطارات أو استخدم ترميز كرت الشاشة.`);
      for (const o of s.outs) { if (o.kind !== "stream") continue; if (o.speed && o.speed < .95) push("e", `البث ${o.cv === "v" ? "الطولي" : "العرضي"} أبطأ من الوقت الحقيقي (${o.speed.toFixed(2)}x): ضعف في الاتصال أو الجهاز. خفّض الـBitrate إلى ${Math.round(o.kbps * .7)} kbps.`); if (o.drop / (o.frames || 1) > .02) push("w", `إطارات مفقودة ${(100 * o.drop / (o.frames || 1)).toFixed(1)}% — الجهاز ما يلحق: قلّل الإطارات إلى 30 أو الدقة.`); } }
    const mic = Object.values(ST.sources).find((x) => x.type === "mic"); if (!mic) push("w", "ما فيه ميكروفون في المكسر — أضفه من ＋ ← ميكروفون."); else { const m = METERS[mic.id]; if (m && m.peak < -55) push("w", "المايك ساكت تماماً — تأكد إنه الجهاز الصحيح وإنه مو مكتوم في ويندوز."); else if (m && m.peak > -1) push("w", "صوت المايك يوصل للحد (تشويش) — نزّل مستواه أو فعّل الضاغط."); else if (m) push("g", "المايك شغّال ومستواه مناسب."); if ((ST.audio[mic.id] || {}).mute) push("w", "المايك مكتوم في المكسر."); }
    const blk = checkBlack(); if (blk) push("e", blk);
    const sc = scene(ST.program); if (!(sc.items[CV] || []).length) push("w", `المشهد «${esc(sc.name)}» فاضي — جرّب «مشاهد جاهزة» ✦.`);
    if (!ST.outputs.length) push("w", "ما أضفت منصة بث — من الإعدادات ← منصات البث."); else for (const o of ST.outputs) if (!KEYS[o.id] && N) push("w", `${esc(o.name)}: بدون مفتاح بث.`);
    $("#rt_ai").innerHTML = `<div class="ai"><button class="btn gold" id="aiQ" style="width:100%;margin-bottom:8px">🩺 فحص جودة البث</button><p class="muted small">فحص فعلي لجهازك وبثك الحين — ما يغيّر أي إعداد بدون موافقتك.</p>${out.join("")}<button class="btn" id="aiRe">إعادة الفحص</button></div>`; $("#aiRe").onclick = renderAI; $("#aiQ").onclick = openQuality; }
  /* ---------------- فحص جودة البث: قياسات حقيقية فقط + السبب المحتمل والحل ---------------- */
  function qualityRows() { const s = STATS, R = [], tip = [], P = perfEff(), add = (n, v, st, note) => R.push(`<tr class="${st || ""}"><td>${n}</td><td><b>${v}</b></td><td class="small">${note || ""}</td></tr>`), na = "غير متاح";
    const cams = (PGSTAT.cams || []); if (cams.length) for (const c of cams) { const bad = c.fps < 20; add((c.type === "camera" ? "📷 كاميرا: " : "🖥 التقاط: ") + esc(c.name || ""), c.fps + " fps", bad ? "e" : "g"); if (bad) tip.push(c.type === "camera" ? `يا عسل، الكاميرا «${esc(c.name)}» تعطي ${c.fps} إطار بس — غالباً الإضاءة ضعيفة أو الكاميرا مشغولة ببرنامج ثاني أو منفذ USB بطيء. جرّب إضاءة أقوى أو منفذ USB 3 أو دقة أقل للكاميرا.` : `يا عسل، التقاط «${esc(c.name)}» بطيء (${c.fps} إطار) — شغّل اللعبة بوضع Borderless/Windowed وخفّف إعدادات اللعبة أو حدّد إطاراتها.`); }
    else add("📷 الكاميرا / الالتقاط", N ? "ما فيه كاميرا أو التقاط في المشهد" : na, "", N ? "" : "يحتاج برنامج B6O6 Studio");
    add("👁 المعاينة", P.paused ? "متوقفة" : PVSTAT.fps != null ? PVSTAT.fps + " fps" : na, !P.paused && PVSTAT.fps != null && PVSTAT.fps < 20 ? "w" : "g", P.mode === "frames" ? "من محرك البث" : "حية بكرت الشاشة");
    if (!P.paused && PVSTAT.fps != null && PVSTAT.fps < 20) tip.push("يا عسل، المعاينة بطيئة على جهازك — من الإعدادات ← الأداء والمعاينة اختر «الأجهزة الضعيفة» أو خفّض جودة المعاينة. جودة البث نفسها ما تتأثر.");
    if (!s) { add("البث", "يحتاج برنامج B6O6 Studio", "", ""); return { R, tip }; }
    add("🧠 المعالج", s.cpu + "%" + ` (البرنامج ${s.appCpu}%)`, s.cpu > 90 ? "e" : s.cpu > 75 ? "w" : "g"); if (s.cpu > 85) tip.push("يا عسل، المعالج عليه ضغط مرتفع — استخدم الترميز بكرت الشاشة أو خفّض إطارات البث إلى 30.");
    add("🎮 كرت الشاشة", s.gpuPct != null ? s.gpuPct + "%" : na, s.gpuPct > 92 ? "e" : s.gpuPct > 80 ? "w" : "g", s.gpu ? esc(s.gpu) : ""); if (s.gpuPct > 90) tip.push("يا عسل، كرت الشاشة عليه ضغط مرتفع. جرّب تخفيض جودة المعاينة أو إيقافها مؤقتاً لتحسين الأداء، أو حدّد إطارات اللعبة.");
    add("💾 الرام", `${(s.ramUsed / 1024).toFixed(1)} / ${(s.ramTot / 1024).toFixed(1)} GB` + (s.appRam ? ` (البرنامج ${(s.appRam / 1024).toFixed(1)} GB)` : ""), s.ramUsed / s.ramTot > .92 ? "e" : s.ramUsed / s.ramTot > .85 ? "w" : "g"); if (s.ramUsed / s.ramTot > .9) tip.push("يا عسل، الرام قربت تخلص — سكّر المتصفحات والبرامج اللي ما تحتاجها أثناء البث.");
    add("🖥 استجابة البرنامج", s.mainLag ? s.mainLag.max + " ms" : na, s.mainLag && s.mainLag.max > 120 ? "w" : "g");
    add("🧩 تأخير معالجة الإضافات", PGSTAT.lagMax != null ? PGSTAT.lagAvg + " / " + PGSTAT.lagMax + " ms" : na, PGSTAT.lagMax > 100 ? "w" : "g"); if (PGSTAT.lagMax > 150) tip.push("يا عسل، الإضافات المتحركة تأخذ وقت معالجة — قلّل عدد الإضافات المتحركة في نفس المشهد أو اخفِ اللي ما تحتاجها.");
    const st = s.outs.filter((o) => o.kind === "stream"), rc = s.outs.find((o) => o.kind === "rec");
    if (!st.length) add("📡 البث", "غير شغّال", "", "ابدأ البث لقياس الإرسال والإطارات والاتصال");
    for (const o of st) { const nm = o.cv === "v" ? "الطولي" : "العرضي", dr = o.drop / (o.frames || 1);
      add(`📡 إطارات البث ${nm}`, `${o.fps.toFixed(0)} / ${o.tFps || "—"} fps`, o.tFps && o.fps < o.tFps * .9 ? "e" : "g", esc(o.enc) + (o.codec ? " · " + o.codec : "") + (o.outRes ? " · " + o.outRes : "") + (o.hq === false ? " · إعدادات آمنة" : ""));
      if (o.colorPath) add(`🎨 الألوان ${nm}`, o.colorPath === "rec709" ? "Rec.709 (القياسي)" : "BT.601 من كرت الشاشة (موسوم)", "g", "نطاق Limited 16–235 · بدون تحويل مكرر");
      add(`⬆️ سرعة الإرسال ${nm}`, `${o.kbpsNow != null ? o.kbpsNow : o.kbps} kbps` + (o.tKbps ? ` من ${o.tKbps}` : ""), o.tKbps && (o.kbpsNow || o.kbps) < o.tKbps * .75 ? "e" : "g");
      add(`⏱ تأخير الترميز ${nm}`, o.speed ? o.speed.toFixed(2) + "x" : na, o.speed && o.speed < .95 ? "e" : "g", "1.00x = في الوقت الحقيقي");
      add(`🎞 الإطارات المفقودة ${nm}`, `${o.drop} (${(100 * dr).toFixed(1)}%)`, dr > .02 ? "e" : dr > .005 ? "w" : "g", `الترميز ${o.ffDrop ?? "—"} · البرنامج ${o.appDrop ?? "—"}`);
      add(`🌐 حالة الاتصال ${nm}`, o.ok ? "مستقر" : "غير مستقر", o.ok ? "g" : "e", o.retry ? `إعادة اتصال ${o.retry}` : "");
      add(`🔊 استقرار الصوت والصورة ${nm}`, o.dup || o.ffDrop ? `تكرار ${o.dup || 0} · إسقاط ${o.ffDrop || 0}` : "مستقر", (o.dup || 0) / (o.frames || 1) > .02 ? "w" : "g");
      if (o.speed && o.speed < .95) tip.push(o.hw ? `يا عسل، الترميز ${nm} ما يلحق (${o.speed.toFixed(2)}x) — كرت الشاشة مشغول باللعبة: حدّد إطارات اللعبة أو خفّض دقة البث.` : `يا عسل، الترميز ${nm} على المعالج وما يلحق (${o.speed.toFixed(2)}x) — اختر الترميز بكرت الشاشة (NVENC/AMF/Quick Sync) أو خفّض الدقة إلى 720p.`);
      else if (o.tKbps && (o.kbpsNow || o.kbps) < o.tKbps * .75 && o.upSec > 10) tip.push(`يا عسل، سرعة الرفع عندك أقل من المطلوب للبث ${nm} (${o.kbpsNow || o.kbps} من ${o.tKbps} kbps) — المشكلة من الإنترنت مو من الجهاز. خفّض الـBitrate إلى ${Math.round((o.kbpsNow || o.kbps) * .8)} kbps أو استخدم كيبل بدل الواي فاي.`);
      if (!o.ok && o.retry) tip.push(`يا عسل، البث ${nm} ينقطع ويرجع — تحقق من الإنترنت أو مفتاح البث.`); if (dr > .02 && !(o.speed && o.speed < .95)) tip.push("يا عسل، فيه إطارات مفقودة من البرنامج نفسه — قلّل المؤثرات أو خفّض جودة المعاينة."); }
    if (s.sync) { const y = s.sync; add("⏱ مزامنة الصوت والصورة", `تأخير الصوت ${y.applied} ms` + (y.skew != null ? ` · فرق ${y.skew} ms` : ""), y.skew != null && Math.abs(y.skew) > 40 ? "w" : "g", y.auto ? `تلقائي (كاميرا ${y.cam != null ? y.cam + "ms" : "—"} · مايك ${y.mic != null ? y.mic + "ms" : "—"})` : "يدوي"); }
    if (rc) add("⏺ التسجيل", `${rc.fps.toFixed(0)} fps · ${rc.speed ? rc.speed.toFixed(2) + "x" : "—"}`, rc.speed && rc.speed < .95 ? "e" : "g", esc(rc.enc));
    if (st.length && !tip.length) tip.push("✅ يا عسل، جودة البث ممتازة والاتصال مستقر.");
    return { R, tip }; }
  function openQuality() { const draw = () => { const b = $("#qbody"); if (!b) { clearInterval(openQuality.t); return; } const { R, tip } = qualityRows();
      b.innerHTML = `<table class="qtab">${R.join("")}</table><h4>${tip.length ? "التشخيص والحلول" : "✓ ما فيه مشاكل ظاهرة الحين"}</h4>${tip.map((t) => `<div class="it w">${t}</div>`).join("")}<p class="muted small">كل الأرقام قياسات حقيقية من جهازك وبثك تتحدث كل ثانية. اللي يظهر «غير متاح» ما نقدر نقيسه هنا، وما نعرض رقم تقديري بداله. اتصال المشاهد بالمنصة نفسها ما نقدر نقيسه من جهازك.</p>`; };
    modal(`<div class="mh"><h3>🩺 فحص جودة البث</h3><button class="ib" data-close>✕</button></div><div id="qbody" class="ai"></div>`, "wide"); draw(); clearInterval(openQuality.t); openQuality.t = setInterval(draw, 1000); }
  function checkBlack() { const c = $(`canvas[data-cv="${CV}"][data-src="program"]`); if (!c || !c.width) return ""; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { s += d[i] + d[i + 1] + d[i + 2]; n++; } return s / (n * 3) < 4 && (scene(ST.program).items[CV] || []).length ? "صورة البث سوداء بالكامل — غالباً اللعبة بوضع ملء الشاشة الحصري أو مصدر الالتقاط مقفل. غيّر اللعبة إلى Borderless." : ""; }

  /* ---------------- عرض كامل ---------------- */
  function renderAll() { renderScenes(); renderSources(); renderCanvases(); renderMixer(); renderOuts(); renderLiveButtons(); $("#trType").value = ST.transition.type; $("#trMs").value = ST.transition.ms;
    $("#cvTabs").innerHTML = cvOn().length > 1 ? cvOn().map((k) => `<button class="${k === CV ? "on" : ""}" data-cvt="${k}">تحرير ${k === "h" ? "العرضي" : "الطولي"}</button>`).join("") : ""; }
  $("#cvTabs").onclick = (e) => { const b = e.target.closest("[data-cvt]"); if (b) { CV = b.dataset.cvt; SEL = null; renderAll(); } };
  $("#trType").innerHTML = Object.entries(TRANSITIONS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("");
  $("#trType").onchange = $("#trMs").onchange = () => { ST.transition = { type: $("#trType").value, ms: clamp(+$("#trMs").value || 300, 0, 5000) }; ST.u = Date.now(); touch(); };
  $("#btnLang").onclick = () => { LANG = LANG === "en" ? "ar" : "en"; localStorage.setItem("b6s_lang", LANG); applyLang(); renderAll(); };
  $("#btnMode").onclick = () => { const s = !document.body.classList.contains("simple"); document.body.classList.toggle("simple", s); localStorage.setItem("b6s_simple", s ? "1" : ""); $("#btnMode").textContent = s ? "مبتدئ" : "احترافي"; };
  $("#btnUpdate").onclick = async () => { const r = await N.update("install"); if (r && !r.ok) return toast(r.error); toast("⬆ جاري التحديث — البرنامج يقفل ثواني ويفتح لحاله بعد التثبيت"); };

  /* ---------------- التشغيل + الجلسة والاشتراك ---------------- */
  function showLogin() { $("#boot").innerHTML = `<div class="logo-x"><b>B6O6</b><span>STUDIO</span></div><p>سجّل دخولك بحساب بطوط ستريم — نفس حسابك ونفس إعداداتك.</p><a class="btn gold" href="/login?next=/studio/app.html" style="text-decoration:none">تسجيل الدخول</a>`; $("#boot").hidden = false; $("#app").hidden = true; }
  async function boot() {
    const r = await api("/api/studio/session").catch(() => null); if (!r || r.status === 401) return showLogin(); SES = await r.json();
    const p = await (await api("/api/studio/profile")).json(); REV = p.rev || 0; ST = normState(p.data); let first = !p.rev;
    try { const b = JSON.parse(localStorage.getItem("b6s_backup") || "null"); if (b && b.pending && b.data && (b.rev || 0) >= REV - 0) { ST = merge(normState(b.data), ST); dirty = true; first = false; setTimeout(() => { save(); toast("✓ رجّعنا آخر تعديلات ما انحفظت قبل الإغلاق"); }, 800); } } catch (e) {}
    $("#userName").textContent = SES.user.name || SES.user.email; const sc = $("#subChip"); sc.textContent = SES.sub.full ? (SES.sub.daysLeft != null ? `${SES.sub.label} · باقي ${SES.sub.daysLeft} يوم` : SES.sub.label) : SES.sub.label + " — جدّد للبث"; sc.classList.toggle("bad", !SES.sub.full);
    if (N) { const inf = await N.info(); ENC = inf.encoders || ENC; ENCCAPS = inf.encCaps || ENCCAPS; if (inf.cores) DEV = { cores: inf.cores, memGB: inf.memGB || DEV.memGB }; LIVE = inf.live || LIVE; $("#ver").textContent = "v" + inf.version; KEYS = await N.keys("list"); regHotkeys(); }
    else { $("#ver").textContent = "web"; const b = $("#webBanner"); b.hidden = false; b.innerHTML = "هذه واجهة <b>بطوط ستوديو</b> في المتصفح: تقدر ترتب المشاهد والإضافات وتتزامن مع حسابك. البث والتسجيل والتقاط الشاشة والكاميرا تشتغل داخل برنامج B6O6 Studio على الويندوز."; }
    document.body.classList.toggle("simple", localStorage.getItem("b6s_simple") === "1"); $("#btnMode").textContent = document.body.classList.contains("simple") ? "مبتدئ" : "احترافي";
    HC = hsnap(); $("#boot").hidden = true; $("#app").hidden = false; applyLang(); renderAll(); pushStages(); renderHist(); connectHub(); renderSA(); renderStatus(); setInterval(pull, 20000);
    if (first) { dirty = true; save(); setTimeout(() => openSetup(), 600); }
  }
  /* ---------------- V31.1 فحص صحة البرنامج: نتائج حقيقية فقط، وإصلاح آمن بموافقتك ---------------- */
  const SRCERR = {};
  async function renderHealth(B) { B.innerHTML = `<p class="muted small">يفحص جهازك وبرنامجك ومصادرك فعلياً الحين. ما يغيّر أي إعداد بدون ما تضغط «إصلاح».</p><button class="btn gold" id="hcRun" style="width:100%">🩺 بدء الفحص الشامل</button><div id="hcOut"></div>`; $("#hcRun").onclick = () => runHealth(B); }
  async function runHealth(B) { const out = $("#hcOut"); out.innerHTML = `<p class="muted">جاري الفحص…</p>`; const R = [], FIX = {}; let fx = 0;
    const row = (st, name, val, note, fix) => { const id = fix ? "f" + fx++ : null; if (fix) FIX[id] = fix; R.push(`<tr class="${{ ok: "g", warn: "w", bad: "e", off: "w", na: "" }[st]}"><td>${name}</td><td><b>${{ ok: "✓ سليم", warn: "⚠ يحتاج مراجعة", bad: "✕ مشكلة", off: "○ غير متصل", na: "— غير قابل للفحص حالياً" }[st]}</b></td><td class="small">${val || ""}${note ? `<div class="muted">${note}</div>` : ""}</td><td>${id ? `<button class="btn sm" data-hfix="${id}">إصلاح</button>` : ""}</td></tr>`); };
    const H = N && N.health ? await N.health().catch(() => null) : null, devs = navigator.mediaDevices ? await navigator.mediaDevices.enumerateDevices().catch(() => []) : [], S = STATS, PG = PGSTAT || {};
    // الإصدار والتحديث
    if (!N) row("na", "إصدار البرنامج", "واجهة الويب", "الفحص الكامل داخل برنامج B6O6 Studio"); else row(H && H.update ? "warn" : "ok", "إصدار البرنامج", "v" + ((H && H.version) || $("#ver").textContent.replace(/^v/, "")), H && H.update ? `تحديث ${esc(H.update.version)} جاهز — ينثبت لما تقفل البرنامج (ما يوقف بثك)` : !H ? "⚠ إصدارك قديم وما يدعم الفحص الكامل — حدّث البرنامج" : "");
    // الكاميرات
    const cams = Object.values(ST.sources).filter((s) => s.type === "camera"), camDevs = devs.filter((d) => d.kind === "videoinput");
    if (!cams.length) row("na", "📷 الكاميرا", "ما فيه كاميرا مضافة");
    for (const c of cams) { const st = c.settings || {}, dev = camDevs.find((d) => d.deviceId === st.deviceId) || (!st.deviceId && camDevs[0]), cf = (PG.cams || []).find((x) => x.name === c.name && x.type === "camera"), err = SRCERR[c.id];
      if (!dev) row("bad", "📷 " + esc(c.name), "الجهاز غير موصول", camDevs.length ? `الأجهزة الموجودة: ${camDevs.map((d) => esc(d.label || "كاميرا")).join("، ")} — اختر جهاز من خصائص المصدر` : "وصّل الكاميرا أو تأكد إن ويندوز يسمح للتطبيقات بالكاميرا", () => openProps(null, c.id));
      else if (cf && cf.fps > 0) row(cf.fps < 20 ? "warn" : "ok", "📷 " + esc(c.name), `${cf.fps} إطار/ث — ${esc(dev.label || "")}`, cf.fps < 20 ? "إطارات قليلة: إضاءة ضعيفة أو منفذ USB بطيء" : "");
      else if (err && Date.now() - err.at < 120000) row("bad", "📷 " + esc(c.name), esc(err.err), "", () => restartSrc(c.id));
      else if (!N) row("na", "📷 " + esc(c.name), "موجودة — قياس الإطارات داخل البرنامج فقط");
      else row(PG.cams ? "warn" : "na", "📷 " + esc(c.name), PG.cams ? "ما وصل منها إطارات في البث — مخفية أو متوقفة" : "ما وصل قياس من محرك البث بعد", "", PG.cams ? () => restartSrc(c.id) : null); }
    // الميكروفون وأجهزة الصوت
    const mics = Object.values(ST.sources).filter((s) => s.type === "mic"), ain = devs.filter((d) => d.kind === "audioinput");
    if (!mics.length) row("warn", "🎙 الميكروفون", "ما فيه مايك في المكسر", "أضفه من ＋ ← ميكروفون");
    for (const m of mics) { const dev = ain.find((d) => d.deviceId === (m.settings || {}).deviceId) || (!(m.settings || {}).deviceId && ain[0]), mt = METERS[m.id], a = ST.audio[m.id] || {};
      if (!dev) row("bad", "🎙 " + esc(m.name), "الجهاز غير موصول", "وصّله أو اختر جهاز ثاني", () => openProps(null, m.id));
      else if (m.off || a.mute) row("warn", "🎙 " + esc(m.name), m.off ? "موقوف" : "مكتوم في المكسر");
      else if (!mt) row(N ? "warn" : "na", "🎙 " + esc(m.name), "ما وصل مستوى الصوت بعد");
      else if (mt.peak < -60) row("warn", "🎙 " + esc(m.name), `ساكت (${Math.round(mt.peak)} dB)`, "تكلّم الحين وأعد الفحص — لو بقى ساكت: الجهاز الخطأ أو مكتوم في ويندوز/GoXLR");
      else if (mt.peak > -1) row("warn", "🎙 " + esc(m.name), `يوصل للحد (${Math.round(mt.peak)} dB)`, "نزّل المستوى — يسبب تشويش");
      else row("ok", "🎙 " + esc(m.name), `${Math.round(mt.peak)} dB — ${esc(dev.label || "")}`); }
    row(ain.length ? "ok" : "bad", "🔈 أجهزة الصوت", `${ain.length} إدخال · ${devs.filter((d) => d.kind === "audiooutput").length} إخراج`, devs.length && !devs.some((d) => d.label) ? "ويندوز ما أعطى أسماء الأجهزة — راجع صلاحيات الخصوصية" : "");
    // صلاحيات ويندوز
    const denied = Object.values(SRCERR).some((e) => /ويندوز مانع|NotAllowed|Permission/i.test(e.err)); row(!N ? "na" : denied ? "bad" : devs.some((d) => d.label) ? "ok" : "warn", "🔐 صلاحيات ويندوز (الكاميرا/المايك)", denied ? "ويندوز مانع الوصول" : devs.some((d) => d.label) ? "مسموح" : "غير مؤكد", denied ? "إعدادات ويندوز ← الخصوصية ← الكاميرا/الميكروفون ← اسمح لتطبيقات سطح المكتب" : "");
    // مصادر الالتقاط
    const caps = Object.values(ST.sources).filter((s) => ["display", "window", "game"].includes(s.type)), list = caps.length && N ? await N.sources().catch(() => []) : [];
    for (const c of caps) { const ok = list.some((x) => x.id === (c.settings || {}).sourceId), cf = (PG.cams || []).find((x) => x.name === c.name && x.type !== "camera");
      if (!N) row("na", "🖥 " + esc(c.name), "داخل البرنامج فقط"); else if (!ok) row("bad", "🖥 " + esc(c.name), c.type === "display" ? "الشاشة ما عادت موجودة" : "النافذة/اللعبة مقفلة أو تغيّرت", "افتح اللعبة ثم اضغط إصلاح — نلقاها بالاسم", () => onFindSrc({ d: { id: c.id } }));
      else row(cf && cf.fps === 0 ? "warn" : "ok", "🖥 " + esc(c.name), cf ? cf.fps + " إطار/ث" : "موجودة", cf && cf.fps === 0 ? "الصورة واقفة — غالباً مصغّرة" : "", () => restartSrc(c.id)); }
    // محرك البث وكرت الشاشة والمعالج
    if (!N) row("na", "⚙ محرك البث", "داخل البرنامج فقط"); else { const best = ENC.find((k) => k !== "x264"); row(H && H.ffmpeg && !H.ffmpeg.ok ? "bad" : "ok", "⚙ محرك البث (FFmpeg)", (H && H.ffmpeg ? (H.ffmpeg.path === "bundled" ? "مدمج" : "من النظام") : "") + " · المرمّزات: " + ENC.join("، "), best ? "" : "ما فيه ترميز بكرت الشاشة — البث على المعالج");
      for (const o of (S && S.outs) || []) if (o.kind === "stream") row(o.speed && o.speed < .95 ? "bad" : (o.drop / (o.frames || 1)) > .02 ? "warn" : "ok", `📡 البث ${o.cv === "v" ? "الطولي" : "العرضي"} (الحين)`, `${o.fps || 0} إطار/ث · ${o.kbps || 0} kbps · ${o.speed ? o.speed.toFixed(2) + "x" : ""}`, o.speed && o.speed < .95 ? "الجهاز أو الاتصال ما يلحق — خفّض الإطارات/الدقة/Bitrate" : "");
      row(!S ? "na" : S.gpuPct > 90 ? "warn" : "ok", "🎮 كرت الشاشة", S ? `${esc(S.gpu || "")} · ${S.gpuPct != null ? S.gpuPct + "%" : "غير متاح"}` : "");
      row(!S ? "na" : S.cpu > 85 ? "warn" : "ok", "🧠 المعالج والرام", S ? `المعالج ${S.cpu}% · الرام ${Math.round(S.ramUsed / 1024)} / ${Math.round(S.ramTot / 1024)} GB · البرنامج ${Math.round((S.appRam || 0) / 1024)} GB` : "");
      if (S && S.mainLag != null) row(S.mainLag > 100 ? "warn" : "ok", "⏱ استجابة البرنامج", S.mainLag + " ms"); }
    // الاتصال والخدمات
    const t0 = performance.now(), api0 = await api("/api/studio/session").then((r) => ({ ok: r.ok, ms: Math.round(performance.now() - t0) })).catch(() => ({ ok: false }));
    row(!navigator.onLine ? "off" : api0.ok ? (api0.ms > 1500 ? "warn" : "ok") : "bad", "🌐 الاتصال بالإنترنت وخادم بطوط ستريم", api0.ok ? api0.ms + " ms" : "تعذّر الوصول للخادم", api0.ms > 1500 ? "الاتصال بطيء" : "");
    if (H) for (const r of H.rtmp || []) row(r.ok ? (r.ms > 400 ? "warn" : "ok") : "bad", "📡 خادم البث " + esc(r.host), r.ok ? r.ms + " ms" : "تعذّر الاتصال (" + esc(r.err || "") + ")", r.ok ? "" : "الإنترنت أو جدار الحماية يمنع منفذ البث");
    else if (N) row("na", "📡 خوادم البث", "حدّث البرنامج لفحصها");
    if (!ST.outputs.length) row("warn", "📡 منصات البث", "ما أضفت منصة", "الإعدادات ← منصات البث"); else for (const o of ST.outputs) if (N && !KEYS[o.id] && o.on !== false) row("warn", "🔑 " + esc(o.name), "بدون مفتاح بث");
    row(WS && WS.readyState === 1 ? "ok" : "off", "🔗 خدمة التفاعلات والسابثون (حسابك)", WS && WS.readyState === 1 ? "متصلة" : "غير متصلة", WS && WS.readyState === 1 ? "" : "تنعاد تلقائياً — أو اضغط إصلاح", WS && WS.readyState === 1 ? null : () => { try { WS && WS.close(); } catch (e) {} connectHub(); });
    row(SES && SES.sub && SES.sub.full ? "ok" : "warn", "👤 الحساب والاشتراك", SES ? esc(SES.sub.label || "") : "");
    // المساحة
    if (H && H.disk) row(H.disk.error ? "na" : H.disk.freeGB < 5 ? "bad" : H.disk.freeGB < 20 ? "warn" : "ok", "💾 المساحة (مجلد التسجيل)", H.disk.error ? esc(H.disk.error) : `${H.disk.freeGB} GB فاضية من ${H.disk.totGB}`, H.disk.freeGB < 20 ? "ساعة تسجيل 1080p60 تاخذ قرابة 5 GB" : ""); else row("na", "💾 المساحة", N ? "حدّث البرنامج لفحصها" : "داخل البرنامج فقط");
    out.innerHTML = `<table class="qtab hc">${R.join("")}</table><p class="muted small">آخر فحص: ${new Date().toLocaleTimeString("ar-SA")}</p>`;
    out.onclick = (e) => { const f = e.target.dataset.hfix; if (f && FIX[f]) { FIX[f](); toast("تم — أعد الفحص بعد ثواني"); } }; }
  /* ======================= V32.1 — SMART SETUP & PERFECT LAYOUT ======================= */
  const LAY = window.B6L;
  try { fetch("safezones.json", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((z) => { if (z) LAY.setZones(z); }).catch(() => {}); } catch (e) {}
  /* ---- إعدادات الحدود الذكية (على هذا الجهاز) ---- */
  const SZ = (() => { try { return { on: false, warn: true, snap: false, block: false, ...JSON.parse(localStorage.getItem("b6s_sz") || "{}") }; } catch (e) { return { on: false, warn: true }; } })();
  const szSave = () => { try { localStorage.setItem("b6s_sz", JSON.stringify(SZ)); } catch (e) {} };
  const platOf = (cv) => { const o = ST.outputs.find((x) => x.canvas === cv && x.on) || ST.outputs.find((x) => x.canvas === cv); return o ? o.platform : cv === "v" ? "tiktok" : "youtube"; };
  const zonesNow = (cv) => LAY.zonesFor(platOf(cv), cv);
  /** المستطيل المرئي للعنصر كنسبة من اللوحة */
  const nrect = (it, cv) => { const c = ST.canvases[cv || CV], r = vis(it); return [r.x / c.w, r.y / c.h, r.w / c.w, r.h / c.h]; };
  function zoneHit(it, cv) { const r = nrect(it, cv), a = Math.max(1e-6, r[2] * r[3]); let red = 0, yel = 0, nm = ""; for (const z of zonesNow(cv || CV)) { const o = LAY.overlap(r, z.r) / a; if (z.k === "red" && o > red) { red = o; nm = z.n; } if (z.k === "yellow" && o > yel) yel = o; } return { red, yel, nm }; }
  /** يحرّك العنصر لأقرب مكان ما يغطيه شي (حتى maxShift من اللوحة) */
  function safeNudge(it, maxShift) { const c = ST.canvases[CV], cur = zoneHit(it); if (cur.red < .02) return false; const x0 = it.x, y0 = it.y; let best = null;
    for (let s = .01; s <= maxShift + 1e-9; s += .01) { for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { it.x = Math.round(x0 + dx * s * c.w); it.y = Math.round(y0 + dy * s * c.h); const r = nrect(it); if (r[0] < -.001 || r[1] < -.001 || r[0] + r[2] > 1.001 || r[1] + r[3] > 1.001) continue; if (zoneHit(it).red < .02) { best = [it.x, it.y]; break; } } if (best) break; }
    if (best) { [it.x, it.y] = best; return true; } it.x = x0; it.y = y0; return false; }
  function drawZones(ed, k) { const c = ST.canvases[CV]; if (!SZ.on && !PERF.safe) return; const seen = new Set();
    // نفس المنطقة بكل مقاسات الجوالات = مربع واحد (أوسع حدودها) حتى ما تتكدس الكتابة
    const M = new Map(); for (const z0 of zonesNow(CV)) { const nm = z0.n.replace(/^يتقص في .*/, "يتقص في بعض الجوالات"), side = nm === "يتقص في بعض الجوالات" ? (z0.r[0] < .5 ? "L" : "R") : "", key = z0.k + nm + side, o = M.get(key);
      if (!o) M.set(key, { n: nm, k: z0.k, r: [...z0.r] }); else { const x0 = Math.min(o.r[0], z0.r[0]), y0 = Math.min(o.r[1], z0.r[1]), x1 = Math.max(o.r[0] + o.r[2], z0.r[0] + z0.r[2]), y1 = Math.max(o.r[1] + o.r[3], z0.r[1] + z0.r[3]); o.r = [x0, y0, x1 - x0, y1 - y0]; } }
    for (const z of M.values()) { const key = z.k + z.r.map((v) => v.toFixed(3)).join(","); if (seen.has(key)) continue; seen.add(key); const e = document.createElement("i"); e.className = "safez " + z.k; Object.assign(e.style, { left: z.r[0] * c.w * k + "px", top: z.r[1] * c.h * k + "px", width: z.r[2] * c.w * k + "px", height: z.r[3] * c.h * k + "px" }); e.dataset.n = z.n; ed.appendChild(e); }
    if (CV === "v" && LAY.ZONES.safe_v) { const g = LAY.ZONES.safe_v.cam, e = document.createElement("i"); e.className = "safez green"; Object.assign(e.style, { left: g[0] * c.w * k + "px", top: g[1] * c.h * k + "px", width: g[2] * c.w * k + "px", height: g[3] * c.h * k + "px" }); e.dataset.n = "منطقة آمنة للكاميرا والنصوص والقوائم"; ed.appendChild(e); }
    for (const it of items()) { if (it.hidden) continue; const r = vis(it), e = document.createElement("i"); e.className = "srcbound"; Object.assign(e.style, { left: r.x * k + "px", top: r.y * k + "px", width: r.w * k + "px", height: r.h * k + "px" }); ed.appendChild(e); } }
  function zoneBadge(ed, k, it, sel) { if (!SZ.warn || !it || !(SZ.on || DRAG)) return; const z = zoneHit(it), r = vis(it);
    if (z.red > .12) { const b = document.createElement("div"); b.className = "zwarn"; b.textContent = `انتبه يا عسل، هذا المكان ممكن يغطيه ${z.nm.replace(/^تعليقات تيك توك$/, "شات تيك توك")}.`; Object.assign(b.style, { left: r.x * k + "px", top: Math.max(0, r.y * k - 24) + "px" }); ed.appendChild(b); sel.classList.add("zbad"); }
    else if (z.red < .02 && z.yel < .05) sel.classList.add("zok"); }
  /* ---- بناء مشهد من توزيع: مشهد جديد دائماً (ما نستبدل مشاهدك)، نفس الكاميرا/اللعبة تُشارك بجلسة التقاط وحدة ---- */
  async function ensureCat() { if (!CAT) CAT = await (await fetch("catalog.json")).json(); return CAT; }
  function widgetSlot(w) { if (!w) return null; if (w.type === "rank") return w.rkSrc === "gifts" ? "gifts" : "likes"; if (w.type === "levent") return w.kind === "follow" ? "lastFol" : w.kind === "donation" ? "donate" : "lastSup"; return { fcount: "fcount", goal: "goal", donGoal: "goal", sgoal: "goal", subathon: "timer", srules: "rules", abox: "alerts", falert: "alerts", uchat: "chat", donLast5: "lastSup" }[w.type] || null; }
  function slotOfItem(it) { const s = ST.sources[it.src]; if (!s) return null; if (["game", "display", "window"].includes(s.type)) return "game"; if (s.type === "camera") return "cam"; if (s.type === "plugin") return widgetSlot(ST.plugins.widgets.find((w) => w.id === (s.settings || {}).wid)); if (s.type === "text") return "title"; return null; }
  /** مستطيل العنصر داخل الخانة: الكاميرا/اللعبة تملأ الخانة (Cover)، الإضافات بنسبتها الأصلية داخل الخانة */
  function rectIn(slot, r, cv, asp, cs) { const c = ST.canvases[cv]; let x = r[0] * c.w, y = r[1] * c.h, w = r[2] * c.w, h = r[3] * c.h;
    if (/^cam/.test(slot) && cs === "circle") { const d = Math.min(w, h); x += (w - d) / 2; y += (h - d) / 2; w = h = d; }
    else if (asp && !/^cam|game|screen/.test(slot)) { if (w / h > asp) { const nw = h * asp; x += (w - nw) / 2; w = nw; } else { const nh = w / asp; y += (h - nh) / 2; h = nh; } }
    return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; }
  async function buildScene(lay, o) { o = o || {}; const cvs = o.cvs || [CV], cs = o.cs || lay.cs || "round", cat = await ensureCat(), sc = { id: uid("sc"), name: o.name || lay.n, items: { h: [], v: [] }, u: Date.now() }; const made = {};
    const srcFor = async (slot) => { if (made[slot]) return made[slot];
      if (slot === "game" || slot === "screen") { const ex = o.gameSrc || Object.values(ST.sources).find((s) => ["game", "display", "window"].includes(s.type)); if (ex) return made[slot] = ex; const s = { id: uid("src"), type: "game", name: "اللعبة", settings: {}, u: Date.now() }; ST.sources[s.id] = s; return made[slot] = s; }
      if (slot === "cam" && o.avatar && window.B6A && B6A.CH[o.avatar]) { const s = { id: uid("src"), type: "avatar", name: B6A.CH[o.avatar].ar, settings: { char: o.avatar, mode: "desk" }, u: Date.now() }; ST.sources[s.id] = s; return made[slot] = s; }
      if (/^cam/.test(slot)) { const base = slot === "cam" ? (o.camDev != null ? { deviceId: o.camDev } : (Object.values(ST.sources).find((s) => s.type === "camera") || {}).settings || {}) : {};
        // مصدر كاميرا لهذا المشهد بنفس الجهاز = نفس جلسة الالتقاط (ما تنفتح الكاميرا مرتين) ونقدر نغيّر شكلها بدون ما نأثر على مشاهدك الثانية
        const s = { id: uid("src"), type: "camera", name: slot === "cam" ? "الكاميرا — " + lay.n : LAY.SLOT[slot].ar, settings: { ...JSON.parse(JSON.stringify(base)), fx: { ...((base && base.fx) || {}), shape: cs === "circle" ? "circle" : cs === "round" ? "round" : "", radius: 28, borderW: cs === "bare" ? 0 : (base.fx && base.fx.borderW) || 0 } }, u: Date.now() }; ST.sources[s.id] = s; return made[slot] = s; }
      if (slot === "title" || slot === "names") { const s = { id: uid("src"), type: "text", name: slot === "title" ? "العنوان" : "أسماء الضيوف", settings: { text: slot === "title" ? (o.title || (lay.cat === "break" ? "البث يبدأ بعد قليل" : lay.cat === "podcast" ? "عنوان الحلقة" : "ارحبوا")) : "المقدم  •  الضيف", size: 72, color: "#ffffff", weight: 800, shadow: true }, u: Date.now() }; ST.sources[s.id] = s; return made[slot] = s; }
      const pid = (LAY.SLOT[slot] || {}).plug; if (!pid || (o.plugins && !o.plugins.has(slot))) return null; const p = cat.plugins.find((x) => x.id === pid); if (!p) return null;
      const ex = Object.values(ST.sources).find((s) => s.type === "plugin" && widgetSlot(ST.plugins.widgets.find((w) => w.id === (s.settings || {}).wid)) === slot); if (ex) return made[slot] = ex;
      const w = wOf(p, p.designs[0] || {}, "w_" + uid("s").slice(2)); ST.plugins.widgets.push(w); const s = { id: uid("src"), type: "plugin", name: p.ar, settings: { wid: w.id, type: w.type, bw: p.size[0], bh: p.size[1] }, u: Date.now() }; ST.sources[s.id] = s; return made[slot] = s; };
    for (const cv of cvs) { const c = ST.canvases[cv]; let slots = lay[cv]; if (o.campos) slots = LAY.placeCam(slots, o.campos, cv); const L = sc.items[cv];
      if (lay.bg && o.bg !== false) { let bgS = made.bg; if (!bgS) { bgS = made.bg = { id: uid("src"), type: "bg", name: "خلفية — " + lay.n, settings: { preset: lay.bg, speed: 14 }, u: Date.now() }; ST.sources[bgS.id] = bgS; } L.push(B6S.normItem({ id: uid("it"), src: bgS.id, x: 0, y: 0, w: c.w, h: c.h }, c)); }
      const order = ["game", "screen", "cam", "cam2", "cam3", "cam4", "avatar"]; const keys = Object.keys(slots).sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
      if (o.plugins) for (const k of o.plugins) if (!slots[k] && LAY.SLOT[k] && LAY.SLOT[k].plug) { const spot = freeSpot(slots, cv); if (spot) { slots = { ...slots, [k]: spot }; keys.push(k); } }
      for (const k of keys) { if (!LAY.SLOT[k] || k === "avatar" || k === "sponsor") continue; const s = await srcFor(k); if (!s) continue; const asp = s.type === "plugin" ? (s.settings.bw || 1) / (s.settings.bh || 1) : s.type === "text" ? null : null;
        const R = rectIn(k, slots[k], cv, asp, cs); L.push(B6S.normItem({ id: uid("it"), src: s.id, ...R, fit: s.type === "avatar" ? "contain" : /^cam|game|screen/.test(k) ? "cover" : "fill" }, c)); } }
    return sc; }
  /** مكان فاضي آمن لإضافة اختارها صانع المحتوى وما لها خانة في التوزيع */
  function freeSpot(slots, cv) { const cand = cv === "v" ? [[.03, .16, .3, .12], [.67, .16, .3, .12], [.2, .35, .6, .06], [.03, .45, .3, .12], [.67, .45, .3, .12], [.2, .53, .6, .06], [.35, .47, .3, .1]] : [[.01, .02, .18, .3], [.81, .02, .18, .3], [.01, .66, .18, .3], [.81, .66, .18, .3], [.4, .02, .2, .14], [.4, .84, .2, .14]];
    // فوق اللعبة مسموح (طبقة شفافة)، فوق الكاميرا والقوائم لا
    const busy = Object.entries(slots).filter(([k]) => k !== "game" && k !== "screen").map(([, r]) => r); return cand.find((r) => busy.every((s) => LAY.overlap(r, s) < .002)) || null; }
  async function applyLayout(lay, o) { o = o || {}; const before = hsnap(); const sc = await buildScene(lay, o); ST.scenes.push(sc); ST.u = Date.now();
    if (!LIVE.streaming && !studio) ST.program = sc.id; else if (studio) PV = sc.id; SEL = null; dirty = true; touch(sc); renderAll(); pushStages(); await save();
    if (LIVE.streaming) toast(`أضفنا مشهد «${sc.name}» — ما غيّرنا المشهد اللي على البث. انتقل له لما تبي`); return sc; }
  /* ---- رتّب بثي تلقائياً: اقتراح يظهر فوق المعاينة أولاً، ولا يتطبق إلا بموافقتك (مع تراجع) ---- */
  let PROPOSAL = null;
  function smartLayout() { const L = items().filter((i) => !i.hidden), c = ST.canvases[CV]; if (!L.length) return toast("أضف مصادر للمشهد أول");
    const has = {}, byItem = []; let camN = 0; for (const it of L) { let s = slotOfItem(it); if (s === "cam") { camN++; if (camN > 1) s = "cam" + Math.min(4, camN); } if (s) { if (has[s]) s = null; else has[s] = 1; } byItem.push([it, s]); }
    const cand = LAY.LAYOUTS.filter((l) => l[CV]); let best = null, bs = -1; for (const l of cand) { const sl = l[CV]; let sc = 0; for (const k of Object.keys(has)) sc += sl[k] ? 3 : -1; for (const k of Object.keys(sl)) if (!has[k] && !["title", "names", "alerts"].includes(k)) sc -= 1; if (has.game && !sl.game) sc -= 6; if (sc > bs) { bs = sc; best = l; } }
    let slots = { ...best[CV] }; const prop = {};
    for (const [it, s] of byItem) { const src = ST.sources[it.src]; if (src && src.type === "bg") continue; let r = s && slots[s]; if (!r && s && LAY.SLOT[s]) { r = freeSpot(slots, CV); if (r) slots[s] = r; }
      if (r) { const asp = src.type === "plugin" ? (src.settings.bw || 1) / (src.settings.bh || 1) : src.type === "text" ? it.w / Math.max(1, it.h) : null; prop[it.id] = { ...rectIn(s, r, CV, asp, (src.settings.fx || {}).shape === "circle" ? "circle" : "round"), slot: s }; }
      else { const tmp = { ...it }; if (zoneHit(tmp).red > .02 && safeNudge(tmp, .3)) prop[it.id] = { x: tmp.x, y: tmp.y, w: it.w, h: it.h, slot: null }; } }
    if (!Object.keys(prop).length) return toast("ترتيبك الحالي ما يحتاج تعديل ✓"); PROPOSAL = { cv: CV, scene: editScene(), layout: best, prop }; drawSel(); renderProposalBar(); }
  function renderProposalBar() { let b = $("#propBar"); if (!PROPOSAL) { if (b) b.remove(); return; } if (!b) { b = document.createElement("div"); b.id = "propBar"; b.className = "propbar"; $(".center").insertBefore(b, $(".center").firstChild.nextSibling); }
    b.innerHTML = `<b>✨ الترتيب المقترح (${esc(PROPOSAL.layout.n)})</b> <span class="muted small">المربعات المتقطعة = المكان الجديد لكل مصدر. ما تغيّر شي في بثك لين تعتمد.</span><button class="btn pri sm" id="propOk">✓ اعتماد الترتيب</button><button class="btn sm" id="propNo">✕ إلغاء</button>`;
    $("#propOk").onclick = () => { const P = PROPOSAL; PROPOSAL = null; for (const it of items()) { const r = P.prop[it.id]; if (!r) continue; Object.assign(it, { x: r.x, y: r.y, w: r.w, h: r.h }); if (r.slot && /^cam|game|screen/.test(r.slot)) it.fit = "cover"; }
      touch(scene()); renderAll(); renderProposalBar(); toast("✓ رتّبناه — تقدر ترجع للترتيب السابق بـ Ctrl+Z أو زر التراجع"); };
    $("#propNo").onclick = () => { PROPOSAL = null; drawSel(); renderProposalBar(); }; }
  function drawProposal(ed, k) { if (!PROPOSAL || PROPOSAL.cv !== CV) return; for (const it of items()) { const r = PROPOSAL.prop[it.id]; if (!r) continue; const e = document.createElement("i"); e.className = "ghost"; Object.assign(e.style, { left: r.x * k + "px", top: r.y * k + "px", width: r.w * k + "px", height: r.h * k + "px" }); e.dataset.n = (ST.sources[it.src] || {}).name || ""; ed.appendChild(e); } }
  /* ---- شاهد بثك مثل المشاهد (محاكاة تقريبية لواجهة الجوال — لا تظهر في البث) ---- */
  const VCOMM = [["نوف", "يا هلا والله 😍"], ["أبو فهد", "كفو يا بطل"], ["ريم", "وش اسم اللعبة؟"], ["سعود", "🔥🔥🔥"], ["مها", "صوتك واضح؟"]];
  function openViewer() { const cv = ST.canvases.v.on ? "v" : "h"; let dev = 0, ui = true;
    const draw = () => { const D = LAY.ZONES.devices[dev], V = cv === "v", H = 600, W = V ? Math.round(H * D.a) : 640, sh = V ? H : 360, fw = V ? Math.round(sh * 9 / 16) : W, left = Math.round((W - fw) / 2);
      $("#vwBox").innerHTML = `<div class="phone ${V ? "" : "land"}" style="width:${W}px;height:${sh}px"><iframe class="viewerfr" src="stage.html?canvas=${cv}&role=program&audio=0&viewer=1" style="width:${ST.canvases[cv].w}px;height:${ST.canvases[cv].h}px;left:${left}px;transform:scale(${sh / ST.canvases[cv].h});transform-origin:0 0"></iframe>
        ${ui && V ? `<div class="tkui"><div class="tk-top"><span class="tk-acc"><i></i><b>اسم الحساب</b><em>متابعة</em></span><span class="tk-v">👁 1.2K ✕</span></div><div class="tk-rank">🏆 الترتيب · ⚡ أحداث البث</div><div class="tk-gift">🎁 نوف أرسلت وردة</div><div class="tk-com">${VCOMM.map(([n, t]) => `<p><b>${n}</b> ${t}</p>`).join("")}</div><div class="tk-hearts">❤️<br>💖<br>❤️</div><div class="tk-bar"><span>اكتب تعليق…</span><i>🎁</i><i>↗</i></div></div>` : ""}
        ${ui && !V ? `<div class="ytui"><div class="yt-t">عنوان البث</div><div class="yt-c">▶ ━━━━━━━━━━━━━━ 🔊 ⚙ ⛶</div></div>` : ""}</div>`;
      const f = $("#vwBox iframe"); f.onload = () => { const d = { state: clean(), overlayToken: SES && SES.overlayToken, program: ST.program }; f.contentWindow.postMessage({ b6studio: 1, t: "state", d }, "*"); }; };
    modal(`<div class="mh"><h3>📱 شاهد بثك مثل المشاهد</h3><button class="ib" data-close>✕</button></div><p class="muted small">محاكاة تقريبية لواجهة ${cv === "v" ? "تيك توك على الجوال" : "مشغّل البث"} — تختلف حسب الجهاز ونسخة التطبيق، وليست ضماناً لتطابق كل أجهزة المشاهدين. هذي النافذة لك فقط وما تظهر في البث.</p>
      <div class="vwtools">${cv === "v" ? LAY.ZONES.devices.map((d, i) => `<button class="btn sm ${i === 0 ? "pri" : ""}" data-vdev="${i}">${d.n}</button>`).join("") : ""}<label class="small"><input type="checkbox" id="vwUi" checked> إظهار واجهة المنصة</label></div>
      <div id="vwBox" class="vwbox"></div><ul class="small vwq"><li>هل الشات يغطي اللعبة أو الكاميرا؟</li><li>هل مؤقت السابثون وقوائم المكبسين ظاهرة بالكامل؟</li><li>هل النصوص مقروءة على شاشة الجوال؟</li><li>هل تفاصيل اللعبة المهمة مغطاة؟</li></ul>`, "wide");
    $("#mbox").onclick = (e) => { const d = e.target.dataset; if (d.vdev != null) { dev = +d.vdev; $$("[data-vdev]").forEach((b) => b.classList.toggle("pri", b === e.target)); draw(); } }; $("#mbox").onchange = (e) => { if (e.target.id === "vwUi") { ui = e.target.checked; draw(); } }; draw(); }
  /* ---- B6O6 Smart Setup: معالج الإعداد ---- */
  const WZ = { step: 0 };
  const ORI = [["v", "البث الطولي", "1080×1920 — مناسب لتيك توك"], ["h", "البث العرضي", "1920×1080 — يوتيوب وكيك وتويتش"], ["dual", "البث المزدوج", "طولي وعرضي بنفس الوقت، ترتيب مستقل لكل شاشة"]];
  const PLUGS = ["likes", "gifts", "lastSup", "lastFol", "donate", "goal", "timer", "rules", "fcount", "alerts", "chat"];
  function wzCvs() { return WZ.orient === "dual" ? ["v", "h"] : [WZ.orient || "v"]; }
  function wzPrev(slots, cv, opt) { return LAY.svg(slots, cv, opt); }
  async function openSetup(force) { if (!force && localStorage.getItem("b6s_setup_done")) return; WZ.step = 0; WZ.plugins = null; wzDraw(); }
  function wzDraw() { const s = WZ.step, steps = ["ترحيب", "الاتجاه", "نوع المحتوى", "التوزيع", "الكاميرا", "الإضافات", "المصادر", "الجودة", "جاهز"];
    const head = `<div class="mh"><h3>✨ B6O6 Smart Setup</h3><button class="ib" data-close title="تقدر ترجع له من «✨ الإعداد الذكي»">✕</button></div><div class="wzsteps">${steps.map((n, i) => `<span class="${i === s ? "on" : i < s ? "done" : ""}">${n}</span>`).join("")}</div>`;
    let body = "";
    if (s === 0) body = `<div class="wzhello"><h2>يا هلا والله! خلنا نضبط بثك على مزاجك.</h2><p class="muted">بخطوات بسيطة نجهز لك مشهد احترافي جاهز للبث — بدون ما نلمس مشاهدك الحالية.</p><div class="wzrow"><button class="btn gold" data-wz="next">يلا نبدأ ←</button><button class="btn" data-wz="skip">تخطي (للمحترفين)</button></div></div>`;
    if (s === 1) { const gpu = ["nvenc", "amf", "qsv"].some((k) => ENC.includes(k)), strong = gpu && (DEV.cores || 4) >= 6;
      body = `<h4>وش اتجاه بثك؟</h4><div class="wzcards three">${ORI.map(([k, n, d]) => `<button class="wzcard ${WZ.orient === k ? "on" : ""}" data-ori="${k}">${k === "dual" ? `<div class="duo">${wzPrev(LAY.LAYOUTS[0].v, "v")}${wzPrev(LAY.LAYOUTS[0].h, "h")}</div>` : wzPrev(LAY.LAYOUTS[0][k], k)}<b>${n}</b><small>${d}</small>${k === "dual" ? `<small class="${strong ? "ok" : "wn"}">${strong ? "✓ جهازك يتحمل بثين (ترميز كرت الشاشة)" : gpu ? "⚠ ممكن يضغط جهازك — جرّب واطّلع على فحص الجودة" : "⚠ بدون ترميز كرت شاشة: البث المزدوج ثقيل على المعالج"}</small>` : ""}</button>`).join("")}</div>`; }
    if (s === 2) body = `<h4>وش نوع المحتوى اللي تقدمه يا عسل؟</h4><div class="wzcards">${LAY.CATS.map(([k, n, i]) => { const l = LAY.forCat(k)[0]; return `<button class="wzcard ${WZ.cat === k ? "on" : ""}" data-cat="${k}">${l ? wzPrev(l[wzCvs()[0]], wzCvs()[0], { bg: l.bg, cs: l.cs }) : ""}<b>${i} ${n}</b></button>`; }).join("")}</div>`;
    if (s === 3) { const L = LAY.forCat(WZ.cat || "gaming"); body = `<h4>اختر التوزيع</h4><p class="muted small">كل معاينة مرسومة من نفس بيانات التوزيع اللي بتنطبق على مشهدك.</p><div class="wzcards">${L.map((l) => `<button class="wzcard ${WZ.lay === l.id ? "on" : ""}" data-lay="${l.id}"><div class="duo">${wzCvs().map((cv) => wzPrev(l[cv], cv, { bg: l.bg, cs: l.cs })).join("")}</div><b>${esc(l.n)}</b><small>${esc(l.d)}</small></button>`).join("")}</div>`; }
    if (s === 4) { const l = LAY.LAYOUTS.find((x) => x.id === WZ.lay), cv = wzCvs()[0];
      body = `<h4>وين تبي الكاميرا؟</h4><div class="wzcards small">${[["", "مثل التوزيع"], ...LAY.CAMPOS].map(([k, n]) => `<button class="wzcard ${(WZ.campos || "") === k ? "on" : ""}" data-campos="${k}">${wzPrev(k ? LAY.placeCam(l[cv], k, cv) : l[cv], cv, { bg: l.bg, cs: WZ.cs || l.cs })}<b>${n}</b></button>`).join("")}</div>
        <h4>شكل الكاميرا</h4><div class="wzcards small">${LAY.CAMSHAPE.map(([k, n]) => `<button class="wzcard ${(WZ.cs || l.cs || "round") === k ? "on" : ""}" data-cs="${k}">${wzPrev({ cam: cv === "v" ? [.2, .3, .6, .34] : [.3, .2, .4, .6] }, cv, { cs: k })}<b>${n}</b></button>`).join("")}</div><h4>🧸 أو شخصية تفاعلية بديلة للكاميرا</h4><div class="wzcards small avwz"><button class="wzcard ${!WZ.avatar ? "on" : ""}" data-wzav=""><div class="wzicon">📷</div><b>الكاميرا</b></button>${B6A.LIST.map((k) => `<button class="wzcard ${WZ.avatar === k ? "on" : ""}" data-wzav="${k}">${B6A.svg({ char: k })}<b>${B6A.CH[k].ar}</b></button>`).join("")}</div><p class="muted small">الشخصية تتحرك مع الكيبورد والماوس وصوتك، وتاخذ مكان الكاميرا في التوزيع.</p>`; }
    if (s === 5) { const l = LAY.LAYOUTS.find((x) => x.id === WZ.lay); if (!WZ.plugins) WZ.plugins = new Set(Object.keys(l[wzCvs()[0]]).filter((k) => LAY.SLOT[k] && LAY.SLOT[k].plug));
      body = `<h4>وش الإضافات اللي تبيها في بثك؟</h4><p class="muted small">تنحط تلقائياً بأماكن مناسبة وآمنة، وتقدر تحركها بعدين. التصاميم من مكتبة بطوط ستريم الحقيقية.</p><div class="wzcards small">${PLUGS.map((k) => `<button class="wzcard ${WZ.plugins.has(k) ? "on" : ""}" data-plug="${k}"><span class="pico" style="background:${LAY.SLOT[k].c}">${LAY.SLOT[k].i}</span><b>${LAY.SLOT[k].ar}</b></button>`).join("")}</div>`; }
    if (s === 6) body = `<h4>الكاميرا واللعبة</h4><div class="grid2"><div class="fld"><label>📷 الكاميرا</label><select class="inp" id="wzCam"><option value="">…</option></select></div><div class="fld"><label>🎮 اللعبة / الشاشة</label><div id="wzGame" class="wzgame">${N ? "جاري التحميل…" : "اختيار اللعبة داخل برنامج B6O6 Studio"}</div></div></div><p class="muted small">نفس الكاميرا تُستخدم بكل مشاهدك بجلسة التقاط وحدة (ما تنفتح مرتين).</p>`;
    if (s === 7) body = `<h4>فحص الجودة</h4><p class="muted small">نفحص الكاميرا والمايك والالتقاط وكرت الشاشة والترميز وسرعة الرفع، ونقترح أفضل إعدادات. ما نغيّر أي إعداد إلا لما تضغط «اعتماد».</p><div id="wzQ"></div>`;
    if (s === 8) body = `<div class="wzhello"><h2>كفو يا عسل! بثك جاهز، باقي تضغط زر بدء البث.</h2><div class="wzrow"><button class="btn" data-wz="viewer">📱 معاينة بثي</button><button class="btn" data-wz="edit">✎ تعديل الترتيب</button><button class="btn" data-wz="savename">💾 حفظ المشهد باسم</button><button class="btn gold" data-wz="go">▶ بدء البث</button></div></div>`;
    const nav = s > 0 && s < 8 ? `<div class="wznav"><button class="btn" data-wz="back">→ رجوع</button><button class="btn pri" data-wz="next" ${(s === 1 && !WZ.orient) || (s === 2 && !WZ.cat) || (s === 3 && !WZ.lay) ? "disabled" : ""}>${s === 6 ? "تطبيق المشهد ←" : "التالي ←"}</button></div>` : "";
    modal(head + `<div class="wzbody">${body}</div>` + nav, "wide wz");
    if (s === 6) wzSources(); if (s === 7) wzQuality();
    $("#mbox").onclick = async (e) => { const t = e.target.closest("[data-wz],[data-ori],[data-cat],[data-lay],[data-campos],[data-cs],[data-plug],[data-gsrc],[data-wzav]"); if (!t) return; const d = t.dataset; if (d.wzav != null) { WZ.avatar = d.wzav || null; return wzDraw(); }
      if (d.ori) { WZ.orient = d.ori; WZ.step = 2; } else if (d.cat) { WZ.cat = d.cat; WZ.lay = null; WZ.step = 3; } else if (d.lay) { WZ.lay = d.lay; WZ.plugins = null; WZ.step = 4; } else if (d.campos != null) WZ.campos = d.campos; else if (d.cs) WZ.cs = d.cs;
      else if (d.plug) { WZ.plugins.has(d.plug) ? WZ.plugins.delete(d.plug) : WZ.plugins.add(d.plug); } else if (d.gsrc) { WZ.game = { id: d.gsrc, name: d.gname, kind: d.gkind }; $$("[data-gsrc]").forEach((b) => b.classList.toggle("on", b === t)); return; }
      else if (d.wz === "next") { if (WZ.step === 6) await wzApply(); WZ.step++; } else if (d.wz === "back") WZ.step = Math.max(0, WZ.step - 1);
      else if (d.wz === "skip") { localStorage.setItem("b6s_setup_done", "1"); closeModal(); toast("تقدر ترجع للإعداد الذكي أي وقت من «✨ الإعداد الذكي»"); return; }
      else if (d.wz === "viewer") { openViewer(); return; } else if (d.wz === "edit") { closeModal(); return; }
      else if (d.wz === "savename") { const sc = ST.scenes.find((x) => x.id === WZ.scene); const n = sc && prompt("اسم المشهد", sc.name); if (n && n.trim()) { sc.name = n.trim().slice(0, 40); touch(sc); renderAll(); toast("✓ حفظناه باسم «" + sc.name + "»"); } return; }
      else if (d.wz === "go") { closeModal(); $("#btnStream").click(); return; } else return;
      wzDraw(); }; }
  async function wzSources() { const sel = $("#wzCam"); try { const L = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput"); sel.innerHTML = `<option value="none">بدون كاميرا</option>` + L.map((d) => `<option value="${esc(d.deviceId)}">${esc(d.label || "كاميرا")}</option>`).join(""); const cur = Object.values(ST.sources).find((s) => s.type === "camera"); sel.value = WZ.camDev != null ? WZ.camDev : cur ? ((cur.settings || {}).deviceId || (L[0] || {}).deviceId || "none") : (L[0] || {}).deviceId || "none"; WZ.camDev = sel.value; } catch (e) {} sel.onchange = () => { WZ.camDev = sel.value; };
    if (!N) return; const list = await N.sources().catch(() => []), g = $("#wzGame"); if (!g) return; g.innerHTML = list.slice(0, 12).map((x) => `<button class="gcap ${WZ.game && WZ.game.id === x.id ? "on" : ""}" data-gsrc="${esc(x.id)}" data-gname="${esc(x.name)}" data-gkind="${x.kind}"><img src="${x.thumb}" alt=""><small>${esc(x.name.slice(0, 30))}</small></button>`).join("") || `<span class="muted small">ما لقينا نوافذ</span>`; }
  async function wzApply() { const l = LAY.LAYOUTS.find((x) => x.id === WZ.lay); if (!l) return; const cvs = wzCvs(); for (const cv of cvs) ST.canvases[cv].on = true;
    let gameSrc = null; if (WZ.game) { gameSrc = Object.values(ST.sources).find((s) => (s.settings || {}).sourceId === WZ.game.id); if (!gameSrc) { gameSrc = { id: uid("src"), type: WZ.game.kind === "screen" ? "display" : "game", name: WZ.game.name.slice(0, 40), settings: { sourceId: WZ.game.id, winName: WZ.game.name.slice(0, 120), fps: 60 }, u: Date.now() }; ST.sources[gameSrc.id] = gameSrc; } }
    const campos = WZ.camDev === "none" && !WZ.avatar ? "none" : WZ.campos || "";
    const sc = await applyLayout(l, { cvs, campos, cs: WZ.cs || l.cs, plugins: WZ.plugins, gameSrc, camDev: WZ.camDev && WZ.camDev !== "none" ? WZ.camDev : null, avatar: WZ.avatar || null, name: (LAY.CATS.find((c) => c[0] === WZ.cat) || ["", ""])[1].split(" — ").pop() + " — " + l.n });
    WZ.scene = sc.id; CV = cvs[0]; renderAll(); localStorage.setItem("b6s_setup_done", "1"); }
  async function wzQuality() { const q = $("#wzQ"); q.innerHTML = `<p class="muted">جاري الفحص…</p>`; const H = N && N.health ? await N.health().catch(() => null) : null, devs = navigator.mediaDevices ? await navigator.mediaDevices.enumerateDevices().catch(() => []) : [];
    const gpu = ["nvenc", "amf", "qsv"].find((k) => ENC.includes(k)), cams = devs.filter((d) => d.kind === "videoinput").length, mics = devs.filter((d) => d.kind === "audioinput").length, PG = PGSTAT || {};
    const row = (n, v, st) => `<tr class="${st}"><td>${n}</td><td><b>${v}</b></td></tr>`;
    q.innerHTML = `<table class="qtab">${row("📷 الكاميرا", cams ? cams + " جهاز" + ((PG.cams || []).find((c) => c.type === "camera") ? " · " + (PG.cams.find((c) => c.type === "camera").fps) + " إطار/ث" : "") : "ما فيه كاميرا", cams ? "g" : "w")}${row("🎙 الميكروفون", mics ? mics + " جهاز" : "ما فيه مايك", mics ? "g" : "w")}${row("🎮 التقاط اللعبة", WZ.game ? esc(WZ.game.name.slice(0, 40)) : "ما اخترت لعبة", WZ.game ? "g" : "w")}${row("⚙ الترميز", gpu ? { nvenc: "NVIDIA NVENC", amf: "AMD AMF", qsv: "Intel Quick Sync" }[gpu] + " (كرت الشاشة)" : "المعالج (x264)", gpu ? "g" : "w")}${row("🧩 كرت الشاشة", esc((STATS && STATS.gpu) || (H && H.gpu) || "—"), "")}${row("⏱ مزامنة الصوت والصورة", "محرك الصوت الموحد مفعّل — تقدر تقيسها من ⏱ المزامنة", "g")}</table>
      <p class="small">اقتراح الدقة والإطارات والـBitrate حسب جهازك وسرعة الرفع ومنصاتك (ما يتغير شي إلا لما تضغط «اعتماد»):</p>${ST.outputs.length ? `<button class="btn gold" id="wzSq">🧠 ضبط الجودة الذكي</button><div id="sqOut"></div>` : `<p class="muted small">ما أضفت منصة بث بعد — أضفها من الإعدادات ← منصات البث، وبعدها شغّل «ضبط الجودة الذكي».</p>`}`;
    const b = $("#wzSq"); if (b) b.onclick = () => smartQuality(true); }
  $("#pvSafe").onclick = () => { SZ.on = !SZ.on; szSave(); $("#pvSafe").classList.toggle("on", SZ.on); drawSel(); if (SZ.on) toast("🛡 الأحمر: يتغطى · الأصفر: ممكن يتغطى أو يتقص · الأخضر: آمن · الأزرق: حدود المصادر — لك فقط، ما تظهر في البث"); };
  $("#pvSafeCfg").onclick = () => { modal(`<div class="mh"><h3>🛡 حدود البث</h3><button class="ib" data-close>✕</button></div><p class="muted small">تقريبية وتتحدث مع تغيّر واجهات المنصات (آخر تحديث ${esc(LAY.ZONES.ver)}). تظهر لك فقط داخل المعاينة — ما تظهر في البث ولا التسجيل ولا الرابط الموحد.</p>
      ${[["on", "إظهار حدود البث"], ["warn", "تنبيه لما أحرك عنصر لمكان ممكن يتغطى"], ["snap", "محاذاة تلقائية للمكان الآمن عند الإفلات (حركة بسيطة)"], ["block", "منع تجاوز الحدود (تقدر تتجاوز بالسحب مع Alt)"]].map(([k, n]) => `<label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-sz="${k}" ${SZ[k] ? "checked" : ""}> ${n}</label>`).join("")}`);
    $("#mbox").onchange = (e) => { const k = e.target.dataset.sz; if (!k) return; SZ[k] = e.target.checked; szSave(); $("#pvSafe").classList.toggle("on", SZ.on); drawSel(); }; };
  $("#pvViewer").onclick = () => openViewer(); $("#pvSmart").onclick = () => smartLayout(); $("#pvSetup").onclick = () => openSetup(true);
  $("#pvSafe").classList.toggle("on", SZ.on);
  /* ======================= V31 — SMART STREAMING ======================= */
  /* ---- الخصوصية: إعدادات (تتزامن مع الحساب) + كلمات خاصة (على هذا الجهاز فقط، ما ترفع للخادم) ---- */
  const PRV = () => { const p = ST.privacy = ST.privacy || {}; p.auto = p.auto || { on: false, phone: true, email: true, iban: true, cam: false, strength: 26, act: "blur" }; p.panic = p.panic || { hideCam: true, hideScreen: true, muteMic: false, show: "", scene: "", hide: [] }; return p; };
  const pWords = () => { try { return JSON.parse(localStorage.getItem("b6s_pwords") || "[]"); } catch (e) { return []; } };
  async function privSync() { if (!N || !N.privacy) return; const a = PRV().auto; await N.privacy({ auto: { ...a, words: pWords() } }).catch(() => null); }
  let pHitT = 0; function onPrivacyHit(h) { const a = PRV().auto, now = Date.now(); if (now - pHitT < 8000) return; pHitT = now; const kinds = [...new Set(h.hits || [])].map((k) => ({ phone: "رقم جوال", email: "بريد", iban: "رقم حساب", word: "كلمة خاصة" })[k] || k).join("، ");
    if (a.act === "hide" && h.src) { srcVis(h.src, "hide"); toast(`🛡 ظهر ${kinds} — أخفينا المصدر. رجّعه من قائمة المصادر أو بالاختصار`); }
    else if (a.act === "scene" && a.scene && ST.scenes.some((s) => s.id === a.scene)) { goProgram(a.scene); toast(`🛡 ظهر ${kinds} — انتقلنا للمشهد الآمن`); }
    else toast(`🛡 ظهر ${kinds} على الشاشة — تم تغبيشه تلقائياً`); }
  /** إظهار/إخفاء مصدر في المشهد المعروض على البث (كل اللوحات) */
  const SHOWT = {};
  function srcVis(srcId, mode, ms) { const sc = ST.scenes.find((s) => s.id === ST.program); if (!sc) return false; let hit = false, now = null;
    for (const k of ["h", "v"]) for (const it of sc.items[k] || []) if (it.src === srcId) { hit = true; if (now == null) now = mode === "toggle" ? !it.hidden : mode === "hide"; it.hidden = now; }
    if (!hit) { const s = ST.sources[srcId]; toast(`«${s ? s.name : "المصدر"}» مو موجود في المشهد المعروض`); return false; }
    clearTimeout(SHOWT[srcId]); if (ms && !now) SHOWT[srcId] = setTimeout(() => { srcVis(srcId, "hide"); }, ms);
    touch(sc); renderSources(); return true; }
  /* ---- زر الخصوصية السريع (Panic) ---- */
  let PANIC = null; try { PANIC = JSON.parse(sessionStorage.getItem("b6s_panic") || "null"); } catch (e) {}
  const CAMT = { camera: 1 }, SCRT = { display: 1, window: 1, game: 1 };
  function panic(on) { on = on == null ? !PANIC : !!on; const P = PRV().panic, sc = ST.scenes.find((s) => s.id === ST.program);
    if (on && !PANIC && sc) { const snap = { program: ST.program, hidden: {}, mic: {} };
      for (const k of ["h", "v"]) for (const it of sc.items[k] || []) { const t = (ST.sources[it.src] || {}).type; snap.hidden[it.id] = !!it.hidden;
        if ((P.hideCam && CAMT[t]) || (P.hideScreen && SCRT[t]) || (P.hide || []).includes(it.src)) it.hidden = true; if (P.show && it.src === P.show) it.hidden = false; }
      if (P.muteMic) for (const m of Object.values(ST.sources).filter((s) => s.type === "mic")) { const x = ST.audio[m.id] = ST.audio[m.id] || {}; snap.mic[m.id] = !!x.mute; x.mute = true; }
      PANIC = snap; touch(sc); if (P.muteMic) sendAudio(); if (P.scene && P.scene !== ST.program && ST.scenes.some((s) => s.id === P.scene)) goProgram(P.scene); }
    else if (!on && PANIC) { const snap = PANIC; PANIC = null; if (snap.program !== ST.program && ST.scenes.some((s) => s.id === snap.program)) goProgram(snap.program);
      for (const s of ST.scenes) for (const k of ["h", "v"]) for (const it of s.items[k] || []) if (it.id in snap.hidden) it.hidden = snap.hidden[it.id];
      for (const [id, m] of Object.entries(snap.mic || {})) if (ST.audio[id]) ST.audio[id].mute = m; touch(ST.scenes.find((s) => s.id === ST.program)); sendAudio(); }
    try { sessionStorage.setItem("b6s_panic", JSON.stringify(PANIC)); } catch (e) {} renderPanic(); renderSources(); renderMixer(); renderScenes(); return !!PANIC; }
  function renderPanic() { let el = $("#panicPill"); if (!el) { el = document.createElement("button"); el.id = "panicPill"; el.className = "pill panic"; el.title = "اضغط لإلغاء وضع الخصوصية واستعادة المشهد"; el.onclick = () => panic(false); ($(".top-mid") || $(".top") || document.body).appendChild(el); }
    el.hidden = !PANIC; el.textContent = "🛡 وضع الخصوصية مفعّل — اضغط للاستعادة"; document.body.classList.toggle("panic-on", !!PANIC); }
  /* ---- اختصارات المصادر والإجراءات (أكثر من إجراء لنفس الزر، إظهار لمدة) — تضاف بجانب اختصاراتك الحالية ---- */
  const RULE_ACTS = () => [["toggle", "إظهار/إخفاء مصدر", 1], ["show", "إظهار مصدر", 1], ["hide", "إخفاء مصدر", 1], ["showFor", "إظهار مصدر لمدة ثم إخفاؤه", 2], ["scene", "الانتقال لمشهد", 3], ["prevScene", "استعادة المشهد السابق"], ["panic", "وضع الخصوصية (تشغيل/إيقاف)"], ["muteMic", "كتم/تشغيل المايك"], ["chatTop", "الشات العائم فوق الألعاب (تشغيل/إيقاف)"], ["chatClick", "Click Through للشات العائم (تشغيل/إيقاف)"], ["sa_add1", "السابثون +1 دقيقة"], ["sa_add5", "السابثون +5 دقائق"], ["sa_sub1", "السابثون −1 دقيقة"], ["sa_pause", "إيقاف/استكمال السابثون"], ["sa_shield", "حماية الدقائق الأخيرة"], ["stream", "بدء/إيقاف البث"], ["record", "بدء/إيقاف التسجيل"]];
  const rules = () => (ST.hkRules = Array.isArray(ST.hkRules) ? ST.hkRules : []);
  function runRule(id) { const r = rules().find((x) => x.id === id); if (!r || r.on === false) return; for (const a of r.actions || []) runAct(a); }
  function runAct(a) { const t = a.t;
    if (t === "toggle" || t === "show" || t === "hide") srcVis(a.src, t);
    else if (t === "showFor") srcVis(a.src, "show", Math.max(1, +a.sec || 5) * 1000);
    else if (t === "scene") { if (ST.scenes.some((s) => s.id === a.scene)) goProgram(a.scene); }
    else if (t === "prevScene") { if (LASTPROG && ST.scenes.some((s) => s.id === LASTPROG)) goProgram(LASTPROG); }
    else if (t === "panic") panic();
    else if (t === "chatTop") chatWinSet({ top: !chatCfg().top }, true);
    else if (t === "chatClick") chatWinSet({ click: !chatCfg().click }, true);
    else runHotkey({ act: t }); }
  const accelOf = (ev) => { const key = ev.code.startsWith("Key") ? ev.code.slice(3) : ev.code.startsWith("Digit") ? ev.code.slice(5) : ev.code.startsWith("Numpad") ? "num" + ev.code.slice(6) : /^F\d+$/.test(ev.key) ? ev.key : ev.key.length === 1 ? ev.key.toUpperCase() : ev.key; return [ev.ctrlKey && "Control", ev.altKey && "Alt", ev.shiftKey && "Shift", key].filter(Boolean).join("+"); };
  /** تعارض مع اختصار آخر في البرنامج (اختصاراتك الحالية أو السابثون أو قاعدة ثانية) */
  function hkConflict(accel, selfId) { const A = String(accel).toLowerCase(); for (const [k, v] of Object.entries(ST.hotkeys || {})) if (k !== selfId && String(v).toLowerCase() === A) { const n = (HK_ACTS().find((x) => x[0] === k) || [k, k])[1]; return n; }
    for (const r of rules()) if ("rule:" + r.id !== selfId && String(r.accel || "").toLowerCase() === A) return r.name || "اختصار آخر"; return null; }
  function renderRules(B) { const R = rules(), srcs = Object.values(ST.sources).filter((s) => (SOURCE_TYPES[s.type] || {}).video || s.type === "plugin"), A = RULE_ACTS();
    const srcSel = (a, i, j) => `<select class="inp" data-ra="${i}.${j}.src">${srcs.map((s) => `<option value="${s.id}" ${a.src === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>`;
    const scSel = (a, i, j) => `<select class="inp" data-ra="${i}.${j}.scene">${ST.scenes.map((s) => `<option value="${s.id}" ${a.scene === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>`;
    B.innerHTML = `<h4>⌨ اختصارات المصادر والإجراءات</h4><p class="muted small">زر واحد يقدر ينفذ أكثر من إجراء (مثلاً: إخفاء الكاميرا + إظهار صورة + كتم المايك). تشتغل والبرنامج مصغّر وأثناء اللعب. البرنامج يمنع تكرار نفس الزر مع اختصاراتك الثانية ويقولك لو برنامج ثاني حاجزه.</p>
      ${R.map((r, i) => `<div class="dock rule" style="padding:10px;margin-bottom:8px"><div class="grid4"><div class="fld"><label>الاسم</label><input class="inp" data-r="${i}.name" value="${esc(r.name || "")}" placeholder="مثال: صورة الراعي"></div><div class="fld"><label>الزر</label><kbd class="hkk" data-rk="${i}">${esc(r.accel || "—")}</kbd></div><div class="fld"><label>الحالة</label><label class="small"><input type="checkbox" data-r="${i}.on" ${r.on !== false ? "checked" : ""}> مفعّل</label></div><div class="fld"><label>&nbsp;</label><button class="btn" data-rdel="${i}">حذف</button></div></div>
        ${(r.actions || []).map((a, j) => { const d = A.find((x) => x[0] === a.t) || A[0]; return `<div class="grid4 ract"><div class="fld"><select class="inp" data-ra="${i}.${j}.t">${A.map(([k, n]) => `<option value="${k}" ${a.t === k ? "selected" : ""}>${n}</option>`).join("")}</select></div><div class="fld">${d[2] === 1 || d[2] === 2 ? srcSel(a, i, j) : d[2] === 3 ? scSel(a, i, j) : ""}</div><div class="fld">${d[2] === 2 ? `<input class="inp" type="number" min="1" max="3600" data-ra="${i}.${j}.sec" value="${a.sec || 5}" title="ثواني">` : ""}</div><div class="fld"><button class="ib sm" data-radel="${i}.${j}" title="حذف الإجراء">✕</button></div></div>`; }).join("")}
        <button class="btn sm" data-radd="${i}">＋ إجراء</button></div>`).join("") || `<p class="muted small">ما فيه اختصارات مصادر — أضف واحد.</p>`}
      <div class="grid2"><button class="btn pri" id="ruleAdd">＋ اختصار جديد</button><button class="btn" id="ruleEx">أمثلة جاهزة (بدون أزرار — تختارها أنت)</button></div>`;
    const commit = () => { ST.u = Date.now(); touch(); regHotkeys(); };
    B.onchange = (e) => { const d = e.target.dataset; if (d.r) { const [i, k] = d.r.split("."); R[+i][k] = k === "on" ? e.target.checked : e.target.value; commit(); return; }
      if (d.ra) { const [i, j, k] = d.ra.split("."); const a = R[+i].actions[+j]; a[k] = k === "sec" ? +e.target.value : e.target.value; if (k === "t") { const def = A.find((x) => x[0] === a.t); if (def && (def[2] === 1 || def[2] === 2) && !a.src && srcs[0]) a.src = srcs[0].id; if (def && def[2] === 3 && !a.scene) a.scene = ST.scenes[0].id; } commit(); renderRules(B); } };
    B.onclick = (e) => { const d = e.target.dataset;
      if (e.target.id === "ruleAdd") { R.push({ id: uid("hk"), name: "", accel: "", on: true, actions: [{ t: "toggle", src: (srcs[0] || {}).id }] }); commit(); renderRules(B); }
      if (e.target.id === "ruleEx") { const cam = srcs.find((s) => s.type === "camera"), mic = Object.values(ST.sources).some((s) => s.type === "mic"); const ex = [cam && { name: "الكاميرا", actions: [{ t: "toggle", src: cam.id }] }, { name: "وضع الخصوصية", actions: [{ t: "panic" }] }, mic && { name: "كتم المايك", actions: [{ t: "muteMic" }] }, { name: "استعادة المشهد السابق", actions: [{ t: "prevScene" }] }].filter(Boolean);
        for (const x of ex) if (!R.some((r) => r.name === x.name)) R.push({ id: uid("hk"), accel: "", on: true, ...x }); commit(); renderRules(B); toast("أضفنا أمثلة بدون أزرار — اضغط خانة «الزر» لكل واحد واختر الزر اللي يناسبك"); }
      if (d.rdel != null) { R.splice(+d.rdel, 1); commit(); renderRules(B); }
      if (d.radd != null) { R[+d.radd].actions.push({ t: "toggle", src: (srcs[0] || {}).id }); commit(); renderRules(B); }
      if (d.radel) { const [i, j] = d.radel.split("."); R[+i].actions.splice(+j, 1); commit(); renderRules(B); }
      if (d.rk != null) { const r = R[+d.rk], k = e.target; k.classList.add("rec"); k.textContent = "اضغط الزر…";
        const on = (ev) => { ev.preventDefault(); if (["Control", "Shift", "Alt", "Meta"].includes(ev.key)) return; document.removeEventListener("keydown", on, true);
          if (ev.key === "Delete" || ev.key === "Backspace") r.accel = ""; else { const acc = accelOf(ev), c = hkConflict(acc, "rule:" + r.id); if (c) { toast(`الزر ${acc} مستخدم في «${c}» — اختر زر ثاني`); renderRules(B); return; } r.accel = acc; }
          commit(); renderRules(B); }; document.addEventListener("keydown", on, true); } }; }
  /* ---- الشات العائم: فوق الألعاب + Click Through + خيارات العرض ---- */
  const chatCfg = () => { try { return { top: false, click: false, lockPos: false, lockSize: false, opacity: 1, display: "", max: 30, showAv: true, showLogo: true, mode: "all", ucPin: true, bg: true, ...JSON.parse(localStorage.getItem("b6s_chatw") || "{}") }; } catch (e) { return {}; } };
  let CHATOPEN = false;
  async function chatWinSet(patch, fromKey) { const c = { ...chatCfg(), ...patch }; localStorage.setItem("b6s_chatw", JSON.stringify(c));
    if (!N || !N.chatWin) { if (fromKey || patch.top || patch.click) toast("التثبيت فوق الألعاب يحتاج آخر تحديث من برنامج B6O6 Studio"); renderChatOpts(); return c; }
    if ((patch.top || patch.click) && !CHATOPEN) openChatPop();
    const r = await N.chatWin({ top: c.top, click: c.click, lockPos: c.lockPos, lockSize: c.lockSize, opacity: c.opacity, display: c.display }).catch(() => null); if (r) CHATOPEN = r.open;
    if (fromKey) toast(patch.click != null ? (c.click ? "🖱 Click Through شغّال — الماوس يعدّي للعبة" : "🖱 Click Through طافي — تقدر تحرك الشات") : c.top ? "📌 الشات فوق الألعاب" : "📌 ألغينا التثبيت"); renderChatOpts(); return c; }
  function chatUrl(pop) { const c = chatCfg(), w = { id: "pv_chat", type: "uchat", x: 0, y: 0, w: 1, h: 1, fontScale: +(localStorage.getItem("b6s_chatfs") || 1), max: +c.max || 30, showAv: c.showAv !== false, showLogo: c.showLogo !== false, mode: c.mode || "all", ucPin: c.ucPin !== false, ...(c.bg === false ? { bgOpacity: 0 } : {}) };
    return `${ovBase()}?layout=studio&only=pv_chat&cv=vertical&pw=${encodeURIComponent(b64(w))}${pop ? "&b6pop=1" : ""}`; }
  function openChatPop() { const wv = window.open(chatUrl(true), "b6chat", "width=420,height=720"); if (!wv) toast("تعذّر فتح النافذة"); else CHATOPEN = true; }
  async function renderChatOpts() { const el = $("#chatOpts"); if (!el) return; const c = chatCfg(), ds = N && N.displays ? await N.displays().catch(() => []) : [];
    const cb = (k, n, t) => `<label class="small" title="${t || ""}"><input type="checkbox" data-cw="${k}" ${c[k] ? "checked" : ""}> ${n}</label>`, cbn = (k, n) => `<label class="small"><input type="checkbox" data-cv2="${k}" ${c[k] !== false ? "checked" : ""}> ${n}</label>`;
    el.innerHTML = `<div class="cwrow">${cb("top", "📌 فوق كل النوافذ والألعاب", "يشتغل مع الألعاب بوضع Windowed و Borderless. وضع Exclusive Fullscreen في بعض الألعاب ما يسمح بأي نافذة فوقه")}${cb("click", "🖱 Click Through", "الماوس يعدّي للعبة من خلال الشات. رجّعه من هنا أو من اختصاره")}${cb("lockPos", "🔒 تثبيت المكان")}${cb("lockSize", "🔒 تثبيت الحجم")}</div>
      <div class="cwrow"><label class="small">شفافية النافذة <input type="range" min=".2" max="1" step=".05" value="${c.opacity || 1}" data-cw="opacity"></label>${ds.length > 1 ? `<label class="small">الشاشة <select class="inp sm" data-cw="display"><option value="">الحالية</option>${ds.map((d) => `<option value="${d.id}" ${c.display === d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select></label>` : ""}</div>
      <div class="cwrow"><label class="small">عدد الرسائل <input class="inp sm" type="number" min="3" max="100" value="${c.max || 30}" data-cv2="max" style="width:64px"></label>${cbn("showAv", "الصور")}${cbn("showLogo", "أسماء/شعارات المنصات")}${cbn("ucPin", "الرسائل المثبتة")}${cbn("bg", "خلفية الرسائل")}<label class="small"><input type="checkbox" data-cv2="mode" ${c.mode === "important" ? "checked" : ""}> الداعمين والمهم فقط</label></div>
      <p class="muted small">${CHATOPEN ? "النافذة المستقلة مفتوحة." : "الخيارات 📌 و 🖱 تفتح النافذة المستقلة تلقائياً."} Exclusive Fullscreen في بعض الألعاب ما يسمح بنوافذ فوقه — استخدم Borderless.${N && !N.chatWin ? " ⚠ حدّث البرنامج لتفعيل التثبيت فوق الألعاب." : ""}</p>`;
    el.onchange = (e) => { const d = e.target.dataset; if (d.cw) chatWinSet({ [d.cw]: e.target.type === "checkbox" ? e.target.checked : d.cw === "opacity" ? +e.target.value : e.target.value });
      if (d.cv2) { const v = d.cv2 === "max" ? +e.target.value : d.cv2 === "mode" ? (e.target.checked ? "important" : "all") : e.target.checked; localStorage.setItem("b6s_chatw", JSON.stringify({ ...chatCfg(), [d.cv2]: v })); const f = $(".chatfr"); if (f) f.src = chatUrl(); if (CHATOPEN) toast("أعد فتح النافذة المستقلة لتطبيق خيارات العرض"); } }; }
  /* ---- مساحة العمل: عرض الأعمدة بالسحب + مكان الشات + مساحات جاهزة (بدون فرض أي ترتيب على المستخدم الحالي) ---- */
  const WSP = { gaming: { n: "🎮 Gaming", d: "معاينة كبيرة + شات واضح + تحكم سريع", s: 240, e: 380, chat: "tabs", rt: "chat" }, subathon: { n: "⏱ Subathon", d: "المؤقت والقوانين بجانب الشات", s: 250, e: 360, chat: "start", rt: "sa" }, podcast: { n: "🎙 Podcast", d: "الكاميرات والصوت والشات", s: 290, e: 320, chat: "start", rt: "sa" }, vertical: { n: "📱 Vertical", d: "معاينة طولية كبيرة مع الأدوات", s: 240, e: 340, chat: "tabs", rt: "chat", cv: "v" }, pro: { n: "⚙ Professional", d: "الترتيب الأصلي بكل الأدوات", s: 270, e: 300, chat: "tabs", rt: "sa" } };
  const wsGet = () => { try { return JSON.parse(localStorage.getItem("b6s_ws") || "null"); } catch (e) { return null; } };
  function wsApply(w, save) { const work = $(".work"); if (!work) return; if (document.body.dataset.layout && document.body.dataset.layout !== "landscape") { if (save && w) localStorage.setItem("b6s_ws", JSON.stringify(w)); else if (save === undefined && !w) localStorage.removeItem("b6s_ws"); return; } if (!w) { work.style.gridTemplateColumns = ""; chatPlace("tabs"); localStorage.removeItem("b6s_ws"); return; }
    if (w.s && w.e) work.style.gridTemplateColumns = `${w.s}px minmax(0,1fr) ${w.e}px`; chatPlace(w.chat || "tabs"); if (w.rt) { const b = $(`#rtabs [data-rt="${w.rt}"]`); if (b && !b.hidden) b.click(); }
    if (w.cv && ST.canvases[w.cv] && ST.canvases[w.cv].on && CV !== w.cv) { CV = w.cv; SEL = null; renderAll(); } else if (w.cv === "v" && !ST.canvases.v.on) toast("فعّل البث الطولي من الإعدادات ← اللوحات");
    if (save) localStorage.setItem("b6s_ws", JSON.stringify(w)); }
  function chatPlace(where) { const rc = $("#rt_chat"), tb = $('#rtabs [data-rt="chat"]'); if (!rc || !tb) return; let dk = $("#dockChatX"); if (dk) { const g = dk.querySelector(".chatbody"); if (g && g.firstChild === rc) { rc.hidden = true; $("#rtabs").parentNode.appendChild(rc); } dk.remove(); }
    tb.hidden = where !== "tabs"; if (where === "tabs") { if (tb.classList.contains("on")) rc.hidden = false; return; }
    if (tb.classList.contains("on")) { const o = $('#rtabs [data-rt="sa"]'); if (o) o.click(); } if (where === "hidden") return;
    dk = document.createElement("div"); dk.id = "dockChatX"; dk.className = "dock chatdock " + where; dk.innerHTML = `<div class="dh"><b>الشات</b><span class="acts"><button class="ib sm" id="chatBack" title="رجّع الشات لمكانه">↺</button></span></div><div class="chatbody"></div>`;
    if (where === "grid") $(".docks.end").appendChild(dk); else if (where === "start") $(".docks.start").appendChild(dk); else if (where === "below") $(".center").insertBefore(dk, $("#mixer")); else if (where === "end") $(".docks.end").appendChild(dk);
    dk.querySelector(".chatbody").appendChild(rc); rc.hidden = false; renderChat(); $("#chatBack").onclick = () => { const w = { ...(wsGet() || { s: 0, e: 0 }), chat: "tabs" }; wsApply(w, true); }; }
  function initResizers() { const work = $(".work"); if (!work || $(".colrz")) return; for (const side of ["start", "end"]) { const dk = $(".docks." + side); if (!dk) continue; const h = document.createElement("div"); h.className = "colrz " + side; h.title = "اسحب لتغيير العرض"; dk.appendChild(h);
      h.onpointerdown = (e) => { e.preventDefault(); h.setPointerCapture(e.pointerId); const r = work.getBoundingClientRect(), cols = getComputedStyle(work).gridTemplateColumns.split(" ").map(parseFloat); let s = cols[0], en = cols[2];
        h.onpointermove = (ev) => { const rtl = getComputedStyle(work).direction === "rtl"; if (side === "start") s = Math.max(180, Math.min(520, rtl ? r.right - ev.clientX - 8 : ev.clientX - r.left - 8)); else en = Math.max(220, Math.min(640, rtl ? ev.clientX - r.left - 8 : r.right - ev.clientX - 8)); work.style.gridTemplateColumns = `${Math.round(s)}px minmax(0,1fr) ${Math.round(en)}px`; };
        h.onpointerup = () => { h.onpointermove = h.onpointerup = null; const w = { ...(wsGet() || { chat: "tabs" }), name: "custom", s: Math.round(s), e: Math.round(en) }; localStorage.setItem("b6s_ws", JSON.stringify(w)); }; }; } }
  function openWorkspace() { const cur = wsGet() || {};
    modal(`<div class="mh"><h3>🗔 ترتيب مساحة العمل</h3><button class="ib" data-close>✕</button></div><p class="muted small">الترتيب يُحفظ على هذا الجهاز تلقائياً. اسحب حواف الأعمدة لتغيير عرضها، وتقدر ترجع للترتيب الأصلي بأي وقت.</p>
      <div class="types">${Object.entries(WSP).map(([k, w]) => `<button class="tcard ${cur.name === k ? "on" : ""}" data-ws="${k}"><b>${w.n}</b><small>${w.d}</small></button>`).join("")}<button class="tcard ${cur.name === "custom" ? "on" : ""}" data-ws="custom"><b>✎ Custom</b><small>${cur.name === "custom" ? "ترتيبك المحفوظ" : "رتّب على مزاجك — ينحفظ تلقائياً"}</small></button></div>
      <h4>مكان الشات</h4><div class="grid4">${[["tabs", "تبويب (الأصلي)"], ["start", "عمود المشاهد"], ["below", "أسفل المعاينة"], ["hidden", "إخفاء"]].map(([k, n]) => `<button class="btn ${(cur.chat || "tabs") === k ? "pri" : ""}" data-chpos="${k}">${n}</button>`).join("")}</div>
      <p class="muted small">تبي الشات بنافذة مستقلة أو على شاشة ثانية؟ من تبويب الشات ← «↗ نافذة مستقلة».</p><button class="btn" id="wsReset" style="margin-top:10px">↺ استعادة الترتيب الافتراضي</button>
      <h4>🖥 وضع الواجهة</h4><p class="muted small">الواجهة فقط — دقة البث واتجاهه والمشاهد ما تتغير أبداً. الشاشة الحالية: <b>${UIORI === "portrait" ? "طولية" : "عرضية"}</b> (${innerWidth}×${innerHeight}${DISP ? " · تكبير ويندوز " + Math.round(DISP.scale * 100) + "%" : ""})</p>
      <div class="types">${UIMODES.map(([k, n]) => `<button class="tcard ${(uiPref().mode || "auto") === k ? "on" : ""}" data-uim="${k}"><b>${n}</b></button>`).join("")}</div><div id="pEdit" style="margin-top:12px"></div>`);
    portraitEditor($("#pEdit"));
    $("#mbox").onclick = (e) => { const um = e.target.closest("[data-uim]"); if (um) { setUiMode(um.dataset.uim); toast("✓ " + UIMODES.find((x) => x[0] === um.dataset.uim)[1]); openWorkspace(); return; } if (e.target.closest("#pEdit")) return; const d = e.target.closest("[data-ws],[data-chpos]"); if (e.target.id === "wsReset") { wsApply(null); toast("رجعنا الترتيب الأصلي"); openWorkspace(); return; } if (!d) return;
      if (d.dataset.ws) { const w = d.dataset.ws === "custom" ? { ...(wsGet() || {}), name: "custom" } : { ...WSP[d.dataset.ws], name: d.dataset.ws }; wsApply(w, true); toast("✓ " + (WSP[d.dataset.ws] ? WSP[d.dataset.ws].n : "Custom")); }
      else { const w = { ...(wsGet() || {}), chat: d.dataset.chpos }; if (!w.name) w.name = "custom"; wsApply(w, true); } openWorkspace(); }; }
  /* ================= SMART ADAPTIVE WORKSPACE =================
     الواجهة فقط: تتكيف مع اتجاه/حجم نافذة البرنامج. ما تلمس دقة البث ولا المشاهد ولا محرك الالتقاط (المخرجات نوافذ مستقلة).
     الترتيب ينحفظ لكل اتجاه لحاله. ما ننقل أي عنصر في الصفحة (نرتب بـ CSS Grid فقط) حتى ما تعيد المعاينات التحميل. */
  const UIMODES = [["auto", "🔄 تلقائي — يتكيف مع الشاشة"], ["portrait", "📱 طولي"], ["landscape", "🖥 عرضي (الترتيب الأصلي)"], ["gaming", "🎮 القيمنق"], ["subathon", "⏱ السابثون"], ["podcast", "🎙 البودكاست"], ["bigchat", "💬 الشات الكبير"], ["bigpv", "🖼 المعاينة الكبيرة"], ["custom", "✎ مخصص"]];
  const PANELS = [["ctl", "التحكم بالبث", "#dockControls"], ["pv", "المعاينة", "#canvases"], ["bar", "أدوات المعاينة", ".center>.bar"], ["scenes", "المشاهد", "#dockScenes"], ["sources", "المصادر", "#dockSources"], ["mixer", "مكسر الصوت", "#mixer"], ["tabs", "السابثون والأدوات", "#dockTabs"], ["chat", "الشات والتفاعلات", "#dockChatX"]];
  const PDEF = { order: ["ctl", "pv", "bar", "scenes", "mixer", "tabs", "chat"], pair: true, pv: 46, low: 30, hidden: [] };
  const PPRESET = { gaming: { pv: 50, low: 28 }, subathon: { order: ["ctl", "pv", "bar", "tabs", "scenes", "mixer", "chat"], pv: 40 }, podcast: { order: ["ctl", "pv", "bar", "mixer", "scenes", "chat", "tabs"], pv: 40 }, bigchat: { order: ["ctl", "pv", "bar", "chat", "scenes", "mixer", "tabs"], pv: 36, low: 40 }, bigpv: { pv: 60, low: 22 } };
  const uiPref = () => { try { return JSON.parse(localStorage.getItem("b6s_ui") || "null") || { mode: "auto" }; } catch (e) { return { mode: "auto" }; } };
  const pGet = () => { try { return { ...PDEF, ...(JSON.parse(localStorage.getItem("b6s_ws_portrait") || "null") || {}) }; } catch (e) { return { ...PDEF }; } };
  const pSet = (o) => localStorage.setItem("b6s_ws_portrait", JSON.stringify(o));
  let UIORI = null, DISP = null;
  function orientFor(w, h) { const m = uiPref().mode; if (m === "portrait" || m === "landscape") return m; if (["gaming", "subathon", "podcast", "bigchat", "bigpv", "custom"].includes(m)) return h > w * 1.05 ? "portrait" : "landscape"; return h > w * 1.05 ? "portrait" : "landscape"; }
  function appH() { const h = window.innerHeight, w = window.innerWidth; document.documentElement.style.setProperty("--app-h", h + "px"); document.documentElement.style.setProperty("--app-w", w + "px"); return [w, h]; }
  function adapt(force) { const [w, h] = appH(), o = orientFor(w, h), wide = w / h > 2.1; document.body.classList.toggle("ultrawide", wide && o === "landscape"); document.body.dataset.ratio = (w / h).toFixed(2);
    if (o === UIORI && !force) { fitCanvases(); return; } const prev = UIORI; UIORI = o; document.body.dataset.layout = o;
    const work = $(".work"); if (o === "portrait") { work.style.gridTemplateColumns = ""; applyPortrait(); if (!$("#dockChatX")) try { chatPlace("grid"); } catch (e) {} applyPortrait(); }
    else { clearPortrait(); const w0 = wsGet(); try { chatPlace((w0 && w0.chat) || "tabs"); } catch (e) {} if (w0 && w0.s && w0.e) work.style.gridTemplateColumns = `${w0.s}px minmax(0,1fr) ${w0.e}px`; else work.style.gridTemplateColumns = ""; }
    requestAnimationFrame(() => { fitCanvases(); if (prev && prev !== o) toast(o === "portrait" ? "📱 رتّبنا الواجهة للشاشة الطولية — البث ما تغيّر" : "🖥 رجعنا ترتيب الشاشة العرضية"); }); }
  function applyPortrait(keepSizers) { if (document.documentElement.classList.contains("v34")) return clearPortrait(); const P = pGet(), work = $(".work"), m = uiPref().mode, pre = PPRESET[m] || {}, L = m === "custom" || m === "auto" || m === "portrait" ? P : { ...P, ...pre, order: pre.order || P.order };
    const hid = new Set(L.hidden || []), order = L.order.filter((k) => !hid.has(k) && k !== "sources"); const rows = [], areas = [];
    const nflex = order.filter((k) => ["scenes", "tabs", "chat"].includes(k)).length || 1, fl = Math.max(1, (100 - L.pv) / nflex);
    for (const k of order) { if (k === "scenes") { const a = hid.has("sources") ? "scenes scenes" : hid.has("scenes") ? "sources sources" : "scenes sources"; areas.push(`"${a}"`); rows.push(`minmax(150px,${fl.toFixed(2)}fr)`); continue; }
      areas.push(`"${k} ${k}"`); rows.push(k === "pv" ? `minmax(260px,${L.pv}fr)` : k === "tabs" || k === "chat" ? `minmax(170px,${fl.toFixed(2)}fr)` : "auto"); }
    if (hid.has("scenes") && !hid.has("sources") && !order.includes("scenes")) { areas.push('"sources sources"'); rows.push("minmax(150px,1fr)"); }
    work.style.gridTemplateAreas = areas.join(" "); work.style.gridTemplateRows = rows.join(" ");
    for (const [k, , sel] of PANELS) { const e = $(sel); if (!e) continue; e.style.gridArea = k; e.classList.toggle("phid", hid.has(k)); }
    work.classList.toggle("locked", !!L.locked); $("#btnLock").textContent = L.locked ? "🔒" : "🔓"; if (!keepSizers) addRowSizers(order); }
  function clearPortrait() { const work = $(".work"); work.style.gridTemplateAreas = ""; work.style.gridTemplateRows = ""; for (const [, , sel] of PANELS) { const e = $(sel); if (e) { e.style.gridArea = ""; e.classList.remove("phid"); } } $$(".rowrz").forEach((x) => x.remove()); }
  // تغيير ارتفاع المعاينة والأقسام بالسحب (الشاشة الطولية)
  function addRowSizers(order) { $$(".rowrz").forEach((x) => x.remove()); const P = pGet(); if (P.locked) return; const pv = $("#canvases"); if (!pv) return;
    const h = document.createElement("div"); h.className = "rowrz"; h.title = "اسحب لتكبير أو تصغير المعاينة"; pv.appendChild(h);
    h.onpointerdown = (e) => { e.preventDefault(); h.setPointerCapture(e.pointerId); const work = $(".work"), y0 = e.clientY, H = work.getBoundingClientRect().height, p0 = pGet(), pv0 = p0.pv;
      h.onpointermove = (ev) => { const P2 = { ...p0, pv: Math.max(25, Math.min(75, pv0 + (ev.clientY - y0) / H * 100)) }; pSet(P2); applyPortrait(true); fitCanvases(); };
      h.onpointerup = () => { h.onpointermove = h.onpointerup = null; if (uiPref().mode !== "auto" && uiPref().mode !== "portrait") setUiMode("custom", true); }; }; }
  function setUiMode(m, quiet) { localStorage.setItem("b6s_ui", JSON.stringify({ ...uiPref(), mode: m })); if (PPRESET[m] && UIORI === "portrait") { const P = pGet(); pSet({ ...P, ...PPRESET[m], order: PPRESET[m].order || P.order }); }
    if (!quiet) { if (UIORI !== "portrait" && WSP[m]) wsApply({ ...WSP[m], name: m }, true); adapt(true); } }
  function lockToggle() { if (UIORI === "portrait") { const P = pGet(); P.locked = !P.locked; pSet(P); applyPortrait(); toast(P.locked ? "🔒 ثبّتنا الأقسام" : "🔓 تقدر ترتب الأقسام"); }
    else { const w = { ...(wsGet() || {}), locked: !(wsGet() || {}).locked }; localStorage.setItem("b6s_ws", JSON.stringify(w)); $$(".colrz").forEach((x) => x.hidden = !!w.locked); $("#btnLock").textContent = w.locked ? "🔒" : "🔓"; toast(w.locked ? "🔒 ثبّتنا الأقسام" : "🔓 تقدر ترتب الأقسام"); } }
  // ترتيب الأقسام بالسحب والإفلات + إظهار/إخفاء (داخل نافذة ترتيب مساحة العمل)
  function portraitEditor(B) { const P = pGet(), hid = new Set(P.hidden || []), names = Object.fromEntries(PANELS.map((x) => [x[0], x[1]]));
    B.innerHTML = `<h4>📱 ترتيب الشاشة الطولية</h4><p class="muted small">اسحب الأقسام لترتيبها من فوق لتحت. الترتيب ينحفظ للشاشة الطولية فقط، والعرضية تبقى على ترتيبها.</p>
      <ol class="pord">${P.order.map((k) => `<li draggable="true" data-k="${k}"><span class="grip">⋮⋮</span><b>${k === "scenes" ? "المشاهد والمصادر" : names[k]}</b><label class="small"><input type="checkbox" data-ph="${k}" ${hid.has(k) ? "" : "checked"}> ظاهر</label></li>`).join("")}</ol>
      <div class="cwrow"><label class="small">حجم المعاينة <input type="range" min="25" max="75" value="${Math.round(P.pv)}" data-pvh></label><button class="btn" id="pReset">↺ الترتيب الافتراضي للطولي</button></div>`;
    let drag = null; B.ondragstart = (e) => { drag = e.target.closest("li"); if (drag) { drag.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; } };
    B.ondragover = (e) => { const li = e.target.closest(".pord li"); if (!drag || !li || li === drag) return; e.preventDefault(); $$(".pord li", B).forEach((x) => x.classList.remove("dropb", "dropa")); const r = li.getBoundingClientRect(); li.classList.add(e.clientY < r.top + r.height / 2 ? "dropb" : "dropa"); };
    B.ondrop = (e) => { const li = e.target.closest(".pord li"); if (!drag || !li) return; e.preventDefault(); const r = li.getBoundingClientRect(); li.parentNode.insertBefore(drag, e.clientY < r.top + r.height / 2 ? li : li.nextSibling); savePord(B); };
    B.ondragend = () => { if (drag) drag.classList.remove("dragging"); drag = null; $$(".pord li", B).forEach((x) => x.classList.remove("dropb", "dropa")); };
    B.onchange = (e) => { if (e.target.dataset.ph) savePord(B); if (e.target.dataset.pvh != null) { pSet({ ...pGet(), pv: +e.target.value }); if (UIORI === "portrait") { applyPortrait(); fitCanvases(); } } };
    B.oninput = (e) => { if (e.target.dataset.pvh != null) { pSet({ ...pGet(), pv: +e.target.value }); if (UIORI === "portrait") { applyPortrait(); fitCanvases(); } } };
    $("#pReset", B).onclick = () => { pSet({ ...PDEF }); if (UIORI === "portrait") applyPortrait(); portraitEditor(B); fitCanvases(); toast("رجعنا ترتيب الطولي الافتراضي"); }; }
  function savePord(B) { const order = $$(".pord li", B).map((li) => li.dataset.k), hidden = $$(".pord [data-ph]", B).filter((c) => !c.checked).map((c) => c.dataset.ph); pSet({ ...pGet(), order, hidden }); if (uiPref().mode !== "auto" && uiPref().mode !== "portrait") localStorage.setItem("b6s_ui", JSON.stringify({ ...uiPref(), mode: "custom" })); if (UIORI === "portrait") { applyPortrait(); fitCanvases(); } }
  function adaptInit() { let t = 0; const go = () => { clearTimeout(t); t = setTimeout(() => adapt(), 60); }; addEventListener("resize", go); new ResizeObserver(go).observe(document.documentElement);
    if (window.matchMedia) matchMedia("(orientation: portrait)").addEventListener("change", go);
    if (N && N.on) N.on("display", (d) => { DISP = d; appH(); adapt(true); });
    $("#btnLock").onclick = lockToggle; const first = () => { if ($("#app").hidden || !SES) return setTimeout(first, 150); try { adapt(true); } catch (e) { console.warn("adapt", e); } }; first(); }
  /* ---- مركز الخصوصية وحماية البث ---- */
  async function renderPrivacy(B) { const P = PRV(), a = P.auto, pn = P.panic, srcs = Object.values(ST.sources).filter((s) => (SOURCE_TYPES[s.type] || {}).video), info = N && N.privacyInfo ? await N.privacyInfo().catch(() => null) : null;
    const st = !N ? "يحتاج برنامج B6O6 Studio على الويندوز" : !N.privacy ? "⚠ حدّث البرنامج لتفعيل الاكتشاف التلقائي" : !info || info.state === "off" ? "متوقف" : info.state === "unsupported" ? "غير مدعوم في هذا النظام (ويندوز فقط)" : info.state === "ready" ? `شغّال محلياً · ${info.reads || 0} قراءة · آخر قراءة ${info.lastMs || "—"}ms${info.langs ? " · لغات: " + info.langs.join("، ") : ""}` : info.state === "starting" ? "يجهّز قارئ النصوص…" : "خطأ: " + esc(info.lastError || info.state);
    const cb = (k, n, o) => `<label class="small"><input type="checkbox" data-pa="${k}" ${o[k] ? "checked" : ""}> ${n}</label>`, cbp = (k, n) => `<label class="small"><input type="checkbox" data-pp="${k}" ${pn[k] ? "checked" : ""}> ${n}</label>`;
    B.innerHTML = `<h4>🛡 التغبيش التلقائي للمعلومات الشخصية</h4>
      <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-pa="on" ${a.on ? "checked" : ""}> <b>تشغيل الاكتشاف التلقائي</b></label>
      <p class="muted small">يقرأ النص الظاهر في التقاط الشاشة/النوافذ/الألعاب كل ~1.2 ثانية <b>على جهازك فقط</b> (قارئ النصوص المدمج في ويندوز) — ما تطلع أي صورة من جهازك. لما يلقى رقم جوال أو بريد أو رقم حساب أو كلمة من قائمتك الخاصة، يغبّش مكانه فقط. <b>تنبيه:</b> الاكتشاف يحتاج لحظة (حتى ~2 ثانية)، فهو طبقة حماية إضافية وما يغني عن إغلاق المحتوى الخاص قبل البث، ولا يضمن عدم الحظر.</p>
      <div class="cwrow">${cb("phone", "أرقام الجوال", a)}${cb("email", "البريد الإلكتروني", a)}${cb("iban", "أرقام الحسابات (IBAN)", a)}${cb("cam", "قراءة الكاميرا أيضاً (مثلاً ورقة أمامك)", a)}</div>
      <div class="grid3"><div class="fld"><label>قوة التغبيش</label><input class="inp" type="range" min="6" max="80" value="${a.strength || 26}" data-pa="strength"></div><div class="fld"><label>عند الاكتشاف</label><select class="inp" data-pa="act">${[["blur", "تغبيش المكان + تنبيه لك"], ["hide", "تغبيش + إخفاء المصدر"], ["scene", "تغبيش + الانتقال لمشهد آمن"]].map(([k, n]) => `<option value="${k}" ${a.act === k ? "selected" : ""}>${n}</option>`).join("")}</select></div><div class="fld"><label>المشهد الآمن</label><select class="inp" data-pa="scene"><option value="">—</option>${ST.scenes.map((s) => `<option value="${s.id}" ${a.scene === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div></div>
      <div class="fld"><label>كلمات خاصة تتغبش تلقائياً (اسمك الحقيقي، الحي، العنوان…) — تنحفظ على هذا الجهاز فقط، ما ترفع لحسابك</label><textarea class="inp" id="pWords" rows="2" placeholder="كل كلمة بسطر أو بفاصلة">${esc(pWords().join("\n"))}</textarea></div>
      <p class="small">الحالة: <b id="pState">${st}</b></p>
      <h4>◍ تغبيش يدوي لمنطقة محددة</h4><p class="muted small">أضف «منطقة خصوصية» وحرّكها وكبّرها بالماوس فوق أي مكان (منطقة الإشعارات، جزء من اللعبة…). تختار تغبيش أو لون أو صورة، وقوة التغبيش من خصائصها.</p>
      <div class="grid2"><button class="btn pri" id="pAddBlur">＋ منطقة تغبيش</button><button class="btn" id="pAddNotif">＋ تغبيش منطقة إشعارات ويندوز (أسفل اليمين)</button></div>
      <h4>🚨 زر الخصوصية السريع</h4><p class="muted small">ضغطة وحدة (من هنا أو من اختصار) تنفذ اللي تختاره، والضغطة الثانية ترجّع المشهد مثل ما كان.</p>
      <div class="cwrow">${cbp("hideCam", "إخفاء الكاميرا")}${cbp("hideScreen", "إخفاء التقاط الشاشة/النوافذ/الألعاب")}${cbp("muteMic", "كتم المايك")}</div>
      <div class="grid3"><div class="fld"><label>إظهار صورة/مصدر</label><select class="inp" data-pp="show"><option value="">—</option>${srcs.map((s) => `<option value="${s.id}" ${pn.show === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div><div class="fld"><label>الانتقال لمشهد (استراحة)</label><select class="inp" data-pp="scene"><option value="">—</option>${ST.scenes.map((s) => `<option value="${s.id}" ${pn.scene === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div><div class="fld"><label>إخفاء مصادر إضافية</label><select class="inp" data-pp="hide" multiple size="3">${srcs.map((s) => `<option value="${s.id}" ${(pn.hide || []).includes(s.id) ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div></div>
      <div class="grid2"><button class="btn ${PANIC ? "gold" : "pri"}" id="pPanic">${PANIC ? "↺ إلغاء وضع الخصوصية" : "🚨 تفعيل وضع الخصوصية الحين"}</button><button class="btn" id="pHk">⌨ ربطه باختصار</button></div>
      <h4>📋 إرشادات البث الآمن</h4><p class="muted small">الحماية هنا لخصوصيتك وما تضمن عدم الحظر. المسؤول عن المحتوى هو صانع المحتوى، والحكم النهائي لسياسات كل منصة. لو ظهر محتوى مخالف أوقف عرضه فوراً.</p>`;
    const save = () => { ST.u = Date.now(); touch(); privSync(); };
    B.onchange = (e) => { const d = e.target.dataset; if (d.pa) { a[d.pa] = e.target.type === "checkbox" ? e.target.checked : d.pa === "strength" ? +e.target.value : e.target.value; save(); if (d.pa === "on") setTimeout(() => renderPrivacy(B), 1500); }
      if (d.pp) { pn[d.pp] = e.target.type === "checkbox" ? e.target.checked : d.pp === "hide" ? [...e.target.selectedOptions].map((o) => o.value) : e.target.value; save(); }
      if (e.target.id === "pWords") { localStorage.setItem("b6s_pwords", JSON.stringify(e.target.value.split(/[\n,،]/).map((x) => x.trim()).filter(Boolean).slice(0, 100))); privSync(); } };
    B.onclick = (e) => { const id = e.target.id; const c = ST.canvases[CV];
      if (id === "pAddBlur") { closeModal(); addSource("blur", "منطقة خصوصية", { mode: "blur", strength: 28, radius: 14 }, [Math.round(c.w * .3), Math.round(c.h * .2)]); toast("حرّكها فوق المكان اللي تبي تغبّشه"); }
      if (id === "pAddNotif") { closeModal(); const w = Math.round(c.w * .22), h = Math.round(c.h * .2); addSource("blur", "تغبيش الإشعارات", { mode: "blur", strength: 32, radius: 12 }, [w, h]); const it = items().find((i) => i.id === SEL); if (it) { it.x = c.w - w - 10; it.y = c.h - h - 50; touch(scene()); renderAll(); } }
      if (id === "pPanic") { panic(); renderPrivacy(B); } if (id === "pHk") { const R = rules(); if (!R.some((r) => (r.actions || []).some((x) => x.t === "panic"))) R.push({ id: uid("hk"), name: "وضع الخصوصية", accel: "", on: true, actions: [{ t: "panic" }] }); touch(); openSettings("hk"); toast("اضغط خانة «الزر» لاختصار وضع الخصوصية"); } }; }
  $("#btnWs").onclick = () => openWorkspace(); $("#btnPanic").onclick = () => panic();
  privSync(); renderPanic(); initResizers(); { const w0 = wsGet(); if (w0) setTimeout(() => wsApply(w0), 0); } adaptInit();
  if (N) { N.on("privacy", onPrivacyHit); N.on("chatwin", (c) => { CHATOPEN = !!(c && c.open); renderChatOpts(); }); }
  /* ---------------- B6O6 AVATARS (الواجهة) ---------------- */
  const avatarsOn = () => Object.values(ST.sources).some((s) => s.type === "avatar");
  function avMicFwd() { if (!avatarsOn()) return; let best = -100; for (const [id, m] of Object.entries(METERS || {})) { const s = ST.sources[id]; if (s && s.type === "mic" && !(ST.audio[id] || {}).mute) best = Math.max(best, m.rms); } const mic = Math.max(0, Math.min(1, (best + 48) / 34)); stageLocal("avin", { mic }); if (N) for (const cv of cvOn()) N.stage(cv, "program", "avin", { mic }); }
  let AVON = null; function avSync() { const on = avatarsOn(); if (on === AVON) return; AVON = on; if (N && N.avInput) N.avInput(on).then((m) => { if (on && m === "mouse") toast("الشخصيات تتفاعل مع الماوس والصوت — تفاعل الكيبورد غير متاح على هذا الجهاز"); }).catch(() => {}); }
  if (N) N.on("avin", (d) => stageLocal("avin", d));
  // معاينة الويب: مدخلات هذي النافذة فقط
  let webKeys = 0; if (!N) { document.addEventListener("keydown", (e) => { if (!avatarsOn() || e.target.closest("input,textarea,select")) return; webKeys++; const dir = { KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d" }[e.code]; stageLocal("avin", { keys: 1, space: e.code === "Space" ? 1 : 0, ...(dir ? { dir } : {}) }); }); document.addEventListener("mousemove", (e) => { if (!avatarsOn()) return; stageLocal("avin", { mx: (e.clientX / innerWidth - .5) * 2, my: (e.clientY / innerHeight - .5) * 2 }); }); }
  function openAvatars(onPick) { modal(`<div class="mh"><h3>🧸 الشخصيات التفاعلية — B6O6 AVATARS</h3><button class="ib" data-close>✕</button></div><p class="muted small">شخصيات أصلية من بطوط ستريم تتحرك فعلياً: يدها تكتب لما تضغط الكيبورد، تتبع الماوس، فمها يتحرك مع صوتك، وتحتفل لما يوصلك دعم. تقدر تكبّرها وتحركها بالماوس مثل الكاميرا، وخلفيتها شفافة. بديل إبداعي للكاميرا أثناء البث — مو وسيلة لمحاكاة حضورك لما تكون غايب.</p>
      <div class="avgrid">${B6A.LIST.map((k) => `<button class="wzcard" data-av="${k}">${B6A.svg({ char: k })}<b>${B6A.CH[k].ar}</b><small>${B6A.CH[k].g}</small></button>`).join("")}</div>`, "wide");
    $$(".avgrid svg").forEach((sv) => B6A.animate(sv, { force: true }));
    $("#mbox").onclick = (e) => { const b = e.target.closest("[data-av]"); if (!b) return; closeModal(); const k = b.dataset.av; if (onPick) return onPick(k); const c = ST.canvases[CV], sz = Math.round(Math.min(c.w, c.h) * .45);
      addSource("avatar", B6A.CH[k].ar, { char: k, mode: "desk" }, [sz, sz]); avSync(); toast("🧸 حرّك الماوس واكتب — الشخصية تتفاعل معك"); }; }
  /* ---------------- Stream Deck: B6O6 Studio Control ---------------- */
  const DECK_ACTS = [["stream", "▶ بدء/إيقاف البث"], ["record", "⏺ بدء/إيقاف التسجيل"], ["scene", "🎬 تبديل مشهد"], ["muteMic", "🎙 كتم المايك"], ["micVol", "🔊 رفع/خفض صوت المايك"], ["src", "👁 إظهار/إخفاء مصدر"], ["panic", "🚨 وضع الخصوصية"], ["subathon", "⏱ السابثون (+1/+5/−1/إيقاف/حماية)"], ["alert", "🔔 تجربة أليرت (في المعاينة)"], ["avatar", "🧸 إظهار/إخفاء الشخصية"], ["chat", "💬 الشات العائم فوق الألعاب"]];
  function deckRun(a) { if (typeof a !== "string") return;
    if (a.startsWith("src:")) { const id = a.slice(4); if (ST.sources[id]) srcVis(id, "toggle"); return; }
    if (a.startsWith("alert:")) { setSound(true); runTest(a.slice(6), { disabled: false }); return; }
    if (a.startsWith("micVol:")) { const m = Object.values(ST.sources).find((s) => s.type === "mic"); if (!m) return; const x = ST.audio[m.id] = ST.audio[m.id] || {}; const db = (x.vol == null ? 0 : 20 * Math.log10(Math.max(1e-4, +x.vol))) + (+a.slice(7) || 0); x.vol = Math.round(clamp(Math.pow(10, clamp(db, -60, 4) / 20), 0, 1.6) * 1000) / 1000; sendAudio(); renderMixer(); toast("🎙 صوت المايك " + dbOf(x.vol)); return; }
    if (a === "avatar") { for (const s of Object.values(ST.sources)) if (s.type === "avatar") srcVis(s.id, "toggle"); return; }
    runHotkey({ act: a }); }
  if (N && N.on) N.on("deck", (a) => deckRun(a));
  function deckSnap() { const sc = scene(ST.program), vis = new Set(sc ? Object.values(sc.items).flat().filter((i) => !i.hidden).map((i) => i.src) : []), mic = Object.values(ST.sources).find((s) => s.type === "mic");
    return { streaming: !!LIVE.streaming, recording: !!LIVE.recording, program: ST.program, panic: !!PANIC, chatTop: !!chatCfg().top, mic: mic ? { mute: !!(ST.audio[mic.id] || {}).mute, vol: (ST.audio[mic.id] || {}).vol == null ? 1 : +ST.audio[mic.id].vol } : null,
      scenes: ST.scenes.slice(0, 100).map((x) => ({ id: x.id, name: x.name })), sources: Object.values(ST.sources).filter((x) => (SOURCE_TYPES[x.type] || {}).video || x.type === "plugin").slice(0, 200).map((x) => ({ id: x.id, name: x.name, type: x.type, on: vis.has(x.id) })),
      avatar: Object.values(ST.sources).some((x) => x.type === "avatar" && vis.has(x.id)), subathon: SA ? { paused: !!SA.paused } : null }; }
  let DECKLAST = ""; if (N && N.deckState) setInterval(() => { let j; try { j = JSON.stringify(deckSnap()); } catch { return; } if (j !== DECKLAST) { DECKLAST = j; N.deckState(JSON.parse(j)).catch(() => {}); } }, 400);
  async function renderDeck(B, q) {
    if (!N || !N.deck) { B.innerHTML = `<h4>🎛 Stream Deck — B6O6 Studio Control</h4><p class="muted small">التحكم من Stream Deck يشتغل مع برنامج B6O6 Studio على الويندوز. <a href="streamdeck.html" target="_blank">طريقة التركيب</a></p>`; return; }
    const D = await N.deck(q || {}).catch(() => null) || {};
    B.innerHTML = `<h4>🎛 Stream Deck — B6O6 Studio Control</h4><p class="muted small">تحكّم بالبث من أزرار Stream Deck مع حالة حيّة على الأزرار. الاتصال محلي على جهازك فقط (127.0.0.1) ومحمي برمز سري، وأي صفحة إنترنت ما تقدر تتصل.</p>
      <div class="cwrow"><label class="small"><input type="checkbox" id="deckOn" ${D.on ? "checked" : ""}> تفعيل اتصال Stream Deck</label><span class="pill ${D.error ? "bad" : D.running ? "ok" : ""}">${D.error ? "⚠ " + esc(D.error) : D.running ? "يعمل على المنفذ " + D.port + " · أجهزة متصلة: " + (D.clients || 0) : "متوقف"}</span></div>
      ${D.on ? `<div class="grid2"><div class="fld"><label>الرمز السري (انسخه في إعدادات الإضافة داخل Stream Deck)</label><input class="inp" id="deckTok" readonly value="${esc(D.token || "")}" dir="ltr"></div><div class="fld"><label>&nbsp;</label><div class="grid2"><button class="btn" id="deckShow">إظهار ونسخ</button><button class="btn" id="deckRegen">رمز جديد (يفصل الأجهزة القديمة)</button></div></div></div>` : ""}
      <p class="small"><a class="btn" href="downloads/B6O6-Studio-Control.streamDeckPlugin" download>⬇ تحميل إضافة Stream Deck</a> <a class="btn" href="streamdeck.html" target="_blank">📖 طريقة التركيب والأزرار</a></p>
      <p class="muted small">الأزرار: ${DECK_ACTS.map((x) => x[1]).join(" · ")}</p>`;
    B.onchange = (e) => { if (e.target.id === "deckOn") renderDeck(B, { on: e.target.checked }); };
    B.onclick = async (e) => { if (e.target.id === "deckShow") { const R = await N.deck({ reveal: true }); $("#deckTok").value = R.token; try { await navigator.clipboard.writeText(R.token); toast("📋 نُسخ الرمز السري — الصقه في إعدادات الإضافة"); } catch {} }
      if (e.target.id === "deckRegen") { await N.deck({ regen: true }); renderDeck(B); toast("تم إنشاء رمز جديد — حدّثه في Stream Deck"); } }; }
  /* ---------------- V33: مركز جودة البث ---------------- */
  const ENGK = { render: "رسم المشهد (Rendering Lag)", capture: "الالتقاط (Capture)", encode: "الترميز (Encoding Lag)", network: "الشبكة (Network)", ahead: "سبق الوقت الحقيقي" };
  function openEngine() { const draw = () => { const E = STATS && STATS.eng; if (!E) return `<p class="muted">مركز جودة البث يشتغل داخل برنامج B6O6 Studio.</p>`;
      const iss = E.issues || [], m = E.m || {}, t = E.tot || {};
      return `<div class="engbig ${iss.length ? "w" : "g"}">${iss.length ? esc(iss[0].msg) : isLiveNow() ? "كفو يا عسل، بثك مستقر 👌" : "المحرك جاهز."}</div>
        ${iss.slice(1).map((x) => `<p class="small">• ${esc(x.msg)}</p>`).join("")}
        <div class="cwrow"><button class="btn" data-eng="fix">💡 اقتراح الحل</button><button class="btn" data-eng="det">📊 عرض التفاصيل</button></div>
        <div id="engFix" hidden>${iss.filter((x) => x.fix).map((x) => `<p class="small"><b>${ENGK[x.k] || x.k}:</b> ${esc(x.fix)}</p>`).join("") || `<p class="small muted">ما فيه شي يحتاج حل الحين.</p>`}</div>
        <div id="engDet" hidden><table class="engt"><tr><td>معدل رسم المسرح</td><td>${m.renderFps ?? "—"} fps</td></tr><tr><td>أطول تعليق للمسرح (آخر ثانية)</td><td>${m.renderStallMs ?? 0} ms</td></tr><tr><td>أطول فجوة صوت من المسرح</td><td>${m.audioGapMs ?? 0} ms</td></tr>
          <tr><td>سبق الوقت الحقيقي</td><td>${m.aheadMs ?? 0} ms</td></tr><tr><td>إطارات انتخطت بسبب الترميز</td><td>${t.encode || 0}</td></tr><tr><td>إطارات انتخطت بسبب الشبكة</td><td>${t.network || 0}</td></tr><tr><td>ثواني فيها تأخر رسم</td><td>${t.render || 0}</td></tr><tr><td>ثواني فيها ضعف التقاط</td><td>${t.capture || 0}</td></tr>
          <tr><td>إطارات جديدة / مكررة للمرمّز</td><td>${t.written || 0} / ${t.stale || 0}</td></tr>${(m.capture || []).map((c) => `<tr><td>${esc(c.name || c.type)}</td><td>${c.fps} fps</td></tr>`).join("")}
          <tr><td>أولوية المحرك</td><td>${E.prio ? "مفعّلة" + (Object.values(E.prio.gpu || {}).some((x) => x === "high") ? " (كرت الشاشة: عالية)" : "") : "—"}</td></tr></table></div>`; };
    modal(`<div class="mh"><h3>📡 مركز جودة البث</h3><button class="ib" data-close>✕</button></div><div id="engBody">${draw()}</div>`);
    const iv = setInterval(() => { const b = $("#engBody"); if (!b) return clearInterval(iv); const f = !$("#engFix").hidden, d = !$("#engDet").hidden; b.innerHTML = draw(); $("#engFix").hidden = !f; $("#engDet").hidden = !d; }, 1000);
    $("#mbox").addEventListener("click", (e) => { const b = e.target.closest("[data-eng]"); if (!b) return; const x = b.dataset.eng === "fix" ? $("#engFix") : $("#engDet"); x.hidden = !x.hidden; }); }
  const isLiveNow = () => !!(LIVE && (LIVE.streaming || LIVE.recording));
  document.addEventListener("click", (e) => { if (e.target.closest("#engPill")) openEngine(); });
  window.B6Studio = { get state() { return ST; }, set state(v) { ST = normState(v); dirty = true; renderAll(); pushStages(); histMark(); }, addSource, openLib, openSettings, save, renderAll, selectScene, get sel() { return SEL; }, set sel(v) { SEL = v; renderAll(); }, get rev() { return REV; },
    undo, redo, itemCmd, openAvatars, openEngine, deckRun, deckSnap, adapt, uiPref, setUiMode, pGet, panic, get panicOn() { return !!PANIC; }, srcVis, runRule, openWorkspace, wsApply, chatCfg, renderPrivacy: () => openSettings("priv"), openSetup: () => openSetup(true), applyLayout: (id, o) => applyLayout(B6L.LAYOUTS.find((l) => l.id === id), o), smartLayout, openViewer, get proposal() { return PROPOSAL; }, zoneHit: (id) => { const it = items().find((i) => i.id === id); return it && zoneHit(it); }, SZ, runHealth: () => { openSettings("health"); setTimeout(() => $("#hcRun").click(), 50); }, restartSrc, setDemo, openQuality, openSync, addChat, dupItem, copyItem, pasteItem, openProps, get demo() { return DEMO; }, setPaused, openTests, runTest, get perf() { return perfEff(); }, set perfCfg(v) { PERF = { ...PERF, ...v }; savePerf(); renderCanvases(); syncPreviewCfg(); }, get bounds() { return BNDS; }, vis: (id) => { const it = items().find((i) => i.id === id); return it ? vis(it) : null; },
    get studio() { return studio; }, get drafts() { return DR; }, items: () => items(), get hist() { return { undo: HU.length, redo: HR.length }; },
    dragTick: (dx) => { const it = items().find((i) => i.id === SEL) || items()[items().length - 1]; if (!it) return; it.x += dx; if (perfEff().mode === "legacy") { const d = { state: clean(), overlayToken: SES && SES.overlayToken, program: ST.program }; for (const cv of cvOn()) stageSend(cv, "program", "state", d); } else liveXf(it); drawSel(); },
    probe, metrics: () => ({ uiFps: UIFPS, pv: PVSTAT, pg: PGSTAT, stats: STATS, live: LIVE, mode: perfEff().mode }) };
  // حفظ فوري عند إغلاق البرنامج/الصفحة (keepalive يكمل حتى بعد الإغلاق)
  const flush = () => { if (!dirty || !SES) return; backup(true); try { fetch("/api/studio/profile", { method: "PUT", keepalive: true, credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify({ data: clean(), rev: REV }) }); } catch (e) {} };
  window.addEventListener("pagehide", flush); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  boot();
})();
