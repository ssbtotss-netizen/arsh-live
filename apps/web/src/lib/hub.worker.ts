/// <reference lib="webworker" />
/**
 * محرك الأحداث داخل Web Worker: الاستقبال والجدولة معزولة تماماً عن الرسوميات والصوت والواجهة.
 */
import { EventHub, Simulator, runStressTest, systemClock } from '@batoot/event-engine';
import type { AnyHubMessage, LiveEvent } from '@batoot/shared';

const post = (m: AnyHubMessage) => (self as unknown as Worker).postMessage(m);
const hub = new EventHub({ clock: systemClock });
const sim = new Simulator(hub, systemClock);

hub.on('event', (e) => post({ t: 'event', e }));
hub.on('effect', (c) => post({ t: 'effect', c }));
hub.on('alert', (a) => post({ t: 'alert', a }));
hub.on('control', ({ a, v }) => post({ t: 'control', a, v }));

// المؤقتات على ساعة monotonic ولا ترتبط بالإطارات
setInterval(() => hub.tick(), 16);
setInterval(() => post({ t: 'state', s: hub.snapshot() }), 250);
setInterval(() => post({ t: 'sim', offline: sim.isOffline, backlog: sim.backlogSize }), 500);

function simAction(action: string, a: Record<string, unknown> = {}) {
  const user = typeof a.name === 'string' ? { id: `sim-n-${a.name}`, name: a.name } : undefined;
  switch (action) {
    case 'gift':
      return sim.gift(String(a.gift ?? 'Rose'), Number(a.count ?? 1), user);
    case 'streak':
      return sim.giftStreak(String(a.gift ?? 'Rose'), Number(a.count ?? 10), user);
    case 'likes':
      return sim.likes(Number(a.count ?? 100), user);
    case 'comment':
      return sim.comment(String(a.text ?? ''), user);
    case 'follow':
      return sim.follow(user);
    case 'share':
      return sim.share(user);
    case 'subscribe':
      return sim.subscribe(user);
    case 'join':
      return sim.join(user);
    case 'donation':
      return sim.donation(Number(a.amount ?? 10), String(a.currency ?? 'SAR'), typeof a.text === 'string' ? a.text : undefined, user);
    case 'multi':
      return sim.multi((a.list as { gift: string; count: number }[]) ?? [
        { gift: 'Rose', count: 5 },
        { gift: 'Heart', count: 2 },
        { gift: 'Star', count: 1 },
        { gift: 'Crown', count: 1 },
      ]);
    case 'disconnect':
      return sim.disconnect();
    case 'reconnect':
      return sim.reconnect(Number(a.delayMs ?? 30000));
    case 'flood':
      return sim.batch(Number(a.count ?? 300), Number(a.viewers ?? 400), Number(a.dup ?? 0.05));
  }
}

self.onmessage = (ev: MessageEvent<AnyHubMessage>) => {
  const m = ev.data;
  try {
    switch (m.t) {
      case 'control':
        hub.control(m.a, m.v);
        break;
      case 'ack':
        hub.ack(m.id, m.ok);
        break;
      case 'gameState':
        hub.reportGameState(m.g);
        break;
      case 'event':
        hub.ingest(m.e as LiveEvent);
        break;
      case 'cmd':
        switch (m.c) {
          case 'setRules':
            hub.setRules(m.rules);
            break;
          case 'setAlertRules':
            hub.setAlertRules(m.rules);
            break;
          case 'setTeams':
            hub.setTeams(m.teams);
            break;
          case 'setSettings':
            hub.setSettings(m.settings);
            break;
          case 'setGame':
            hub.control('game.select', m.gameId);
            hub.setEffectNames(m.effectNames);
            break;
          case 'consumers':
            hub.setEffectConsumers(m.n);
            break;
          case 'sim':
            simAction(m.action, m.args);
            break;
          case 'ingest':
            hub.ingest(m.event);
            break;
          case 'audit':
            post({ t: 'audit', items: [...hub.audit.list()].slice(-200) });
            break;
          case 'connection':
            hub.setConnection(m.status);
            break;
          case 'resetTest':
            hub.stats.resetTest();
            break;
          case 'stress':
            runStressTest(hub, sim, systemClock, { eventsPerSecond: m.eventsPerSecond, durationMs: m.durationMs }, (p) => post({ t: 'stressProgress', p })).then((report) =>
              post({ t: 'stress', report }),
            );
            break;
        }
        break;
    }
  } catch (err) {
    post({ t: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
