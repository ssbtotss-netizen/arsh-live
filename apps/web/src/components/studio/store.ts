'use client';
import { useEffect, useRef, useState } from 'react';
import { GAME_MODULES, effectNames } from '@batoot/games';
import type { AlertRule, AnyHubMessage, EngineSettings, HubState, LiveEvent, OverlayStyle, RuleInput, TeamConfig } from '@batoot/shared';
import { connectHub, detectHub, type HubClient } from '@/lib/hub';
import type { Locale } from '@/i18n';

export interface OverlayItem {
  id: string;
  type: string;
  name: string;
  style: Partial<OverlayStyle>;
  cloud?: { id: string; token: string };
}

export interface StudioData {
  gameId: string;
  rulesByGame: Record<string, RuleInput[]>;
  teamsByGame: Record<string, Partial<TeamConfig>>;
  alertRules: Partial<AlertRule>[];
  overlays: OverlayItem[];
  engine: Partial<EngineSettings>;
}

const KEY = 'batoot.studio.v1';

export const DEFAULT_ALERTS: Partial<AlertRule>[] = [
  { id: 'a-follow', trigger: { kind: 'follow' }, design: 'new-follower', title: '{name} تابع البث!', durationMs: 4000, priority: 3 },
  { id: 'a-small', trigger: { kind: 'gift', maxValue: 98, every: 1, scope: 'global' }, design: 'neon-pulse', title: '{name} أرسل {gift} ×{count}', durationMs: 4000, priority: 4 },
  { id: 'a-big', trigger: { kind: 'gift', minValue: 99, every: 1, scope: 'global' }, design: 'mega-support', title: '{name} أرسل {gift}!', durationMs: 6000, priority: 8 },
  { id: 'a-legend', trigger: { kind: 'gift', minValue: 20000, every: 1, scope: 'global' }, design: 'throne-scene', title: '{name} — دعم أسطوري', durationMs: 10000, priority: 10 },
  { id: 'a-sub', trigger: { kind: 'subscribe' }, design: 'new-sub', title: '{name} اشترك!', durationMs: 5000, priority: 6 },
  { id: 'a-don', trigger: { kind: 'donation', minAmount: 0 }, design: 'donation-rain', title: '{name} دعم بـ {amount}', durationMs: 6000, priority: 7 },
];

function defaults(): StudioData {
  const rulesByGame: Record<string, RuleInput[]> = {};
  const teamsByGame: Record<string, Partial<TeamConfig>> = {};
  for (const [id, m] of Object.entries(GAME_MODULES)) {
    rulesByGame[id] = m.meta.presets[0].rules;
    teamsByGame[id] = m.meta.presets[0].teams ?? { enabled: false };
  }
  return {
    gameId: 'neon-rush',
    rulesByGame,
    teamsByGame,
    alertRules: DEFAULT_ALERTS,
    overlays: [
      { id: 'ov-gifts', type: 'gift-commands', name: 'قائمة الهدايا', style: {} },
      { id: 'ov-top', type: 'top-supporters', name: 'أقوى الداعمين', style: { primary: '#FFC94D' } },
    ],
    engine: {},
  };
}

export function loadStudio(): StudioData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults(), ...JSON.parse(raw) };
  } catch {
    /* بيانات تالفة: نعود للإعدادات الافتراضية */
  }
  return defaults();
}

/** حالة الاستوديو + الاتصال بالمحور (Worker في المتصفح أو البرنامج المكتبي) */
export function useStudio(locale: Locale) {
  const [data, setData] = useState<StudioData | null>(null);
  const [hub, setHub] = useState<HubClient | null>(null);
  const [state, setState] = useState<HubState | null>(null);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [audit, setAudit] = useState<{ at: number; kind: string; detail: string }[]>([]);
  const [stress, setStress] = useState<{ p: number; report?: any } | null>(null);
  const [sim, setSim] = useState({ offline: false, backlog: 0 });
  const listeners = useRef(new Set<(m: AnyHubMessage) => void>());

  useEffect(() => setData(loadStudio()), []);

  useEffect(() => {
    const d = detectHub();
    const h = d.mode === 'ws' ? connectHub({ mode: 'ws', url: d.url, token: d.token, role: 'control' }) : connectHub({ mode: 'worker', role: 'control', publish: true });
    const off = h.on((m) => {
      if (m.t === 'state') setState(m.s);
      else if (m.t === 'event') setEvents((ev) => [m.e, ...ev].slice(0, 150));
      else if (m.t === 'audit') setAudit(m.items.slice().reverse());
      else if (m.t === 'stressProgress') setStress({ p: m.p });
      else if (m.t === 'stress') setStress({ p: 1, report: m.report });
      else if (m.t === 'sim') setSim({ offline: m.offline, backlog: m.backlog });
      listeners.current.forEach((l) => l(m));
    });
    setHub(h);
    return () => {
      off();
      h.close();
    };
  }, []);

  // مزامنة الإعدادات مع المحور + حفظ محلي
  useEffect(() => {
    if (!data || !hub) return;
    localStorage.setItem(KEY, JSON.stringify(data));
    hub.send({ t: 'cmd', c: 'setRules', rules: data.rulesByGame[data.gameId] ?? [] });
    hub.send({ t: 'cmd', c: 'setTeams', teams: data.teamsByGame[data.gameId] ?? {} });
    hub.send({ t: 'cmd', c: 'setAlertRules', rules: data.alertRules });
    hub.send({ t: 'cmd', c: 'setSettings', settings: data.engine });
    hub.send({ t: 'cmd', c: 'setGame', gameId: data.gameId, effectNames: effectNames(data.gameId, locale) });
  }, [data, hub, locale]);

  return { data, setData, hub, state, events, audit, stress, sim, listeners: listeners.current };
}
