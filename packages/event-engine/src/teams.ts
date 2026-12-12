import { teamConfigSchema, type LiveEvent, type Team, type TeamConfig } from '@batoot/shared';
import { normalizeText } from './triggers';

/** نظام الفريقين: المساعدون ضد المخربين */
export class TeamManager {
  config: TeamConfig = teamConfigSchema.parse({});
  private assigned = new Map<string, Team>();
  private size: Record<Team, number> = { helpers: 0, saboteurs: 0 };

  configure(cfg: Partial<TeamConfig>) {
    this.config = teamConfigSchema.parse({ ...this.config, ...cfg });
  }

  reset() {
    this.assigned.clear();
    this.size = { helpers: 0, saboteurs: 0 };
  }

  teamOf(platform: string, userId: string): Team | undefined {
    return this.assigned.get(`${platform}:${userId}`);
  }

  counts() {
    return { ...this.size };
  }

  private assign(key: string, team: Team) {
    const prev = this.assigned.get(key);
    if (prev === team) return;
    if (prev) {
      if (this.config.sticky) return;
      this.size[prev]--;
    }
    this.assigned.set(key, team);
    this.size[team]++;
  }

  /** يحدد فريق المرسل لهذا الحدث (أو undefined إذا النظام معطّل / لم يختر بعد) */
  resolve(e: LiveEvent): Team | undefined {
    const c = this.config;
    if (!c.enabled) return undefined;
    const key = `${e.platform}:${e.user.id}`;
    if (e.type === 'comment' && e.text && (c.mode === 'comment' || c.mode === 'auto')) {
      const t = normalizeText(e.text);
      if (c.helperKeywords.some((k) => normalizeText(k) === t)) this.assign(key, 'helpers');
      else if (c.saboteurKeywords.some((k) => normalizeText(k) === t)) this.assign(key, 'saboteurs');
    }
    if (e.type === 'gift' && e.gift && c.mode === 'gift') {
      const g = e.gift.name.toLowerCase();
      const gid = e.gift.id.toLowerCase();
      const hit = (list: string[]) => list.some((x) => x.toLowerCase() === g || x.toLowerCase() === gid);
      if (hit(c.helperGifts)) {
        if (!c.sticky) return 'helpers';
        this.assign(key, 'helpers');
      } else if (hit(c.saboteurGifts)) {
        if (!c.sticky) return 'saboteurs';
        this.assign(key, 'saboteurs');
      }
    }
    if (c.mode === 'auto' && !this.assigned.has(key) && (e.type === 'gift' || e.type === 'like' || e.type === 'follow')) {
      this.assign(key, this.size.helpers <= this.size.saboteurs ? 'helpers' : 'saboteurs');
    }
    return this.assigned.get(key);
  }
}
