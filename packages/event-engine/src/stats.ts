import { eventValue, type Board, type LiveEvent, type SupporterEntry, type Team, type Totals } from '@batoot/shared';

const emptyTotals = (): Totals => ({ likes: 0, gifts: 0, giftValue: 0, follows: 0, comments: 0, shares: 0, subs: 0 });

/** لوحة إحصائيات واحدة (حقيقية أو تجريبية) */
class BoardTracker {
  totals = emptyTotals();
  supporters = new Map<string, SupporterEntry>();
  teamScore: Record<Team, number> = { helpers: 0, saboteurs: 0 };
  lastSupporter?: SupporterEntry & { gift?: string };
  lastFollower?: Board['lastFollower'];

  private entry(e: LiveEvent): SupporterEntry {
    const key = `${e.platform}:${e.user.id}`;
    let s = this.supporters.get(key);
    if (!s) {
      s = { id: key, name: e.user.name, avatarUrl: e.user.avatarUrl, value: 0, gifts: 0, likes: 0 };
      this.supporters.set(key, s);
      if (this.supporters.size > 5000) {
        // نحذف الأقل قيمة للحفاظ على الذاكرة في البثوث الطويلة
        let minK = '';
        let minV = Infinity;
        for (const [k, v] of this.supporters) if (v.value + v.likes / 100 < minV) (minV = v.value + v.likes / 100), (minK = k);
        this.supporters.delete(minK);
      }
    }
    s.name = e.user.name;
    if (e.user.avatarUrl) s.avatarUrl = e.user.avatarUrl;
    if (e.team) s.team = e.team;
    return s;
  }

  add(e: LiveEvent, giftDelta: number, at: number) {
    const t = this.totals;
    switch (e.type) {
      case 'like': {
        t.likes += e.likes ?? 0;
        this.entry(e).likes += e.likes ?? 0;
        break;
      }
      case 'gift': {
        if (giftDelta <= 0 || !e.gift) break;
        const v = giftDelta * e.gift.unitValue;
        t.gifts += giftDelta;
        t.giftValue += v;
        const s = this.entry(e);
        s.gifts += giftDelta;
        s.value += v;
        if (e.team) this.teamScore[e.team] += v;
        this.lastSupporter = { ...s, gift: `${e.gift.name} ×${e.gift.count}` };
        break;
      }
      case 'donation':
      case 'subscribe': {
        if (e.type === 'subscribe') t.subs++;
        const s = this.entry(e);
        const v = eventValue(e);
        s.value += v;
        if (e.team) this.teamScore[e.team] += v;
        this.lastSupporter = { ...s };
        break;
      }
      case 'follow':
        t.follows++;
        this.lastFollower = { ...e.user, at };
        break;
      case 'comment':
        t.comments++;
        if (e.team) this.entry(e);
        break;
      case 'share':
        t.shares++;
        break;
    }
  }

  snapshot(limit = 10): Board {
    const all = [...this.supporters.values()];
    const top = (f: (s: SupporterEntry) => number, filter?: (s: SupporterEntry) => boolean) =>
      all.filter((s) => f(s) > 0 && (!filter || filter(s))).sort((a, b) => f(b) - f(a)).slice(0, limit).map((s) => ({ ...s }));
    return {
      totals: { ...this.totals },
      topSupporters: top((s) => s.value),
      topTappers: top((s) => s.likes),
      teams: {
        helpers: { score: this.teamScore.helpers, members: top((s) => s.value + s.likes / 100 + 0.001, (s) => s.team === 'helpers') },
        saboteurs: { score: this.teamScore.saboteurs, members: top((s) => s.value + s.likes / 100 + 0.001, (s) => s.team === 'saboteurs') },
      },
      lastSupporter: this.lastSupporter ? { ...this.lastSupporter } : undefined,
      lastFollower: this.lastFollower ? { ...this.lastFollower } : undefined,
    };
  }

  isTopGifter(e: LiveEvent): boolean {
    const key = `${e.platform}:${e.user.id}`;
    const me = this.supporters.get(key);
    if (!me || me.value <= 0) return false;
    for (const s of this.supporters.values()) if (s.value > me.value) return false;
    return true;
  }
}

/** يفصل إحصائيات البث الحقيقي عن أحداث المحاكي فصلاً تاماً */
export class StatsTracker {
  live = new BoardTracker();
  test = new BoardTracker();
  board(test?: boolean) {
    return test ? this.test : this.live;
  }
  resetTest() {
    this.test = new BoardTracker();
  }
}
