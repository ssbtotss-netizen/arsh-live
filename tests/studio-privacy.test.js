// B6O6 STUDIO V31 — اكتشاف المعلومات الشخصية في نص الشاشة (أرقام جوال/بريد/آيبان/كلمات خاصة) + حالات الاكتشاف الخاطئ
const { findPrivate, BoxMemory } = require("../studio/privacy.js");
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? "PASS " : "FAIL ") + m); };
const line = (...ws) => { let x = 10; return { words: ws.map((t) => { const w = { t, x, y: 100, w: t.length * 12, h: 20 }; x += w.w + 8; return w; }) }; };
const R = (lines, cfg) => findPrivate({ W: 1920, H: 1080, lines }, cfg);
let r = R([line("اتصل", "على", "0551234567", "الحين")]); ok(r.boxes.length === 1 && r.hits[0].kind === "phone", "Saudi mobile 0551234567 → one blur box");
ok(r.boxes[0].x > 50 / 1920 && r.boxes[0].x < 110 / 1920, "box covers the number only (not the whole line)");
r = R([line("+966", "55", "123", "4567")]); ok(r.boxes.length === 1 && r.hits[0].kind === "phone", "spaced international number +966 55 123 4567 detected across words");
r = R([line("رقمي", "٠٥٥١٢٣٤٥٦٧")]); ok(r.hits.some((h) => h.kind === "phone"), "Arabic-Indic digits ٠٥٥١٢٣٤٥٦٧ detected");
r = R([line("mail:", "abdo.test@gmail.com")]); ok(r.hits.some((h) => h.kind === "email"), "email detected");
r = R([line("SA03", "8000", "0000", "6080", "1016", "7519")]); ok(r.hits.some((h) => h.kind === "iban"), "IBAN SA03 8000 … detected");
r = R([line("الفريق", "فاز", "3", "-", "1", "والمباراة", "الساعة", "9:30")]); ok(r.boxes.length === 0, "false positive check: score 3-1 and time 9:30 are not blurred");
r = R([line("FPS", "144", "Ping", "32", "ms")]); ok(r.boxes.length === 0, "false positive check: game HUD numbers (FPS 144, ping 32) not blurred");
r = R([line("السعر", "1500", "ريال")]); ok(r.boxes.length === 0, "false positive check: 4-digit price not blurred");
r = R([line("حي", "النرجس", "شارع", "الأمير")], { words: ["النرجس"] }); ok(r.boxes.length === 1 && r.hits[0].kind === "word", "creator's private word list (e.g. neighborhood name) blurred");
r = R([line("أحمد", "النرجس")], { words: ["النرجس"], phone: false }); ok(r.boxes.length === 1, "word match tolerant to Arabic letter forms");
r = R([line("0551234567")], { phone: false }); ok(r.boxes.length === 0, "phone detection can be turned off");
const M = new BoxMemory(4000); M.update("s1", [{ x: .1, y: .1, w: .1, h: .05 }], 0); ok(M.all(3000).s1 && M.all(3000).s1.length === 1, "box held for a few seconds after last detection (no flicker)"); ok(!M.all(5000).s1, "box removed after the content disappears");
console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0);
