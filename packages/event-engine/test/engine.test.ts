import { describe, expect, it } from 'vitest';
import type { AlertCommand, EffectCommand, RuleInput } from '@batoot/shared';
import { EventHub, FakeClock, Simulator, sanitizeEvent, summarize } from '../src';

function setup(rules: RuleInput[], settings = {}) {
  const clock = new FakeClock();
  const hub = new EventHub({ clock, settings });
  hub.setRules(rules);
  hub.setEffectConsumers(1);
  const fx: EffectCommand[] = [];
  hub.on('effect', (c) => fx.push(c));
  const sim = new Simulator(hub, clock);
  const run = (ms: number, step = 10) => {
    for (let t = 0; t < ms; t += step) {
      clock.advance(step);
      hub.tick();
    }
  };
  return { clock, hub, fx, sim, run };
}

const giftRule = (extra: Partial<RuleInput> = {}): RuleInput => ({
  id: 'rose',
  trigger: { kind: 'gift', gift: 'Rose', every: 1 },
  effect: { id: 'obstacle' },
  ...extra,
});

describe('منع التكرار', () => {
  it('يتجاهل الحدث المكرر بنفس المعرّف', () => {
    const { hub, fx, sim, run } = setup([giftRule()]);
    const e = sim.gift('Rose');
    sim.resend(e);
    sim.resend(e);
    run(100);
    expect(fx).toHaveLength(1);
    expect(hub.metrics().duplicates).toBe(2);
  });

  it('يحسب سلاسل الهدايا بالفرق ولا يكرر العدّ', () => {
    const { hub, fx, sim, run } = setup([giftRule({ id: 'ten', trigger: { kind: 'gift', gift: 'Rose', every: 10 }, effect: { id: 'boost' } })]);
    const streak = sim.giftStreak('Rose', 10);
    // نفس التحديث يصل مرة أخرى بمعرّف مختلف (يحدث في الشبكات الحقيقية)
    hub.ingest({ ...streak[4], id: 'other-id' });
    run(100);
    expect(fx.filter((f) => f.effect === 'boost')).toHaveLength(1);
    expect(hub.stats.test.totals.gifts).toBe(10);
  });
});

describe('محفزات التكبيس والتعليقات', () => {
  it('يفعّل قدرة خاصة كل 1000 تكبيسة بالضبط', () => {
    const { fx, sim, run } = setup([{ id: 'taps', trigger: { kind: 'likes', every: 1000 }, effect: { id: 'ghost' }, combine: 'separate' }]);
    for (let i = 0; i < 99; i++) sim.likes(10);
    run(50);
    expect(fx).toHaveLength(0);
    sim.likes(15);
    run(50);
    expect(fx).toHaveLength(1);
    sim.likes(2000);
    run(2000);
    expect(fx).toHaveLength(3);
  });

  it('يطابق التعليقات العربية بعد التوحيد', () => {
    const { fx, sim, run } = setup([{ id: 'cmd', trigger: { kind: 'comment', command: 'نيترو', match: 'exact' }, effect: { id: 'boost' } }]);
    sim.comment('  نيتّرو ');
    sim.comment('نيترو الحين');
    run(50);
    expect(fx).toHaveLength(1);
  });
});

describe('الأحداث المتأخرة بعد انقطاع الاتصال', () => {
  it('سياسة merge: لا تُشغَّل الأحداث القديمة بسرعة عشوائية بل تُدمج في تأثير واحد', () => {
    const { hub, fx, sim, run } = setup([giftRule({ combine: 'separate' })], { staleEffects: 'merge' });
    sim.disconnect();
    for (let i = 0; i < 30; i++) sim.gift('Rose');
    expect(sim.backlogSize).toBe(30);
    sim.reconnect(60_000);
    run(3000);
    expect(fx).toHaveLength(1);
    expect(fx[0].strength).toBeLessThanOrEqual(10);
    expect(hub.metrics().stale).toBe(30);
    // تُحتسب في الإحصائيات رغم عدم تشغيل تأثيراتها
    expect(hub.stats.test.totals.gifts).toBe(30);
  });

  it('سياسة drop: لا تأثيرات للأحداث المتأخرة', () => {
    const { fx, sim, run } = setup([giftRule()], { staleEffects: 'drop' });
    sim.disconnect();
    for (let i = 0; i < 5; i++) sim.gift('Rose');
    sim.reconnect();
    run(1000);
    expect(fx).toHaveLength(0);
  });
});

describe('الفصل بين التجريبي والحقيقي', () => {
  it('أحداث المحاكي لا تدخل الإحصائيات الحقيقية', () => {
    const { hub, sim, run } = setup([giftRule()]);
    sim.gift('Lion', 2);
    hub.ingest({ id: 'tiktok:1', platform: 'tiktok', type: 'gift', user: { id: 'u1', name: 'حقيقي' }, gift: { id: 'Rose', name: 'Rose', count: 3, unitValue: 1 } });
    run(100);
    expect(hub.stats.live.totals.gifts).toBe(3);
    expect(hub.stats.test.totals.gifts).toBe(2);
    expect(hub.snapshot().live.topSupporters[0].name).toBe('حقيقي');
  });
});

describe('الجدولة: المعدل، الأولوية، الانتظار، الضغط العكسي', () => {
  it('يحدد عدد التأثيرات في الثانية ولا يفقد الباقي قبل انتهاء الصلاحية', () => {
    const { fx, sim, run } = setup([giftRule({ combine: 'separate' })], { maxEffectsPerSecond: 5 });
    for (let i = 0; i < 20; i++) sim.gift('Rose');
    run(1000);
    expect(fx.length).toBeGreaterThanOrEqual(5);
    expect(fx.length).toBeLessThanOrEqual(11);
    run(4000);
    expect(fx).toHaveLength(20);
  });

  it('التوقيت مرتبط بالساعة وليس بعدد الإطارات', () => {
    const { clock, hub, fx, sim } = setup([giftRule({ combine: 'separate' })], { maxEffectsPerSecond: 2 });
    for (let i = 0; i < 10; i++) sim.gift('Rose');
    for (let i = 0; i < 1000; i++) hub.tick(); // ألف إطار بدون تقدم الوقت
    expect(fx.length).toBeLessThanOrEqual(2);
    clock.advance(1000);
    hub.tick();
    expect(fx.length).toBeLessThanOrEqual(4);
  });

  it('يحترم فترة الانتظار ويدمج الهدايا المتتالية أثناءها', () => {
    const { fx, sim, run } = setup([giftRule({ cooldownMs: 2000, combine: 'strength' })]);
    sim.gift('Rose');
    run(50);
    for (let i = 0; i < 5; i++) sim.gift('Rose');
    run(1000);
    expect(fx).toHaveLength(1);
    run(1200);
    expect(fx).toHaveLength(2);
    expect(fx[1].strength).toBe(5);
    expect(fx[1].label).toContain('×5');
  });

  it('الأولوية الأعلى تُنفّذ أولاً', () => {
    const { fx, sim, run } = setup(
      [
        { id: 'low', trigger: { kind: 'gift', gift: 'Rose' }, effect: { id: 'a' }, priority: 1 },
        { id: 'high', trigger: { kind: 'gift', gift: 'Lion' }, effect: { id: 'boss' }, priority: 10 },
      ],
      { maxEffectsPerSecond: 1 },
    );
    sim.gift('Rose');
    sim.gift('Lion');
    run(10);
    expect(fx[0].effect).toBe('boss');
  });

  it('الضغط العكسي: عند امتلاء الطابور تُسقط الأقل أولوية', () => {
    const { hub, fx, sim, run } = setup(
      [
        { id: 'flood', trigger: { kind: 'likes', every: 1 }, effect: { id: 'spark' }, priority: 1, combine: 'separate' },
        { id: 'vip', trigger: { kind: 'gift', gift: 'Lion' }, effect: { id: 'boss' }, priority: 9 },
      ],
      { maxQueue: 10, maxEffectsPerSecond: 1 },
    );
    sim.likes(40);
    sim.gift('Lion');
    expect(hub.scheduler.depth).toBeLessThanOrEqual(10);
    run(20);
    expect(fx[0].effect).toBe('boss');
    expect(hub.metrics().dropped).toBeGreaterThan(0);
  });

  it('بدون لعبة متصلة تنتظر التأثيرات ثم تنتهي صلاحيتها ولا تتراكم', () => {
    const { hub, fx, sim, run } = setup([giftRule()], { effectTtlMs: 2000 });
    hub.setEffectConsumers(0);
    for (let i = 0; i < 5; i++) sim.gift('Rose');
    run(2500);
    expect(fx).toHaveLength(0);
    expect(hub.metrics().expired).toBeGreaterThan(0);
    expect(hub.scheduler.depth).toBe(0);
  });

  it('التكرار يُنفذ بفواصل زمنية', () => {
    const { fx, sim, run } = setup([giftRule({ effect: { id: 'obstacle', repeat: 3, repeatIntervalMs: 500 } })]);
    sim.gift('Rose');
    run(400);
    expect(fx).toHaveLength(1);
    run(1200);
    expect(fx.map((f) => f.repeatIndex)).toEqual([0, 1, 2]);
  });
});

describe('وضع الطوارئ', () => {
  it('يفرغ الطابور ويوقف التأثيرات حتى الاستئناف', () => {
    const { hub, fx, sim, run } = setup([giftRule({ combine: 'separate' })], { maxEffectsPerSecond: 1 });
    for (let i = 0; i < 10; i++) sim.gift('Rose');
    run(20);
    hub.control('panic');
    expect(hub.scheduler.depth).toBe(0);
    sim.gift('Rose');
    run(3000);
    const n = fx.length;
    expect(n).toBeLessThanOrEqual(1);
    hub.control('resume');
    sim.gift('Rose');
    run(1500);
    expect(fx.length).toBe(n + 1);
  });
});

describe('المساعدون ضد المخربين', () => {
  it('يختار الفريق بالتعليق ويطبق قيود القواعد', () => {
    const { hub, fx, sim, run } = setup([
      { id: 'sab', trigger: { kind: 'gift', gift: 'Rose' }, team: 'saboteurs', effect: { id: 'obstacle' } },
      { id: 'help', trigger: { kind: 'gift', gift: 'Rose' }, team: 'helpers', effect: { id: 'heal' } },
    ]);
    hub.setTeams({ enabled: true, mode: 'comment' });
    const a = sim.viewer(1);
    const b = sim.viewer(2);
    sim.comment('!help', a);
    sim.comment('مخرب', b);
    sim.gift('Rose', 1, a);
    sim.gift('Rose', 1, b);
    run(100);
    expect(fx.map((f) => f.effect).sort()).toEqual(['heal', 'obstacle']);
    expect(hub.snapshot().test.teams.helpers.members[0].name).toBe(a.name);
  });
});

describe('التنبيهات', () => {
  it('تنبيه واحد لسلسلة الهدايا عند نهايتها', () => {
    const { hub, sim } = setup([]);
    const alerts: AlertCommand[] = [];
    hub.on('alert', (a) => alerts.push(a));
    hub.setAlertRules([{ id: 'g', trigger: { kind: 'gift' }, design: 'neon-pulse', title: '{name} أرسل {gift} ×{count}' }]);
    sim.giftStreak('Rose', 5);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].title).toContain('×5');
  });
});

describe('التنظيف الأمني للمدخلات', () => {
  it('يرفض الأحداث غير الصالحة ويزيل محارف التحكم', () => {
    expect(sanitizeEvent({ id: 1 })).toBeNull();
    expect(sanitizeEvent({ id: 'x', platform: 'evil', type: 'gift', user: { id: 1 } })).toBeNull();
    const e = sanitizeEvent({ id: 'x', platform: 'tiktok', type: 'like', likes: 5e9, user: { id: 1, name: '‮abc<script>' }, test: 'yes' });
    expect(e?.user.name).toBe('abc<script>'.slice(0, 40));
    expect(e?.likes).toBe(1_000_000);
    expect(e?.test).toBe(false);
  });
});

describe('اختبار الضغط', () => {
  it('يتحمل 20 ألف حدث ويكتشف كل التكرارات بزمن استجابة منخفض', () => {
    const { clock, hub, sim } = setup(
      [
        { id: 'taps', trigger: { kind: 'likes', every: 100 }, effect: { id: 'spark' }, priority: 2 },
        { id: 'gifts', trigger: { kind: 'gift', minValue: 1 }, effect: { id: 'boost' }, priority: 6 },
        { id: 'big', trigger: { kind: 'gift', minValue: 1000 }, effect: { id: 'boss' }, priority: 10, cooldownMs: 3000 },
      ],
      { maxEffectsPerSecond: 20 },
    );
    const before = hub.metrics();
    let dups = 0;
    let sent = 0;
    const t0 = performance.now();
    for (let s = 0; s < 100; s++) {
      const r = sim.batch(200, 1000, 0.05);
      dups += r.dups;
      sent += r.sent;
      for (let k = 0; k < 5; k++) {
        clock.advance(10);
        hub.tick();
      }
    }
    const cpuMs = performance.now() - t0;
    const rep = summarize(sent, dups, 5000, before, hub.metrics());
    expect(rep.after.duplicates - rep.before.duplicates).toBe(dups);
    expect(rep.after.processed).toBe(sent - dups);
    expect(rep.after.queueDepth).toBeLessThanOrEqual(400);
    // 20 ألف حدث يجب أن تُعالج في أقل من ثانيتين من وقت المعالج
    expect(cpuMs).toBeLessThan(2000);
  });
});
