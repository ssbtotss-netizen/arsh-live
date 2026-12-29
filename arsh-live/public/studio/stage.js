/* B6O6 STUDIO — المسرح (Stage): يركّب المشهد بالحجم الحقيقي للوحة. البرنامج يلتقط صورته للبث/التسجيل،
   ومسرح «المضيف الصوتي» يجمع الأصوات (مايك، صوت الكمبيوتر، الفيديوهات، إضافات بطوط ستريم) في مكسر واحد. */
(function () {
  const Q = new URLSearchParams(location.search);
  const CV = Q.get("canvas") === "v" ? "v" : "h", ROLE = Q.get("role") || "program", AUDIO_HOST = Q.get("audio") === "1", EDIT = Q.get("edit") === "1";
  // محرك البث الفعلي (المسرح خارج الشاشة الذي يُرمَّز ويُبث) لا يقبل بيانات تجريبية ولا اختبارات أبداً
  const OUTPUT = !!window.b6stage && ROLE === "program";
  // معاينة حية داخل نافذة البرنامج نفسها (نفس الأصل): مسموح لها بالتقاط الكاميرا/الشاشة بجودة المعاينة
  const HOST = (() => { try { return window.parent !== window && !!window.parent.b6native; } catch (e) { return false; } })();
  const CAN_CAPTURE = !!window.b6stage || HOST;
  let DEMO = Q.get("demo") === "1" && !OUTPUT, PVQ = { fps: 60, maxW: 3840 }, PV_SOUND = false;
  const $stage = document.getElementById("stage"), $hidden = document.getElementById("hidden");
  const bridge = window.b6stage || {
    send: (t, d) => { try { parent.postMessage({ b6stage: 1, canvas: CV, role: ROLE, t, d }, "*"); } catch (e) {} },
    on: (cb) => window.addEventListener("message", (e) => { const m = e.data; if (m && m.b6studio) cb(m.t, m.d); }),
  };
  let S = B6S.normState(null), program = null, sceneEls = new Map(), itemEls = new Map(), streams = new Map();
  const log = (...a) => { try { bridge.send("log", a.map(String).join(" ")); } catch (e) {} };

  /* ---------------- الوسائط (كاميرا/شاشة/نافذة) — بث واحد لكل مصدر مهما تكرر ---------------- */
  const keyOf = (src) => { const s = src.settings || {}; return src.type + ":" + (s.deviceId || s.sourceId || "") + ":" + (s.res || "") + (HOST || ROLE === "preview" ? ":" + PVQ.maxW + "@" + PVQ.fps : ""); };
  function streamFor(src) {
    const s = src.settings || {}, key = keyOf(src);
    if (streams.has(key)) return streams.get(key);
    // V37: نفس الكاميرا بإعدادات مختلفة (دقة/معدل) — نقفل القديم أولاً. ويندوز يرفض فتح نفس الكاميرا مرتين بصيغتين
    // (كان يطلع «الكاميرا مستخدمة» وتختفي الكاميرا بعد تعديل الإعدادات)
    let wait = Promise.resolve();
    if (src.type === "camera") { const pre = "camera:" + (s.deviceId || "") + ":"; const olds = [];
      for (const [k, op] of streams) if (k !== key && k.startsWith(pre)) { streams.delete(k); olds.push(op.then((ms) => ms.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} })).catch(() => {})); }
      if (olds.length) wait = Promise.all(olds).then(() => new Promise((r) => setTimeout(r, 120))); }
    let p;
    // المعاينة الحية داخل البرنامج تلتقط بحدود «جودة المعاينة» — البث الفعلي يلتقط بالجودة الكاملة دائماً
    const LIM = HOST || (!!window.b6stage && ROLE === "preview"), capW = LIM ? PVQ.maxW : 3840, capF = LIM ? PVQ.fps : 120; // مسرح المعاينة لا يلتقط بجودة البث
    if (!CAN_CAPTURE) p = Promise.reject(new Error("يحتاج برنامج B6O6 Studio")); // في المتصفح: لا نطلب كاميرا/شاشة (معاينة فقط)
    else if (src.type === "camera") { const [w, h] = String(s.res || "1920x1080").split("x").map(Number); const kw = Math.min(1, capW / (w || 1920));
      p = wait.then(() => navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: s.deviceId ? { exact: s.deviceId } : undefined, width: { ideal: Math.round((w || 1920) * kw) }, height: { ideal: Math.round((h || 1080) * kw) }, frameRate: { ideal: Math.min(+s.fps || 30, capF) } } })); }
    else if (src.type === "display" || src.type === "window" || src.type === "game") {
      if (!s.sourceId) p = Promise.reject(new Error("no source"));
      else p = navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: s.sourceId, maxWidth: Math.min(3840, capW), maxHeight: capW >= 3840 ? 2160 : capW, maxFrameRate: Math.min(+s.fps || 60, capF) } } });
    } else p = Promise.reject(new Error("type"));
    p = p.then((ms) => { watchStream(key, ms, src); onCapOk(src); return ms; }, (e) => { streams.delete(key); onCapFail(src, e); throw e; });
    streams.set(key, p); return p;
  }
  /* ---------------- B6O6 Smart Recovery: الكاميرا والالتقاط ----------------
     السبب الجذري للعطل: كان البث الملتقط يُحفظ للأبد بعد أول تشغيل — لو الكاميرا انفصلت/نامت/تعطلت، يبقى البث الميت محفوظ
     وأي إعادة إظهار أو إضافة لنفس الكاميرا تستخدمه = ما تظهر أبداً إلا بإعادة تشغيل البرنامج. الحين: البث الميت ينحذف فوراً
     ويُعاد الالتقاط بمحاولات متدرجة ومحدودة، فقط للمصادر الظاهرة (اللي أخفيتها ما نشغّلها لين تظهرها). */
  const REC = {}, DEAD = new Set(), BACKOFF = [1000, 2000, 4000, 8000, 15000, 30000];
  const recNote = (id, state, ex) => { if (OUTPUT || (!window.b6stage && EDIT)) bridge.send("recover", { id, state, ...(ex || {}) }); };
  function watchStream(key, ms, src) { for (const tr of ms.getVideoTracks()) { let mt = 0;
      tr.addEventListener("ended", () => streamDead(key, src.id, "ended"));
      tr.addEventListener("mute", () => { clearTimeout(mt); mt = setTimeout(() => { if (tr.muted && tr.readyState === "live" && src.type === "camera" && autoOk(src.id)) streamDead(key, src.id, "muted"); }, 6000); });
      tr.addEventListener("unmute", () => clearTimeout(mt)); } }
  // سجل الانقطاعات + حماية من الحلقة: 3 استعادات تلقائية خلال 10 دقائق = نوقف الاستعادة بسبب «تجمد/صمت»
  // (نكمل فقط لو الجهاز فعلاً انفصل) وننبه صانع المحتوى بدل ما نفصل ونشغل باستمرار
  const CLOG = {}; const logDrop = (id, why) => { const L = CLOG[id] = CLOG[id] || []; L.push({ at: Date.now(), why }); if (L.length > 20) L.shift(); };
  function autoOk(id) { const L = (CLOG[id] || []).filter((x) => Date.now() - x.at < 600000 && (x.why === "frozen" || x.why === "muted")); if (L.length < 3) return true; const r = REC[id] = REC[id] || { n: 0 }; if (!r.loopNoted) { r.loopNoted = 1; recNote(id, "unstable", { type: (S.sources[id] || {}).type }); } return false; }
  function streamDead(key, srcId, why) { const p = streams.get(key); if (!p) return; streams.delete(key); logDrop(srcId, why); p.then((ms) => ms.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} })).catch(() => {});
    const src = S.sources[srcId]; if (!src) return; DEAD.add(srcId); const r = REC[srcId] = REC[srcId] || { n: 0 }; r.why = why; camFb();
    if (src.type !== "camera" && why === "ended" && src.settings && src.settings.sourceId) bridge.send("findsrc", { id: srcId, type: src.type, sourceId: src.settings.sourceId, name: src.settings.winName || src.name });
    recNote(srcId, "lost", { why, type: src.type }); scheduleRecover(srcId, true); }
  function visibleUse(srcId) { for (const [id, rec] of itemEls) if (rec.src === srcId) { const f = findItem(id); if (f && !f.L[f.i].hidden) return true; } return false; }
  function scheduleRecover(srcId, now) { const r = REC[srcId]; if (!r || r.t) return; const src = S.sources[srcId]; if (!src) { delete REC[srcId]; DEAD.delete(srcId); return; }
    if (!visibleUse(srcId)) { r.waitShow = 1; return; } // مخفي: ما نشغّل الكاميرا لين صانع المحتوى يظهرها
    const lim = src.type === "camera" ? BACKOFF.length : 60; if (r.n >= lim) { if (!r.gaveUp) { r.gaveUp = 1; recNote(srcId, "fail", { type: src.type }); } return; }
    const d = now && r.n === 0 ? 300 : src.type === "camera" ? BACKOFF[Math.min(Math.max(0, r.n - 1), BACKOFF.length - 1)] : 5000; r.n++; r.t = setTimeout(() => { r.t = 0; rebuildSrc(srcId); }, d); }
  // صورة بديلة (اختيارية) مكان الكاميرا وقت الانقطاع — بدل الشاشة السوداء
  function camFb() { for (const [, rec] of itemEls) { const src = S.sources[rec.src]; if (!src || src.type !== "camera") continue; const fb = (src.settings || {}).fbPath, on = !!fb && DEAD.has(src.id); let o = rec.inner.querySelector(":scope > .camfb");
      if (!on) { if (o) o.remove(); continue; } if (!o) { o = document.createElement("img"); o.className = "camfb"; o.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:4"; rec.inner.appendChild(o); } const u = fileUrl({ path: fb }); if (o.getAttribute("src") !== u) o.src = u; } }
  function rebuildSrc(srcId) { for (const [id, rec] of itemEls) if (rec.src === srcId) { rec.box.remove(); itemEls.delete(id); delete CAMF[id]; } render(); }
  function onCapOk(src) { const r = REC[src.id]; if (!r) return; const was = r.n; clearTimeout(r.t); delete REC[src.id]; DEAD.delete(src.id); camFb(); if (was || r.why) recNote(src.id, "ok", { n: was, type: src.type }); }
  function onCapFail(src, e) { const err = String(e && (e.name || e.message) || e); if (!(REC[src.id] && REC[src.id].n > 1)) bridge.send("srcerr", { id: src.id, err: capErr(src, err) });
    if (!CAN_CAPTURE || /^(no source|type)$/.test(String(e && e.message))) return; // مصدر غير مُعد أو واجهة الويب: ما فيه شي نستعيده
    const r = REC[src.id] = REC[src.id] || { n: 0 }; r.why = r.why || "open"; r.err = err; DEAD.add(src.id); camFb(); if (!r.t) scheduleRecover(src.id); }
  const capErr = (src, e) => /NotReadable|TrackStart|Could not start/i.test(e) ? (src.type === "camera" ? "الكاميرا مستخدمة من برنامج ثاني أو علّقت — سكّر البرامج الثانية اللي تستخدمها (مثل Streamlabs/Zoom) وبنحاول نرجعها تلقائياً" : "تعذّر بدء الالتقاط — بنحاول مرة ثانية") : /NotFound|Overconstrained/i.test(e) ? (src.type === "camera" ? "الكاميرا غير موصولة أو تغيّر جهازها — وصّلها وبترجع تلقائياً" : "النافذة/الشاشة ما عادت موجودة — نحاول نلقاها") : /NotAllowed|Permission/i.test(e) ? "ويندوز مانع الوصول — افتح إعدادات الخصوصية في ويندوز واسمح للتطبيقات بالكاميرا" : e;
  // توصيل جهاز (كاميرا رجعت بعد فصل السلك) = محاولة فورية لكل المصادر المتعطلة
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener("devicechange", () => { for (const id of [...DEAD]) { const r = REC[id]; if (!r) continue; r.n = 0; r.gaveUp = 0; clearTimeout(r.t); r.t = 0; scheduleRecover(id, true); } });
  // إعادة تشغيل يدوية لمصدر (زر «إعادة تشغيل الكاميرا/المصدر») بدون إيقاف البث
  function restartSource(srcId) { for (const [k, p] of streams) if (k.startsWith((S.sources[srcId] || {}).type + ":")) { const src = S.sources[srcId], st = src.settings || {}; if (k.indexOf(":" + (st.deviceId || st.sourceId || "") + ":") > 0) { streams.delete(k); p.then((ms) => ms.getTracks().forEach((t) => t.stop())).catch(() => {}); } }
    const r = REC[srcId]; if (r) clearTimeout(r.t); delete REC[srcId]; DEAD.delete(srcId); logDrop(srcId, "manual"); CLOG[srcId] = (CLOG[srcId] || []).filter((x) => x.why === "manual"); rebuildSrc(srcId); }
  // تحرير الأجهزة اللي ما عاد يستخدمها أي مصدر (مصدر محذوف = الكاميرا تنطفي فعلاً)
  // الكاميرا تبقى شغالة طول ما هي مضافة في أي مشهد (التنقل بين المشاهد ما يعيد تشغيلها) — تنطفي فقط لو انحذفت من كل المشاهد
  // V37: يقفل أي التقاط ما عاد له مصدر بنفس الإعدادات بالضبط في أي مشهد (كان ما يُستدعى أبداً ويقارن بدون الدقة ⇒ كاميرا شغالة بالخلفية وتعارض)
  // التقاطات المشاهد الثانية تبقى شغالة ⇒ تبديل المشهد ما يعيد تشغيل الكاميرا
  function gcStreams() { const used = new Set(); for (const sc of S.scenes || []) for (const k in sc.items || {}) for (const it of sc.items[k] || []) { const src = S.sources[it.src]; if (src) used.add(keyOf(src)); }
    for (const [k, p] of streams) { if (!used.has(k)) { streams.delete(k); p.then((ms) => ms.getTracks().forEach((t) => t.stop())).catch(() => {}); } }
    for (const id of Object.keys(REC)) if (!S.sources[id]) { clearTimeout(REC[id].t); delete REC[id]; DEAD.delete(id); } }
  const fileUrl = (s) => s.url || (s.path ? "b6o6file:///" + encodeURI(String(s.path).replace(/\\/g, "/")).replace(/^\/+/, "") : "");

  /* ---------------- عناصر المصادر ---------------- */
  function sig(src) { const s = src.settings || {}; return src.type + "|" + JSON.stringify(src.type === "text" ? {} : src.type === "avatar" ? s : { u: s.url, p: s.path, d: s.deviceId, i: s.sourceId, r: s.res, w: s.bw, h: s.bh, wid: s.wid, lid: s.lid, pw: s.pw, bg: s.preset, ck: !!(s.fx && s.fx.chroma && s.fx.chroma.on) }); }
  const VIS = { camera: 1, display: 1, window: 1, game: 1, image: 1, gif: 1, video: 1 };
  /* ---------------- مفتاح الكروما (الخلفية الخضراء) بكرت الشاشة WebGL ---------------- */
  function chromaCanvas(video) { const cv = document.createElement("canvas"); cv.className = "media"; const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return null; const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;uniform vec3 k;uniform float sim,smo,spill;vec2 cc(vec3 c){return vec2(-.168736*c.r-.331264*c.g+.5*c.b,.5*c.r-.418688*c.g-.081312*c.b);}void main(){vec4 c=texture2D(t,u);float d=distance(cc(c.rgb),cc(k));float a=smoothstep(sim,sim+smo,d);float s=pow(clamp(1.-smoothstep(sim,sim+spill,d),0.,1.),1.5);float l=dot(c.rgb,vec3(.2126,.7152,.0722));vec3 o=mix(c.rgb,vec3(l),s);gl_FragColor=vec4(o*a,a);}"));
    gl.linkProgram(pr); gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const U = (n) => gl.getUniformLocation(pr, n); let cfg = { color: "#00ff00", sim: .4, smooth: .08, spill: .1 };
    const hex = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || "") || [0, "00ff00"]; const n = parseInt(m[1], 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    let alive = true; const draw = () => { if (!alive) return; if (!cv.isConnected && cv.__used) { alive = false; return; } if (video.videoWidth) { cv.__used = 1; if (cv.width !== video.videoWidth) { cv.width = video.videoWidth; cv.height = video.videoHeight; gl.viewport(0, 0, cv.width, cv.height); }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); const k = hex(cfg.color); gl.uniform3f(U("k"), k[0], k[1], k[2]); gl.uniform1f(U("sim"), cfg.sim * .35); gl.uniform1f(U("smo"), Math.max(.001, cfg.smooth * .35)); gl.uniform1f(U("spill"), cfg.spill * .5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(draw); else requestAnimationFrame(draw); };
    video.addEventListener("loadeddata", draw, { once: true }); if (video.readyState >= 2) draw();
    cv.__set = (c) => { cfg = { ...cfg, ...(c || {}) }; }; cv.__video = video; return cv; }
  /* ---------------- النص: حجم طبيعي + تحجيم (سحب الزاوية يكبّر الخط نفسه) ---------------- */
  const AR = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const hexA = (h, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return h; const n = parseInt(m[1], 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  function textStyle(el, s) { const t = el.firstChild, ar = AR.test(s.text || ""), sz = +s.size || 64, pad = s.bgPad == null ? 16 : +s.bgPad;
    if (t.textContent !== (s.text || "")) t.textContent = s.text || "";
    const sh = []; if (s.shadow) sh.push(`${s.shX ?? 0}px ${s.shY ?? 4}px ${s.shBlur ?? 18}px ${s.shColor || "rgba(0,0,0,.6)"}`); if (s.glow) { const g = +s.glowSize || 14, c = s.glowColor || "#38e0ff"; sh.push(`0 0 ${g}px ${c}`, `0 0 ${g * 2}px ${c}`); }
    const grad = s.grad && s.color2, sp = +s.spacing || 0;
    Object.assign(el.style, { width: s.wrap ? (+s.wrap) + "px" : "max-content", fontFamily: (s.font ? `"${s.font}", ` : "") + "Alexandria, Tajawal, sans-serif", fontSize: sz + "px", fontWeight: s.weight || 800, fontStyle: s.italic ? "italic" : "normal",
      textAlign: s.align || "center", lineHeight: s.lh || 1.25, background: s.bgOn ? hexA(s.bgColor || "#000000", s.bgOpacity == null ? .6 : +s.bgOpacity) : s.bg || "transparent", padding: s.bgOn ? `${pad}px ${pad * 1.4}px` : "0 .15em", borderRadius: s.bgOn ? (+s.bgRadius || 0) + "px" : "0" });
    Object.assign(t.style, { color: grad ? "transparent" : s.color || "#fff", backgroundImage: grad ? `linear-gradient(${+s.gradAngle || 90}deg, ${s.color || "#fff"}, ${s.color2})` : "", WebkitBackgroundClip: grad ? "text" : "", backgroundClip: grad ? "text" : "",
      WebkitTextStroke: (() => { const sw = s.strokeW == null ? 2 : +s.strokeW, on = s.strokeOn === true || (s.strokeOn == null && !!s.stroke); return on && sw > 0 ? `${sw}px ${s.stroke || "#000000"}` : ""; })(), textShadow: sh.join(","),
      letterSpacing: sp && !ar ? sp + "px" : "", wordSpacing: sp && ar ? sp * 2 + "px" : "" }); // العربي: مسافة بين الكلمات حتى لا تتقطع الحروف
    const an = s.anim || "none", spd = Math.max(.2, +s.animSpeed || 1), rp = s.animRepeat !== false, key = [an, spd, rp, s.text].join("|");
    if (el.dataset.ak === key) return; el.dataset.ak = key; el.dataset.anim = an; t.style.animation = ""; el.style.animation = ""; (el.getAnimations ? el.getAnimations() : []).forEach((a) => a.cancel());
    if (an === "pulse") el.style.animation = `b6pulse ${1.6 / spd}s ease-in-out ${rp ? "infinite" : "1"}`;
    if (an === "float") el.style.animation = `b6float ${2.4 / spd}s ease-in-out ${rp ? "infinite" : "1"}`;
    if (an === "type") { const n = Math.max(1, [...(s.text || "")].length); t.style.animation = `${ar ? "b6typeR" : "b6typeL"} ${(n * .09 + 1.2) / spd}s steps(${n}) ${rp ? "infinite" : "1"} both`; }
    el.__mq = an === "marquee"; el.__ar = ar; el.__spd = spd; el.__rp = rp; el.__mqw = 0; }
  const NAT = {}; let natT = 0;
  function textFit(rec, it) { const el = rec.inner.firstChild; if (!el || !el.classList.contains("txt2") || !el.offsetWidth) return; const W0 = el.offsetWidth, H0 = el.offsetHeight || 1;
    const c = it.crop, iw = it.w / Math.max(.1, 1 - c.l - c.r), ih = it.h / Math.max(.1, 1 - c.t - c.b);
    el.style.transform = `scale(${iw / W0},${ih / H0})`;
    if (el.__mq && Math.abs(el.__mqw - iw) > 1) { el.__mqw = iw; (el.getAnimations ? el.getAnimations() : []).forEach((a) => a.cancel());
      el.animate(el.__ar ? [{ translate: `${-iw}px 0` }, { translate: `${iw}px 0` }] : [{ translate: `${iw}px 0` }, { translate: `${-iw}px 0` }], { duration: 9000 / el.__spd, iterations: el.__rp ? Infinity : 1 }); }
    const p = NAT[it.id]; if (!p || Math.abs(p[0] - W0) > .5 || Math.abs(p[1] - H0) > .5) natSet(it.id, [Math.round(W0 * 10) / 10, Math.round(H0 * 10) / 10]); }
  function natSet(id, v) { NAT[id] = v; if (MEAS && !natT) natT = setTimeout(() => { natT = 0; bridge.send("nat", { ...NAT }); }, 60); }
  if (document.fonts) { const re = () => { for (const [id, rec] of itemEls) { const f = findItem(id); if (f) textFit(rec, f.L[f.i]); } }; document.fonts.addEventListener("loadingdone", re); document.fonts.ready.then(re); }
  function makeContent(src, it) {
    const s = src.settings || {}, t = src.type; let el;
    if (t === "camera" || t === "display" || t === "window" || t === "game") {
      el = document.createElement("video"); el.autoplay = true; el.muted = true; el.playsInline = true; el.className = "media";
      streamFor(src).then((ms) => { el.srcObject = ms; el.play().catch(() => {}); }).catch(() => { el.replaceWith(placeholder(src)); });
    } else if (t === "image" || t === "gif") { el = document.createElement("img"); el.className = "media"; el.src = fileUrl(s); el.draggable = false; }
    else if (t === "video") { el = document.createElement("video"); el.className = "media"; el.crossOrigin = "anonymous"; el.loop = s.loop !== false; el.playsInline = true; el.muted = !AUDIO_HOST; el.src = fileUrl(s); }
    else if (t === "text") { el = document.createElement("div"); el.className = "txt2"; el.appendChild(document.createElement("span")); }
    else if (t === "bg") { el = document.createElement("div"); el.className = "bgfx"; }
    else if (t === "blur") { el = document.createElement("div"); el.className = "pblur"; }
    else if (t === "avatar" && window.B6A) { el = document.createElement("div"); el.className = "avwrap"; const st = src.settings || {}; el.innerHTML = B6A.svg(st); el.__av = B6A.animate(el.firstChild, { eco: !!st.eco, speed: st.speed, celebrate: st.celebrate !== false, force: OUTPUT }); AVS.add(el); }
    else if (t === "browser" || t === "plugin") {
      el = document.createElement("iframe"); el.className = "frame"; el.setAttribute("allow", "autoplay"); el.setAttribute("scrolling", "no");
      el.src = src.type === "plugin" ? pluginUrl(src) : s.url || "about:blank";
      el.addEventListener("load", () => { hookFrame(el, src, it); frameReady(el, it.id); });
    } else el = placeholder(src);
    if (el.tagName === "VIDEO") el.addEventListener("loadedmetadata", () => { if (el.videoWidth) natSet(it.id, [el.videoWidth, el.videoHeight]); });
    // معدل إطارات الكاميرا/الالتقاط الفعلي (لفحص جودة البث)
    if (el.tagName === "VIDEO" && (t === "camera" || t === "display" || t === "window" || t === "game") && el.requestVideoFrameCallback) { const id = it.id; CAMF[id] = { n: 0, tot: 0, type: t, name: src.name }; const f = (_n, md) => { if (!CAMF[id]) return; CAMF[id].n++; CAMF[id].tot++; if (md && md.captureTime && md.expectedDisplayTime) { const L = CAMF[id].lat || (CAMF[id].lat = []); L.push(md.expectedDisplayTime - md.captureTime); if (L.length > 90) L.shift(); } el.requestVideoFrameCallback(f); }; el.requestVideoFrameCallback(f); }
    if (el.tagName === "IMG") el.addEventListener("load", () => { if (el.naturalWidth) natSet(it.id, [el.naturalWidth, el.naturalHeight]); });
    if (el.tagName === "VIDEO" && s.fx && s.fx.chroma && s.fx.chroma.on) { const c = chromaCanvas(el); if (c) { $hidden.appendChild(el); c.__set(s.fx.chroma); return c; } }
    return el;
  }
  const CAMF = {}, AVS = new Set(); let MICLAT = null, PBOX = {};
  // زمن الكاميرا الحقيقي (من وقت الالتقاط إلى العرض) والمايك — للمزامنة التلقائية في محرك البث فقط
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  if (OUTPUT && AUDIO_HOST) setInterval(() => { let cam = null; for (const id in CAMF) { const c = CAMF[id]; if (c.lat && c.lat.length > 10 && (cam == null || c.type === "camera")) { cam = Math.round(med(c.lat)); if (c.type === "camera") break; } }
    bridge.send("lat", { cam, mic: MICLAT != null ? Math.round(MICLAT) : null }); }, 2000);
  /* اختبار المزامنة: وميض أبيض + نغمة 1kHz في نفس اللحظة (المحرك يسجّل ويقيس الفرق من الملف) */
  function syncTest(d) { if (!OUTPUT) return; const n = Math.max(1, Math.min(60, +d.n || 6)), every = Math.max(500, +d.every || 1000); let ov = document.getElementById("b6sync"); if (!ov) { ov = document.createElement("div"); ov.id = "b6sync"; Object.assign(ov.style, { position: "absolute", inset: "0", background: "#fff", zIndex: "99999", display: "none" }); $stage.appendChild(ov); }
    for (let i = 0; i < n; i++) setTimeout(() => requestAnimationFrame(() => { ov.style.display = "block"; if (acOk && master) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 1000; g.gain.value = .8; o.connect(g); g.connect(master); o.start(); o.stop(AC.currentTime + .12); } setTimeout(() => { ov.style.display = "none"; }, 120); }), i * every);
    setTimeout(() => bridge.send("synctest-done", { n }), n * every + 200); }
  function placeholder(src) { const d = document.createElement("div"); d.className = "ph"; d.textContent = (B6S.SOURCE_TYPES[src.type] || {}).ar || src.type; return d; }
  function pluginUrl(src) { const s = src.settings || {}; const tok = S.overlayToken || Q.get("tok") || "";
    const base = location.origin + "/overlay/" + encodeURIComponent(tok);
    return s.lid ? `${base}?layout=${encodeURIComponent(s.lid)}&only=${encodeURIComponent(s.wid)}&studio=1` : `${base}?layout=studio&only=${encodeURIComponent(s.wid)}&studio=1`; }
  function styleContent(el, src) { const s = src.settings || {};
    if (src.type === "text" && el.classList.contains("txt2")) textStyle(el, s);
    if (VIS[src.type]) { const fx = s.fx || {}; const f = []; if (fx.bright != null && +fx.bright !== 1) f.push(`brightness(${+fx.bright})`); if (fx.contrast != null && +fx.contrast !== 1) f.push(`contrast(${+fx.contrast})`); if (fx.sat != null && +fx.sat !== 1) f.push(`saturate(${+fx.sat})`); if (+fx.sharp > 0) f.push(`url(#b6sharp${Math.min(5, Math.round(+fx.sharp))})`);
      el.style.filter = f.join(" "); const mx = (src.type === "camera" && !!s.mirror) !== !!fx.flipH; el.style.transform = mx || fx.flipV ? `scale(${mx ? -1 : 1},${fx.flipV ? -1 : 1})` : ""; if (el.__set && fx.chroma) el.__set(fx.chroma); }
    if (src.type === "blur") pblurStyle(el, s);
    if (src.type === "bg") { const P = B6S.BG_PRESETS[s.preset] || B6S.BG_PRESETS.aurora; el.style.backgroundImage = s.css || P.css; el.style.animationDuration = (s.speed || 12) + "s"; }
    if (src.type === "browser" || src.type === "plugin") { const bw = +s.bw || 800, bh = +s.bh || 600; el.style.width = bw + "px"; el.style.height = bh + "px"; el.dataset.bw = bw; el.dataset.bh = bh; }
  }
  function layoutItem(box, inner, it, src) {
    Object.assign(box.style, { left: it.x + "px", top: it.y + "px", width: it.w + "px", height: it.h + "px", transform: it.rot ? `rotate(${it.rot}deg)` : "", opacity: it.opacity, display: it.hidden ? "none" : "" });
    if (src && VIS[src.type]) { const fx = (src.settings || {}).fx || {}; box.style.borderRadius = fx.shape === "circle" ? "50%" : fx.shape === "round" ? (+fx.radius || 24) + "px" : ""; let bd = box.querySelector(":scope > .bd");
      if (+fx.borderW > 0) { if (!bd) { bd = document.createElement("div"); bd.className = "bd"; box.appendChild(bd); } Object.assign(bd.style, { border: `${+fx.borderW}px solid ${fx.borderColor || "#ffffff"}`, borderRadius: box.style.borderRadius }); } else if (bd) bd.remove(); }
    const c = it.crop, iw = it.w / Math.max(.1, 1 - c.l - c.r), ih = it.h / Math.max(.1, 1 - c.t - c.b);
    Object.assign(inner.style, { left: -c.l * iw + "px", top: -c.t * ih + "px", width: iw + "px", height: ih + "px" });
    const el = inner.firstChild; if (!el) return;
    if (el.tagName === "IFRAME") { const bw = +el.dataset.bw || iw, bh = +el.dataset.bh || ih; el.style.transform = `scale(${iw / bw},${ih / bh})`; el.style.transformOrigin = "0 0"; }
    else if (el.classList.contains("media")) el.style.objectFit = it.fit === "contain" ? "contain" : it.fit === "cover" ? "cover" : "fill";
    else if (el.classList.contains("txt2")) textFit({ inner }, it);
  }

  /* ---------------- المشاهد ---------------- */
  function sceneEl(sc) { let e = sceneEls.get(sc.id); if (!e) { e = document.createElement("div"); e.className = "scene"; e.dataset.id = sc.id; $stage.appendChild(e); sceneEls.set(sc.id, e); } return e; }
  function render() {
    $stage.style.width = S.canvases[CV].w + "px"; $stage.style.height = S.canvases[CV].h + "px";
    const live = new Set();
    for (const sc of S.scenes) { const se = sceneEl(sc); const items = sc.items[CV] || [];
      items.forEach((it, z) => { const src = S.sources[it.src]; if (!src) return; live.add(it.id);
        let rec = itemEls.get(it.id); const g = sig(src);
        if (!rec || rec.sig !== g) { if (rec) rec.box.remove(); const box = document.createElement("div"); box.className = "item"; box.dataset.id = it.id; const inner = document.createElement("div"); inner.className = "inner"; inner.appendChild(makeContent(src, it)); box.appendChild(inner); rec = { box, inner, sig: g, scene: sc.id, src: src.id }; itemEls.set(it.id, rec); }
        if (rec.box.parentNode !== se) se.appendChild(rec.box); rec.box.style.zIndex = String(z + 1); rec.scene = sc.id;
        const el = rec.inner.firstChild; if (el) styleContent(el, src); layoutItem(rec.box, rec.inner, it, src); }); }
    for (const [id, rec] of itemEls) if (!live.has(id)) { rec.box.remove(); itemEls.delete(id); dropItemAudio(id); }
    clearTimeout(render.gc); render.gc = setTimeout(gcStreams, 3000); if (DEAD.size) camFb(); if (Object.keys(PBOX).length) applyPbox();
    for (const id of [...DEAD]) { const r = REC[id]; if (r && r.waitShow && visibleUse(id)) { r.waitShow = 0; scheduleRecover(id, true); } }
    for (const [id, e] of sceneEls) if (!S.scenes.some((x) => x.id === id)) { e.remove(); sceneEls.delete(id); }
    for (const [id, e] of sceneEls) if (!transitioning) e.style.display = id === program ? "" : "none";
    syncGlobalAudio(); syncPlayback(); syncOwners(); applyFit(); if (MEAS) boundsSoon();
  }
  let transitioning = false;
  function setProgram(id, tr) { if (!sceneEls.has(id) || id === program) { program = id; render(); return; }
    const to = sceneEls.get(id), from = sceneEls.get(program); program = id; syncPlayback(); syncOwners();
    tr = tr || S.transition; const ms = tr.type === "cut" ? 0 : B6S.clamp(+tr.ms || 300, 50, 5000);
    to.style.display = ""; to.style.zIndex = "2"; if (from) from.style.zIndex = "1";
    if (!ms || !from) { for (const [k, e] of sceneEls) e.style.display = k === id ? "" : "none"; to.style.zIndex = ""; bridge.send("program", { id }); return; }
    transitioning = true; const W = S.canvases[CV].w;
    const K = tr.type === "slide" ? [{ transform: `translateX(${W}px)` }, { transform: "translateX(0)" }] : tr.type === "zoom" ? [{ transform: "scale(1.15)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }] : tr.type === "swipe" ? [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }] : [{ opacity: 0 }, { opacity: 1 }];
    const a = to.animate(K, { duration: ms, easing: "cubic-bezier(.4,0,.2,1)" });
    a.onfinish = () => { transitioning = false; for (const [k, e] of sceneEls) { e.style.display = k === program ? "" : "none"; e.style.zIndex = ""; } bridge.send("program", { id: program }); };
  }
  function syncPlayback() { for (const [, rec] of itemEls) { const v = rec.inner.firstChild; if (v && v.tagName === "VIDEO" && !v.srcObject) { if (rec.scene === program) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); } } }

  /* ---------------- الصوت: المكسر (المضيف الصوتي فقط) ---------------- */
  let AC = null, master = null, chans = new Map(), owners = new Set(), elRoutes = new WeakMap(), pcmNode = null;
  // V33.2: صيغة الصوت الجديدة (مع توقيت كرت الصوت) فقط لما البرنامج المثبّت يطلبها — النسخ الأقدم تتوقع ArrayBuffer (ملفات الموقع تتحدث قبل البرنامج)
  const PCMV2 = new URLSearchParams(location.search).get("pcmv") === "2";
  const WORKLETS = `const PCMV2=${PCMV2};
  class Gate extends AudioWorkletProcessor{ static get parameterDescriptors(){ return [{name:"th",defaultValue:-45},{name:"on",defaultValue:0}] }
   constructor(){ super(); this.g=1 }
   process(i,o,p){ const a=i[0], b=o[0]; if(!a||!a.length){ return true } const on=p.on[0]>.5, th=p.th[0]; let s=0,n=0; for(const c of a){ for(let k=0;k<c.length;k++){ s+=c[k]*c[k]; n++ } } const db=10*Math.log10(s/Math.max(1,n)+1e-12);
    const tgt=!on||db>th?1:0; this.g+= (tgt-this.g)*(tgt>this.g?.35:.02); for(let ch=0;ch<b.length;ch++){ const x=a[ch]||a[0], y=b[ch]; for(let k=0;k<y.length;k++) y[k]=x[k]*this.g } return true } }
  registerProcessor("b6-gate",Gate);
  class Tap extends AudioWorkletProcessor{ constructor(){ super(); this.buf=new Int16Array(960*2); this.n=0 }
   process(i){ const a=i[0]; if(!a||!a.length) return true; const L=a[0], R=a[1]||a[0]; for(let k=0;k<L.length;k++){ let l=Math.max(-1,Math.min(1,L[k])), r=Math.max(-1,Math.min(1,R[k])); this.buf[this.n++]=l<0?l*32768:l*32767; this.buf[this.n++]=r<0?r*32768:r*32767;
     if(this.n>=this.buf.length){ if(PCMV2) this.port.postMessage({b:this.buf.buffer,f:currentFrame+k+1},[this.buf.buffer]); else this.port.postMessage(this.buf.buffer,[this.buf.buffer]); this.buf=new Int16Array(960*2); this.n=0 } } return true } }
  registerProcessor("b6-tap",Tap);`;
  let acReady = null, acOk = false;
  function audioInit() { if (!AUDIO_HOST) return Promise.resolve(); return acReady || (acReady = audioInit0()); }
  async function audioInit0() {
    const ctx = new AudioContext({ sampleRate: 48000, latencyHint: "interactive" });
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLETS], { type: "application/javascript" })));
    AC = ctx; acOk = true; master = AC.createGain(); const ma = AC.createAnalyser(); ma.fftSize = 1024; master.connect(ma);
    pcmNode = new AudioWorkletNode(AC, "b6-tap", { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: "explicit" });
    // حماية من القص (Clipping) عند جمع عدة مصادر: محدّد ناعم قبل البث بدل القص الحاد اللي يطلع صوت متكهرب
    const safe = AC.createDynamicsCompressor(); safe.threshold.value = -1.5; safe.knee.value = 1; safe.ratio.value = 20; safe.attack.value = .003; safe.release.value = .12;
    master.connect(safe); safe.connect(pcmNode); pcmNode.port.onmessage = (e) => bridge.send("pcm", e.data);
    chans.set("__master", { an: ma, label: "Master" });
    setInterval(meters, 100); document.addEventListener("click", () => AC.resume(), { once: true }); AC.resume().catch(() => {});
    bridge.send("audio", { ok: true, rate: AC.sampleRate });
  }
  function chan(id, label) {
    let c = chans.get(id); if (c) return c; if (!acOk) return null;
    const input = AC.createGain(), vol = AC.createGain(), gate = new AudioWorkletNode(AC, "b6-gate", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] }), comp = AC.createDynamicsCompressor(), lim = AC.createDynamicsCompressor(), an = AC.createAnalyser(), mute = AC.createGain(), mon = AC.createGain();
    an.fftSize = 1024; lim.threshold.value = -1; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .05; lim.knee.value = 0;
    const dly = AC.createDelay(3); mon.gain.value = 0; input.connect(dly); dly.connect(vol); vol.connect(gate); gate.connect(comp); comp.connect(lim); lim.connect(an); lim.connect(mute); mute.connect(master); lim.connect(mon); mon.connect(AC.destination);
    c = { id, label, input, dly, vol, gate, comp, lim, an, mute, mon, nodes: [] }; chans.set(id, c); applyChan(id); return c;
  }
  // مزامنة يدوية لكل مصدر: القيم السالبة تُطبَّق بتأخير باقي المصادر + تقديم الصوت كله في المحرك (minSrc)
  const minSync = () => Math.min(0, ...Object.values(S.audio || {}).map((a) => +((a && a.sync) || 0)));
  function applyChan(id) { const c = chans.get(id); if (!c || !c.vol || !acOk) return; const a = (S.audio && S.audio[id]) || {}; const t = AC.currentTime;
    const RAW = !!(S.audioSync && S.audioSync.raw);
    if (c.dly) c.dly.delayTime.setTargetAtTime(RAW ? 0 : Math.max(0, Math.min(3, ((+a.sync || 0) - minSync()) / 1000)), t, .08);
    // المراقبة في السماعة مع «صوت الكمبيوتر» = الصوت يرجع يتلقط مرة ثانية (صدى/صوت معدني) — نوقف المراقبة تلقائياً بهالحالة
    const loop = Object.values(S.sources || {}).some((x) => x.type === "desktop" && !x.off);
    c.vol.gain.setTargetAtTime(a.vol == null ? 1 : +a.vol, t, .02); c.mute.gain.setTargetAtTime(a.mute ? 0 : 1, t, .02); c.mon.gain.setTargetAtTime(a.mon && !loop ? 1 : 0, t, .02);
    if (a.mon && loop && !c.__loopWarned) { c.__loopWarned = 1; bridge.send("srcerr", { id, err: "أوقفنا مراقبة هذا المصدر في السماعة لأن «صوت الكمبيوتر» يلتقطها مرة ثانية (صدى). استخدم مراقبة GoXLR/كرت الصوت بدلها." }); }
    c.gate.parameters.get("on").value = a.gate && a.gate.on && !RAW ? 1 : 0; c.gate.parameters.get("th").value = a.gate && a.gate.th != null ? +a.gate.th : -45;
    const cp = a.comp || {}; if (cp.on && !RAW) { c.comp.threshold.value = cp.th != null ? +cp.th : -18; c.comp.ratio.value = cp.ratio || 4; c.comp.attack.value = .006; c.comp.release.value = .06; } else { c.comp.threshold.value = 0; c.comp.ratio.value = 1; }
    if ((a.lim && a.lim.on === false) || RAW) { c.lim.threshold.value = 0; c.lim.ratio.value = 1; } else { c.lim.threshold.value = a.lim && a.lim.th != null ? +a.lim.th : -1; c.lim.ratio.value = 20; } }
  function applyMaster() { if (master && acOk) master.gain.setTargetAtTime(S.audio.master && S.audio.master.vol != null ? +S.audio.master.vol : 1, AC.currentTime, .02); }
  const globalNodes = new Map();
  async function syncGlobalAudio() {
    if (!AUDIO_HOST) return; await audioInit(); applyMaster();
    // الالتقاط (مايك/صوت الكمبيوتر) داخل البرنامج فقط — في المتصفح يفتح نافذة اختيار تحجب الصفحة
    const want = window.b6stage ? Object.values(S.sources).filter((s) => B6S.SOURCE_TYPES[s.type] && B6S.SOURCE_TYPES[s.type].global && !s.off) : [];
    const RAWC = !!(S.audioSync && S.audioSync.raw), seen = new Set();
    for (const src of want) { const dk = (src.type === "mic" || src.type === "desktop") ? src.type + ":" + ((src.settings || {}).deviceId || "default") : src.id; if (seen.has(dk)) { const g0 = globalNodes.get(src.id); if (g0) { try { g0.node.disconnect(); g0.ms.getTracks().forEach((t) => t.stop()); } catch (e) {} globalNodes.delete(src.id); } bridge.send("srcerr", { id: src.id, err: "نفس جهاز الصوت مضاف مرتين — تجاهلنا النسخة الثانية حتى ما يتكرر الصوت" }); continue; } seen.add(dk);
      const k = src.id + "|" + JSON.stringify(src.settings || {}) + "|" + RAWC; const cur = globalNodes.get(src.id); if (cur && cur.k === k) { applyChan(src.id); continue; }
      if (cur) { try { cur.node.disconnect(); cur.ms.getTracks().forEach((t) => t.stop()); } catch (e) {} globalNodes.delete(src.id); }
      const s = src.settings || {}; let ms;
      try {
        if (src.type === "mic") ms = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: s.deviceId ? { exact: s.deviceId } : undefined, noiseSuppression: !!s.ns && !RAWC, echoCancellation: false, autoGainControl: false, channelCount: { ideal: 2 }, sampleRate: { ideal: 48000 } } });
        else { ms = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true }); ms.getVideoTracks().forEach((t) => t.stop()); }
      } catch (e) { bridge.send("srcerr", { id: src.id, err: String(e && e.message || e) }); continue; }
      const c = chan(src.id, src.name); const node = AC.createMediaStreamSource(ms); node.connect(c.input); globalNodes.set(src.id, { k, node, ms });
      if (src.type === "mic") { const tr = ms.getAudioTracks()[0], st = tr && tr.getSettings ? tr.getSettings() : {}; MICLAT = (st.latency ? st.latency * 1000 : 10) + (AC.baseLatency || 0) * 1000 + 10; } }
    for (const [id, g] of globalNodes) if (!want.some((s) => s.id === id)) { try { g.node.disconnect(); g.ms.getTracks().forEach((t) => t.stop()); } catch (e) {} globalNodes.delete(id); }
    for (const id of Object.keys(S.audio || {})) applyChan(id);
    syncOwners();
  }
  // إضافات بطوط ستريم داخل نفس الأصل: نوجّه كل أصوات الإضافة (أليرتات، أصوات، قراءة) إلى قناة في المكسر.
  // نسخة واحدة فقط من كل إضافة تُسمع (المشهد الحالي) — بدون تكرار الأصوات بين المشاهد أو اللوحتين.
  function hookFrame(ifr, src, it) {
    let w; try { w = ifr.contentWindow; void w.document; } catch (e) { return; } // أصل مختلف: يُسمع عبر صوت الكمبيوتر فقط
    const P = w.HTMLMediaElement && w.HTMLMediaElement.prototype; if (!P || P.__b6) return; P.__b6 = 1; const play = P.play;
    P.play = function () { routeEl(this, it.id, src); return play.apply(this, arguments); };
    w.document.querySelectorAll("audio,video").forEach((el) => routeEl(el, it.id, src));
  }
  function routeEl(el, itemId, src) {
    if (!AUDIO_HOST) { el.muted = !(PV_SOUND && !OUTPUT); return; } if (!acOk) { audioInit().then(() => routeEl(el, itemId, src)); return; }
    let r = elRoutes.get(el); if (!r) { try { const n = AC.createMediaElementSource(el), g = AC.createGain(); n.connect(g); g.connect(chan(src.id, src.name).input); r = { g, item: itemId }; elRoutes.set(el, r); } catch (e) { return; } }
    r.g.gain.value = owners.has(itemId) ? 1 : 0;
    (itemAudio.get(itemId) || itemAudio.set(itemId, new Set()).get(itemId)).add(r);
  }
  const itemAudio = new Map();
  function dropItemAudio(id) { const s = itemAudio.get(id); if (s) for (const r of s) r.g.gain.value = 0; itemAudio.delete(id); }
  function syncOwners() {
    owners = new Set(); const seen = new Set();
    const sc = S.scenes.find((x) => x.id === program); for (const it of (sc && sc.items[CV]) || []) { const s = S.sources[it.src]; if (!s || it.hidden) continue; if (seen.has(s.id)) continue; seen.add(s.id); owners.add(it.id); }
    for (const [id, set] of itemAudio) for (const r of set) r.g.gain.value = owners.has(id) ? 1 : 0;
    if (AUDIO_HOST && acOk) for (const [, rec] of itemEls) { const v = rec.inner.firstChild; if (v && v.tagName === "VIDEO" && !v.srcObject && !elRoutes.get(v)) routeEl(v, rec.box.dataset.id, S.sources[rec.src]); }
  }
  function meters() { const out = {}; const buf = new Float32Array(1024);
    for (const [id, c] of chans) { c.an.getFloatTimeDomainData(buf); let pk = 0, s = 0; for (let k = 0; k < buf.length; k++) { const v = Math.abs(buf[k]); if (v > pk) pk = v; s += buf[k] * buf[k]; }
      out[id] = { rms: 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-9), peak: 20 * Math.log10(pk + 1e-9) }; }
    bridge.send("meters", out); avMic(out); }
  // الشخصيات: مستوى صوت المايك (محلياً في مسرح الصوت) + المدخلات والأحداث الواصلة من البرنامج
  function avMic(M) { if (!AVS.size) return; let best = -100; for (const [id, m] of Object.entries(M)) { const s = S.sources[id]; if (s && s.type === "mic" && !(S.audio[id] || {}).mute) best = Math.max(best, m.rms); } avFeed({ mic: Math.max(0, Math.min(1, (best + 48) / 34)) }); }
  function avFeed(e) { for (const el of AVS) { if (!el.isConnected) { if (el.__av) el.__av.stop(); AVS.delete(el); continue; } if (el.__av) el.__av.input(e); } }

  /* ---------------- أوامر البرنامج ---------------- */
  /* ---------------- تعديل سريع أثناء السحب (بدون إعادة بناء المشهد) ---------------- */
  function findItem(id) { for (const sc of S.scenes) for (const k of ["h", "v"]) { const L = sc.items[k] || []; const i = L.findIndex((x) => x.id === id); if (i >= 0) return { L, i, k }; } return null; }
  function patchItem(p) { if (!p || !p.id) return; const f = findItem(p.id); if (!f) return; const it = Object.assign(f.L[f.i], p); if (p.crop) it.crop = { ...it.crop, ...p.crop };
    const rec = itemEls.get(p.id); if (rec && f.k === CV) { const src = S.sources[it.src]; if (src) layoutItem(rec.box, rec.inner, it, src); }
    if (MEAS && (p.w !== undefined || p.h !== undefined || p.crop || p.rot !== undefined)) { const o = rec && rec.last; const key = [it.w, it.h, it.rot, it.crop.l, it.crop.t, it.crop.r, it.crop.b].join(); if (rec) rec.last = key; if (!o || o !== key) boundsSoon(); } }

  /* ---------------- حدود المحتوى المرئي (لمربع التحديد الدقيق) ---------------- */
  // تُقاس فقط في المسرح القابل للتحرير: اتحاد العناصر المرسومة فعلاً داخل الإضافة/المتصفح (والصورة المحتواة) — المساحات الشفافة لا تُحسب.
  // النص يبقى بحجم صندوقه (مثل OBS) لأن تكبيره يغيّر الصندوق لا حجم الخط.
  let BND = {}, bT = 0, bLast = 0, DIRTY = new Set(), dT = 0, MEAS = EDIT, mI = 0; const OBS = new WeakSet();
  function boundsSoon() { if (!MEAS || bT) return; const wait = Math.max(120, 400 - (Date.now() - bLast)); bT = setTimeout(() => { bT = 0; bLast = Date.now(); measureAll(); }, wait); }
  // تغيّر محتوى إضافة واحدة (صف جديد في القائمة…): نقيسها هي فقط، بحد أقصى مرة كل ثانية
  function boundsDirty(id) { if (!MEAS) return; DIRTY.add(id); if (dT) return; dT = setTimeout(() => { dT = 0; const ids = [...DIRTY]; DIRTY.clear(); measureAll(ids); }, 1000); }
  function leafBox(doc, vw, vh) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0, seen = 0; const W = doc.defaultView;
    const all = doc.body ? doc.body.getElementsByTagName("*") : [];
    for (let i = 0; i < all.length && seen < 1500; i++) { const e = all[i]; if (e.children.length && !/^(IMG|SVG|CANVAS|VIDEO)$/i.test(e.tagName)) continue; seen++;
      const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1 || q.right <= 0 || q.bottom <= 0 || q.left >= vw || q.top >= vh) continue;
      if (n && q.left >= x0 && q.top >= y0 && q.right <= x1 && q.bottom <= y1) continue; // داخل الحدود الحالية: لا حاجة لفحص الأنماط
      const cs = W.getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
      x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); n++; }
    return n ? [Math.max(0, x0) / vw, Math.max(0, y0) / vh, Math.min(vw, x1) / vw, Math.min(vh, y1) / vh] : null; }
  function measure(rec, it) { const el = rec.inner.firstChild; if (!el) return null; let f = null;
    if (el.tagName === "IFRAME") { try { const d = el.contentDocument; if (!d || !d.body) return null; f = leafBox(d, +el.dataset.bw || d.defaultView.innerWidth, +el.dataset.bh || d.defaultView.innerHeight); } catch (e) { return null; } }
    else if (el.tagName === "IMG" && it.fit === "contain" && el.naturalWidth) { const r = fitRect(el.naturalWidth, el.naturalHeight, 1000, 1000, "contain"); f = [r.x / 1000, r.y / 1000, (r.x + r.w) / 1000, (r.y + r.h) / 1000]; }
    if (!f) return null; const c = it.crop, cw = Math.max(.1, 1 - c.l - c.r), ch = Math.max(.1, 1 - c.t - c.b), cl = (v) => Math.max(0, Math.min(1, v));
    const u = [cl((f[0] - c.l) / cw), cl((f[1] - c.t) / ch), cl((f[2] - c.l) / cw), cl((f[3] - c.t) / ch)]; if (u[2] - u[0] < .005 || u[3] - u[1] < .005) return null;
    return u.map((v) => Math.round(v * 1000) / 1000); }
  const fitRect = (nw, nh, W, H, m) => B6S.fitRect(nw, nh, W, H, m);
  function measureAll(only) { if (!MEAS) return; const out = {}, sc = S.scenes.find((x) => x.id === program); let ch = false;
    for (const it of (sc && sc.items[CV]) || []) { const rec = itemEls.get(it.id); if (!rec) continue; if (only && !only.includes(it.id) && BND[it.id]) { out[it.id] = BND[it.id]; continue; } const u = measure(rec, it) || [0, 0, 1, 1];
      const p = BND[it.id]; if (!p || u.some((v, i) => Math.abs(v - p[i]) > .002)) ch = true; out[it.id] = u; }
    if (ch || Object.keys(out).length !== Object.keys(BND).length) { BND = out; bridge.send("bounds", out); } }
  if (EDIT) mI = setInterval(measureAll, 4000); // احتياط للحركات التي لا تغيّر عناصر الصفحة
  function watchFrame(f, itemId) { if (OBS.has(f)) return; try { const d = f.contentDocument; new MutationObserver(() => boundsDirty(itemId)).observe(d.body || d.documentElement, { childList: true, subtree: true }); OBS.add(f); } catch (e) {} }
  // وضع الأجهزة الضعيفة: المعاينة صور من محرك البث نفسه، فنطلب منه قياس الحدود (قراءة فقط — لا يغيّر الصورة)
  function setMeasure(on) { on = !!on || EDIT; if (on === MEAS) return; MEAS = on; clearInterval(mI); mI = 0; if (on) { mI = setInterval(measureAll, 4000); for (const [id, rec] of itemEls) { const f = rec.inner.firstChild; if (f && f.tagName === "IFRAME") watchFrame(f, id); } BND = {}; boundsSoon(); } }
  function frameReady(f, itemId) { if (MEAS) { watchFrame(f, itemId); boundsSoon(); setTimeout(boundsSoon, 1500); }
    if (!OUTPUT) hookDemo(f); }

  /* ---------------- المعاينة التجريبية واختبار الإضافات (المعاينة فقط) ---------------- */
  const hooks = () => { const L = []; for (const [, rec] of itemEls) { const f = rec.inner.firstChild; if (f && f.tagName === "IFRAME") { try { const h = f.contentWindow.__b6ov; if (h) L.push(h); } catch (e) {} } } return L; };
  function hookDemo(f, tries) { if (OUTPUT || !window.B6Demo) return; let h; try { h = f.contentWindow.__b6ov; } catch (e) { return; }
    if (!h) { if ((tries || 0) < 40) setTimeout(() => hookDemo(f, (tries || 0) + 1), 200); return; }
    h.after = (m) => window.B6Demo.after(h, m); if (DEMO) { window.B6Demo.fill(h); setTimeout(() => DEMO && window.B6Demo.fill(h), 1500); } }
  function setDemo(on) { if (OUTPUT) return; on = !!on; if (on === DEMO) return; DEMO = on;
    for (const [, rec] of itemEls) { const f = rec.inner.firstChild; if (!f || f.tagName !== "IFRAME") continue; if (on) hookDemo(f); else { try { if (f.contentWindow.__b6ov && f.contentWindow.__b6ov.__demo) f.src = f.src; } catch (e) {} } } }
  function setPvq(q) { if (OUTPUT || !q) return; const n = { fps: Math.max(10, Math.min(60, +q.fps || 60)), maxW: Math.max(320, Math.min(3840, +q.maxW || 3840)) }; if (n.fps === PVQ.fps && n.maxW === PVQ.maxW) return; PVQ = n;
    for (const [id, rec] of itemEls) { const v = rec.inner.firstChild; if (v && v.tagName === "VIDEO" && v.srcObject) { rec.box.remove(); itemEls.delete(id); } }
    for (const [, p] of streams) p.then((ms) => ms.getTracks().forEach((t) => t.stop())).catch(() => {}); streams.clear(); render(); }

  /* ---------------- حارس الحجم: لو صغّر النظام نافذة المسرح عن حجم اللوحة نحافظ على النسبة بدل التمدد ---------------- */
  let FITK = 1;
  function applyFit() { if (!window.b6stage) return; const W = S.canvases[CV].w, H = S.canvases[CV].h, iw = window.innerWidth, ih = window.innerHeight; if (!iw || !ih) return;
    const k = iw + 1 < W || ih + 1 < H ? Math.min(iw / W, ih / H) : 1; if (Math.abs(k - FITK) < .0005) return; FITK = k;
    $stage.style.transformOrigin = "0 0"; $stage.style.transform = k < 1 ? `scale(${k})` : ""; bridge.send("fit", { k, vw: iw, vh: ih, w: W, h: H }); }
  window.addEventListener("resize", applyFit);

  // تجمّد الصورة: مصدر ظاهر وبثه «حي» لكن ما وصل منه ولا إطار 8 ثواني متتالية.
  // V31.2: كان يقارن عدّاد الإطارات اللي يتصفّر كل ثانية (لقياس الأداء) — مع كاميرا ثابتة 30fps يطلع نفس الرقم كل ثانية
  // فيحسبها «متجمدة» ويعيد تشغيلها كل ~5 ثواني (الفصل والرجوع المتكرر). الحين عدّاد إجمالي ما يتصفّر أبداً.
  const STALL = {}; if (OUTPUT) setInterval(() => { for (const id in CAMF) { const rec = itemEls.get(id); if (!rec) { delete STALL[id]; continue; } const c = CAMF[id], seen = c.seenTot !== c.tot; c.seenTot = c.tot;
      const v = rec.inner.firstChild, tr = v && v.srcObject && v.srcObject.getVideoTracks && v.srcObject.getVideoTracks()[0], waiting = !tr || tr.readyState !== "live" || !v.videoWidth;
      if (seen || waiting || rec.box.style.display === "none" || document.hidden) { if (STALL[id] && STALL[id].noted) recNote(rec.src, "resumed", { type: c.type }); delete STALL[id]; continue; } const st = STALL[id] = STALL[id] || { s: 0 }; st.s++;
      if (st.s === 8) { const src = S.sources[rec.src]; if (!src) continue; if (src.type === "camera") { const k = [...streams.keys()].find((k) => k.startsWith("camera:" + ((src.settings || {}).deviceId || "") + ":")); if (k && autoOk(src.id)) streamDead(k, src.id, "frozen"); else if (!st.noted) { st.noted = 1; recNote(src.id, "frozen", { type: src.type }); } if (st.noted) continue; delete STALL[id]; }
        else { st.noted = 1; recNote(src.id, "frozen", { type: src.type }); } } } }, 1000);
  // حالة كل كاميرا (الدقة والإطارات الفعلية، المدعوم من الجهاز، سجل الانقطاعات) — لخصائص المصدر وفحص الصحة
  if (OUTPUT) setInterval(() => { const out = {}; for (const src of Object.values(S.sources || {})) { if (src.type !== "camera") continue; let tr = null, fps = null;
      let used = false; for (const [id, rec] of itemEls) if (rec.src === src.id) { used = true; const v = rec.inner.firstChild; tr = tr || (v && v.srcObject && v.srcObject.getVideoTracks && v.srcObject.getVideoTracks()[0]); if (CAMF[id]) fps = CAMF[id].fpsLast; } if (!used && !DEAD.has(src.id)) continue;
      let set = null, cap = null; try { if (tr) { const g = tr.getSettings(); set = { w: g.width, h: g.height, fps: g.frameRate ? Math.round(g.frameRate) : null, label: tr.label }; const c = tr.getCapabilities ? tr.getCapabilities() : null; if (c) cap = { w: c.width && c.width.max, h: c.height && c.height.max, fps: c.frameRate && Math.round(c.frameRate.max) }; } } catch (e) {}
      out[src.id] = { state: DEAD.has(src.id) ? (REC[src.id] && REC[src.id].gaveUp ? "lost" : REC[src.id] && REC[src.id].waitShow ? "hidden-lost" : "recovering") : tr && tr.readyState === "live" ? (tr.muted ? "nosignal" : "live") : "off", set, cap, fps, log: (CLOG[src.id] || []).slice(-5), err: REC[src.id] && REC[src.id].err || null }; }
    if (Object.keys(out).length) bridge.send("camstat", out); }, 2000);
  /* ---------------- قياس الأداء الحقيقي: إطارات الرسم وتأخير معالجة الإضافات ---------------- */
  if (OUTPUT || EDIT || ROLE === "preview") { let fr = 0, lagMax = 0, lagSum = 0, lagN = 0, last = performance.now();
    const raf = () => { fr++; requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    setInterval(() => { const now = performance.now(), lag = Math.max(0, now - last - 50); last = now; lagSum += lag; lagN++; if (lag > lagMax) lagMax = lag; }, 50);
    setInterval(() => { const cams = []; for (const id in CAMF) { if (!itemEls.has(id)) { delete CAMF[id]; continue; } cams.push({ id, type: CAMF[id].type, name: CAMF[id].name, fps: CAMF[id].n }); CAMF[id].fpsLast = CAMF[id].n; CAMF[id].n = 0; }
      bridge.send("perf", { fps: fr, lagMax: Math.round(lagMax), lagAvg: Math.round(lagSum / Math.max(1, lagN)), items: itemEls.size, cams }); fr = 0; lagMax = 0; lagSum = 0; lagN = 0; }, 1000); }

  /* ---------------- V31 الخصوصية: منطقة تغبيش + تغبيش تلقائي للمعلومات الشخصية المكتشفة محلياً ---------------- */
  function pblurStyle(el, s) { const k = Math.max(2, Math.min(120, +s.strength || 28)), m = s.mode || "blur";
    el.style.backdropFilter = el.style.webkitBackdropFilter = m === "blur" ? `blur(${k}px) saturate(.9)` : "";
    el.style.background = m === "solid" ? (s.color || "#0b0f19") : m === "image" && (s.path || s.url) ? `center/cover no-repeat url("${fileUrl(s)}")` : m === "blur" ? "rgba(10,14,25,.08)" : "";
    el.style.borderRadius = (+s.radius || 0) + "px"; }
  const pbCfg = () => (S.privacy && S.privacy.auto) || {};
  function applyPbox() { for (const [id, rec] of itemEls) { const L = PBOX[rec.src] || [], f = findItem(id); let ov = rec.inner.querySelector(":scope > .pbov");
      if (!L.length || !f) { if (ov) ov.remove(); continue; } if (!ov) { ov = document.createElement("div"); ov.className = "pbov"; rec.inner.appendChild(ov); }
      const it = f.L[f.i], el = rec.inner.firstChild, iw = parseFloat(rec.inner.style.width) || it.w, ih = parseFloat(rec.inner.style.height) || it.h, nw = (el && el.videoWidth) || iw, nh = (el && el.videoHeight) || ih;
      const r = it.fit === "contain" || it.fit === "cover" ? B6S.fitRect(nw, nh, iw, ih, it.fit) : { x: 0, y: 0, w: iw, h: ih }, k = Math.max(6, Math.min(80, +pbCfg().strength || 26));
      ov.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;pointer-events:none;z-index:5`;
      ov.innerHTML = L.map((b) => `<i style="position:absolute;left:${(b.x * 100).toFixed(3)}%;top:${(b.y * 100).toFixed(3)}%;width:${(b.w * 100).toFixed(3)}%;height:${(b.h * 100).toFixed(3)}%;border-radius:6px;backdrop-filter:blur(${k}px);-webkit-backdrop-filter:blur(${k}px);background:rgba(8,12,22,.35)"></i>`).join(""); } }
  // قراءة النص من إطار المصدر تتم محلياً في البرنامج (Windows OCR) — ما تطلع أي صورة من الجهاز
  const ocrBusy = {}, OCR_TYPES = { display: 1, window: 1, game: 1, camera: 1 };
  function ocrTick() { const c = pbCfg(); if (!c.on) { if (Object.keys(PBOX).length) { PBOX = {}; applyPbox(); } return; }
    const done = new Set(); for (const [, rec] of itemEls) { const src = S.sources[rec.src]; if (!src || !OCR_TYPES[src.type] || done.has(src.id) || ocrBusy[src.id]) continue; if (src.type === "camera" && !c.cam) continue; if (rec.box.style.display === "none") continue;
      const v = rec.inner.firstChild; if (!v || v.tagName !== "VIDEO" || !v.videoWidth) continue; done.add(src.id);
      const k = Math.min(1, 1920 / v.videoWidth), cw = Math.round(v.videoWidth * k), ch = Math.round(v.videoHeight * k), cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; cv.getContext("2d").drawImage(v, 0, 0, cw, ch);
      ocrBusy[src.id] = Date.now(); cv.toBlob((b) => { if (!b) { ocrBusy[src.id] = 0; return; } b.arrayBuffer().then((ab) => bridge.send("ocr", { src: src.id, w: cw, h: ch, png: new Uint8Array(ab) })); }, "image/png"); }
    for (const id in ocrBusy) if (ocrBusy[id] && Date.now() - ocrBusy[id] > 8000) ocrBusy[id] = 0; }
  if (OUTPUT && AUDIO_HOST) setInterval(ocrTick, 1200);
  bridge.on((t, d) => {
    if (t === "avin") { if (!(AUDIO_HOST && OUTPUT && d && d.mic != null)) avFeed(d || {}); else avFeed({ ...d, mic: undefined }); return; }
    if (t === "avev") { for (const el of AVS) if (el.__av) el.__av.event(d && d.kind); return; }
    if (t === "pbox") { PBOX = (d && d.boxes) || {}; if (d && d.src) ocrBusy[d.src] = 0; applyPbox(); return; }
    if (t === "state") { S = B6S.normState(d.state); S.overlayToken = d.overlayToken || S.overlayToken; if (program == null || !S.scenes.some((x) => x.id === program)) program = d.program || S.program; render(); }
    else if (t === "program") setProgram(d.id, d.transition);
    else if (t === "audio") { S.audio = d; for (const id of Object.keys(d)) applyChan(id); applyMaster(); }
    else if (t === "xf") { (Array.isArray(d) ? d : [d]).forEach(patchItem); }
    else if (t === "demo") setDemo(d && d.on);
    else if (t === "test") { if (!OUTPUT) for (const h of hooks()) window.B6Demo.test(h, d && d.kind); }
    else if (t === "alert") { if (!OUTPUT && d && Array.isArray(d.items) && d.items.length) for (const h of hooks()) h.feed({ t: "alert", items: d.items }); }
    else if (t === "pvcfg") setPvq(d);
    else if (t === "sound") { if (!OUTPUT) { PV_SOUND = !!(d && d.on); for (const [, rec] of itemEls) { const f = rec.inner.firstChild; if (f && f.tagName === "IFRAME") { try { f.contentDocument.querySelectorAll("audio,video").forEach((e) => { e.muted = !PV_SOUND; }); } catch (e) {} } } } }
    else if (t === "measure") measureAll();
    else if (t === "measure-on") setMeasure(d && d.on);
    else if (t === "synctest") syncTest(d || {});
    else if (t === "probe") requestAnimationFrame(() => requestAnimationFrame(() => bridge.send("probe", { id: d && d.id })));
    else if (t === "restartSource") { if (d && d.id) restartSource(d.id); }
    else if (t === "reloadSource") { for (const [, rec] of itemEls) if (rec.src === d.id) { const f = rec.inner.firstChild; if (f && f.tagName === "IFRAME") f.src = f.src; } }
  });
  window.B6Stage = { get state() { return S; }, get recovery() { return { rec: JSON.parse(JSON.stringify(REC, (k, v) => k === "t" ? undefined : v)), dead: [...DEAD], streams: [...streams.keys()] }; }, restartSource, get program() { return program; }, setProgram, render, chans, owners: () => owners, audioCtx: () => AC, get bounds() { return BND; }, get demo() { return DEMO; }, output: OUTPUT, measureAll };
  bridge.send("ready", { canvas: CV, role: ROLE, audio: AUDIO_HOST });
})();
