// V35.1: فصل أحداث الأليرتات — كل حدث يشغّل قسمه فقط، والدونيشن الكبير يشغّل الأعلى المطابق فقط، وبدون تكرار لنفس الحدث
import { alTrig, alTrigOnEvent, AL_LOVE_NAMES } from "../arsh-live/src/engine/alerts.js";
let okN = 0, badN = 0; const ok = (c, m) => { c ? okN++ : badN++; console.log((c ? "PASS " : "FAIL ") + m) };
const D = [2, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000].map((v) => alTrig({ kind: "donation", mode: "min", value: v, currency: "USD", alertId: "don" + v }));
const lib = { trig: [...D, alTrig({ kind: "likes", value: 1000, alertId: "lk1000" }), alTrig({ kind: "love", alertId: "love1" }), alTrig({ kind: "coins", mode: "min", value: 100, scope: "single", alertId: "c100" }),
  alTrig({ kind: "gift", gifts: [{ name: "Rose" }], alertId: "rose" }), alTrig({ kind: "follow", alertId: "fol" }), alTrig({ kind: "sub", alertId: "sub" })], love: { match: { ids: [], names: [] } } };
const run = (ev, st = {}, ctx) => alTrigOnEvent(lib, st, ev, 1000, ctx, null).out.map((x) => x.alertId || (x.trig && x.trig.alertId) || x.id);
const ids = (o) => o.map((x) => x.alertId);
const fire = (ev, st = {}, ctx) => alTrigOnEvent(lib, st, ev, 1000, ctx, null).out;
const loveName = AL_LOVE_NAMES[0] || "heart me";
let o = fire({ id: "g1", type: "gift", gift: loveName, count: 1, value: 1, diamonds: 1, user: { id: "u1" } }); ok(o.length === 1 && JSON.stringify(o).includes("love1") && !JSON.stringify(o).includes("don"), "أحبني يشغّل أليرت أحبني فقط — مو الدونيشن");
o = fire({ id: "l1", type: "like", count: 1000, user: { id: "u2" } }, {}, { totalLikes: 1000 }); ok(o.length === 1 && JSON.stringify(o).includes("lk1000") && !JSON.stringify(o).includes("don"), "1000 تكبيسة تشغّل التكبيس فقط — مو دعم مالي");
o = fire({ id: "g2", type: "gift", gift: "Galaxy", giftId: "99", count: 1, value: 100, diamonds: 100, user: { id: "u3" } }); ok(JSON.stringify(o).includes("c100") && !/"don\d+"/.test(JSON.stringify(o)), "100 كوينز تشغّل أليرت الكوينز — مو أليرت 100 دولار");
o = fire({ id: "d1", type: "donation", amount: 50, currency: "USD", verified: true, user: { id: "u4" } }); ok(o.length === 1 && JSON.stringify(o).includes('"don50"') && !/rose|c100|lk|love1/.test(JSON.stringify(o)), "دونيشن 50$ يشغّل أليرت 50$ فقط — ولا يشغّل الهدايا");
o = fire({ id: "d2", type: "donation", amount: 750, currency: "USD", verified: true, user: { id: "u5" } }); ok(o.length === 1 && JSON.stringify(o).includes('"don500"'), "دونيشن 750$ يشغّل أعلى مستوى مطابق فقط (500$)");
o = fire({ id: "f1", type: "follow", user: { id: "u6" } }); ok(o.length === 1 && o[0].alertId === "fol", "متابع جديد يشغّل الفولو — مو الاشتراكات");
o = fire({ id: "s1", type: "subscribe", user: { id: "u7" } }); ok(o.length === 1 && JSON.stringify(o).includes('"sub"'), "الاشتراك يشغّل أليرت الاشتراك");
const st = {}; const a1 = fire({ id: "dup1", type: "donation", amount: 20, currency: "USD", verified: true, user: { id: "u8" } }, st), a2 = fire({ id: "dup1", type: "donation", amount: 20, currency: "USD", verified: true, user: { id: "u8" } }, st);
ok(a1.length === 1 && a2.length === 0, "نفس الدونيشن لو وصل مرتين يشتغل مرة وحدة");
const sf = {}; fire({ id: "f2", type: "follow", user: { id: "u9" } }, sf); ok(fire({ id: "f3", type: "follow", user: { id: "u9" } }, sf).length === 0, "نفس المتابع ما يتكرر أليرته");
o = fire({ id: "d3", type: "donation", amount: 50, currency: "USD", verified: false, user: { id: "u10" } }); ok(o.length === 0, "دونيشن غير مؤكد ما يشغّل شي");
console.log(`${okN} passed, ${badN} failed`); process.exit(badN ? 1 : 0);
