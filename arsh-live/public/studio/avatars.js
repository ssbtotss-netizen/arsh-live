/* B6O6 STUDIO — B6O6 AVATARS: شخصيات تفاعلية أصلية (تصميم بطوط ستريم) مرسومة SVG وتتحرك فعلياً
   تتفاعل مع: الكيبورد (اليد اليسار تكتب)، WASD والمسافة، الماوس (اليد اليمين + ميلان الرأس)، صوت المايك (الفم)، الدعم (احتفال).
   لا تُسجَّل أي ضغطات: يوصل فقط «كم ضغطة» و«نوعها» (حروف/اتجاه/مسافة) — بدون محتوى. */
(function (G) {
  "use strict";
  const SK = { a: "#f1c7a3", b: "#d9a27c", c: "#b47a55", d: "#8a5a3b" };
  // كل شخصية: اسم، مجموعة، ألوان افتراضية، ودوال رسم أجزائها (خلف الرأس، الرأس، فوق الرأس، الجسم)
  const CH = {
    gamer: { ar: "قيمر محترف", g: "شباب", hair: "#1f2937", cloth: "#2563eb", eye: "#3b2f2f", skin: SK.b, headset: true,
      back: (c) => `<path d="M140 250 q60-40 120 0 v40 h-120z" fill="${c.cloth}" opacity=".6"/>`,
      top: (c) => `<path d="M138 150 q2-58 62-62 q60 4 62 62 q-14-26-36-30 q-8 14-30 12 q-26-2-34-16 q-14 10-24 34z" fill="${c.hair}"/>`,
      body: (c) => `<path d="M110 330 q8-70 90-74 q82 4 90 74z" fill="${c.cloth}"/><path d="M175 258 l25 26 l25-26" fill="none" stroke="#fff" stroke-width="5" opacity=".8"/><circle cx="200" cy="300" r="10" fill="#ffd166"/>` },
    ninja: { ar: "نينجا", g: "شباب", hair: "#111827", cloth: "#1f2937", eye: "#e5e7eb", skin: SK.c, mask: true,
      top: (c) => `<path d="M134 170 q0-82 66-84 q66 2 66 84 q-10-46-66-48 q-56 2-66 48z" fill="${c.hair}"/><rect x="134" y="138" width="132" height="14" rx="6" fill="#dc2626"/><path d="M262 144 l30 -8 l-6 14 l14 6 l-34 2z" fill="#dc2626"/>`,
      front: (c) => `<path d="M138 182 q62 30 124 0 v26 q-62 52-124 0z" fill="${c.hair}"/>`,
      body: (c) => `<path d="M110 330 q8-70 90-74 q82 4 90 74z" fill="${c.cloth}"/><path d="M150 268 l100 50" stroke="#dc2626" stroke-width="10" opacity=".85"/>` },
    robot: { ar: "روبوت", g: "عام", hair: "#94a3b8", cloth: "#475569", eye: "#22d3ee", skin: "#cbd5e1", robot: true,
      head: (c) => `<rect x="136" y="104" width="128" height="122" rx="22" fill="${c.skin}" stroke="#64748b" stroke-width="4"/><rect x="150" y="128" width="100" height="70" rx="12" fill="#0b1220"/><line x1="200" y1="104" x2="200" y2="78" stroke="#64748b" stroke-width="5"/><circle class="ant" cx="200" cy="74" r="8" fill="${c.eye}"/><rect x="126" y="148" width="12" height="30" rx="4" fill="#64748b"/><rect x="262" y="148" width="12" height="30" rx="4" fill="#64748b"/>`,
      body: (c) => `<path d="M112 330 q6-66 88-70 q82 4 88 70z" fill="${c.cloth}"/><rect x="172" y="282" width="56" height="30" rx="6" fill="#0b1220"/><circle cx="186" cy="297" r="5" fill="${c.eye}"/><circle cx="200" cy="297" r="5" fill="#f472b6"/><circle cx="214" cy="297" r="5" fill="#facc15"/>` },
    saudi: { ar: "شخصية سعودية", g: "شباب", hair: "#111", cloth: "#f8fafc", eye: "#2b1d14", skin: SK.b, beard: true,
      back: (c) => `<path d="M128 150 q-14 90 -6 150 l46 -20 q-6-60 4-120z" fill="url(#shm)"/><path d="M272 150 q14 90 6 150 l-46 -20 q6-60-4-120z" fill="url(#shm)"/>`,
      top: (c) => `<path d="M128 160 q4-76 72-78 q68 2 72 78 q-20-30-72-32 q-52 2-72 32z" fill="url(#shm)"/><ellipse cx="200" cy="104" rx="60" ry="12" fill="none" stroke="#111" stroke-width="9"/><ellipse cx="200" cy="104" rx="60" ry="12" fill="none" stroke="#333" stroke-width="2"/>`,
      body: (c) => `<path d="M110 330 q8-70 90-74 q82 4 90 74z" fill="${c.cloth}"/><path d="M200 262 v44" stroke="#cbd5e1" stroke-width="3"/><circle cx="200" cy="272" r="3" fill="#cbd5e1"/><circle cx="200" cy="286" r="3" fill="#cbd5e1"/>`,
      defs: `<pattern id="shm" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#fff"/><path d="M0 7 h14 M7 0 v14" stroke="#dc2626" stroke-width="3"/><rect x="5" y="5" width="4" height="4" fill="#fff"/></pattern>` },
    anime: { ar: "شخصية أنمي", g: "شباب", hair: "#f59e0b", cloth: "#111827", eye: "#7c3aed", skin: SK.a, big: true,
      top: (c) => `<path d="M132 170 l-6-40 l26 14 l2-40 l24 26 l14-44 l18 40 l22-36 l6 44 l28-18 l-6 42 l20 6 q-6-74-80-80 q-72 4-80 66z" fill="${c.hair}"/><path d="M140 136 l18 22 l6-30 l20 20 l10-26 l14 24 l12-22 l8 26 l20-20 l6 26 l-6-36 q-50-24-108 0z" fill="${c.hair}"/>`,
      body: (c) => `<path d="M110 330 q8-70 90-74 q82 4 90 74z" fill="${c.cloth}"/><path d="M180 258 l20 40 l20-40" fill="#fff"/><path d="M196 270 h8 l-4 18z" fill="#dc2626"/>` },
    catgirl: { ar: "شخصية قطة", g: "بنات", hair: "#3f2a1d", cloth: "#f9a8d4", eye: "#16a34a", skin: SK.a, cat: true, lashes: true,
      back: (c) => `<path d="M134 160 q-16 90 -4 150 l34 -6 q-10-70 2-140z" fill="${c.hair}"/><path d="M266 160 q16 90 4 150 l-34 -6 q10-70-2-140z" fill="${c.hair}"/>`,
      top: (c) => `<path d="M136 166 q2-76 64-78 q62 2 64 78 q-12-34-40-40 q-14 16-50 12 q-18 6-38 28z" fill="${c.hair}"/><path d="M146 112 l-6-46 l36 30z" fill="${c.hair}"/><path d="M151 104 l-4-26 l20 18z" fill="#f9a8d4"/><path d="M254 112 l6-46 l-36 30z" fill="${c.hair}"/><path d="M249 104 l4-26 l-20 18z" fill="#f9a8d4"/>`,
      front: (c) => `<g stroke="#3f2a1d" stroke-width="2" opacity=".6"><path d="M150 196 h-26 M150 202 l-24 6"/><path d="M250 196 h26 M250 202 l24 6"/></g>`,
      body: (c) => `<path d="M110 330 q8-70 90-74 q82 4 90 74z" fill="${c.cloth}"/><path d="M170 262 q30 22 60 0" fill="none" stroke="#fff" stroke-width="6"/><circle cx="200" cy="300" r="12" fill="#fff" opacity=".9"/><path d="M194 298 l6 6 l6-6" stroke="#f9a8d4" stroke-width="3" fill="none"/>` },
    samurai: { ar: "ساموراي", g: "شباب", hair: "#1e293b", cloth: "#7f1d1d", eye: "#1f1a17", skin: SK.c, beard: true,
      top: (c) => `<path d="M128 168 q2-84 72-86 q70 2 72 86 l-14-4 q-4-56-58-60 q-54 4-58 60z" fill="#1f2937"/><path d="M128 168 l-14 26 l40 -8z M272 168 l14 26 l-40 -8z" fill="#1f2937"/><path d="M200 86 l-40 -44 q22 30 40 22 q18 8 40 -22z" fill="#eab308"/><circle cx="200" cy="96" r="10" fill="#eab308"/>`,
      body: (c) => `<path d="M104 330 q6-70 96-74 q90 4 96 74z" fill="${c.cloth}"/><path d="M104 286 q20-30 60-30 v36 q-40-4-60 12z M296 286 q-20-30-60-30 v36 q40-4 60 12z" fill="#1f2937"/><g stroke="#eab308" stroke-width="3"><line x1="120" y1="300" x2="160" y2="294"/><line x1="280" y1="300" x2="240" y2="294"/></g>` },
    cyber: { ar: "سايبربانك", g: "شباب", hair: "#a855f7", cloth: "#0f172a", eye: "#22d3ee", skin: SK.b, visor: true,
      top: (c) => `<path d="M186 130 l6-58 l8 46 l8-50 l6 62z" fill="${c.hair}"/><path d="M140 172 q4-66 60-70 q56 4 60 70 q-20-36-60-38 q-40 2-60 38z" fill="#111827"/>`,
      front: (c) => `<rect class="visor" x="140" y="162" width="120" height="30" rx="14" fill="${c.eye}" opacity=".88"/><rect x="146" y="168" width="108" height="6" rx="3" fill="#fff" opacity=".5"/>`,
      body: (c) => `<path d="M110 330 q8-70 90-74 q82 4 90 74z" fill="${c.cloth}"/><path d="M150 264 l50 60 l50-60" fill="none" stroke="${c.eye}" stroke-width="5"/><path d="M120 320 h40 M240 320 h40" stroke="${c.hair}" stroke-width="4"/>` },
    gulfgirl: { ar: "شخصية بملابس خليجية", g: "بنات", hair: "#0b0b0f", cloth: "#111111", eye: "#3b2a20", skin: SK.a, lashes: true, scarf: true,
      back: (c) => `<path d="M124 170 q-6-96 76-98 q82 2 76 98 q6 70 -6 130 h-140 q-12-60-6-130z" fill="${c.hair}"/>`,
      top: (c) => `<path d="M132 196 q-6-100 68-104 q74 4 68 104 q-10-70-68-74 q-58 4-68 74z" fill="${c.hair}"/><path d="M140 140 q60-30 120 0" stroke="#d4af37" stroke-width="3" fill="none"/>`,
      body: (c) => `<path d="M108 330 q8-72 92-76 q84 4 92 76z" fill="${c.cloth}"/><path d="M160 262 q40 30 80 0" stroke="#d4af37" stroke-width="3" fill="none"/><circle cx="200" cy="282" r="6" fill="#d4af37"/>` },
    panda: { ar: "باندا", g: "عام", hair: "#111", cloth: "#16a34a", eye: "#111", skin: "#f8fafc", panda: true, headset: true,
      top: (c) => `<circle cx="146" cy="110" r="24" fill="#111"/><circle cx="254" cy="110" r="24" fill="#111"/>`,
      under: (c) => `<ellipse cx="172" cy="178" rx="20" ry="24" fill="#111" transform="rotate(-20 172 178)"/><ellipse cx="228" cy="178" rx="20" ry="24" fill="#111" transform="rotate(20 228 178)"/><ellipse cx="200" cy="202" rx="10" ry="7" fill="#111"/>`,
      body: (c) => `<path d="M110 330 q8-70 90-74 q82 4 90 74z" fill="${c.cloth}"/><text x="200" y="306" text-anchor="middle" font-size="26" font-weight="800" fill="#fff" font-family="sans-serif">B6</text>` },
  };
  const LIST = Object.keys(CH);
  const MODES = [["desk", "خلف الكيبورد"], ["bust", "نصفية"], ["voice", "تتفاعل مع الصوت فقط"]];
  /** يرجع SVG الشخصية. o: { char, mode, hair, cloth, eye, kb, headset } */
  function svg(o) { o = o || {}; const d = CH[o.char] || CH.gamer, c = { hair: o.hair || d.hair, cloth: o.cloth || d.cloth, eye: o.eye || d.eye, skin: d.skin, kb: o.kb || "#111827" }, desk = (o.mode || "desk") === "desk", hs = o.headset != null ? o.headset : d.headset;
    const eyes = d.robot ? `<g class="ey"><rect x="164" y="146" width="22" height="16" rx="4" fill="${c.eye}"/><rect x="214" y="146" width="22" height="16" rx="4" fill="${c.eye}"/></g>`
      : d.visor ? `<g class="ey"></g>` : `<g class="ey">${[172, 228].map((x) => `<g><ellipse cx="${x}" cy="176" rx="${d.big ? 14 : 10}" ry="${d.big ? 17 : 12}" fill="#fff"/><circle cx="${x}" cy="178" r="${d.big ? 10 : 7}" fill="${c.eye}"/><circle cx="${x + 3}" cy="174" r="${d.big ? 4 : 2.6}" fill="#fff"/>${d.lashes ? `<path d="M${x - 13} 166 q13-10 26 0" stroke="#111" stroke-width="3" fill="none"/>` : ""}</g>`).join("")}</g>`;
    const brows = d.robot || d.visor || d.mask ? "" : `<g class="br"><path d="M158 154 q14-8 28 0" stroke="${d.panda ? "#111" : c.hair}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M214 154 q14-8 28 0" stroke="${d.panda ? "#111" : c.hair}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
    const mouth = d.robot ? `<g class="mo"><rect x="170" y="176" width="60" height="10" rx="4" fill="#0b1220"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect class="eq" x="${172 + i * 10}" y="178" width="6" height="6" rx="2" fill="${c.eye}"/>`).join("")}</g>` : d.mask ? `<g class="mo"><path d="M180 204 q20 8 40 0" stroke="#000" stroke-width="3" fill="none" opacity=".5"/></g>`
      : `<g class="mo"><path class="ml" d="M182 210 q18 10 36 0" stroke="#7a2e2e" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse class="mopen" cx="200" cy="212" rx="12" ry="0" fill="#5b1d1d"/></g>`;
    const head = d.head ? d.head(c) : `<ellipse cx="200" cy="176" rx="${d.panda ? 70 : 62}" ry="${d.panda ? 64 : 70}" fill="${c.skin}"/>${d.cat || d.panda ? "" : `<ellipse cx="138" cy="180" rx="9" ry="14" fill="${c.skin}"/><ellipse cx="262" cy="180" rx="9" ry="14" fill="${c.skin}"/>`}${d.big ? `<ellipse cx="160" cy="200" rx="12" ry="6" fill="#fb7185" opacity=".35"/><ellipse cx="240" cy="200" rx="12" ry="6" fill="#fb7185" opacity=".35"/>` : ""}${d.beard ? `<path d="M152 196 q48 70 96 0 q-6 40-48 44 q-42-4-48-44z" fill="#1f1a17" opacity=".85"/>` : ""}`;
    const headset = hs ? `<path d="M134 176 q0-92 66-94 q66 2 66 94" stroke="#0f172a" stroke-width="10" fill="none"/><rect x="122" y="160" width="22" height="40" rx="10" fill="#0f172a"/><rect x="256" y="160" width="22" height="40" rx="10" fill="#0f172a"/><rect x="258" y="168" width="6" height="24" rx="3" fill="${c.eye === "#111" ? "#22c55e" : "#22d3ee"}"/><path d="M134 196 q4 26 40 26" stroke="#0f172a" stroke-width="5" fill="none"/><circle cx="176" cy="222" r="6" fill="#0f172a"/>` : "";
    const hand = (cls, x, y) => `<g class="${cls}"><ellipse cx="${x}" cy="${y}" rx="20" ry="14" fill="${d.robot ? "#94a3b8" : d.panda ? "#111" : c.skin}"/></g>`;
    const deskG = desk ? `<g class="desk"><rect x="40" y="330" width="320" height="70" rx="10" fill="#0b1220" opacity=".92"/><rect class="kb" x="86" y="318" width="170" height="30" rx="8" fill="${c.kb}" stroke="#334155" stroke-width="2"/>${[0, 1, 2].map((r) => Array.from({ length: 11 }, (_, i) => `<rect x="${94 + i * 14.5}" y="${322 + r * 8}" width="11" height="5" rx="1.5" fill="#64748b" opacity=".9"/>`).join("")).join("")}<g class="mouse"><ellipse cx="300" cy="334" rx="16" ry="22" fill="${c.kb}" stroke="#334155" stroke-width="2"/><line x1="300" y1="314" x2="300" y2="328" stroke="#64748b" stroke-width="2"/></g><rect x="80" y="346" width="240" height="4" fill="#22d3ee" opacity=".5" class="glow"/></g>` : "";
    const hands = desk ? hand("lh", 150, 320) + hand("rh", 300, 322) : (o.mode === "bust" ? hand("lh", 132, 318) + hand("rh", 268, 318) : "");
    return `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" class="b6av" preserveAspectRatio="xMidYMax meet"><defs>${d.defs || ""}</defs><g class="all"><g class="bd">${d.back ? d.back(c) : ""}${d.body(c)}</g><g class="hd">${head}${d.under ? d.under(c) : ""}${eyes}${brows}${mouth}${d.top ? d.top(c) : ""}${d.front ? d.front(c) : ""}${headset}</g>${deskG}${hands}</g><g class="fx"></g></svg>`; }

  /** محرّك الحركة: يربط الـSVG بحالة المدخلات ويحرّك الأجزاء. يرجع { input(e), event(kind), stop() } */
  function animate(root, o) { o = o || {}; const q = (s) => root.querySelector(s), A = { mic: 0, keys: 0, mx: 0, my: 0, mdx: 0, space: 0, dir: null, cele: 0, last: performance.now(), blink: 0, nextBlink: 2000 + Math.random() * 3000 };
    const hd = q(".hd"), mo = q(".mopen"), ml = q(".ml"), eq = [...root.querySelectorAll(".eq")], ey = q(".ey"), lh = q(".lh"), rh = q(".rh"), all = q(".all"), fx = q(".fx"), ant = q(".ant"), visor = q(".visor"), mouse = q(".mouse");
    const eco = !!o.eco, speed = Math.max(.3, Math.min(3, +o.speed || 1)); let raf = 0, lastF = 0, t = 0, alive = true;
    function frame(now) { if (!alive) return; raf = requestAnimationFrame(frame); if (eco && now - lastF < 66) return; const dt = Math.min(100, now - (lastF || now)) * speed; lastF = now; t += dt;
      if (root.offsetParent === null && !o.force) return; // مخفية = ما نرسم (توفير موارد)
      // الفم مع الصوت
      const m = Math.max(0, Math.min(1, A.mic)); if (mo) mo.setAttribute("ry", (m * 13).toFixed(1)); if (ml) ml.setAttribute("opacity", m > .08 ? .25 : 1);
      eq.forEach((e, i) => { const h = 2 + m * 10 * (0.6 + 0.4 * Math.sin(t / 60 + i)); e.setAttribute("height", h.toFixed(1)); e.setAttribute("y", (181 - h / 2).toFixed(1)); });
      // رمش
      A.nextBlink -= dt; if (A.nextBlink < 0) { A.blink = 140; A.nextBlink = 2200 + Math.random() * 3500; } if (A.blink > 0) A.blink -= dt; if (ey) ey.setAttribute("transform", A.blink > 0 ? "translate(0 176) scale(1 .1) translate(0 -176)" : "");
      // الرأس: ميلان مع الماوس + تنفّس + قفزة المسافة
      A.space = Math.max(0, A.space - dt / 300); const tilt = Math.max(-10, Math.min(10, A.mx * 10)) + (A.dir === "a" ? -5 : A.dir === "d" ? 5 : 0), bob = Math.sin(t / 900) * 2 - A.space * 14 + m * -3;
      if (hd) hd.setAttribute("transform", `rotate(${tilt.toFixed(1)} 200 220) translate(0 ${bob.toFixed(1)})`);
      // اليد اليسار تكتب حسب ضغطات الكيبورد
      A.keys = Math.max(0, A.keys - dt / 120); const ty = A.keys > .05 ? Math.sin(t / 40) * 6 * Math.min(1, A.keys) : 0, tx = A.dir === "a" ? -8 : A.dir === "d" ? 8 : 0;
      if (lh) lh.setAttribute("transform", `translate(${tx} ${(ty + (A.dir === "w" ? -6 : A.dir === "s" ? 4 : 0)).toFixed(1)})`);
      // اليد اليمين مع الماوس
      A.mdx *= .85; const rx = Math.max(-26, Math.min(26, A.mx * 30)), ry = Math.max(-14, Math.min(14, A.my * 16)); if (rh) rh.setAttribute("transform", `translate(${rx.toFixed(1)} ${ry.toFixed(1)})`); if (mouse) mouse.setAttribute("transform", `translate(${rx.toFixed(1)} ${ry.toFixed(1)})`);
      if (ant) ant.setAttribute("opacity", (0.5 + 0.5 * Math.sin(t / 300)).toFixed(2)); if (visor) visor.setAttribute("opacity", (0.75 + 0.2 * Math.sin(t / 500) + m * .1).toFixed(2));
      // احتفال
      if (A.cele > 0) { A.cele -= dt; const k = A.cele / 2400, j = Math.abs(Math.sin(t / 120)) * 18 * k; if (all) all.setAttribute("transform", `translate(0 ${(-j).toFixed(1)})`); if (fx && !fx.firstChild) fx.innerHTML = Array.from({ length: 26 }, (_, i) => `<rect x="${20 + Math.random() * 360}" y="-10" width="7" height="12" rx="2" fill="${["#ffd166", "#ff4d6d", "#22d3ee", "#a855f7", "#22c55e"][i % 5]}"><animate attributeName="y" from="-10" to="410" dur="${(1.2 + Math.random()).toFixed(2)}s" repeatCount="2"/></rect>`).join(""); if (A.cele <= 0) { if (all) all.removeAttribute("transform"); if (fx) fx.innerHTML = ""; } } }
    raf = requestAnimationFrame(frame);
    return { input(e) { if (!e) return; if (e.mic != null) A.mic = A.mic * .5 + (+e.mic) * .5; if (e.keys) A.keys = Math.min(2, A.keys + e.keys * .35); if (e.mx != null) { A.mx = e.mx; A.my = e.my || 0; } if (e.space) A.space = 1; if ("dir" in e) A.dir = e.dir; },
      event(kind) { if (o.celebrate === false) return; if (["gift", "donation", "follow", "goal", "subathon", "sub"].includes(kind)) A.cele = 2400; },
      stop() { alive = false; cancelAnimationFrame(raf); } }; }
  G.B6A = { CH, LIST, MODES, svg, animate };
})(typeof window !== "undefined" ? window : globalThis);
