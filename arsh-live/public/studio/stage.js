/* B6O6 STUDIO — المسرح (Stage): يركّب المشهد بالحجم الحقيقي للوحة. البرنامج يلتقط صورته للبث/التسجيل،
   ومسرح «المضيف الصوتي» يجمع الأصوات (مايك، صوت الكمبيوتر، الفيديوهات، إضافات بطوط ستريم) في مكسر واحد. */
(function () {
  const Q = new URLSearchParams(location.search);
  const CV = Q.get("canvas") === "v" ? "v" : "h", ROLE = Q.get("role") || "program", AUDIO_HOST = Q.get("audio") === "1";
  const $stage = document.getElementById("stage"), $hidden = document.getElementById("hidden");
  const bridge = window.b6stage || {
    send: (t, d) => { try { parent.postMessage({ b6stage: 1, canvas: CV, role: ROLE, t, d }, "*"); } catch (e) {} },
    on: (cb) => window.addEventListener("message", (e) => { const m = e.data; if (m && m.b6studio) cb(m.t, m.d); }),
  };
  let S = B6S.normState(null), program = null, sceneEls = new Map(), itemEls = new Map(), streams = new Map();
  const log = (...a) => { try { bridge.send("log", a.map(String).join(" ")); } catch (e) {} };

  /* ---------------- الوسائط (كاميرا/شاشة/نافذة) — بث واحد لكل مصدر مهما تكرر ---------------- */
  function streamFor(src) {
    const s = src.settings || {}, key = src.type + ":" + (s.deviceId || s.sourceId || "") + ":" + (s.res || "");
    if (streams.has(key)) return streams.get(key);
    let p;
    if (!window.b6stage) p = Promise.reject(new Error("يحتاج برنامج B6O6 Studio")); // في المتصفح: لا نطلب كاميرا/شاشة (معاينة فقط)
    else if (src.type === "camera") { const [w, h] = String(s.res || "1920x1080").split("x").map(Number);
      p = navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: s.deviceId ? { exact: s.deviceId } : undefined, width: { ideal: w || 1920 }, height: { ideal: h || 1080 }, frameRate: { ideal: +s.fps || 30 } } }); }
    else if (src.type === "display" || src.type === "window" || src.type === "game") {
      if (!s.sourceId) p = Promise.reject(new Error("no source"));
      else p = navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: s.sourceId, maxWidth: 3840, maxHeight: 2160, maxFrameRate: +s.fps || 60 } } });
    } else p = Promise.reject(new Error("type"));
    p = p.catch((e) => { streams.delete(key); bridge.send("srcerr", { id: src.id, err: String(e && e.message || e) }); throw e; });
    streams.set(key, p); return p;
  }
  const fileUrl = (s) => s.url || (s.path ? "b6o6file:///" + encodeURI(String(s.path).replace(/\\/g, "/")).replace(/^\/+/, "") : "");

  /* ---------------- عناصر المصادر ---------------- */
  function sig(src) { const s = src.settings || {}; return src.type + "|" + JSON.stringify(src.type === "text" ? {} : { u: s.url, p: s.path, d: s.deviceId, i: s.sourceId, r: s.res, w: s.bw, h: s.bh, wid: s.wid, lid: s.lid, pw: s.pw, bg: s.preset }); }
  function makeContent(src, it) {
    const s = src.settings || {}, t = src.type; let el;
    if (t === "camera" || t === "display" || t === "window" || t === "game") {
      el = document.createElement("video"); el.autoplay = true; el.muted = true; el.playsInline = true; el.className = "media";
      streamFor(src).then((ms) => { el.srcObject = ms; el.play().catch(() => {}); }).catch(() => { el.replaceWith(placeholder(src)); });
    } else if (t === "image" || t === "gif") { el = document.createElement("img"); el.className = "media"; el.src = fileUrl(s); el.draggable = false; }
    else if (t === "video") { el = document.createElement("video"); el.className = "media"; el.crossOrigin = "anonymous"; el.loop = s.loop !== false; el.playsInline = true; el.muted = !AUDIO_HOST; el.src = fileUrl(s); }
    else if (t === "text") { el = document.createElement("div"); el.className = "txt"; }
    else if (t === "bg") { el = document.createElement("div"); el.className = "bgfx"; }
    else if (t === "browser" || t === "plugin") {
      el = document.createElement("iframe"); el.className = "frame"; el.setAttribute("allow", "autoplay"); el.setAttribute("scrolling", "no");
      el.src = src.type === "plugin" ? pluginUrl(src) : s.url || "about:blank";
      el.addEventListener("load", () => hookFrame(el, src, it));
    } else el = placeholder(src);
    return el;
  }
  function placeholder(src) { const d = document.createElement("div"); d.className = "ph"; d.textContent = (B6S.SOURCE_TYPES[src.type] || {}).ar || src.type; return d; }
  function pluginUrl(src) { const s = src.settings || {}; const tok = S.overlayToken || Q.get("tok") || "";
    const base = location.origin + "/overlay/" + encodeURIComponent(tok);
    return s.lid ? `${base}?layout=${encodeURIComponent(s.lid)}&only=${encodeURIComponent(s.wid)}&studio=1` : `${base}?layout=studio&only=${encodeURIComponent(s.wid)}&studio=1`; }
  function styleContent(el, src) { const s = src.settings || {};
    if (src.type === "text") { el.textContent = s.text || ""; Object.assign(el.style, { fontFamily: s.font || "Alexandria, Tajawal, sans-serif", fontSize: (s.size || 64) + "px", fontWeight: s.weight || 800, color: s.color || "#fff", textAlign: s.align || "center",
      background: s.bg ? s.bg : "transparent", WebkitTextStroke: s.stroke ? `${s.strokeW || 2}px ${s.stroke}` : "", textShadow: s.shadow ? "0 4px 18px rgba(0,0,0,.6)" : "", direction: "auto", lineHeight: 1.25 }); }
    if (src.type === "bg") { const P = B6S.BG_PRESETS[s.preset] || B6S.BG_PRESETS.aurora; el.style.backgroundImage = s.css || P.css; el.style.animationDuration = (s.speed || 12) + "s"; }
    if (src.type === "camera") el.style.transform = s.mirror ? "scaleX(-1)" : "";
    if (src.type === "browser" || src.type === "plugin") { const bw = +s.bw || 800, bh = +s.bh || 600; el.style.width = bw + "px"; el.style.height = bh + "px"; el.dataset.bw = bw; el.dataset.bh = bh; }
  }
  function layoutItem(box, inner, it, src) {
    Object.assign(box.style, { left: it.x + "px", top: it.y + "px", width: it.w + "px", height: it.h + "px", transform: it.rot ? `rotate(${it.rot}deg)` : "", opacity: it.opacity, display: it.hidden ? "none" : "" });
    const c = it.crop, iw = it.w / Math.max(.1, 1 - c.l - c.r), ih = it.h / Math.max(.1, 1 - c.t - c.b);
    Object.assign(inner.style, { left: -c.l * iw + "px", top: -c.t * ih + "px", width: iw + "px", height: ih + "px" });
    const el = inner.firstChild; if (!el) return;
    if (el.tagName === "IFRAME") { const bw = +el.dataset.bw || iw, bh = +el.dataset.bh || ih; el.style.transform = `scale(${iw / bw},${ih / bh})`; el.style.transformOrigin = "0 0"; }
    else if (el.classList.contains("media")) el.style.objectFit = it.fit === "contain" ? "contain" : it.fit === "cover" ? "cover" : "fill";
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
    for (const [id, e] of sceneEls) if (!S.scenes.some((x) => x.id === id)) { e.remove(); sceneEls.delete(id); }
    for (const [id, e] of sceneEls) if (!transitioning) e.style.display = id === program ? "" : "none";
    syncGlobalAudio(); syncPlayback(); syncOwners();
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
  const WORKLETS = `
  class Gate extends AudioWorkletProcessor{ static get parameterDescriptors(){ return [{name:"th",defaultValue:-45},{name:"on",defaultValue:0}] }
   constructor(){ super(); this.g=1 }
   process(i,o,p){ const a=i[0], b=o[0]; if(!a||!a.length){ return true } const on=p.on[0]>.5, th=p.th[0]; let s=0,n=0; for(const c of a){ for(let k=0;k<c.length;k++){ s+=c[k]*c[k]; n++ } } const db=10*Math.log10(s/Math.max(1,n)+1e-12);
    const tgt=!on||db>th?1:0; this.g+= (tgt-this.g)*(tgt>this.g?.35:.02); for(let ch=0;ch<b.length;ch++){ const x=a[ch]||a[0], y=b[ch]; for(let k=0;k<y.length;k++) y[k]=x[k]*this.g } return true } }
  registerProcessor("b6-gate",Gate);
  class Tap extends AudioWorkletProcessor{ constructor(){ super(); this.buf=new Int16Array(4800*2); this.n=0 }
   process(i){ const a=i[0]; if(!a||!a.length) return true; const L=a[0], R=a[1]||a[0]; for(let k=0;k<L.length;k++){ let l=Math.max(-1,Math.min(1,L[k])), r=Math.max(-1,Math.min(1,R[k])); this.buf[this.n++]=l<0?l*32768:l*32767; this.buf[this.n++]=r<0?r*32768:r*32767;
     if(this.n>=this.buf.length){ this.port.postMessage(this.buf.buffer,[this.buf.buffer]); this.buf=new Int16Array(4800*2); this.n=0 } } return true } }
  registerProcessor("b6-tap",Tap);`;
  let acReady = null, acOk = false;
  function audioInit() { if (!AUDIO_HOST) return Promise.resolve(); return acReady || (acReady = audioInit0()); }
  async function audioInit0() {
    const ctx = new AudioContext({ sampleRate: 48000, latencyHint: "interactive" });
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLETS], { type: "application/javascript" })));
    AC = ctx; acOk = true; master = AC.createGain(); const ma = AC.createAnalyser(); ma.fftSize = 1024; master.connect(ma);
    pcmNode = new AudioWorkletNode(AC, "b6-tap", { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: "explicit" });
    master.connect(pcmNode); pcmNode.port.onmessage = (e) => bridge.send("pcm", e.data);
    chans.set("__master", { an: ma, label: "Master" });
    setInterval(meters, 100); document.addEventListener("click", () => AC.resume(), { once: true }); AC.resume().catch(() => {});
    bridge.send("audio", { ok: true, rate: AC.sampleRate });
  }
  function chan(id, label) {
    let c = chans.get(id); if (c) return c; if (!acOk) return null;
    const input = AC.createGain(), vol = AC.createGain(), gate = new AudioWorkletNode(AC, "b6-gate", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] }), comp = AC.createDynamicsCompressor(), lim = AC.createDynamicsCompressor(), an = AC.createAnalyser(), mute = AC.createGain(), mon = AC.createGain();
    an.fftSize = 1024; lim.threshold.value = -1; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .05; lim.knee.value = 0;
    mon.gain.value = 0; input.connect(vol); vol.connect(gate); gate.connect(comp); comp.connect(lim); lim.connect(an); lim.connect(mute); mute.connect(master); lim.connect(mon); mon.connect(AC.destination);
    c = { id, label, input, vol, gate, comp, lim, an, mute, mon, nodes: [] }; chans.set(id, c); applyChan(id); return c;
  }
  function applyChan(id) { const c = chans.get(id); if (!c || !c.vol || !acOk) return; const a = (S.audio && S.audio[id]) || {}; const t = AC.currentTime;
    c.vol.gain.setTargetAtTime(a.vol == null ? 1 : +a.vol, t, .02); c.mute.gain.setTargetAtTime(a.mute ? 0 : 1, t, .02); c.mon.gain.setTargetAtTime(a.mon ? 1 : 0, t, .02);
    c.gate.parameters.get("on").value = a.gate && a.gate.on ? 1 : 0; c.gate.parameters.get("th").value = a.gate && a.gate.th != null ? +a.gate.th : -45;
    const cp = a.comp || {}; if (cp.on) { c.comp.threshold.value = cp.th != null ? +cp.th : -18; c.comp.ratio.value = cp.ratio || 4; c.comp.attack.value = .006; c.comp.release.value = .06; } else { c.comp.threshold.value = 0; c.comp.ratio.value = 1; }
    if (a.lim && a.lim.on === false) { c.lim.threshold.value = 0; c.lim.ratio.value = 1; } else { c.lim.threshold.value = a.lim && a.lim.th != null ? +a.lim.th : -1; c.lim.ratio.value = 20; } }
  function applyMaster() { if (master && acOk) master.gain.setTargetAtTime(S.audio.master && S.audio.master.vol != null ? +S.audio.master.vol : 1, AC.currentTime, .02); }
  const globalNodes = new Map();
  async function syncGlobalAudio() {
    if (!AUDIO_HOST) return; await audioInit(); applyMaster();
    // الالتقاط (مايك/صوت الكمبيوتر) داخل البرنامج فقط — في المتصفح يفتح نافذة اختيار تحجب الصفحة
    const want = window.b6stage ? Object.values(S.sources).filter((s) => B6S.SOURCE_TYPES[s.type] && B6S.SOURCE_TYPES[s.type].global && !s.off) : [];
    for (const src of want) { const k = src.id + "|" + JSON.stringify(src.settings || {}); const cur = globalNodes.get(src.id); if (cur && cur.k === k) { applyChan(src.id); continue; }
      if (cur) { try { cur.node.disconnect(); cur.ms.getTracks().forEach((t) => t.stop()); } catch (e) {} globalNodes.delete(src.id); }
      const s = src.settings || {}; let ms;
      try {
        if (src.type === "mic") ms = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: s.deviceId ? { exact: s.deviceId } : undefined, noiseSuppression: !!s.ns, echoCancellation: false, autoGainControl: false, channelCount: 2 } });
        else { ms = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true }); ms.getVideoTracks().forEach((t) => t.stop()); }
      } catch (e) { bridge.send("srcerr", { id: src.id, err: String(e && e.message || e) }); continue; }
      const c = chan(src.id, src.name); const node = AC.createMediaStreamSource(ms); node.connect(c.input); globalNodes.set(src.id, { k, node, ms }); }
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
    if (!AUDIO_HOST) { el.muted = true; return; } if (!acOk) { audioInit().then(() => routeEl(el, itemId, src)); return; }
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
    bridge.send("meters", out); }

  /* ---------------- أوامر البرنامج ---------------- */
  bridge.on((t, d) => {
    if (t === "state") { S = B6S.normState(d.state); S.overlayToken = d.overlayToken || S.overlayToken; if (program == null || !S.scenes.some((x) => x.id === program)) program = d.program || S.program; render(); }
    else if (t === "program") setProgram(d.id, d.transition);
    else if (t === "audio") { S.audio = d; for (const id of Object.keys(d)) applyChan(id); applyMaster(); }
    else if (t === "reloadSource") { for (const [, rec] of itemEls) if (rec.src === d.id) { const f = rec.inner.firstChild; if (f && f.tagName === "IFRAME") f.src = f.src; } }
  });
  window.B6Stage = { get state() { return S; }, get program() { return program; }, setProgram, render, chans, owners: () => owners, audioCtx: () => AC };
  bridge.send("ready", { canvas: CV, role: ROLE, audio: AUDIO_HOST });
})();
