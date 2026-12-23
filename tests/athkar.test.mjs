// اختبارات الأذكار الذكية: مواقيت الصلاة، التوقيت حسب المدينة، الجمعة، رمضان، الجدولة، تنبيه الصلاة، الأوضاع الجاهزة
import test from "node:test";
import assert from "node:assert/strict";
import * as A from "../arsh-live/src/engine/athkar.js";

const hm = (ms, tz) => { const a = A.athLocal(ms, tz); return a.h * 60 + a.mi; };
const near = (got, want, tol, label) => assert.ok(Math.abs(got - want) <= tol, `${label}: ${Math.floor(got / 60)}:${got % 60} vs ${Math.floor(want / 60)}:${want % 60}`);
const T = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const cfg = (o = {}) => ({ ...JSON.parse(JSON.stringify(A.ATH_DEFAULTS)), ...o });
// لحظة محلية في منطقة زمنية
const at = (y, mo, d, h, mi, tz = "Asia/Riyadh") => { const g = Date.UTC(y, mo - 1, d, h, mi); return g - A.athTzOffset(g, tz) * 60e3; };

test("مواقيت الرياض تطابق أم القرى (±2 دقيقة) — ديسمبر وأغسطس", () => {
  const R = A.ATH_CITY.riyadh;
  const refs = [[2026, 12, 23, ["05:10", "06:34", "11:52", "14:50", "17:10", "18:40"]], [2026, 8, 31, ["04:13", "05:34", "11:54", "15:23", "18:13", "19:43"]]];
  for (const [y, m, d, ref] of refs) {
    const t = A.athPrayerTimes(y, m, d, { lat: R.lat, lng: R.lng, tz: R.tz, method: "umm" });
    ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].forEach((k, i) => near(hm(t[k], R.tz), T(ref[i]), 2, `${y}-${m}-${d} ${k}`));
  }
});

test("أم القرى: العشاء 120 دقيقة بعد المغرب في رمضان و90 خارجه", () => {
  const R = A.ATH_CITY.riyadh, o = { lat: R.lat, lng: R.lng, tz: R.tz, method: "umm" };
  const a = A.athPrayerTimes(2027, 2, 20, o), b = A.athPrayerTimes(2027, 2, 20, { ...o, ramadan: true });
  assert.equal(Math.round((a.isha - a.maghrib) / 60e3), 90);
  assert.equal(Math.round((b.isha - b.maghrib) / 60e3), 120);
});

test("التصحيح اليدوي لكل صلاة", () => {
  const R = A.ATH_CITY.riyadh, o = { lat: R.lat, lng: R.lng, tz: R.tz, method: "umm" };
  const a = A.athPrayerTimes(2026, 12, 23, o), b = A.athPrayerTimes(2026, 12, 23, { ...o, adj: { maghrib: 3, fajr: -2 } });
  assert.equal((b.maghrib - a.maghrib) / 60e3, 3); assert.equal((b.fajr - a.fajr) / 60e3, -2);
});

test("التوقيت الصيفي: لندن صيفاً وشتاءً + خطوط العرض العالية بدون NaN", () => {
  const L = A.ATH_CITY.london, S = A.ATH_CITY.stockholm;
  const w = A.athPrayerTimes(2026, 12, 23, { lat: L.lat, lng: L.lng, tz: L.tz, method: "mwl" }), s = A.athPrayerTimes(2026, 6, 21, { lat: L.lat, lng: L.lng, tz: L.tz, method: "mwl" });
  near(hm(w.dhuhr, L.tz), T("12:01"), 3, "London winter dhuhr"); near(hm(s.dhuhr, L.tz), T("13:03"), 3, "London BST dhuhr");
  const st = A.athPrayerTimes(2026, 6, 21, { lat: S.lat, lng: S.lng, tz: S.tz, method: "mwl" });
  for (const k in st) assert.ok(Number.isFinite(st[k]), "stockholm " + k);
  assert.ok(st.fajr < st.sunrise && st.isha > st.maghrib);
});

test("الأذكار تتغير حسب الوقت: صباح بعد الفجر، مساء بعد العصر، عامة الظهر", () => {
  const c = cfg();
  assert.equal(A.athContext(at(2026, 12, 23, 6, 0), c).period, "morning");
  assert.equal(A.athContext(at(2026, 12, 23, 13, 0), c).period, "day");
  assert.equal(A.athContext(at(2026, 12, 23, 16, 0), c).period, "evening");
  assert.equal(A.athContext(at(2026, 12, 23, 23, 0), c).period, "day");
  // أذكار الصباح فعلاً في القائمة صباحاً ولا تظهر مساءً
  const pm = A.athPool(c, A.athContext(at(2026, 12, 23, 6, 0), c)), pe = A.athPool(c, A.athContext(at(2026, 12, 23, 16, 0), c));
  assert.ok(pm.some((x) => x.cat === "morning") && !pm.some((x) => x.cat === "evening"));
  assert.ok(pe.some((x) => x.cat === "evening") && !pe.some((x) => x.cat === "morning"));
});

test("المدينة تغيّر التوقيت: نفس اللحظة صباح في الرياض وقبل الفجر في لندن", () => {
  const now = at(2026, 12, 23, 6, 0);
  assert.equal(A.athContext(now, cfg({ athCity: "riyadh" })).period, "morning");
  assert.equal(A.athContext(now, cfg({ athCity: "london" })).period, "day"); // 03:00 في لندن
});

test("يوم الجمعة حسب المنطقة الزمنية + خيار من مغرب الخميس", () => {
  const thu23utc = Date.UTC(2026, 11, 24, 22, 0); // الخميس 22:00 UTC = الجمعة 01:00 الرياض
  assert.equal(A.athContext(thu23utc, cfg({ athCity: "riyadh" })).friday, true);
  assert.equal(A.athContext(thu23utc, cfg({ athCity: "newyork" })).friday, false);
  const thuEve = at(2026, 12, 24, 18, 30);
  assert.equal(A.athContext(thuEve, cfg()).friday, false);
  assert.equal(A.athContext(thuEve, cfg({ athFridayEve: true })).friday, true);
  const p = A.athPool(cfg(), A.athContext(at(2026, 12, 25, 13, 0), cfg()));
  assert.ok(p.some((x) => x.cat === "friday"), "friday items in pool");
  const off = A.athPool(cfg({ athFriday: false }), A.athContext(at(2026, 12, 25, 13, 0), cfg()));
  assert.ok(!off.some((x) => x.cat === "friday"), "friday disabled");
});

test("رمضان يُكتشف تلقائياً (أم القرى) ويضيف تذكيراته", () => {
  assert.equal(A.athIsRamadan(at(2027, 2, 20, 12, 0), "Asia/Riyadh"), true);
  assert.equal(A.athIsRamadan(at(2026, 12, 23, 12, 0), "Asia/Riyadh"), false);
  const c = cfg(), ctx = A.athContext(at(2027, 2, 20, 13, 0), c);
  assert.ok(A.athPool(c, ctx).some((x) => x.cat === "ramadan"));
});

test("الجدولة: يظهر كل 5 دقائق لمدة 10 ثوانٍ ثم يختفي — وحتمية لكل الروابط", () => {
  const c = cfg({ athEvery: 300, athHold: 10 }), t0 = at(2026, 12, 23, 13, 0);
  const s1 = A.athState(t0 + 2000, c), s2 = A.athState(t0 + 12000, c), s3 = A.athState(t0 + 300e3 + 1000, c);
  assert.equal(s1.show, true); assert.equal(s2.show, false); assert.equal(s3.show, true);
  assert.equal(s1.end - s1.start, 10000); assert.equal(s3.start - s1.start, 300000);
  assert.equal(A.athState(t0 + 2000, c).item.id, s1.item.id, "same moment = same thikr");
});

test("منع تكرار نفس الذكر مباشرة + الترتيب", () => {
  const c = cfg({ athEvery: 30, athHold: 5 }), base = at(2026, 12, 23, 13, 0);
  let prev = null, rep = 0;
  for (let k = 0; k < 400; k++) { const s = A.athState(base + k * 30e3 + 1000, c); if (prev && prev === s.item.t) rep++; prev = s.item.t; }
  assert.equal(rep, 0, "consecutive repeats");
  const seq = cfg({ athOrder: "seq", athCats: { custom: true }, athCustom: [{ id: "a", t: "أ" }, { id: "b", t: "ب" }, { id: "c", t: "ج" }], athTimed: false });
  const ids = [0, 1, 2, 3].map((k) => A.athIndex(k, 3, seq)); assert.deepEqual(ids, [0, 1, 2, 0]);
});

test("إلغاء ذكر أو قسم + الأذكار المخصصة فقط", () => {
  const c = cfg({ athOff: ["g1", "t1"], athCats: { ...A.ATH_DEFAULTS.athCats, istighfar: false } });
  const p = A.athPool(c, A.athContext(at(2026, 12, 23, 13, 0), c));
  assert.ok(!p.some((x) => x.id === "g1" || x.id === "t1" || x.cat === "istighfar"));
  const only = cfg(A.ATH_PRESETS.find((x) => x.id === "custom").p); only.athCustom = [{ id: "c1", t: "سبحان ربي العظيم" }];
  const q = A.athPool(only, A.athContext(at(2026, 12, 23, 6, 0), only));
  assert.deepEqual([...new Set(q.map((x) => x.t))], ["سبحان ربي العظيم"]);
});

test("تنبيه الصلاة: عند دخول الوقت وقبله بعشر دقائق — واختياري", () => {
  const c = cfg({ athPrayer: true, athPrayerPre: 10, athPrayerHold: 60 }), t = A.athTodayTimes(at(2026, 12, 23, 12, 0), c);
  const now = A.athState(t.maghrib + 5000, c); assert.equal(now.show, true); assert.equal(now.item.t, "حان الآن وقت صلاة المغرب");
  const pre = A.athState(t.maghrib - 10 * 60e3 + 3000, c); assert.match(pre.item.t, /بقي 10 دقائق على صلاة المغرب/);
  assert.equal(A.athState(t.maghrib + 5000, cfg()).prayer, undefined, "off by default");
});

test("تجربة الذكر تعمل فوراً حتى لو الأذكار متوقفة، والإيقاف يخفي كل شيء", () => {
  const now = at(2026, 12, 23, 13, 1, 40);
  assert.equal(A.athState(now, cfg({ athOn: false })).show, false);
  assert.equal(A.athState(now + 500, cfg({ athOn: false, athTest: now })).show, true);
});

test("كل الأذكار لها نص ومصدر، والمعرّفات فريدة، والأوضاع الجاهزة صالحة", () => {
  const ids = new Set(); for (const x of A.ATH_DB) { assert.ok(x.t && x.src && A.ATH_CATS[x.cat], x.id); assert.ok(!ids.has(x.id), "dup " + x.id); ids.add(x.id); }
  for (const p of A.ATH_PRESETS) { const s = A.athSummary(cfg(p.p)); assert.ok(s.length >= 6 && s.every((l) => typeof l === "string")); }
  assert.ok(A.ATH_CITIES.length >= 70); for (const c of A.ATH_CITIES) assert.ok(A.ATH_METHODS[c[6]], c[0]);
});

test("يومان كاملان بإعدادات مختلفة بدون تكرار نفس النص مباشرة (حتى عند تغيّر الفترة ومنتصف الليل)", () => {
  const D = JSON.parse(JSON.stringify(A.ATH_DEFAULTS));
  for (const o of [{}, { athOrder: "seq" }, { athFridayEve: true }, { athCity: "london" }]) {
    const c = { ...D, ...o, athEvery: 60, athHold: 5 }, base = Date.UTC(2026, 11, 24, 0, 0); let prev = null, rep = 0;
    for (let k = 0; k < 2 * 1440; k++) { const s = A.athState(base + k * 60e3 + 1000, c); if (prev === s.item.t) rep++; prev = s.item.t; }
    assert.equal(rep, 0, JSON.stringify(o));
  }
});
