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
  let SES = null, ST = normState(null), REV = 0, dirty = false, saving = false, CV = "h", SEL = null, studio = false, PV = null, LIVE = { streaming: false, recording: false }, STATS = null, METERS = {}, ENC = ["x264"], KEYS = {}, ME = null;
  const toast = (m) => { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); };
  const api = (u, o) => fetch(u, { credentials: "same-origin", ...(o || {}), headers: { "content-type": "application/json", ...((o || {}).headers || {}) } });
  const scene = (id) => { const sc = ST.scenes.find((s) => s.id === (id || editScene())) || ST.scenes[0]; return studio && DR ? draftOf(sc) : sc; };
  const editScene = () => (studio ? PV || ST.program : ST.program);
  const items = (sc, cv) => (scene(sc).items[cv || CV] = scene(sc).items[cv || CV] || []);
  const cvOn = () => ["h", "v"].filter((k) => ST.canvases[k].on);

  /* ---------------- المزامنة مع الحساب (المنصة ↔ البرنامج) ---------------- */
  function touch(o) { if (o) o.u = Date.now(); dirty = true; clearTimeout(touch.t); touch.t = setTimeout(save, 700); pushStages(); histMark(); }
  const clean = () => { const c = JSON.parse(JSON.stringify(ST)); delete c.overlayToken; return c; };
  async function save() { if (saving) { touch.t = setTimeout(save, 400); return; } if (!dirty) return; saving = true; dirty = false;
    try { const r = await api("/api/studio/profile", { method: "PUT", body: JSON.stringify({ data: clean(), rev: REV }) }); const j = await r.json().catch(() => ({}));
      if (r.ok) REV = j.rev; else if (r.status === 409 && j.current) { ST = merge(ST, normState(j.current.data)); REV = j.current.rev; dirty = true; setTimeout(save, 50); toast("تمت مزامنة تعديلات من جهاز آخر"); renderAll(); }
      else { dirty = true; if (r.status === 401) showLogin(); } } catch (e) { dirty = true; setTimeout(save, 4000); } saving = false; }
  /** دمج التعارض: لكل مشهد/مصدر الأحدث يفوز (u)، والعناصر الموجودة في نسخة واحدة تبقى */
  function merge(L, R) { const o = { ...R }; const by = (a, b) => ((a && a.u) || 0) >= ((b && b.u) || 0) ? a : b;
    o.sources = { ...R.sources }; for (const [k, v] of Object.entries(L.sources)) o.sources[k] = R.sources[k] ? by(v, R.sources[k]) : v;
    const ids = new Set([...R.scenes.map((s) => s.id), ...L.scenes.map((s) => s.id)]);
    o.scenes = [...ids].map((id) => { const a = L.scenes.find((s) => s.id === id), b = R.scenes.find((s) => s.id === id); return a && b ? by(a, b) : a || b; });
    o.plugins = { ...R.plugins, widgets: [...new Map([...(R.plugins.widgets || []), ...(L.plugins.widgets || [])].map((w) => [w.id, w])).values()] };
    for (const k of ["outputs", "rec", "audio", "hotkeys", "transition", "canvases"]) o[k] = (L.u || 0) > (R.u || 0) ? L[k] : R[k];
    return normState(o); }
  async function pull() { if (dirty || saving) return; try { const r = await api("/api/studio/profile"); if (!r.ok) return; const j = await r.json(); if (j.rev > REV) { ST = normState(j.data); REV = j.rev; HU.length = 0; HR.length = 0; HC = hsnap(); renderAll(); pushStages(); renderHist(); } } catch (e) {} }

  /* ---------------- الأداء والمعاينة (إعدادات محلية لكل جهاز — لا تؤثر على جودة البث) ---------------- */
  const PERF0 = { profile: "auto", fps: null, q: null, paused: false, exclude: "auto" };
  let PERF = (() => { try { return { ...PERF0, ...(JSON.parse(localStorage.getItem("b6s_perf") || "{}")) }; } catch (e) { return { ...PERF0 }; } })();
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
  function pushStages() { cancelAnimationFrame(pushStages.r); pushStages.r = requestAnimationFrame(() => {
    const d = { state: clean(), overlayToken: SES && SES.overlayToken, program: ST.program };
    const pv = studio ? { state: draftState(clean()), overlayToken: d.overlayToken, program: PV || ST.program } : d;
    for (const cv of cvOn()) { stageSend(cv, "program", "state", d); stageSend(cv, "preview", "state", pv); }
    if (N) N.config({ canvases: ST.canvases, outputs: ST.outputs, rec: ST.rec }); syncProtect(); }); }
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
  if (N) { N.on("stage", onStage); N.on("preview", onPreview); N.on("stats", (s) => { STATS = s; LIVE = s.live || LIVE; renderStatus(); renderLiveButtons(); }); N.on("live", (l) => { LIVE = l; renderLiveButtons(); renderOuts(); if (l.warn) toast(l.warn); }); N.on("hotkey", runHotkey); N.on("encoders", (e) => { ENC = e; }); N.on("update", (u) => { const b = $("#btnUpdate"); b.hidden = false; b.title = "تحديث " + u.version + (u.live ? " — بعد إيقاف البث" : ""); }); }
  function onStage(m) { if (m.t === "meters" && m.role === "program") { METERS = m.d; paintMeters(); } else if (m.t === "ready") { pushStages(); localCfg(); if (!m.local) syncPreviewCfg(); } else if (m.t === "srcerr" && !WEB) { const s = ST.sources[m.d.id]; toast(`تعذّر تشغيل «${s ? s.name : m.d.id}»: ${m.d.err}`); }
    else if (m.t === "probe") onProbe(m);
    else if (m.t === "bounds" && m.canvas && (m.role === editRole() || (m.role === "preview" && offPreview()) || (m.role === "program" && !m.local && perfEff().mode === "frames" && frameSrc() === "program"))) { BNDS[m.canvas] = m.d || {}; if (!DRAG) drawSel(); }
    else if (m.t === "perf") { if (m.role === editRole() && (m.local || perfEff().mode === "frames") && m.canvas === CV && perfEff().mode === "live") PVSTAT = { fps: m.d.fps }; if (m.role === "program" && (!N || !m.local)) PGSTAT = m.d; } }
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
      const it = items().find((i) => i.id === SEL); if (!it) return; const r = vis(it), cx = it.x + it.w / 2, cy = it.y + it.h / 2;
      const s = document.createElement("div"); s.className = "sel" + (it.locked ? " lock" : ""); s.dataset.id = it.id;
      Object.assign(s.style, { left: r.x * k + "px", top: r.y * k + "px", width: r.w * k + "px", height: r.h * k + "px", transformOrigin: `${(cx - r.x) * k}px ${(cy - r.y) * k}px`, transform: it.rot ? `rotate(${it.rot}deg)` : "" });
      if (!it.locked) { for (const [hx, hy] of [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]]) { const h = document.createElement("i"); h.className = "hdl"; h.dataset.h = hx + "," + hy; h.style.left = hx * 100 + "%"; h.style.top = hy * 100 + "%"; h.style.cursor = (hx === .5 ? "ns" : hy === .5 ? "ew" : hx === hy ? "nwse" : "nesw") + "-resize"; s.appendChild(h); }
        const ro = document.createElement("i"); ro.className = "hdl rot"; ro.dataset.h = "rot"; ro.style.left = "50%"; ro.style.top = "-22px"; ro.style.cursor = "grab"; s.appendChild(ro); }
      ed.appendChild(s); }); }
  // تحديث مباشر أثناء السحب: رسالة صغيرة للعنصر وحده (بدل إرسال وإعادة بناء المشهد كاملاً مع كل حركة ماوس)
  const XQ = new Map(); let DRAG = false;
  function liveXf(it) { XQ.set(it.id, it); if (liveXf.r) return; liveXf.r = requestAnimationFrame(() => { liveXf.r = 0; const L = [...XQ.values()].map((i) => ({ id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, rot: i.rot, crop: { ...i.crop }, hidden: i.hidden, opacity: i.opacity, fit: i.fit })); XQ.clear(); stageSend(CV, editRole(), "xf", L); if (!studio && offPreview()) N.stage(CV, "preview", "xf", L); }); }
  function snapSet(skip) { const c = ST.canvases[CV], xs = [0, c.w / 2, c.w], ys = [0, c.h / 2, c.h]; for (const o of items()) { if (o.id === skip || o.hidden || o.rot) continue; const r = vis(o); xs.push(r.x, r.x + r.w / 2, r.x + r.w); ys.push(r.y, r.y + r.h / 2, r.y + r.h); } return { xs, ys }; }
  function snapBest(cands, edges, th) { let b = null; for (const e of edges) for (const v of cands) { const d = v - e; if (Math.abs(d) <= th && (!b || Math.abs(d) < Math.abs(b.d))) b = { d, p: v }; } return b; }
  // سحب/تحجيم/تدوير/قص (Alt) مع خطوط محاذاة ذكية (حواف ومنتصف اللوحة والعناصر الأخرى) — Ctrl يلغي الالتصاق، Shift يلغي قفل النسبة
  document.addEventListener("pointerdown", (e) => { if (e.button !== 0) return; const ed = e.target.closest(".edit"); if (!ed) return; hideCtx(); const cv = ed.dataset.cv; if (cv !== CV) { CV = cv; SEL = null; renderAll(); }
    const k = kOf(cv), rect = ed.getBoundingClientRect(), px = (e.clientX - rect.left) / k, py = (e.clientY - rect.top) / k; const h = e.target.dataset.h;
    let it = h ? items().find((i) => i.id === SEL) : null;
    if (!h) { it = hitTest(px, py, k); SEL = it ? it.id : null; renderSources(); drawSel(); if (!it || it.locked) return; }
    if (!it) return; e.preventDefault();
    const o = { ...it, crop: { ...it.crop } }, r0 = vis(o), u = r0.u, c = ST.canvases[cv], c0x = o.x + o.w / 2, c0y = o.y + o.h / 2, S = snapSet(it.id), th = 8 / k;
    const loc = (x, y) => (o.rot ? rotP(x, y, c0x, c0y, -o.rot) : [x, y]); const [lpx, lpy] = loc(px, py);
    ed.setPointerCapture(e.pointerId); DRAG = true; let moved = false;
    const mv = (ev) => { const x = (ev.clientX - rect.left) / k, y = (ev.clientY - rect.top) / k; moved = true; GUIDES = [];
      if (!h) { let nx = o.x + (x - px), ny = o.y + (y - py);
        if (!ev.ctrlKey && !o.rot) { const rx = nx + u[0] * o.w, ry = ny + u[1] * o.h; const bx = snapBest(S.xs, [rx, rx + r0.w / 2, rx + r0.w], th), by = snapBest(S.ys, [ry, ry + r0.h / 2, ry + r0.h], th);
          if (bx) { nx += bx.d; GUIDES.push({ a: "v", p: bx.p }); } if (by) { ny += by.d; GUIDES.push({ a: "h", p: by.p }); } }
        it.x = Math.round(nx); it.y = Math.round(ny); }
      else if (h === "rot") { let a = Math.atan2(y - c0y, x - c0x) * 180 / Math.PI + 90; if (ev.shiftKey) a = Math.round(a / 15) * 15; else for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(a - s) < 3 || Math.abs(a - 360 - s) < 3) a = s; it.rot = Math.round(((a + 540) % 360) - 180); }
      else { const [hx, hy] = h.split(",").map(Number), [lx, ly] = loc(x, y), dx = lx - lpx, dy = ly - lpy;
        if (ev.altKey) { const cw = o.w / (1 - o.crop.l - o.crop.r), ch = o.h / (1 - o.crop.t - o.crop.b);
          if (hx === 0) { const d = clamp(o.crop.l + dx / cw, 0, .9 - o.crop.r); it.crop.l = d; it.x = Math.round(o.x + (d - o.crop.l) * cw); it.w = Math.round(o.w - (d - o.crop.l) * cw); }
          if (hx === 1) { const d = clamp(o.crop.r - dx / cw, 0, .9 - o.crop.l); it.crop.r = d; it.w = Math.round(o.w - (d - o.crop.r) * cw); }
          if (hy === 0) { const d = clamp(o.crop.t + dy / ch, 0, .9 - o.crop.b); it.crop.t = d; it.y = Math.round(o.y + (d - o.crop.t) * ch); it.h = Math.round(o.h - (d - o.crop.t) * ch); }
          if (hy === 1) { const d = clamp(o.crop.b - dy / ch, 0, .9 - o.crop.t); it.crop.b = d; it.h = Math.round(o.h - (d - o.crop.b) * ch); } }
        else { let x0 = r0.x, y0 = r0.y, x1 = r0.x + r0.w, y1 = r0.y + r0.h; const sn = !ev.ctrlKey && !o.rot;
          const sx = (v) => { if (!sn) return v; const b = snapBest(S.xs, [v], th); if (b) { GUIDES.push({ a: "v", p: b.p }); return v + b.d; } return v; }, sy = (v) => { if (!sn) return v; const b = snapBest(S.ys, [v], th); if (b) { GUIDES.push({ a: "h", p: b.p }); return v + b.d; } return v; };
          if (hx === 0) x0 = sx(x0 + dx); if (hx === 1) x1 = sx(x1 + dx); if (hy === 0) y0 = sy(y0 + dy); if (hy === 1) y1 = sy(y1 + dy);
          if (!ev.shiftKey && hx !== .5 && hy !== .5) { const ar = r0.w / r0.h, w = x1 - x0, hh = y1 - y0; if (Math.abs(w) / Math.max(1, Math.abs(hh)) > ar) { const nh = Math.abs(w) / ar * Math.sign(hh || 1); if (hy === 0) y0 = y1 - nh; else y1 = y0 + nh; } else { const nw = Math.abs(hh) * ar * Math.sign(w || 1); if (hx === 0) x0 = x1 - nw; else x1 = x0 + nw; } }
          const vx = Math.min(x0, x1), vy = Math.min(y0, y1), vw = Math.max(8, Math.abs(x1 - x0)), vh = Math.max(8, Math.abs(y1 - y0));
          const bw = vw / Math.max(.01, u[2] - u[0]), bh = vh / Math.max(.01, u[3] - u[1]); let bx = vx - u[0] * bw, by = vy - u[1] * bh;
          if (o.rot) { const [wx, wy] = rotP(bx + bw / 2, by + bh / 2, c0x, c0y, o.rot); bx = wx - bw / 2; by = wy - bh / 2; }
          it.x = Math.round(bx); it.y = Math.round(by); it.w = Math.max(4, Math.round(bw)); it.h = Math.max(4, Math.round(bh)); } }
      drawSel(); liveXf(it); };
    const up = () => { ed.removeEventListener("pointermove", mv); ed.removeEventListener("pointerup", up); ed.removeEventListener("pointercancel", up); DRAG = false; GUIDES = []; drawSel(); if (moved) { liveXf(it); touch(scene()); } };
    ed.addEventListener("pointermove", mv); ed.addEventListener("pointerup", up); ed.addEventListener("pointercancel", up); });
  document.addEventListener("keydown", (e) => { if (e.target.closest("input,textarea,select") || $("#modal:not([hidden])")) return;
    const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
    if (mod && key === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; } if (mod && (key === "y" || (key === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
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
  function itemCmd(cmd, id) { const L = items(), i = L.findIndex((x) => x.id === (id || SEL)); if (i < 0) return; const it = L[i];
    if (cmd === "hide") it.hidden = !it.hidden; else if (cmd === "lock") it.locked = !it.locked;
    else if (cmd === "up" || cmd === "down") { const j = cmd === "up" ? i + 1 : i - 1; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; }
    else if (cmd === "front") { L.splice(i, 1); L.push(it); } else if (cmd === "back") { L.splice(i, 1); L.unshift(it); }
    else if (cmd.startsWith("al:")) { if (it.locked) return toast("العنصر مقفول"); alignItem(it, cmd.slice(3)); }
    else if (cmd === "fit" || cmd === "stretch") { if (it.locked) return toast("العنصر مقفول"); fitItem(it, cmd); }
    else if (cmd === "rcrop") it.crop = { l: 0, t: 0, r: 0, b: 0 }; else if (cmd === "rrot") it.rot = 0;
    else if (cmd === "props") return openProps(it.id); else if (cmd === "del") { SEL = it.id; return delItem(); } else return;
    SEL = it.id; touch(scene()); renderSources(); drawSel(); }
  function showCtx(x, y, id) { const it = items().find((i) => i.id === id); if (!it) return; hideCtx(); const m = document.createElement("div"); m.className = "ctx"; m.id = "ctx";
    const b = (c, n, dis) => `<button data-cx="${c}" ${dis ? "disabled" : ""}>${n}</button>`;
    m.innerHTML = b("hide", it.hidden ? "👁 إظهار" : "🙈 إخفاء") + b("lock", it.locked ? "🔓 فك القفل" : "🔒 قفل") + "<hr>" + b("front", "⤒ للأمام كلياً") + b("up", "▲ طبقة لفوق") + b("down", "▼ طبقة لتحت") + b("back", "⤓ للخلف كلياً") + "<hr>"
      + `<div class="cxg">${b("al:left", "⇤", it.locked)}${b("al:hcenter", "↔", it.locked)}${b("al:right", "⇥", it.locked)}${b("al:top", "⤒", it.locked)}${b("al:vcenter", "↕", it.locked)}${b("al:bottom", "⤓", it.locked)}</div>`
      + b("al:center", "⊕ توسيط في الشاشة", it.locked) + b("fit", "⛶ ملاءمة مع الشاشة", it.locked) + b("stretch", "⤢ تمديد على الشاشة", it.locked) + b("rcrop", "✂ إلغاء القص") + b("rrot", "⟲ إلغاء التدوير") + "<hr>" + b("undo", "↶ تراجع", !HU.length) + b("redo", "↷ إعادة", !HR.length) + b("props", "⚙ الخصائص") + b("del", "🗑 حذف");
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
  function goProgram(id, tr) { if (!scene(id)) return; ST.program = id; for (const cv of cvOn()) stageSend(cv, "program", "program", { id, transition: tr || ST.transition }); touch(); renderScenes(); }
  $("#addScene").onclick = () => { const s = { id: uid("sc"), name: "مشهد " + (ST.scenes.length + 1), items: { h: [], v: [] }, u: Date.now() }; ST.scenes.push(s); touch(s); selectScene(s.id); };

  /* ---------------- المصادر والطبقات ---------------- */
  const ICON = { cam: "📷", game: "🎮", screen: "🖥", window: "🗔", mic: "🎙", speaker: "🔈", image: "🖼", gif: "🎞", video: "🎬", text: "T", globe: "🌐", bg: "🌌", b6: "✦" };
  function renderSources() { const L = [...items()].reverse(); const glob = Object.values(ST.sources).filter((s) => SOURCE_TYPES[s.type] && SOURCE_TYPES[s.type].global);
    $("#sources").innerHTML = L.map((it) => { const s = ST.sources[it.src] || {}; return `<li class="${it.id === SEL ? "on" : ""} ${it.hidden ? "hid" : ""}" data-it="${it.id}"><span class="ic">${ICON[(SOURCE_TYPES[s.type] || {}).icon] || "•"}</span><span class="nm">${esc(s.name || s.type)}</span><span class="t ${it.hidden ? "off" : ""}" data-eye="${it.id}" title="إظهار/إخفاء">👁</span><span class="t ${it.locked ? "" : "off"}" data-lock="${it.id}" title="قفل">🔒</span></li>`; }).join("")
      + (glob.length ? `<li class="muted small" style="cursor:default">أصوات عامة (كل المشاهد)</li>` + glob.map((s) => `<li data-glob="${s.id}"><span class="ic">${ICON[SOURCE_TYPES[s.type].icon]}</span><span class="nm">${esc(s.name)}</span><span class="t ${s.off ? "off" : ""}" data-goff="${s.id}" title="تشغيل/إيقاف">⏻</span></li>`).join("") : "")
      + (!L.length ? `<li class="muted small" style="cursor:default;white-space:normal">المشهد فاضي — اضغط ＋ لإضافة كاميرا أو شاشة أو لعبة، أو B6 لإضافات بطوط ستريم.</li>` : ""); }
  $("#sources").addEventListener("click", (e) => { const d = e.target.dataset;
    if (d.eye) { const it = items().find((i) => i.id === d.eye); it.hidden = !it.hidden; touch(scene()); renderSources(); return; }
    if (d.lock) { const it = items().find((i) => i.id === d.lock); it.locked = !it.locked; touch(scene()); renderSources(); drawSel(); return; }
    if (d.goff) { const s = ST.sources[d.goff]; s.off = !s.off; touch(s); renderSources(); renderMixer(); return; }
    const li = e.target.closest("[data-it]"); if (li) { SEL = li.dataset.it; renderSources(); drawSel(); }
    const g = e.target.closest("[data-glob]"); if (g) openProps(null, g.dataset.glob); });
  $("#sources").addEventListener("dblclick", (e) => { const li = e.target.closest("[data-it]"); if (li) openProps(li.dataset.it); });
  $$("[data-z]").forEach((b) => b.onclick = () => { const L = items(), i = L.findIndex((x) => x.id === SEL); if (i < 0) return; const j = b.dataset.z === "up" ? i + 1 : i - 1; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; touch(scene()); renderSources(); });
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
    <div class="types">${Object.entries(SOURCE_TYPES).map(([k, v]) => `<button class="tcard ${k === "plugin" ? "b6" : ""}" data-add="${k}"><b>${ICON[v.icon]} ${LANG === "en" ? v.en : v.ar}</b><small>${k === "plugin" ? "قوائم، مؤقتات، أليرتات… بضغطة زر" : v.dev && WEB ? "يحتاج برنامج B6O6 Studio" : v.global ? "صوت لكل المشاهد" : ""}</small></button>`).join("")}</div>
    <p class="muted small">صوت تطبيق محدد غير متاح في هذه النسخة — استخدم «صوت الكمبيوتر». التقاط الألعاب يعمل عن طريق النافذة: شغّل اللعبة بوضع Borderless/Windowed.</p>`);
  $("#mbox").addEventListener("click", async (e) => { const a = e.target.closest("[data-add]"); if (!a) return; const k = a.dataset.add;
    if (k === "plugin") return openLib();
    if (SOURCE_TYPES[k].dev && WEB) return toast("هذا المصدر يحتاج برنامج B6O6 Studio على الويندوز");
    if (k === "camera") return pickCamera();
    if (k === "display" || k === "window" || k === "game") return pickCapture(k);
    if (k === "mic") return pickMic();
    if (k === "desktop") { closeModal(); addSource("desktop", "صوت الكمبيوتر", {}); return; }
    if (k === "text") { closeModal(); addSource("text", "نص", { text: "بطوط ستريم", size: 96, color: "#ffffff", weight: 800, shadow: true }, [1200, 220]); openProps(SEL); return; }
    if (k === "bg") { closeModal(); addSource("bg", "خلفية متحركة", { preset: "gold", speed: 14 }, null, { full: true, bottom: true }); return; }
    if (k === "browser") { const url = prompt("رابط الصفحة (https://…)"); if (!url) return; closeModal(); addSource("browser", "متصفح", { url, bw: 1280, bh: 720 }, [1280, 720]); return; }
    if (k === "image" || k === "gif" || k === "video") { let p = N ? await N.pickFile(k) : null; const s = p ? { path: p } : (() => { const u = prompt("رابط الملف (https://…)"); return u ? { url: u } : null; })(); if (!s) return; closeModal();
      const sz = await mediaSize(k, s); addSource(k, (p || s.url).split(/[\\/]/).pop().slice(0, 40), { ...s, loop: true }, sz); return; } });
  function mediaSize(k, s) { const url = s.url || ("b6o6file:///" + encodeURI(String(s.path).replace(/\\/g, "/"))); return new Promise((r) => { const e = document.createElement(k === "video" ? "video" : "img"); const done = () => r(k === "video" ? [e.videoWidth || 1280, e.videoHeight || 720] : [e.naturalWidth || 800, e.naturalHeight || 600]); e.onload = done; e.onloadedmetadata = done; e.onerror = () => r([800, 600]); e.src = url; setTimeout(() => r([800, 600]), 3000); }); }
  async function pickCamera(edit) { let devs = []; try { const ms = await navigator.mediaDevices.getUserMedia({ video: true }); ms.getTracks().forEach((t) => t.stop()); devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput"); } catch (e) { return toast("ما قدرنا نوصل للكاميرا — تأكد من صلاحية الكاميرا في ويندوز"); }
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
      if (editSrc) { editSrc.settings.sourceId = c.dataset.cap; editSrc.name = c.dataset.nm.slice(0, 40); touch(editSrc); renderAll(); return; }
      addSource(kind, c.dataset.nm.slice(0, 40), { sourceId: c.dataset.cap, fps: 60 }, null, { full: kind !== "window" }); }; }

  /* ---------------- خصائص المصدر + التحويل ---------------- */
  function openProps(itemId, srcId) { const it = itemId ? items().find((i) => i.id === itemId) : null, s = ST.sources[srcId || (it && it.src)]; if (!s) return; const st = s.settings || (s.settings = {});
    const f = (k, lab, v, typ, ex) => `<div class="fld"><label>${lab}</label><input class="inp" data-ps="${k}" type="${typ || "text"}" value="${esc(v == null ? "" : v)}" ${ex || ""}></div>`;
    let body = f("__name", "الاسم", s.name);
    if (s.type === "text") body += `<div class="fld"><label>النص</label><textarea class="inp" data-ps="text" rows="3">${esc(st.text)}</textarea></div><div class="grid3">${f("size", "الحجم", st.size || 64, "number")}${f("color", "اللون", st.color || "#ffffff", "color")}${f("stroke", "لون الحد", st.stroke || "#000000", "color")}</div><div class="grid2">${f("font", "الخط", st.font || "Alexandria")}${f("bg", "خلفية (CSS)", st.bg || "")}</div><label class="small"><input type="checkbox" data-pc="shadow" ${st.shadow ? "checked" : ""}> ظل</label>`;
    if (s.type === "browser") body += f("url", "الرابط", st.url) + `<div class="grid2">${f("bw", "عرض الصفحة", st.bw || 1280, "number")}${f("bh", "ارتفاع الصفحة", st.bh || 720, "number")}</div>`;
    if (s.type === "bg") body += `<div class="fld"><label>النمط</label><select class="inp" data-ps="preset">${Object.entries(BG_PRESETS).map(([k, v]) => `<option value="${k}" ${st.preset === k ? "selected" : ""}>${v.ar}</option>`).join("")}</select></div>${f("speed", "سرعة الحركة (ث)", st.speed || 12, "number")}`;
    if (s.type === "video") body += `<label class="small"><input type="checkbox" data-pc="loop" ${st.loop !== false ? "checked" : ""}> تكرار</label>`;
    if (s.type === "camera") body += `<label class="small"><input type="checkbox" data-pc="mirror" ${st.mirror ? "checked" : ""}> عكس الصورة</label>`;
    if (s.type === "mic") body += `<label class="small"><input type="checkbox" data-pc="ns" ${st.ns ? "checked" : ""}> إزالة الضوضاء</label>`;
    if (s.type === "plugin") body += `<p class="muted small">إضافة من بطوط ستريم: البيانات حية من حسابك. ${st.lid ? "مرتبطة بعنصر في تخطيطك — أي تعديل في المنصة يظهر هنا تلقائياً." : "تقدر تغيّر التصميم من مكتبة الإضافات."}</p><button class="btn" data-reload="${s.id}">تحديث الإضافة</button> <button class="btn" data-libfor="${s.id}">تغيير التصميم</button>`;
    if (["display", "window", "game"].includes(s.type) && N) body += `<button class="btn" data-recap="${s.id}">اختيار ${s.type === "display" ? "شاشة" : "نافذة"} أخرى</button>`;
    if (it) body += `<h4 style="margin:14px 0 6px">التحويل</h4><div class="grid4">${f("@x", "X", it.x, "number")}${f("@y", "Y", it.y, "number")}${f("@w", "العرض", it.w, "number")}${f("@h", "الارتفاع", it.h, "number")}</div><div class="grid4">${f("@rot", "تدوير°", it.rot, "number")}${f("@opacity", "الشفافية", it.opacity, "number", 'step=".05" min="0" max="1"')}<div class="fld"><label>الملاءمة</label><select class="inp" data-pi="fit">${[["fill", "تمديد"], ["contain", "احتواء"], ["cover", "تغطية"]].map(([k, n]) => `<option value="${k}" ${it.fit === k ? "selected" : ""}>${n}</option>`).join("")}</select></div></div>
      <div class="grid4">${["l", "t", "r", "b"].map((k) => f("@crop." + k, "قص " + { l: "يسار", t: "أعلى", r: "يمين", b: "أسفل" }[k] + " %", Math.round(it.crop[k] * 100), "number", 'min="0" max="90"')).join("")}</div>
      <div class="row" style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-tx="full">ملء الشاشة</button><button class="btn" data-tx="fit">احتواء</button><button class="btn" data-tx="center">توسيط</button><button class="btn" data-tx="reset">إلغاء القص والتدوير</button></div><p class="muted small">في المعاينة: اسحب للتحريك، الزوايا للتحجيم (Shift حر)، الدائرة للتدوير، Alt مع الحواف للقص، والأسهم للتحريك الدقيق.</p>`;
    modal(`<div class="mh"><h3>${ICON[(SOURCE_TYPES[s.type] || {}).icon] || ""} خصائص ${esc(s.name)}</h3><button class="ib" data-close>✕</button></div>${body}`, "sm");
    const box = $("#mbox"), onIn = (e) => { const el = e.target, k = el.dataset.ps, pc = el.dataset.pc, pi = el.dataset.pi;
      if (k === "__name") s.name = el.value.slice(0, 60); else if (k && k.startsWith("@")) { const kk = k.slice(1); if (kk.startsWith("crop.")) it.crop[kk.slice(5)] = clamp((+el.value || 0) / 100, 0, .9); else it[kk] = +el.value; touch(scene()); drawSel(); }
      else if (k) st[k] = el.type === "number" ? +el.value : el.value; else if (pc) st[pc] = el.checked; else if (pi) { it[pi] = el.value; touch(scene()); }
      touch(s); renderSources(); renderMixer(); };
    box.oninput = onIn; box.onchange = onIn;
    box.onclick = (e) => { const d = e.target.dataset; if (d.reload) stageAll("reloadSource", { id: d.reload }); if (d.libfor) openLib(d.libfor); if (d.recap) pickCapture(s.type, s);
      if (d.tx && it) { const c = ST.canvases[CV]; if (d.tx === "full") Object.assign(it, { x: 0, y: 0, w: c.w, h: c.h }); if (d.tx === "fit") Object.assign(it, fitRect(it.w, it.h, c.w, c.h, "contain")); if (d.tx === "center") { it.x = Math.round((c.w - it.w) / 2); it.y = Math.round((c.h - it.h) / 2); } if (d.tx === "reset") { it.rot = 0; it.crop = { l: 0, t: 0, r: 0, b: 0 }; } touch(scene()); drawSel(); openProps(itemId, srcId); } }; }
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
  function paintMeters() { for (const el of $$(".ch")) { const m = METERS[el.dataset.ch]; const i = $(".meter i", el), b = $(".meter b", el); if (!m) { i.style.width = "0"; continue; } const pct = (db) => clamp((db + 60) / 60, 0, 1) * 100; i.style.width = pct(m.rms) + "%"; b.style.insetInlineStart = pct(m.peak) + "%"; } }
  $("#chans").addEventListener("input", (e) => { const id = e.target.dataset.vol; if (!id) return; const v = +e.target.value; if (id === "master") ST.audio.master = { ...(ST.audio.master || {}), vol: v }; else ST.audio[id] = { ...(ST.audio[id] || {}), vol: v }; e.target.nextElementSibling.textContent = dbOf(v); sendAudio(); });
  $("#chans").addEventListener("click", (e) => { const d = e.target.dataset; const id = d.mute || d.mon || d.flt; if (!id) return; const a = ST.audio[id] = ST.audio[id] || {};
    if (d.mute) a.mute = !a.mute; if (d.mon) a.mon = !a.mon; if (d.flt) return openFilters(id); e.target.classList.toggle("on"); sendAudio(); });
  function sendAudio() { ST.u = Date.now(); for (const cv of cvOn()) stageSend(cv, "program", "audio", ST.audio); dirty = true; clearTimeout(touch.t); touch.t = setTimeout(save, 900); }
  function openFilters(id) { const s = ST.sources[id], a = ST.audio[id] = ST.audio[id] || {}; a.gate = a.gate || { on: false, th: -45 }; a.comp = a.comp || { on: false, th: -18, ratio: 4 }; a.lim = a.lim || { on: true, th: -1 };
    modal(`<div class="mh"><h3>فلاتر الصوت — ${esc(s.name)}</h3><button class="ib" data-close>✕</button></div>
      ${s.type === "mic" ? `<label class="small"><input type="checkbox" data-fns ${s.settings.ns ? "checked" : ""}> إزالة الضوضاء (Noise Suppression)</label><p></p>` : ""}
      <div class="fld"><label><input type="checkbox" data-fo="gate" ${a.gate.on ? "checked" : ""}> بوابة الضوضاء (Noise Gate) — العتبة <b id="gth">${a.gate.th}</b> dB</label><input type="range" min="-80" max="-10" value="${a.gate.th}" data-fv="gate.th"></div>
      <div class="fld"><label><input type="checkbox" data-fo="comp" ${a.comp.on ? "checked" : ""}> الضاغط (Compressor) — العتبة <b>${a.comp.th}</b> dB · النسبة ${a.comp.ratio}:1</label><input type="range" min="-50" max="0" value="${a.comp.th}" data-fv="comp.th"><input type="range" min="1" max="20" value="${a.comp.ratio}" data-fv="comp.ratio"></div>
      <div class="fld"><label><input type="checkbox" data-fo="lim" ${a.lim.on !== false ? "checked" : ""}> المحدِّد (Limiter) — السقف <b>${a.lim.th}</b> dB</label><input type="range" min="-12" max="0" step=".5" value="${a.lim.th}" data-fv="lim.th"></div>`, "sm");
    const box = $("#mbox"); box.oninput = box.onchange = (e) => { const d = e.target.dataset; if (d.fo) a[d.fo].on = e.target.checked; if (d.fv) { const [g, k] = d.fv.split("."); a[g][k] = +e.target.value; const lb = e.target.parentElement.querySelector("b"); if (lb && k === "th") lb.textContent = e.target.value; }
      if (e.target.hasAttribute("data-fns")) { s.settings.ns = e.target.checked; touch(s); } sendAudio(); }; }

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
    el.innerHTML = `<span>المعالج <b>${s.cpu}%</b> (البرنامج ${s.appCpu}%)</span><span>كرت الشاشة <b>${s.gpuPct != null ? s.gpuPct + "%" : "غير متاح"}</b></span><span>الرام <b>${(s.ramUsed / 1024).toFixed(1)}/${(s.ramTot / 1024).toFixed(1)} GB</b></span>${pv}${o.length ? o.map((x) => `<span>البث ${x.cv === "v" ? "الطولي" : "العرضي"}: <b>${x.fps.toFixed(0)} fps</b> · <b>${x.kbps} kbps</b> · ${esc(x.enc)} · <span class="${x.ok ? "g" : "w"}">${x.ok ? "اتصال مستقر" : "ضعف في الاتصال/الأداء"}</span></span>`).join("") : `<span>البث <b>غير شغّال</b></span>`}<span>إطارات مفقودة <b class="${drop / fr > .01 ? "w" : ""}">${drop} (${(100 * drop / fr).toFixed(1)}%)</b></span>${lag}${s.mainLag ? `<span title="تأخير استجابة البرنامج نفسه">الاستجابة <b class="${s.mainLag.max > 80 ? "w" : ""}">${s.mainLag.max} ms</b></span>` : ""}`; renderOuts(); }

  /* ---------------- الإعدادات ---------------- */
  $("#btnSettings").onclick = () => openSettings("out");
  async function openSettings(tab) { if (N) KEYS = await N.keys("list"); const encOpts = ["auto", ...ENC].map((k) => `<option value="${k}">${k === "auto" ? "تلقائي (الأفضل في جهازك)" : { nvenc: "NVIDIA NVENC", amf: "AMD AMF", qsv: "Intel Quick Sync", x264: "x264 (المعالج)" }[k]}</option>`).join("");
    const tabs = [["out", "منصات البث"], ["rec", "التسجيل"], ["cv", "اللوحات (طولي/عرضي)"], ["perf", "الأداء والمعاينة"], ["hk", "الاختصارات"], ["obs", "الانتقال من OBS"]];
    modal(`<div class="mh"><h3>الإعدادات</h3><button class="ib" data-close>✕</button></div><div class="tabs" style="margin-bottom:12px">${tabs.map(([k, n]) => `<button data-st="${k}" class="${k === tab ? "on" : ""}">${n}</button>`).join("")}</div><div id="sbody"></div>`);
    $(".tabs", $("#mbox")).onclick = (e) => { const b = e.target.closest("[data-st]"); if (b) openSettings(b.dataset.st); };
    const B = $("#sbody");
    if (tab === "out") { B.innerHTML = ST.outputs.map((o, i) => `<div class="dock" style="padding:10px;margin-bottom:8px"><div class="grid4"><div class="fld"><label>المنصة</label><select class="inp" data-o="${i}.platform">${Object.entries(PLATFORMS).map(([k, p]) => `<option value="${k}" ${o.platform === k ? "selected" : ""}>${p.name}</option>`).join("")}</select></div><div class="fld"><label>اللوحة</label><select class="inp" data-o="${i}.canvas"><option value="h" ${o.canvas === "h" ? "selected" : ""}>عرضي</option><option value="v" ${o.canvas === "v" ? "selected" : ""}>طولي</option></select></div><div class="fld"><label>المرمّز</label><select class="inp" data-o="${i}.enc">${encOpts.replace(`value="${o.enc}"`, `value="${o.enc}" selected`)}</select></div><div class="fld"><label>تشغيل</label><select class="inp" data-o="${i}.on"><option value="1" ${o.on ? "selected" : ""}>مفعّل</option><option value="0" ${o.on ? "" : "selected"}>موقوف</option></select></div></div>
        <div class="grid2"><div class="fld"><label>رابط الخادم (Server URL)</label><input class="inp" data-o="${i}.url" value="${esc(o.url)}" dir="ltr" placeholder="rtmp://…"></div><div class="fld"><label>مفتاح البث (Stream Key) — يُحفظ على جهازك فقط ${KEYS[o.id] ? "✓" : ""}</label><input class="inp" type="password" data-key="${o.id}" placeholder="${KEYS[o.id] ? "محفوظ — اكتب لتغييره" : "الصق المفتاح هنا"}" dir="ltr" ${WEB ? "disabled" : ""}></div></div>
        <div class="grid4"><div class="fld"><label>Bitrate (kbps)</label><input class="inp" type="number" data-o="${i}.bitrate" value="${o.bitrate}"></div><div class="fld"><label>الإطارات</label><select class="inp" data-o="${i}.fps">${[30, 60, 24, 25, 50].map((f) => `<option ${o.fps === f ? "selected" : ""}>${f}</option>`).join("")}</select></div><div class="fld"><label>الدقة (فارغ = حجم اللوحة)</label><input class="inp" data-o="${i}.res" value="${esc(o.res)}" placeholder="1920x1080" dir="ltr"></div><div class="fld"><label>&nbsp;</label><button class="btn" data-odel="${i}">حذف</button></div></div>${PLATFORMS[o.platform] && PLATFORMS[o.platform].note ? `<p class="muted small">${PLATFORMS[o.platform].note}</p>` : ""}</div>`).join("") + `<div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(PLATFORMS).map(([k, p]) => `<button class="btn" data-oadd="${k}">＋ ${p.name}</button>`).join("")}</div><p class="muted small">تقدر تبث لعدة منصات بنفس الوقت. المنصات بنفس الإعدادات تتشارك ترميزاً واحداً، وإذا فشلت منصة تكمل البقية.</p>`;
      B.oninput = B.onchange = async (e) => { const el = e.target; if (el.dataset.key) { if (el.value.trim()) { await N.keys("set", el.dataset.key, el.value.trim()); KEYS = await N.keys("list"); } return; } const p = (el.dataset.o || "").split("."); if (p.length < 2) return; const o = ST.outputs[+p[0]];
        o[p[1]] = p[1] === "on" ? el.value === "1" : ["bitrate", "fps"].includes(p[1]) ? +el.value : el.value; if (p[1] === "platform") { const P = PLATFORMS[el.value]; Object.assign(o, { url: P.url || o.url, canvas: P.canvas, bitrate: P.bitrate, fps: P.fps, name: P.name }); if (P.canvas === "v") ST.canvases.v.on = true; openSettings("out"); }
        ST.u = Date.now(); ST = normState(ST); touch(); renderOuts(); renderCanvases(); };
      B.onclick = async (e) => { const d = e.target.dataset; if (d.oadd) { const P = PLATFORMS[d.oadd]; ST.outputs.push({ id: uid("out"), platform: d.oadd, name: P.name, url: P.url, on: true, canvas: P.canvas, enc: "auto", bitrate: P.bitrate, fps: P.fps, res: "" }); if (P.canvas === "v") ST.canvases.v.on = true; ST.u = Date.now(); ST = normState(ST); touch(); renderAll(); openSettings("out"); }
        if (d.odel != null) { const o = ST.outputs[+d.odel]; if (N) await N.keys("del", o.id); ST.outputs.splice(+d.odel, 1); ST.u = Date.now(); touch(); renderOuts(); openSettings("out"); } }; }
    if (tab === "rec") { const r = ST.rec; B.innerHTML = `<div class="grid3"><div class="fld"><label>الصيغة</label><select class="inp" data-r="format"><option value="mkv" ${r.format !== "mp4" ? "selected" : ""}>MKV (آمن لو انقطع الجهاز)</option><option value="mp4" ${r.format === "mp4" ? "selected" : ""}>MP4</option></select></div><div class="fld"><label>اللوحة</label><select class="inp" data-r="canvas"><option value="h" ${r.canvas !== "v" ? "selected" : ""}>عرضي</option><option value="v" ${r.canvas === "v" ? "selected" : ""}>طولي</option></select></div><div class="fld"><label>المرمّز</label><select class="inp" data-r="enc">${encOpts.replace(`value="${r.enc || "auto"}"`, `value="${r.enc || "auto"}" selected`)}</select></div></div>
        <div class="grid2"><div class="fld"><label>Bitrate (kbps)</label><input class="inp" type="number" data-r="bitrate" value="${r.bitrate || 12000}"></div><div class="fld"><label>المجلد</label><div style="display:flex;gap:6px"><input class="inp" value="${esc(r.dir || "Videos\\B6O6 Studio")}" disabled dir="ltr"><button class="btn" id="recDir" ${WEB ? "disabled" : ""}>تغيير</button></div></div></div>`;
      B.oninput = B.onchange = (e) => { const k = e.target.dataset.r; if (!k) return; r[k] = k === "bitrate" ? +e.target.value : e.target.value; ST.u = Date.now(); touch(); }; const rd = $("#recDir"); if (rd) rd.onclick = async () => { const d = await N.pickDir(); if (d) { r.dir = d; touch(); openSettings("rec"); } }; }
    if (tab === "cv") { const C = ST.canvases; B.innerHTML = ["h", "v"].map((k) => `<div class="dock" style="padding:10px;margin-bottom:8px"><label><input type="checkbox" data-c="${k}.on" ${C[k].on ? "checked" : ""}> <b>${k === "h" ? "البث العرضي (يوتيوب، كيك، تويتش)" : "البث الطولي (تيك توك)"}</b></label><div class="grid2" style="margin-top:8px"><div class="fld"><label>العرض</label><input class="inp" type="number" data-c="${k}.w" value="${C[k].w}"></div><div class="fld"><label>الارتفاع</label><input class="inp" type="number" data-c="${k}.h" value="${C[k].h}"></div></div></div>`).join("") + `<p class="muted small">Dual Canvas: كل لوحة لها ترتيب مستقل لكل مشهد، والمصادر مشتركة (نفس الكاميرا واللعبة). فعّل اللوحتين وتظهر المعاينتين جنب بعض.</p><button class="btn" id="copyLayout">انسخ ترتيب المشهد الحالي من العرضي للطولي</button>`;
      B.onchange = (e) => { const p = (e.target.dataset.c || "").split("."); if (p.length < 2) return; C[p[0]][p[1]] = p[1] === "on" ? e.target.checked : +e.target.value; if (!C.h.on && !C.v.on) C.h.on = true; ST.u = Date.now(); ST = normState(ST); touch(); renderAll(); };
      $("#copyLayout").onclick = () => { const sc = scene(), H = ST.canvases.h, V = ST.canvases.v; sc.items.v = (sc.items.h || []).map((i) => { const full = i.w >= H.w * .95 && i.h >= H.h * .95, k = V.w / H.w; return full ? { ...i, id: uid("it"), x: 0, y: 0, w: V.w, h: V.h } : { ...i, id: uid("it"), x: Math.round(i.x * k), y: Math.round(i.y * V.h / H.h), w: Math.round(i.w * k), h: Math.round(i.h * k) }; }); ST.canvases.v.on = true; touch(sc); renderAll(); toast("تم — عدّل الترتيب الطولي بحرية"); }; }
    if (tab === "perf") renderPerf(B);
    if (tab === "hk") renderHotkeys(B);
    if (tab === "obs") obsImport(B); }

  /* ---------------- إعدادات الأداء والمعاينة ---------------- */
  function renderPerf(B) { const P = perfEff(), o = (v, n, cur) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${n}</option>`;
    B.innerHTML = `<div class="grid2"><div class="fld"><label>ملف الأداء</label><select class="inp" data-pf="profile">${o("auto", "تلقائي حسب الجهاز (" + PROF_AR[autoProfile()] + ")", PERF.profile)}${o("low", "الأجهزة الضعيفة", PERF.profile)}${o("balanced", "متوازن", PERF.profile)}${o("high", "الأداء العالي", PERF.profile)}</select></div>
      <div class="fld"><label>معدل المعاينة</label><select class="inp" data-pf="fps">${o("", "حسب الملف (" + PROFILES[P.prof].fps + " FPS)", PERF.fps || "")}${o(30, "30 FPS", PERF.fps || "")}${o(60, "60 FPS", PERF.fps || "")}</select></div></div>
      <div class="grid2"><div class="fld"><label>جودة المعاينة</label><select class="inp" data-pf="q">${o("", "حسب الملف (" + (PROFILES[P.prof].q === "low" ? "مخفّضة" : "كاملة") + ")", PERF.q || "")}${o("full", "كاملة", PERF.q || "")}${o("low", "مخفّضة — أخف على الجهاز", PERF.q || "")}</select></div>
      <div class="fld"><label>استبعاد نافذة البرنامج من التقاط الشاشة</label><select class="inp" data-pf="exclude" ${WEB ? "disabled" : ""}>${o("auto", "تلقائي — عند وجود التقاط شاشة", PERF.exclude)}${o("on", "دائماً", PERF.exclude)}${o("off", "لا", PERF.exclude)}</select></div></div>
      <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" data-pf="paused" ${PERF.paused ? "checked" : ""}> إيقاف المعاينة مؤقتاً لتوفير الموارد (البث والتسجيل والسابثون تستمر)</label>
      <div class="dock" style="padding:10px;margin-top:8px"><b>الحالي:</b> ${PROF_AR[P.prof]} · ${P.mode === "live" ? "معاينة حية بكرت الشاشة داخل البرنامج" : "معاينة من محرك البث نفسه (بدون رسم ثاني)"} · ${P.fps} FPS · جودة ${P.q === "low" ? "مخفّضة" : "كاملة"}${P.paused ? " · المعاينة متوقفة" : ""}</div>
      <p class="muted small">كل هذه الإعدادات للمعاينة فقط — جودة البث والتسجيل الفعلية ما تتغير. «الأداء العالي/المتوازن»: المعاينة ترسم مباشرة بكرت الشاشة (60 FPS على الأجهزة القادرة) والتحريك فوري. «الأجهزة الضعيفة»: المعاينة صور من محرك البث نفسه بجودة أقل بدل رسم المشهد مرتين. معدل 30/60 يحدد إطارات التقاط الكاميرا والشاشة داخل المعاينة وإطارات المعاينة من محرك البث. الاستبعاد من الالتقاط يمنع تكرار صورة البرنامج داخل نفسه (ويندوز 10 إصدار 2004 وأحدث يخفي النافذة كاملاً، والأقدم تظهر سوداء).</p>`;
    B.onchange = (e) => { const k = e.target.dataset.pf; if (!k) return; const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
      if (k === "profile") { PERF.profile = v; PERF.fps = null; PERF.q = null; } else if (k === "fps") PERF.fps = v ? +v : null; else if (k === "q") PERF.q = v || null; else PERF[k] = v;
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
  const HK_ACTS = () => [["stream", "بدء/إيقاف البث"], ["record", "بدء/إيقاف التسجيل"], ["transition", "انتقال (وضع الاستوديو)"], ["muteMic", "كتم/تشغيل المايك"], ["sa_add1", "السابثون +1 دقيقة"], ["sa_add5", "السابثون +5 دقائق"], ["sa_sub1", "السابثون −1 دقيقة"], ["sa_pause", "إيقاف/استكمال السابثون"], ["sa_shield", "تشغيل/إيقاف حماية الدقائق الأخيرة"], ...ST.scenes.slice(0, 9).map((s, i) => ["scene:" + s.id, "المشهد " + (i + 1) + ": " + s.name])];
  function renderHotkeys(B) { const H = ST.hotkeys = ST.hotkeys || {}; B.innerHTML = HK_ACTS().map(([k, n]) => `<div class="hk"><span>${esc(n)}</span><kbd data-hk="${k}">${esc(H[k] || "—")}</kbd></div>`).join("") + `<p class="muted small">اضغط على الخانة ثم اضغط الاختصار (مثل Ctrl+Shift+1). تشتغل حتى والبرنامج بالخلفية أثناء اللعب. Delete لمسح الاختصار.</p>`;
    B.onclick = (e) => { const k = e.target.dataset.hk; if (!k) return; e.target.classList.add("rec"); e.target.textContent = "اضغط الاختصار…";
      const on = (ev) => { ev.preventDefault(); if (["Control", "Shift", "Alt", "Meta"].includes(ev.key)) return; document.removeEventListener("keydown", on, true);
        if (ev.key === "Delete" || ev.key === "Backspace") delete H[k]; else { const key = ev.code.startsWith("Key") ? ev.code.slice(3) : ev.code.startsWith("Digit") ? ev.code.slice(5) : ev.code.startsWith("Numpad") ? "num" + ev.code.slice(6) : /^F\d+$/.test(ev.key) ? ev.key : ev.key.length === 1 ? ev.key.toUpperCase() : ev.key; H[k] = [ev.ctrlKey && "Control", ev.altKey && "Alt", ev.shiftKey && "Shift", key].filter(Boolean).join("+"); }
        ST.u = Date.now(); touch(); regHotkeys(); renderHotkeys(B); }; document.addEventListener("keydown", on, true); }; }
  async function regHotkeys() { if (!N) return; const r = await N.hotkeys(Object.entries(ST.hotkeys || {}).map(([act, accel]) => ({ id: act, act, accel }))); if (r && r.failed && r.failed.length) toast("اختصار مستخدم من برنامج آخر: " + r.failed.join("، ")); }
  function runHotkey(h) { const a = h.act; if (a === "stream") $("#btnStream").click(); else if (a === "record") $("#btnRec").click(); else if (a === "transition") doTransition(); else if (a === "muteMic") { const m = Object.values(ST.sources).find((s) => s.type === "mic"); if (m) { const x = ST.audio[m.id] = ST.audio[m.id] || {}; x.mute = !x.mute; sendAudio(); renderMixer(); toast(x.mute ? "🎙 المايك مكتوم" : "🎙 المايك شغّال"); } }
    else if (a.startsWith("scene:")) { const id = a.slice(6); if (studio) { PV = id; pushStages(); renderAll(); } else goProgram(id); } else if (a.startsWith("sa_")) saHot(a); }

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
  function onHub(m) { for (const [, p] of pend) if (p.match(m)) { p.done(m); break; } if (m.t === "snapshot" || m.t === "clock") { if (m.C) SA = m.C.subathon; if (m.now) skew = m.now - Date.now(); if (m.t === "snapshot") SAlogs = (m.logs || []).slice(-30).reverse(); else if (m.logs && m.logs.length) SAlogs = [...m.logs.slice().reverse(), ...SAlogs].slice(0, 30); renderSA(); } }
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
    el.innerHTML = `<p class="muted small">الشات الموحد المباشر من حسابك (تيك توك والمنصات المرتبطة).</p><iframe class="chatfr" src="${ovBase()}?layout=studio&only=pv_chat&cv=vertical&pw=${encodeURIComponent(b64(w))}"></iframe><label class="small">الشفافية <input type="range" min=".3" max="1" step=".05" value="1" id="chatOp"></label>`;
    $("#chatOp").oninput = (e) => { $(".chatfr").style.opacity = e.target.value; }; }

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
    $("#rt_ai").innerHTML = `<div class="ai"><p class="muted small">فحص فعلي لجهازك وبثك الحين — ما يغيّر أي إعداد بدون موافقتك.</p>${out.join("")}<button class="btn" id="aiRe">إعادة الفحص</button></div>`; $("#aiRe").onclick = renderAI; }
  function checkBlack() { const c = $(`canvas[data-cv="${CV}"][data-src="program"]`); if (!c || !c.width) return ""; const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { s += d[i] + d[i + 1] + d[i + 2]; n++; } return s / (n * 3) < 4 && (scene(ST.program).items[CV] || []).length ? "صورة البث سوداء بالكامل — غالباً اللعبة بوضع ملء الشاشة الحصري أو مصدر الالتقاط مقفل. غيّر اللعبة إلى Borderless." : ""; }

  /* ---------------- عرض كامل ---------------- */
  function renderAll() { renderScenes(); renderSources(); renderCanvases(); renderMixer(); renderOuts(); renderLiveButtons(); $("#trType").value = ST.transition.type; $("#trMs").value = ST.transition.ms;
    $("#cvTabs").innerHTML = cvOn().length > 1 ? cvOn().map((k) => `<button class="${k === CV ? "on" : ""}" data-cvt="${k}">تحرير ${k === "h" ? "العرضي" : "الطولي"}</button>`).join("") : ""; }
  $("#cvTabs").onclick = (e) => { const b = e.target.closest("[data-cvt]"); if (b) { CV = b.dataset.cvt; SEL = null; renderAll(); } };
  $("#trType").innerHTML = Object.entries(TRANSITIONS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("");
  $("#trType").onchange = $("#trMs").onchange = () => { ST.transition = { type: $("#trType").value, ms: clamp(+$("#trMs").value || 300, 0, 5000) }; ST.u = Date.now(); touch(); };
  $("#btnLang").onclick = () => { LANG = LANG === "en" ? "ar" : "en"; localStorage.setItem("b6s_lang", LANG); applyLang(); renderAll(); };
  $("#btnMode").onclick = () => { const s = !document.body.classList.contains("simple"); document.body.classList.toggle("simple", s); localStorage.setItem("b6s_simple", s ? "1" : ""); $("#btnMode").textContent = s ? "مبتدئ" : "احترافي"; };
  $("#btnUpdate").onclick = async () => { const r = await N.update("install"); if (r && !r.ok) toast(r.error); };

  /* ---------------- التشغيل + الجلسة والاشتراك ---------------- */
  function showLogin() { $("#boot").innerHTML = `<div class="logo-x"><b>B6O6</b><span>STUDIO</span></div><p>سجّل دخولك بحساب بطوط ستريم — نفس حسابك ونفس إعداداتك.</p><a class="btn gold" href="/login?next=/studio/app.html" style="text-decoration:none">تسجيل الدخول</a>`; $("#boot").hidden = false; $("#app").hidden = true; }
  async function boot() {
    const r = await api("/api/studio/session").catch(() => null); if (!r || r.status === 401) return showLogin(); SES = await r.json();
    const p = await (await api("/api/studio/profile")).json(); REV = p.rev || 0; ST = normState(p.data); const first = !p.rev;
    $("#userName").textContent = SES.user.name || SES.user.email; const sc = $("#subChip"); sc.textContent = SES.sub.full ? (SES.sub.daysLeft != null ? `${SES.sub.label} · باقي ${SES.sub.daysLeft} يوم` : SES.sub.label) : SES.sub.label + " — جدّد للبث"; sc.classList.toggle("bad", !SES.sub.full);
    if (N) { const inf = await N.info(); ENC = inf.encoders || ENC; if (inf.cores) DEV = { cores: inf.cores, memGB: inf.memGB || DEV.memGB }; LIVE = inf.live || LIVE; $("#ver").textContent = "v" + inf.version; KEYS = await N.keys("list"); regHotkeys(); }
    else { $("#ver").textContent = "web"; const b = $("#webBanner"); b.hidden = false; b.innerHTML = "هذه واجهة <b>بطوط ستوديو</b> في المتصفح: تقدر ترتب المشاهد والإضافات وتتزامن مع حسابك. البث والتسجيل والتقاط الشاشة والكاميرا تشتغل داخل برنامج B6O6 Studio على الويندوز."; }
    document.body.classList.toggle("simple", localStorage.getItem("b6s_simple") === "1"); $("#btnMode").textContent = document.body.classList.contains("simple") ? "مبتدئ" : "احترافي";
    HC = hsnap(); $("#boot").hidden = true; $("#app").hidden = false; applyLang(); renderAll(); pushStages(); renderHist(); connectHub(); renderSA(); renderStatus(); setInterval(pull, 20000);
    if (first) { dirty = true; save(); setTimeout(() => $("#readyScenes").click(), 600); }
  }
  window.B6Studio = { get state() { return ST; }, set state(v) { ST = normState(v); dirty = true; renderAll(); pushStages(); }, addSource, openLib, openSettings, save, renderAll, selectScene, get sel() { return SEL; }, set sel(v) { SEL = v; renderAll(); }, get rev() { return REV; },
    undo, redo, itemCmd, setDemo, get demo() { return DEMO; }, setPaused, openTests, runTest, get perf() { return perfEff(); }, set perfCfg(v) { PERF = { ...PERF, ...v }; savePerf(); renderCanvases(); syncPreviewCfg(); }, get bounds() { return BNDS; }, vis: (id) => { const it = items().find((i) => i.id === id); return it ? vis(it) : null; },
    get studio() { return studio; }, get drafts() { return DR; }, items: () => items(), get hist() { return { undo: HU.length, redo: HR.length }; },
    dragTick: (dx) => { const it = items().find((i) => i.id === SEL) || items()[items().length - 1]; if (!it) return; it.x += dx; if (perfEff().mode === "legacy") { const d = { state: clean(), overlayToken: SES && SES.overlayToken, program: ST.program }; for (const cv of cvOn()) stageSend(cv, "program", "state", d); } else liveXf(it); drawSel(); },
    probe, metrics: () => ({ uiFps: UIFPS, pv: PVSTAT, pg: PGSTAT, stats: STATS, live: LIVE, mode: perfEff().mode }) };
  boot();
})();
