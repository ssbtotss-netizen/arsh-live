// V24: الحساب الصافي لأهداف الدونيشن (بدون واجهة) — يستخدمه العرض والخادم بنفس الطريقة
import { goalProgress } from "./donations.js";
export const DG24_PERIODS = [["stream", "خاص بالبث الحالي"], ["cum", "تراكمي عبر عدة بثوث"], ["until", "مستمر حتى تحقيقه"], ["day", "يومي"], ["week", "أسبوعي"], ["month", "شهري"]];
export const DG24_MILES = [25, 50, 75, 100];

/** الأهداف المتتالية: تراكمي (المراحل حدود تراكمية) أو مستقل (كل مرحلة تبدأ من الصفر والزائد ينتقل للتالية) */
export function dgStage(g, p) { const steps = (Array.isArray(g.steps) ? g.steps : []).map(Number).filter((x) => x > 0); const cur = Math.max(0, +p.current || 0);
  if (!g.seq || !steps.length) { const t = Math.max(.01, +p.target || +g.target || 1); return { i: 0, n: 1, cur, target: t, pct: Math.min(100, cur / t * 100), reached: cur >= t, remaining: Math.max(0, t - cur), over: Math.max(0, cur - t), total: cur }; }
  if (g.seqMode === "fresh") { let used = 0; for (let i = 0; i < steps.length; i++) { const t = steps[i], have = cur - used; if (have < t || i === steps.length - 1) { const c = Math.max(0, have); return { i, n: steps.length, cur: Math.round(c * 100) / 100, target: t, pct: Math.min(100, c / t * 100), reached: c >= t, remaining: Math.max(0, t - c), over: Math.max(0, c - t), total: cur }; } used += t; } }
  const s = [...steps].sort((a, b) => a - b); let i = s.findIndex((t) => cur < t); if (i < 0) i = s.length - 1; const t = s[i];
  return { i, n: s.length, cur, target: t, pct: Math.min(100, cur / t * 100), reached: cur >= t, remaining: Math.max(0, t - cur), over: Math.max(0, cur - t), total: cur }; }
/** فترة الهدف: نقطة بداية الاحتساب (لا تحذف أي سجل — فقط من أين نبدأ العد) */
export function dgFrom(g, ctx) { const now = ctx.now || Date.now(), tz = ctx.tz || "Asia/Riyadh"; let f = 0;
  if (g.period === "stream") f = +ctx.streamStart || 0;
  else if (g.period === "day" || g.period === "week" || g.period === "month") { try { const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(now)).reduce((o, x) => (o[x.type] = x.value, o), {});
      const back = ((+p.hour % 24) * 60 + +p.minute) * 60000; let start = now - back - (now % 60000); if (g.period === "week") { const wd = new Date(now).getUTCDay(); start -= (((wd - (ctx.weekStart ?? 6)) + 7) % 7) * 864e5; } if (g.period === "month") start -= (+p.day - 1) * 864e5; f = start; } catch (_) {} }
  if (g.resetsFollow !== false && ctx.epoch) f = Math.max(f, +ctx.epoch); return Math.max(f, +g.countedFrom || 0); }
/** التقدم الكامل لهدف (يُستخدم في العرض وفي مؤثرات المراحل على الخادم بنفس الحساب) */
export function dgProgress(g, DN, DC, ctx) { const from = dgFrom(g, ctx), gg = { ...g, countedFrom: from || g.countedFrom }; const p = goalProgress(gg, DN || { list: [] }, ctx.now || Date.now(), DC && DC.fx); return { p, st: dgStage(g, p) }; }
/** مؤثرات المراحل على الخادم: مرة واحدة لكل مرحلة (لا تتكرر مع تحديث الصفحة أو إعادة الاتصال) — أعلى مرحلة فقط */
export function dgFxOnDonation(DC, DN, st, ctx) { const out = []; if (!DC || !Array.isArray(DC.goals)) return out;
  for (const g of DC.goals) { if (!g || g.paused || !g.fx || g.fx.on === false) continue; const { st: S } = dgProgress(g, DN, DC, ctx), key = g.id + "|" + S.i + "|" + S.target + "|" + dgFrom(g, ctx);
    const done = st[key] || 0, hit = DG24_MILES.filter((m) => S.pct >= m && m > done && (g.fx.miles ? g.fx.miles.includes(m) : true)); if (!hit.length) continue; const m = Math.max(...hit); st[key] = m;
    const ks = Object.keys(st); if (ks.length > 200) for (const k of ks.slice(0, 50)) delete st[k];
    out.push({ goalId: g.id, m, stage: S.i, stages: S.n, name: g.name, target: S.target, cur: S.cur, currency: g.currency, fx: g.fx }); }
  return out; }

