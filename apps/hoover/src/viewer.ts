/** VIEWER URL: صفحة عامة للمشاهدين — اسم اللعبة، المرحلة، حالة البث، الهدايا وتأثيراتها، الفرق، رابط التبرع. بدون أي تحكم */
import { describeEffect, type EffectParams } from './config';
import { iconUrl } from './icons';
import { ServerLink, api, esc, safeUrl, type Msg } from './net';
import { CSS } from './styles';

interface Entry {
  name: string;
  avatar?: string;
  points: number;
  count: number;
  test?: boolean;
}
interface View {
  game: string;
  store: string;
  live: boolean;
  running: boolean;
  level?: number;
  levelName?: string;
  nextName?: string;
  dirtPct?: number;
  wins?: number;
  phase?: string;
  helpers?: number;
  gifts: { name: string; coins: number | null; image?: string; icon?: string; category: string; effect: string; params?: EffectParams }[];
  board: { help: Record<string, Entry>; sabotage: Record<string, Entry>; top: Record<string, Entry> };
  donations: { enabled: boolean; tipUrl: string | null; helpWords: string[]; sabotageWords: string[]; x2: boolean; multiplier: number } | null;
}

const slug = /^\/v\/([a-z0-9-]{3,40})$/.exec(location.pathname)?.[1] ?? '';
const style = document.createElement('style');
style.textContent =
  CSS +
  `
.vw{max-width:980px;margin:0 auto;padding:18px;display:grid;gap:14px}
.vh{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.vh h1{margin:0;font-size:clamp(22px,4vw,32px)}.vh .st{margin-inline-start:auto;display:flex;gap:6px;flex-wrap:wrap}
.pill{font-size:12px;font-weight:800;border-radius:999px;padding:5px 11px;border:1px solid var(--line);background:var(--card)}.pill.on{border-color:#fe2c55;color:#fff;background:#fe2c55}.pill.ok{border-color:var(--tq);color:var(--tq)}
.prog{height:14px;border-radius:999px;background:#0e1014;border:1px solid var(--line);overflow:hidden}.prog i{display:block;height:100%;background:linear-gradient(90deg,#a8ff78,var(--tq));transition:width .6s}
.gg{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
.gi{display:flex;gap:10px;align-items:center;background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:10px}.gi img{width:44px;height:44px;object-fit:contain;flex:none}
.gi b{display:block}.gi small{color:var(--muted);display:block;font-size:12px}.gi .c{margin-inline-start:auto;font-size:12px;color:var(--gold);white-space:nowrap}
.gi.help{border-inline-start:4px solid var(--tq)}.gi.sabotage,.gi.disable{border-inline-start:4px solid var(--red)}.gi.clean{border-inline-start:4px solid var(--gold)}
.teams{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.lb .r{display:flex;gap:8px;align-items:center;background:#0e1014;border-radius:10px;padding:6px 10px;margin-top:4px}.lb img{width:26px;height:26px;border-radius:50%;object-fit:cover}.lb .n{flex:1}
.fx{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}.fxc{background:#0e1014;border:1px solid var(--line);border-radius:14px;padding:12px;text-align:center}
.fxc .a{height:60px;display:grid;place-items:center}.fxc .a span{width:34px;height:34px;border-radius:50%;background:#f4f6f8;box-shadow:0 0 0 6px rgba(46,230,168,.25);animation:mv 2.2s ease-in-out infinite}
.fxc.s .a span{background:#6d5640;box-shadow:0 0 0 10px rgba(109,86,64,.35);animation:pulse 1.4s ease-in-out infinite}.fxc.g .a span{background:var(--gold);box-shadow:0 0 30px var(--gold);animation:pulse 1s infinite}
@keyframes mv{50%{transform:translateX(40px)}}@keyframes pulse{50%{transform:scale(1.25)}}
.foot{color:var(--muted);font-size:12px;text-align:center}`;
document.head.appendChild(style);
const app = document.getElementById('app')!;
let view: View | null = null;

function lb(title: string, map: Record<string, Entry>, color: string) {
  const r = Object.values(map)
    .filter((e) => !e.test)
    .sort((a, b) => b.points - a.points)
    .slice(0, 8);
  return `<section class="card lb"><h3 style="color:${color}">${esc(title)}</h3>${r.length ? r.map((e, i) => `<div class="r"><b>${i + 1}</b><img src="${esc(safeUrl(e.avatar) || iconUrl('follow'))}" alt="" referrerpolicy="no-referrer"><span class="n">${esc(e.name)}</span><small>${e.points ? e.points.toLocaleString('en-US') : `×${e.count}`}</small></div>`).join('') : '<p class="muted">لا يوجد دعم حقيقي بعد في هذه الجلسة</p>'}</section>`;
}
function render() {
  const v = view;
  if (!v) {
    app.innerHTML = '<div class="vw"><p class="muted">جارٍ التحميل…</p></div>';
    return;
  }
  const help = v.gifts.filter((g) => g.category !== 'sabotage' && g.category !== 'disable');
  const sab = v.gifts.filter((g) => g.category === 'sabotage' || g.category === 'disable');
  const gift = (g: View['gifts'][0]) => `<div class="gi ${esc(g.category)}"><img src="${esc(safeUrl(g.image) || iconUrl(g.icon))}" alt="" referrerpolicy="no-referrer"><div><b>${esc(g.name)}</b><small>${esc(describeEffect(g.effect, g.params))}</small></div><span class="c">${g.coins != null ? `${g.coins} عملة` : ''}</span></div>`;
  const d = v.donations;
  app.innerHTML = `<div class="vw">
    <header class="vh"><svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><path d="M32 3l25 14v30L32 61 7 47V17z" fill="#12151a" stroke="#2ee6a8" stroke-width="3"/><circle cx="32" cy="34" r="13" fill="#f4f6f8"/><circle cx="32" cy="34" r="5" fill="#2ee6a8"/></svg>
      <div><h1>${esc(v.game)}</h1><div class="muted">${esc(v.store)} · BATOOT GAMING</div></div>
      <div class="st"><span class="pill ${v.live ? 'on' : ''}">${v.live ? '● LIVE الآن' : 'البث غير مباشر حالياً'}</span><span class="pill ${v.running ? 'ok' : ''}">${v.running ? 'اللعبة تعمل' : 'اللعبة متوقفة'}</span></div></header>
    ${v.level ? `<section class="card"><h3>المرحلة ${v.level}: ${esc(v.levelName)}</h3><div class="row wrap" style="justify-content:space-between"><span class="muted">الأوساخ المتبقية</span><b style="color:#a8ff78">${v.phase === 'countdown' ? 'العد التنازلي للفوز!' : `${v.dirtPct ?? 0}%`}</b></div><div class="prog"><i style="width:${Math.max(0, Math.min(100, v.dirtPct ?? 0))}%"></i></div><div class="row wrap"><span class="pill">فوز × ${v.wins ?? 0}</span><span class="pill">مكانس مساعدة الآن: ${v.helpers ?? 0}</span><span class="pill">المرحلة التالية: ${esc(v.nextName ?? '')}</span></div></section>` : ''}
    <section class="card"><h3>كيف تساعد أو تخرّب؟</h3><p class="muted">أرسل الهدية في بث تيك توك — التأثير يظهر في اللعبة تلقائياً. القيم بالعملات تظهر فقط بعد التحقق منها من بيانات البث.</p>
      <h4>هدايا المساعدة</h4><div class="gg">${help.map(gift).join('') || '<p class="muted">—</p>'}</div>
      <h4>هدايا التخريب</h4><div class="gg">${sab.map(gift).join('') || '<p class="muted">—</p>'}</div></section>
    <section class="card"><h3>معاينة التأثيرات</h3><div class="fx"><div class="fxc"><div class="a"><span></span></div><b>مكنسة مساعدة</b><p class="muted">تنظف معك حتى ينتهي وقتها وعليها اسمك</p></div><div class="fxc s"><div class="a"><span></span></div><b>أوساخ وتخريب</b><p class="muted">طبقات جديدة تنتشر في أماكن متفرقة</p></div><div class="fxc g"><div class="a"><span></span></div><b>SUPER CLEAN</b><p class="muted">تنظيف كامل ثم عد تنازلي للفوز — والتخريب يلغيه</p></div></div></section>
    <div class="teams">${lb('فريق المساعدة', v.board.help, 'var(--tq)')}${lb('فريق التخريب', v.board.sabotage, 'var(--red)')}</div>
    ${d?.enabled ? `<section class="card"><h3>الدعم بالتبرع (Streamlabs)</h3><p>اكتب في رسالة التبرع: <b style="color:var(--tq)">${d.helpWords.map(esc).join(' / ')}</b> لإزالة الأوساخ، أو <b style="color:var(--red)">${d.sabotageWords.map(esc).join(' / ')}</b> لإضافة أوساخ. قوة التأثير حسب قيمة التبرع${d.x2 ? ` — ومضاعف DONATION X${d.multiplier} مفعّل الآن (داخل اللعبة فقط)` : ''}.</p>${d.tipUrl && /^https:\/\//.test(d.tipUrl) ? `<a class="btn primary" href="${esc(d.tipUrl)}" target="_blank" rel="noopener noreferrer">صفحة التبرع</a>` : ''}</section>` : ''}
    <p class="foot">صفحة عرض فقط — لا يمكن التحكم في اللعبة من هنا. التأثيرات تُنفَّذ فقط عند وصول دعم حقيقي.</p></div>`;
}
function onMsg(m: Msg) {
  if (m.t === 'hello') view = m as unknown as View;
  else if (!view) return;
  else if (m.t === 'game') Object.assign(view, m);
  else if (m.t === 'board') view.board = m.board as View['board'];
  else if (m.t === 'live') view.live = !!m.live;
  else return;
  render();
}
render();
if (slug) {
  void api<View>(`/api/public/viewer?v=${slug}`).then((r) => {
    if (r.ok && !view) {
      view = r.data;
      render();
    }
  });
  new ServerLink({ role: 'viewer', v: slug }, onMsg);
}
