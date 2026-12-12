/** OVERLAY URL: قوائم البث الشفافة — هدايا المساعدة/التخريب بصورها وقيمتها وتأثيرها + أبطال الدعم. تتحدث مباشرة من الخادم */
import { DEFAULT_SETTINGS, describeEffect, type EffectParams, type OverlaySettings } from './config';
import { iconUrl } from './icons';
import { ServerLink, esc, safeUrl, type Msg } from './net';

interface Entry {
  name: string;
  avatar?: string;
  points: number;
  count: number;
  test?: boolean;
}
interface Recent {
  name: string;
  avatar?: string;
  label: string;
  image?: string;
  icon?: string;
  category: 'help' | 'sabotage' | null;
  points: number;
  test: boolean;
  at: number;
}
interface Board {
  help: Record<string, Entry>;
  sabotage: Record<string, Entry>;
  top: Record<string, Entry>;
  recent: Recent[];
}
interface PubGift {
  name: string;
  nameEn?: string;
  coins: number | null;
  image?: string;
  icon?: string;
  category: string;
  effect: string;
  params?: EffectParams;
  multiplier?: number;
}

const COIN = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#f5c542"/><circle cx="12" cy="12" r="8" fill="#ffd96a" stroke="#c99a1e" stroke-width="1.5"/><path d="M14.6 9.2a3.4 3.4 0 1 0 0 5.6" fill="none" stroke="#a87b10" stroke-width="2" stroke-linecap="round"/></svg>')}`;
const params = new URLSearchParams(location.search);
const preview = params.get('preview') === '1';
const key = /^\/o\/([A-Za-z0-9_-]{20,64})$/.exec(location.pathname)?.[1] ?? '';
let cfg: OverlaySettings = structuredClone(DEFAULT_SETTINGS.overlay);
let board: Board = { help: {}, sabotage: {}, top: {}, recent: [] };
let gifts: PubGift[] = [];
let live = false;
let eventName = '';

const style = document.createElement('style');
document.head.appendChild(style);
const root = document.createElement('div');
root.id = 'ov';
document.body.appendChild(root);

const SAMPLE: Board = {
  help: { a: { name: 'نوره', points: 1990, count: 6 }, b: { name: 'Fahad', points: 320, count: 4 } },
  sabotage: { d: { name: 'سلطان', points: 600, count: 2 } },
  top: { a: { name: 'نوره', points: 1990, count: 6 }, d: { name: 'سلطان', points: 600, count: 2 }, b: { name: 'Fahad', points: 320, count: 4 } },
  recent: [],
};
const SAMPLE_GIFTS: PubGift[] = [
  { name: 'هدية مساعدة', coins: null, icon: 'rose', category: 'help', effect: 'helper', params: { durationSec: 10 } },
  { name: 'هدية سرعة', coins: null, icon: 'bolt', category: 'speed', effect: 'speed', params: { mult: 1.6, durationSec: 15 } },
  { name: 'هدية تخريب', coins: null, icon: 'cup', category: 'sabotage', effect: 'dirt', params: { spots: 4 } },
  { name: 'هدية تعطيل', coins: null, icon: 'cat', category: 'disable', effect: 'pause', params: { durationSec: 6 } },
];
const merge = (o: Partial<OverlaySettings> | null | undefined) => {
  if (!o) return;
  cfg = { ...cfg, ...o, style: ((o.style as string) === 'event' ? 'livefast' : (o.style ?? cfg.style)) as OverlaySettings['style'], show: { ...cfg.show, ...(o.show ?? {}) } };
};

function css() {
  const c = cfg;
  const a = c.opacity;
  const theme: Record<OverlaySettings['style'], string> = {
    basic: `--bg:rgba(0,0,0,${0.42 * a});--row:rgba(0,0,0,${0.3 * a});--bd:transparent;--glow:none;--title:${c.textColor};--radius:14px;--hd:transparent`,
    minimal: `--bg:transparent;--row:transparent;--bd:transparent;--glow:none;--title:${c.textColor};--radius:0;--hd:transparent`,
    neon: `--bg:rgba(6,10,14,${0.78 * a});--row:rgba(255,255,255,${0.06 * a});--bd:${c.accent};--glow:0 0 18px ${c.accent}66, inset 0 0 12px ${c.accent}22;--title:${c.accent};--radius:16px;--hd:transparent`,
    gaming: `--bg:linear-gradient(180deg,rgba(18,22,30,${0.92 * a}),rgba(8,10,14,${0.92 * a}));--row:rgba(255,255,255,${0.07 * a});--bd:rgba(255,255,255,.18);--glow:0 10px 30px rgba(0,0,0,.45);--title:#fff;--radius:6px;--hd:linear-gradient(90deg,${c.accent},#5b8cff)`,
    gold: `--bg:linear-gradient(160deg,rgba(32,24,6,${0.92 * a}),rgba(10,8,4,${0.88 * a}));--row:rgba(245,197,66,${0.1 * a});--bd:#f5c542;--glow:0 0 22px rgba(245,197,66,.35);--title:#ffe08a;--radius:16px;--hd:transparent`,
    livefast: `--bg:linear-gradient(160deg,rgba(254,44,85,${0.82 * a}),rgba(90,20,160,${0.86 * a}));--row:rgba(255,255,255,${0.12 * a});--bd:#ffd1f0;--glow:0 0 26px rgba(254,44,85,.45);--title:#fff;--radius:18px;--hd:transparent`,
  };
  const horiz = c.layout === 'bottom';
  const pos = c.layout === 'right' ? `top:${c.y}px;right:${c.x}px;flex-direction:column` : c.layout === 'left' ? `top:${c.y}px;left:${c.x}px;flex-direction:column` : `bottom:${c.y}px;left:${c.x}px;right:${c.x}px;flex-direction:row;justify-content:center;align-items:flex-end`;
  style.textContent = `
html,body{margin:0;background:transparent;overflow:hidden;font-family:"Alexandria Variable",Tahoma,sans-serif;color:${c.textColor}}
#ov{position:fixed;${pos};display:flex;gap:10px;transform:scale(${c.scale});transform-origin:${c.layout === 'left' ? 'top left' : c.layout === 'right' ? 'top right' : 'bottom center'};${theme[c.style]}}
.box{background:var(--bg);border:2px solid var(--bd);box-shadow:var(--glow);border-radius:var(--radius);padding:10px 12px;min-width:${horiz ? 200 : 250}px;max-width:${horiz ? 460 : 330}px;direction:rtl;position:relative;overflow:hidden}
${c.style === 'gaming' ? '.box{clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));padding-top:0}.hd{margin:0 -12px 6px;padding:7px 12px;background:var(--hd);color:#fff!important;text-transform:uppercase;letter-spacing:.06em}' : ''}
${c.style === 'minimal' ? '.box{padding:4px 2px}.r,.g{text-shadow:0 2px 4px #000,0 0 2px #000}.hd{text-shadow:0 2px 4px #000}' : ''}
${c.style === 'livefast' ? '.box::after{content:"LIVE FAST";position:absolute;top:6px;left:8px;font-size:10px;font-weight:900;letter-spacing:.12em;color:#fff;background:rgba(0,0,0,.25);padding:2px 7px;border-radius:999px}' : ''}
.hd{display:flex;align-items:center;gap:8px;font-weight:900;font-size:15px;color:var(--title);margin-bottom:6px;letter-spacing:.02em}
.hd i{width:10px;height:10px;border-radius:50%;background:currentColor;flex:none}
.hd.help{color:${c.helpColor}}.hd.sab{color:${c.sabotageColor}}
.live{font-size:11px;font-weight:900;padding:2px 8px;border-radius:999px;background:#fe2c55;color:#fff;margin-inline-start:auto}.live.off{background:#444}
.r{display:flex;align-items:center;gap:8px;background:var(--row);border-radius:10px;padding:5px 8px;margin-top:4px;font-size:14px;font-weight:700;animation:in .35s ease-out}
.r img.av{width:26px;height:26px;border-radius:50%;object-fit:cover;background:#222;flex:none}
.r .n{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r .v{font-variant-numeric:tabular-nums;opacity:.9}
.r .k{font-size:12px;font-weight:900;width:18px;text-align:center;opacity:.8}
.g{display:flex;align-items:center;gap:8px;background:var(--row);border-radius:10px;padding:4px 8px;margin-top:4px}
.g img.gi{width:38px;height:38px;object-fit:contain;flex:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
.g .gt{display:grid;flex:1;min-width:0}.g b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g span{font-size:12px;opacity:.92}
.g .c{display:inline-flex;align-items:center;gap:3px;font-weight:900;font-size:12px;color:#ffd96a;white-space:nowrap}.g .c img{width:14px;height:14px}
${horiz ? '.gl{display:flex;gap:6px;flex-wrap:wrap}.gl .g{margin-top:0}' : ''}
.t{font-size:10px;padding:1px 6px;border-radius:999px;border:1px solid currentColor;opacity:.75}
.title{font-size:17px;font-weight:900;color:var(--title);text-align:center;margin-bottom:4px}
.pv{position:fixed;top:6px;left:6px;font:700 11px sans-serif;background:#f5c542;color:#000;padding:3px 8px;border-radius:6px}
@keyframes in{from{transform:translateY(-6px);opacity:0}}`;
}

function rows(map: Record<string, Entry>) {
  return Object.values(map)
    .filter((e) => cfg.show.tests || !e.test)
    .sort((a, b) => b.points - a.points || b.count - a.count)
    .slice(0, Math.max(1, Math.min(10, cfg.rows)));
}
function rowHtml(e: Entry, i: number) {
  const av = cfg.show.avatars ? `<img class="av" src="${esc(safeUrl(e.avatar) || iconUrl('follow'))}" alt="" referrerpolicy="no-referrer">` : '';
  const v = cfg.show.values ? `<span class="v">${e.points ? e.points.toLocaleString('en-US') : `×${e.count}`}</span>` : '';
  return `<div class="r"><span class="k">${i + 1}</span>${av}<span class="n">${esc(e.name)}</span>${e.test ? '<span class="t">تجربة</span>' : ''}${v}</div>`;
}
function list(title: string, cls: string, map: Record<string, Entry>) {
  const r = rows(map);
  return `<div class="box"><div class="hd ${cls}"><i></i>${esc(title)}${cfg.show.live && cls === 'top' ? `<span class="live ${live ? '' : 'off'}">${live ? 'LIVE' : 'OFFLINE'}</span>` : ''}</div>${r.length ? r.map(rowHtml).join('') : '<div class="r" style="opacity:.6">بانتظار أول دعم</div>'}</div>`;
}
const isSab = (g: PubGift) => g.category === 'sabotage' || g.category === 'disable';
function giftList(title: string, cls: string, items: PubGift[]) {
  const n = Math.max(1, Math.min(12, cfg.giftRows));
  const body = items
    .slice(0, n)
    .map((g) => {
      const fx = describeEffect(g.effect, g.params) + ((g.multiplier ?? 1) > 1 ? ` ×${g.multiplier}` : '');
      const coins = cfg.show.giftCoins && g.coins != null ? `<span class="c"><img src="${COIN}" alt="">${g.coins.toLocaleString('en-US')}</span>` : '';
      return `<div class="g"><img class="gi" src="${esc(safeUrl(g.image) || iconUrl(g.icon))}" alt="" referrerpolicy="no-referrer"><div class="gt">${cfg.show.giftNames ? `<b>${esc(g.name)}</b>` : ''}<span>${esc(fx)}</span></div>${coins}</div>`;
    })
    .join('');
  return `<div class="box"><div class="hd ${cls}"><i></i>${esc(title)}</div><div class="gl">${body || '<div class="g" style="opacity:.6">—</div>'}</div></div>`;
}
function render() {
  css();
  const usingSample = preview && !Object.keys(board.top).length && !Object.keys(board.help).length;
  const b = usingSample ? SAMPLE : board;
  const gs = preview && !gifts.length ? SAMPLE_GIFTS : gifts;
  const parts: string[] = [];
  if (cfg.show.title && cfg.layout !== 'bottom') parts.push(`<div class="box"><div class="title">${esc(cfg.title)}</div>${eventName ? `<div style="text-align:center;font-size:12px;opacity:.8">${esc(eventName)}</div>` : ''}</div>`);
  if (cfg.show.giftsHelp) parts.push(giftList('هدايا المساعدة', 'help', gs.filter((g) => !isSab(g))));
  if (cfg.show.giftsSabotage) parts.push(giftList('هدايا التخريب', 'sab', gs.filter(isSab)));
  if (cfg.show.top) parts.push(list('أعلى الداعمين', 'top', b.top));
  if (cfg.show.help) parts.push(list('فريق المساعدة', 'help', b.help));
  if (cfg.show.sabotage) parts.push(list('فريق التخريب', 'sab', b.sabotage));
  if (cfg.show.recent) {
    const rec = b.recent.filter((x) => cfg.show.tests || !x.test).slice(0, cfg.rows);
    parts.push(`<div class="box"><div class="hd"><i></i>آخر الهدايا</div>${rec.map((x) => `<div class="r"><img class="av" src="${esc(safeUrl(x.image) || iconUrl(x.icon))}" alt="" referrerpolicy="no-referrer"><span class="n">${esc(x.name)} — ${esc(x.label)}</span>${x.test ? '<span class="t">تجربة</span>' : ''}</div>`).join('') || '<div class="r" style="opacity:.6">—</div>'}</div>`);
  }
  root.innerHTML = parts.join('') + (preview && (usingSample || gs === SAMPLE_GIFTS) ? '<div class="pv">معاينة — البيانات التوضيحية لا تظهر في البث</div>' : '');
}

function onMsg(m: Msg) {
  if (m.t === 'hello') {
    merge(m.overlay as OverlaySettings);
    if (m.board) board = m.board as Board;
    if (Array.isArray(m.gifts)) gifts = m.gifts as PubGift[];
    live = !!m.live;
    eventName = (m.event as string) && m.event !== 'general' ? String(m.event).toUpperCase() : '';
  } else if (m.t === 'overlay') {
    merge(m.overlay as OverlaySettings);
    if (Array.isArray(m.gifts)) gifts = m.gifts as PubGift[];
    eventName = (m.event as string) && m.event !== 'general' ? String(m.event).toUpperCase() : '';
  } else if (m.t === 'board') board = m.board as Board;
  else if (m.t === 'live') live = !!m.live;
  else if (m.t === 'revoked') board = { help: {}, sabotage: {}, top: {}, recent: [] };
  else return;
  render();
}
if (preview)
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || e.data.t !== 'overlay-preview') return;
    merge(e.data.overlay as OverlaySettings);
    render();
  });
render();
if (key) new ServerLink({ role: 'overlay', k: key }, onMsg);
