/**
 * صفحة تجربة مستقلة (ملف HTML واحد): نفس محرك الأحداث ونفس الألعاب الحقيقية، مع أحداث محاكاة فقط.
 * تُبنى بالأمر: pnpm --filter @batoot/web demo
 */
import { EventHub, Simulator, systemClock } from '@batoot/event-engine';
import { AlertPlayer, GAME_MODULES, GameHost, effectNames, type GameModule } from '@batoot/games';
import { SIM_GIFTS, TIER_COLORS, type LiveEvent, type RuleInput, type Viewer } from '@batoot/shared';

declare const __ICONS__: Record<string, string>;

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const hub = new EventHub({ clock: systemClock });
// أسماء الهدايا بالعربي في التجربة (القواعد تطابق المعرّف أو الاسم، فلا يتأثر الربط)
const AR_GIFT: Record<string, string> = Object.fromEntries(SIM_GIFTS.map((g) => [g.id, g.name.ar]));
const sim = new Simulator(
  {
    ingest: (e) => {
      const ev = e as LiveEvent;
      if (ev.gift && AR_GIFT[ev.gift.id]) ev.gift = { ...ev.gift, name: AR_GIFT[ev.gift.id] };
      return hub.ingest(ev);
    },
    metrics: () => hub.metrics(),
  },
  systemClock,
);
hub.setAlertRules([
  { id: 'a-follow', trigger: { kind: 'follow' }, design: 'new-follower', title: '{name} تابع البث!', durationMs: 3500, priority: 3 },
  { id: 'a-big', trigger: { kind: 'gift', minValue: 99, maxValue: 19999, every: 1, scope: 'global' }, design: 'coronation', title: '{name} أرسل {gift}!', durationMs: 4500, priority: 8 },
  { id: 'a-legend', trigger: { kind: 'gift', minValue: 20000, every: 1, scope: 'global' }, design: 'dragon-wake', title: '{name} — دعم أسطوري', durationMs: 6000, priority: 10 },
]);
// المؤقتات على ساعة monotonic ولا ترتبط بإطارات الرسم
setInterval(() => hub.tick(), 16);

let gameId = 'neon-rush';
let presetIdx = 0;
let portrait = matchMedia('(max-width: 760px)').matches;
let combo = false;
let host: GameHost | null = null;
let alerts: AlertPlayer | null = null;
let sender: 'random' | 'helpers' | 'saboteurs' = 'random';
const joined = new Set<string>();
const PEOPLE: Record<'helpers' | 'saboteurs', Viewer> = {
  helpers: { id: 'demo-nora', name: 'نوره' },
  saboteurs: { id: 'demo-sultan', name: 'سلطان' },
};

hub.on('effect', (c) => host?.applyEffect(c));
hub.on('alert', (a) => alerts?.enqueue(a));
hub.on('control', ({ a, v }) => host?.control(a, v));
hub.on('event', (e) => {
  host?.onEvent(e);
  log(e);
});

const mod = (): GameModule => GAME_MODULES[gameId];
const preset = () => mod().meta.presets[presetIdx] ?? mod().meta.presets[0];
const teamsOn = () => !!preset().teams?.enabled;

function who(): Viewer | undefined {
  if (sender === 'random' || !teamsOn()) return undefined;
  const v = PEOPLE[sender];
  if (!joined.has(v.id)) {
    joined.add(v.id);
    const t = preset().teams;
    sim.comment((sender === 'helpers' ? t?.helperKeywords?.[0] : t?.saboteurKeywords?.[0]) ?? (sender === 'helpers' ? '!help' : '!sabotage'), v);
  }
  return v;
}

/** اسم التأثير الذي ستطلقه الهدية حسب قواعد المجموعة الحالية وفريق المرسل */
function effectFor(giftId: string, value: number): string {
  const team = sender === 'random' || !teamsOn() ? 'any' : sender;
  const rules = (preset().rules as RuleInput[])
    .filter((r) => {
      const t = r.trigger as { kind: string; gift?: string; minValue?: number; maxValue?: number; every?: number };
      if (t.kind !== 'gift' || (t.every ?? 1) !== 1) return false;
      if (t.gift) return t.gift === giftId;
      return (t.minValue ?? 0) <= value && value <= (t.maxValue ?? Infinity);
    })
    .filter((r) => (r.team ?? 'any') === 'any' || r.team === team)
    .sort((a, b) => Number(!!(b.trigger as { gift?: string }).gift) - Number(!!(a.trigger as { gift?: string }).gift) || (b.priority ?? 5) - (a.priority ?? 5));
  const id = rules[0]?.effect.id;
  return mod().meta.effects.find((e) => e.id === id)?.name.ar ?? '';
}

function renderTabs() {
  $('#tabs').innerHTML = Object.values(GAME_MODULES)
    .map((m) => `<button role="tab" aria-selected="${m.meta.id === gameId}" data-g="${m.meta.id}" style="--acc:${m.meta.accent}"><b>${esc(m.meta.name.ar)}</b><span>${esc(m.meta.tagline.ar)}</span></button>`)
    .join('');
}

function renderControls() {
  const p = mod().meta.presets;
  $('#presets').innerHTML = p.length > 1 ? p.map((x, i) => `<button class="chip" aria-pressed="${i === presetIdx}" data-p="${i}">${esc(x.name.ar)}</button>`).join('') : '';
  const senders = $('#senders');
  senders.hidden = !teamsOn();
  senders.innerHTML = teamsOn()
    ? `<span class="lbl">أرسل باسم</span>` +
      [
        ['random', 'مشاهد عشوائي'],
        ['helpers', 'نوره — مساعدة'],
        ['saboteurs', 'سلطان — مخرب'],
      ]
        .map(([k, n]) => `<button class="chip ${k}" aria-pressed="${sender === k}" data-s="${k}">${n}</button>`)
        .join('')
    : '';
  $('#gifts').innerHTML = SIM_GIFTS.map((g) => {
    const eff = effectFor(g.id, g.value);
    return `<button class="gift" data-gift="${g.id}" title="${esc(eff)}"><i>${__ICONS__[g.icon] ?? ''}</i><b style="color:${TIER_COLORS[g.tier]}">${esc(g.name.ar)}</b><small>${eff ? esc(eff) : '—'}</small></button>`;
  }).join('');
  const cmds = (preset().rules as RuleInput[]).map((r) => r.trigger as { kind: string; command?: string }).filter((t) => t.kind === 'comment' && t.command);
  const quick: [string, string][] = [
    ['likes', 'تكبيس ×250'],
    ['follow', 'متابعة'],
    ...[...new Set(cmds.map((t) => t.command!))].slice(0, 4).map((c) => [`c:${c}`, `تعليق ${c}`] as [string, string]),
  ];
  $('#quick').innerHTML = quick.map(([k, n]) => `<button class="act" data-q="${esc(k)}">${esc(n)}</button>`).join('');
  const acts = host?.game.actions ?? [];
  $('#acts').innerHTML = acts.map((a) => `<button class="act strong" data-a="${esc(a.id)}">${esc(a.name.ar)}</button>`).join('');
  $('#actsWrap').hidden = acts.length === 0;
  $('#combo').setAttribute('aria-pressed', String(combo));
  $('#orient').textContent = portrait ? 'عرضي 16:9' : 'طولي 9:16';
}

function mountAlerts() {
  alerts?.destroy();
  const box = $('#alerts');
  box.innerHTML = '';
  alerts = new AlertPlayer(box, { lang: 'ar', width: portrait ? 720 : 1280, height: portrait ? 1280 : 720 });
}

function mount() {
  host?.destroy();
  joined.clear();
  const m = mod();
  hub.setRules(preset().rules);
  hub.setTeams(preset().teams ?? { enabled: false });
  hub.control('game.select', gameId);
  hub.setEffectNames(effectNames(gameId, 'ar'));
  hub.setEffectConsumers(1);
  const box = $('#game');
  box.innerHTML = '';
  $('#stage').classList.toggle('portrait', portrait);
  host = new GameHost(box, m, {
    lang: 'ar',
    orientation: portrait ? 'portrait' : 'landscape',
    difficulty: 'normal',
    perf: 'balanced',
    autoRestartMs: 7000,
    onState: (s) => hub.reportGameState(s),
    onAck: (id, ok) => {
      if (!id.startsWith('local-test')) hub.ack(id, ok);
    },
  });
  mountAlerts();
  renderTabs();
  renderControls();
}

const DESC: Record<string, (e: LiveEvent) => string> = {
  gift: (e) => `${e.gift?.name ?? ''} ×${e.gift?.count ?? 1}`,
  like: (e) => `تكبيس ×${e.likes ?? 0}`,
  comment: (e) => e.text ?? '',
  follow: () => 'متابعة',
  join: () => 'دخول',
};
const logItems: LiveEvent[] = [];
function log(e: LiveEvent) {
  logItems.unshift(e);
  logItems.length = Math.min(logItems.length, 7);
  $('#log').innerHTML = logItems
    .map((x) => `<li><span class="dot ${x.team ?? ''}"></span><b>${esc(x.user.name)}</b><span>${esc((DESC[x.type] ?? ((y: LiveEvent) => y.type))(x))}</span></li>`)
    .join('');
}

setInterval(() => {
  const m = hub.metrics();
  const set = (id: string, v: string) => ($(`#${id}`).textContent = v);
  set('m-exec', String(m.executed));
  set('m-merged', String(m.merged));
  set('m-p95', `${Math.round(m.latencyP95)}ms`);
  set('m-queue', String(m.queueDepth));
}, 500);

document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest('button');
  if (!b) return;
  if (b.id === 'start') {
    b.remove();
    const ready = document.fonts?.load ? document.fonts.load('800 24px "Alexandria Variable"').catch(() => undefined) : Promise.resolve();
    ready.then(mount);
    return;
  }
  if (!host) return;
  const d = b.dataset;
  if (d.g && d.g !== gameId) {
    gameId = d.g;
    presetIdx = 0;
    sender = 'random';
    mount();
  } else if (d.p) {
    presetIdx = Number(d.p);
    sender = 'random';
    mount();
  } else if (d.s) {
    sender = d.s as typeof sender;
    renderControls();
  } else if (d.gift) {
    if (combo) sim.giftStreak(d.gift, 10, who());
    else sim.gift(d.gift, 1, who());
  } else if (d.q) {
    if (d.q === 'likes') sim.likes(250, who());
    else if (d.q === 'follow') sim.follow();
    else if (d.q.startsWith('c:')) sim.comment(d.q.slice(2), who());
  } else if (d.a) {
    host.game.actions?.find((a) => a.id === d.a)?.run();
  } else if (b.id === 'combo') {
    combo = !combo;
    renderControls();
  } else if (b.id === 'orient') {
    portrait = !portrait;
    $('#stage').classList.toggle('portrait', portrait);
    host.setOrientation(portrait ? 'portrait' : 'landscape');
    mountAlerts();
    renderControls();
  } else if (b.id === 'full') {
    host.toggleFullscreen();
  }
});

renderTabs();
$('#stage').classList.toggle('portrait', portrait);
$('#orient').textContent = portrait ? 'عرضي 16:9' : 'طولي 9:16';
