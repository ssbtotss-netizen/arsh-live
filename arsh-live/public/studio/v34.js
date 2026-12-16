/* B6O6 STUDIO V34 — CLEAN PRO INTERFACE (نسخة للمراجعة: تشتغل فقط مع ?ui=v34)
   كل شي هنا واجهة فقط: ما نعيد تحميل المعاينات ولا نلمس المحرك أو المشاهد. نرتّب العناصر الموجودة بـ CSS Grid ونضيف شريط أيقونات وثيمات. */
(function () {
  if (!window.B6I || !B6I.on) return;
  const S = B6I.svg, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], H = document.documentElement;
  const THEMES = [["graphite", "Graphite", "رمادي فحمي"], ["midnight", "Midnight", "أسود داكن"], ["obsidian", "Obsidian", "أسود فاخر"], ["gold", "Royal Gold", "أسود وذهبي"], ["crimson", "Crimson", "أسود وأحمر"], ["nebula", "Nebula", "بنفسجي داكن"],
    ["ocean", "Ocean", "أزرق بحري"], ["emerald", "Emerald", "أخضر داكن"], ["arctic", "Arctic", "رمادي وأزرق فاتح"], ["titanium", "Titanium", "رمادي معدني"], ["signature", "B6O6 Signature", "الهوية الرسمية"], ["custom", "Custom", "ثيم مخصص"]];
  const PREF = () => { try { return { theme: "graphite", vmode: "pro", dense: "normal", tool: "open", rail: "narrow", mixer: "h", custom: {}, ...JSON.parse(localStorage.getItem("b6s_v34p") || "{}") }; } catch (e) { return { theme: "graphite", vmode: "pro", custom: {} }; } };
  const save = (p) => localStorage.setItem("b6s_v34p", JSON.stringify(p));
  const CUSTOM_KEYS = [["v-bg", "لون الخلفية", "#1b1d22"], ["v-pn", "لون الألواح", "#23262c"], ["v-pn2", "لون الأزرار", "#2b2f36"], ["v-acc", "اللون الأساسي", "#e0475b"], ["v-ln", "لون الحدود", "#30343c"], ["v-tx", "لون النصوص", "#e6e8ec"]];
  function apply(p) { p = p || PREF(); H.dataset.theme = p.theme === "custom" ? "graphite" : p.theme; H.dataset.vmode = p.vmode; H.dataset.dense = p.dense; H.dataset.tool = p.tool; H.classList.toggle("rail-wide", p.rail === "wide"); H.classList.toggle("mixer-v", p.mixer === "v");
    for (const [k] of CUSTOM_KEYS) H.style.removeProperty("--" + k); if (p.theme === "custom") for (const [k] of CUSTOM_KEYS) if (p.custom[k]) H.style.setProperty("--" + k, p.custom[k]);
    if (p.theme === "custom" && p.custom["v-acc"]) H.style.setProperty("--v-go", p.custom["v-acc"]); else H.style.removeProperty("--v-go");
    H.style.setProperty("--v-fs", (p.fs || (p.dense === "compact" ? 12 : p.dense === "comfy" ? 14 : 13)) + "px"); H.style.filter = p.contrast && p.contrast !== 100 ? `contrast(${p.contrast}%)` : "";
    $$(".vt-seg [data-vm]").forEach((b) => b.classList.toggle("on", b.dataset.vm === p.vmode)); try { B6Studio.adapt && B6Studio.adapt(true); } catch (e) {} }
  // ---- الشريط العلوي ----
  function topbar() { const mid = $(".top-mid"), end = $(".top-end"); if (!mid || $(".vt-title")) return;
    mid.insertAdjacentHTML("afterbegin", `<button class="vt-title" id="vtTitle" title="عنوان البث والمنصة — يفتح نافذة تجهيز البث">${S("live", 14)}<b id="vtTitleTx">عنوان البث</b><span class="vt-plat" id="vtPlat"></span><span class="vt-dot" id="vtConn" title="حالة الاتصال"></span></button>`);
    end.insertAdjacentHTML("afterbegin", `<span class="vt-seg" title="وضع الواجهة"><button data-vm="clean">بسيط</button><button data-vm="pro">احترافي</button><button data-vm="compact">مضغوط</button></span><button class="ib" id="vtTheme" title="المظهر والثيمات">${S("palette")}</button><button class="ib" id="vtSettings" title="الإعدادات">${S("gear")}</button>`);
    end.insertAdjacentHTML("beforeend", `<button class="vt-go" id="vtGo">${S("live", 14)}<span>بدء البث</span></button>`);
    const ico = { btnWs: "layout", btnLock: "lock", btnPanic: "shield", btnUpdate: "sparkle" }; for (const [id, k] of Object.entries(ico)) { const b = $("#" + id); if (b) b.innerHTML = S(k); }
    $("#btnMode") && ($("#btnMode").style.display = "none");
    $("#vtGo").onclick = () => $("#btnStream").click(); $("#vtSettings").onclick = () => $("#btnSettings").click(); $("#vtTheme").onclick = openThemes; $("#vtTitle").onclick = () => $("#btnStream").click();
    $(".vt-seg").onclick = (e) => { const b = e.target.closest("[data-vm]"); if (!b) return; const p = PREF(); p.vmode = b.dataset.vm; save(p); apply(p); };
    setInterval(syncTop, 1000); }
  function syncTop() { const st = B6Studio.state || {}, live = !!$("#liveTime:not([hidden])"), outs = (st.outputs || []).filter((o) => o.on !== false), go = $("#vtGo");
    if (go) { go.classList.toggle("on", live); go.querySelector("span").textContent = live ? "إيقاف البث" : "بدء البث"; }
    const P = { tiktok: "TikTok LIVE", youtube: "YouTube", twitch: "Twitch", kick: "Kick", custom: "RTMP" }; $("#vtPlat").textContent = outs.length ? outs.map((o) => P[o.platform] || o.platform).slice(0, 2).join(" + ") + (outs.length > 2 ? " +" + (outs.length - 2) : "") : "بدون منصة";
    const t = (st.live && st.live.title) || localStorage.getItem("b6s_title") || ""; $("#vtTitleTx").textContent = t || "عنوان البث"; const c = $("#vtConn"); c.className = "vt-dot " + (live ? "ok" : navigator.onLine ? "" : "bad"); c.title = live ? "متصل ويبث" : navigator.onLine ? "جاهز" : "غير متصل بالإنترنت"; }
  // ---- شريط الأيقونات الجانبي ----
  const RAIL = [["studio", "studio", "الاستوديو"], ["chat", "chat", "الشات"], ["sa", "timer", "السابثون"], ["donation", "coin", "الدونيشن"], ["alerts", "bell", "الأليرتات"], ["lists", "list", "القوائم"], ["goals", "target", "الأهداف"], ["sounds", "music", "مكتبة الأصوات"], ["songbot", "bot", "بوت الأغاني"], ["avatars", "avatar", "الشخصيات التفاعلية"], "-", ["hk", "keyboard", "الاختصارات"], ["priv", "shield", "الخصوصية"], ["stats", "chart", "الإحصائيات"], "sp", ["wide", "expand", "إظهار الأسماء"], ["settings", "gear", "الإعدادات"]];
  function rail() { if ($("#v34rail")) return; const r = document.createElement("nav"); r.id = "v34rail"; r.setAttribute("aria-label", "أدوات بطوط ستوديو");
    r.innerHTML = RAIL.map((x) => x === "-" ? "<hr>" : x === "sp" ? '<div class="sp"></div>' : `<button data-rl="${x[0]}" data-tip="${x[2]}" aria-label="${x[2]}">${S(x[1], 18)}<span>${x[2]}</span></button>`).join("");
    $(".work").prepend(r); r.onclick = (e) => { const b = e.target.closest("[data-rl]"); if (b) railGo(b.dataset.rl, b); }; markRail("sa"); }
  function markRail(k) { $$("#v34rail [data-rl]").forEach((b) => b.classList.toggle("on", b.dataset.rl === k)); }
  function showTool(tab) { const p = PREF(); if (p.vmode === "compact") H.classList.add("tool-open"); if (p.tool === "closed" && p.vmode === "pro") { p.tool = "open"; save(p); apply(p); } const b = $(`#rtabs [data-rt="${tab}"]`); if (b) b.click(); }
  function railGo(k) { const lib = (q) => { const b = $("#openLib"); if (b) b.click(); setTimeout(() => { const s = $("#mbox input[type=search],#mbox .libq,#mbox input[placeholder*='بحث']"); if (s && q) { s.value = q; s.dispatchEvent(new Event("input", { bubbles: true })); } }, 250); };
    if (k === "studio") { const p = PREF(); if (p.vmode === "compact") H.classList.toggle("tool-open"); else { p.tool = p.tool === "open" ? "closed" : "open"; save(p); apply(p); } markRail(k); return; }
    if (k === "chat") { showTool("chat"); markRail(k); return; } if (k === "sa") { showTool("sa"); markRail(k); return; }
    if (k === "wide") { const p = PREF(); p.rail = p.rail === "wide" ? "narrow" : "wide"; save(p); apply(p); return; }
    if (k === "donation") return lib("دونيشن"); if (k === "alerts") return lib("أليرت"); if (k === "lists") return lib("مكبسين"); if (k === "goals") return lib("هدف");
    if (k === "sounds" || k === "songbot") { showTool("ai"); markRail(k); return; }
    if (k === "avatars") return B6Studio.openAvatars && B6Studio.openAvatars(); if (k === "hk" || k === "priv") return B6Studio.openSettings && B6Studio.openSettings(k);
    if (k === "stats") return B6Studio.openEngine && B6Studio.openEngine(); if (k === "settings") return $("#btnSettings").click(); }
  // ---- أدوات المعاينة: أيقونات صغيرة بدل الأزرار الكبيرة ----
  function pvIcons() { const m = { pvDemo: "flask", pvTest: "zap", pvSetup: "wand", pvSafe: "frame", pvSafeCfg: "sliders", pvViewer: "phone", pvSmart: "layout", pvPause: "pause" };
    for (const [id, k] of Object.entries(m)) { const b = $("#" + id); if (!b || b.dataset.v34) continue; const label = (b.textContent || "").replace(/^[^\p{L}\p{N}]+/u, "").trim() || b.title; b.dataset.v34 = 1; b.title = b.title || label; b.setAttribute("aria-label", b.title); b.innerHTML = S(k) + `<span class="lb">${label}</span>`; }
    const sm = { addScene: "plus", readyScenes: "sparkle", addSource: "plus", btnUndo: "undo", btnRedo: "redo", srcAlign: "align", srcProps: "gear", srcDel: "trash" };
    for (const [id, k] of Object.entries(sm)) { const b = $("#" + id); if (b && !b.dataset.v34) { b.dataset.v34 = 1; b.innerHTML = S(k, 14); } }
    const ctl = { btnStream: "live", btnRec: "record", btnStudio: "layout", btnSettings: "gear" }; for (const [id, k] of Object.entries(ctl)) { const b = $("#" + id); if (b && !b.querySelector(".i")) b.insertAdjacentHTML("afterbegin", S(k, 14)); } }
  // ---- مكسر الصوت: أزرار أيقونات + قيمة dB + تبديل أفقي/عمودي ----
  function mixerDecor() { const dh = $("#mixer > .dh"); if (dh && !$("#vtMixDir")) { dh.insertAdjacentHTML("beforeend", `<button class="ib sm" id="vtMixDir" title="مكسر طولي / عرضي">${S("sliders", 14)}</button>`); $("#vtMixDir").onclick = () => { const p = PREF(); p.mixer = p.mixer === "v" ? "h" : "v"; save(p); apply(p); }; }
    for (const ch of $$("#chans .ch")) { if (ch.dataset.v34) continue; ch.dataset.v34 = 1; const db = $(".db", ch), tgs = $$(".tg", ch); const wrap = document.createElement("span"); wrap.className = "vbtns"; if (db) { const d = document.createElement("span"); d.className = "dbv"; d.textContent = db.textContent; wrap.appendChild(d); db._v = d; }
      tgs.forEach((t) => wrap.appendChild(t)); if (ch.dataset.ch !== "__master") { const g = document.createElement("button"); g.className = "tg"; g.dataset.flt = ch.dataset.ch; g.title = "إعدادات المصدر والفلاتر"; if (!wrap.querySelector("[data-flt]")) wrap.appendChild(g); }
      ch.appendChild(wrap); $$(".tg", ch).forEach((t) => { if (!t.title) t.title = t.dataset.mute ? "كتم" : t.dataset.mon ? "مراقبة الصوت" : "الفلاتر"; }); }
    for (const ch of $$("#chans .ch")) { const db = $(".db", ch), v = $(".dbv", ch); if (db && v && v.textContent !== db.textContent) v.textContent = db.textContent; } }
  // ---- الإعدادات: قائمة جانبية زي OBS + بحث وشرح بسيط ----
  const SETDESC = { out: "منصات البث ومفاتيحها وجودة كل منصة.", rec: "مكان حفظ التسجيل وجودته — مستقل عن البث.", cv: "اللوحة الطولية والعرضية ومقاساتها.", perf: "خفة المعاينة على جهازك. ما تغيّر جودة البث.", hk: "اختصارات الكيبورد وStream Deck والقوانين.", priv: "زر الخصوصية والتغبيش وحماية المعلومات.", obs: "استيراد مشاهدك من OBS.", health: "فحص البرنامج والجهاز وحل المشاكل." };
  const SETICON = { out: "live", rec: "record", cv: "screen", perf: "chart", hk: "keyboard", priv: "shield", obs: "ext", health: "sparkle" };
  const KW = { out: "بث منصة تيك توك يوتيوب كيك تويتش مفتاح rtmp bitrate جودة ترميز nvenc", rec: "تسجيل ملف حفظ mkv mp4", cv: "طولي عرضي دقة لوحة 1080", perf: "أداء معاينة خفيف إطارات", hk: "اختصار كيبورد ستريم ديك stream deck قانون", priv: "خصوصية تغبيش طوارئ كاميرا", obs: "obs استيراد مشاهد", health: "فحص صحة مشاكل تشخيص" };
  function settingsDecor() { const box = $("#mbox"); if (!box || !$("#sbody", box) || box.classList.contains("vset")) return; const tabs = $(".tabs", box); if (!tabs) return; box.classList.add("vset");
    const nav = document.createElement("div"); nav.className = "vsnav"; nav.innerHTML = `<input class="inp" id="vsQ" placeholder="ابحث في الإعدادات…">` + $$("[data-st]", tabs).map((b) => `<button data-st="${b.dataset.st}" class="${b.classList.contains("on") ? "on" : ""}">${S(SETICON[b.dataset.st] || "gear", 15)}<span>${b.textContent}</span></button>`).join("")
      + `<button data-vst="theme">${S("palette", 15)}<span>المظهر والثيمات</span></button>`;
    box.insertBefore(nav, $("#sbody", box)); nav.onclick = (e) => { const b = e.target.closest("[data-st]"); if (b) { box.classList.remove("vset"); tabs.querySelector(`[data-st="${b.dataset.st}"]`).click(); } if (e.target.closest("[data-vst]")) openThemes(); };
    const on = $("[data-st].on", tabs); if (on && SETDESC[on.dataset.st] && !$(".vsdesc", box)) $("#sbody", box).insertAdjacentHTML("afterbegin", `<p class="vsdesc">${SETDESC[on.dataset.st]}</p>`);
    $("#vsQ", nav).oninput = (e) => { const q = e.target.value.trim(); $$("[data-st]", nav).forEach((b) => b.classList.toggle("dim", !!q && !(b.textContent + " " + (KW[b.dataset.st] || "")).includes(q))); }; }
  // ---- نافذة الثيمات مع معاينة حقيقية ----
  const TV = { graphite: ["#1b1d22", "#23262c", "#30343c", "#d4a24c"], midnight: ["#0b0d12", "#12151c", "#1f2430", "#4c7dff"], obsidian: ["#070707", "#0f0f10", "#1e1e21", "#e6e6e6"], gold: ["#0c0b09", "#14130f", "#272419", "#e9c46a"], crimson: ["#121012", "#1a171a", "#2b252b", "#e0475b"], nebula: ["#120f1a", "#191524", "#2a2340", "#9b7bff"], ocean: ["#0b1418", "#101c22", "#1c2f37", "#2fc6d6"], emerald: ["#0d1411", "#121c17", "#1f3027", "#35c47a"], arctic: ["#e9edf2", "#f6f8fb", "#d6dde6", "#2f7de1"], titanium: ["#26292e", "#2f3338", "#41464d", "#c8d1dc"], signature: ["#070b14", "#0c1220", "#1b2740", "#e9c46a"] };
  function openThemes() { const p = PREF(), cv = (k) => TV[k] || [p.custom["v-bg"] || "#1b1d22", p.custom["v-pn"] || "#23262c", p.custom["v-ln"] || "#30343c", p.custom["v-acc"] || "#e0475b"];
    const card = ([k, n, ar]) => { const c = cv(k); return `<button class="thcard ${p.theme === k ? "on" : ""}" data-th="${k}"><div class="thmini" style="--b:${c[0]};--p:${c[1]};--l:${c[2]};--a:${c[3]}"><i></i><i></i><i></i><i></i></div><b>${n}</b><small>${ar}</small></button>`; };
    const body = `<div class="mh"><h3>المظهر والثيمات</h3><button class="ib" data-close>${S("x")}</button></div><p class="vsdesc">الثيم يغيّر شكل البرنامج فقط — ما يغيّر ألوان القوائم أو أي شي يشوفه المشاهد، ويتطبّق فوراً بدون إعادة تشغيل أو تأثير على البث.</p>
      <div class="thgrid">${THEMES.map(card).join("")}</div>
      <h4>تخصيص</h4><div class="thcust">${CUSTOM_KEYS.map(([k, n, d]) => `<label class="fld"><span>${n}</span><input type="color" class="inp" data-ck="${k}" value="${p.custom[k] || d}"></label>`).join("")}
        <label class="fld"><span>حجم الخط</span><input type="range" min="11" max="16" step="1" value="${p.fs || 13}" data-fs></label><label class="fld"><span>التباين</span><input type="range" min="85" max="120" step="5" value="${p.contrast || 100}" data-ct></label>
        <label class="fld"><span>كثافة الواجهة</span><select class="inp" data-dn><option value="compact" ${p.dense === "compact" ? "selected" : ""}>مضغوطة</option><option value="normal" ${p.dense === "normal" ? "selected" : ""}>عادية</option><option value="comfy" ${p.dense === "comfy" ? "selected" : ""}>مريحة</option></select></label></div>`;
    const m = $("#modal"), box = $("#mbox"); box.className = "mbox"; box.innerHTML = body; m.hidden = false;
    box.onclick = (e) => { if (e.target.closest("[data-close]")) { m.hidden = true; return; } const t = e.target.closest("[data-th]"); if (t) { const q = PREF(); q.theme = t.dataset.th; save(q); apply(q); $$(".thcard", box).forEach((x) => x.classList.toggle("on", x === t)); } };
    box.oninput = (e) => { const q = PREF(), d = e.target.dataset; if (d.ck) { q.custom[d.ck] = e.target.value; q.theme = "custom"; $$(".thcard", box).forEach((x) => x.classList.toggle("on", x.dataset.th === "custom")); } if (d.fs != null) q.fs = +e.target.value; if (d.ct != null) q.contrast = +e.target.value; if (d.dn != null) q.dense = e.target.value; save(q); apply(q); };
    box.onchange = box.oninput; }
  // ---- تشغيل ----
  function boot() { if (!window.B6Studio || $("#app").hidden) return setTimeout(boot, 200); topbar(); rail(); apply(); pvIcons();
    let t = 0; const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { mixerDecor(); settingsDecor(); pvIcons(); }, 30); });
    mo.observe($("#chans"), { childList: true }); mo.observe($("#mbox"), { childList: true }); mixerDecor();
    setInterval(() => { for (const ch of $$("#chans .ch")) { const db = $(".db", ch), v = $(".dbv", ch); if (db && v && v.textContent !== db.textContent) v.textContent = db.textContent; } }, 500);
    window.B6V34 = { apply, PREF, save, openThemes, THEMES }; }
  boot();
})();
