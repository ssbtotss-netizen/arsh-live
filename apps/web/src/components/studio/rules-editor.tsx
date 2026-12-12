'use client';
import { useRef, useState } from 'react';
import { GAME_MODULES } from '@batoot/games';
import { SIM_GIFTS, parseRuleset, type RuleInput, type TeamConfig, type Trigger } from '@batoot/shared';
import type { HubClient } from '@/lib/hub';
import { tr, type Locale } from '@/i18n';
import { Badge, Btn, Notice, cx } from '../ui';

const inp = 'h-9 rounded-lg border border-white/10 bg-black/40 px-2.5 text-sm outline-none focus:border-neon/60';
const KINDS: Trigger['kind'][] = ['gift', 'likes', 'follow', 'share', 'subscribe', 'join', 'comment', 'donation', 'raid'];
const KIND_L: Record<Trigger['kind'], { ar: string; en: string }> = {
  gift: { ar: 'هدية', en: 'Gift' }, likes: { ar: 'تكبيس', en: 'Taps' }, follow: { ar: 'متابعة', en: 'Follow' }, share: { ar: 'مشاركة', en: 'Share' },
  subscribe: { ar: 'اشتراك', en: 'Subscribe' }, join: { ar: 'دخول', en: 'Join' }, comment: { ar: 'تعليق', en: 'Comment' }, donation: { ar: 'دونيشن', en: 'Donation' }, raid: { ar: 'غارة', en: 'Raid' },
};

export function defaultTrigger(kind: Trigger['kind']): Trigger {
  switch (kind) {
    case 'gift':
      return { kind, gift: 'Rose', every: 1, scope: 'global' };
    case 'likes':
      return { kind, every: 1000 };
    case 'comment':
      return { kind, command: '!help', match: 'exact' };
    case 'donation':
      return { kind, minAmount: 0 };
    case 'raid':
      return { kind, minViewers: 0 };
    default:
      return { kind } as Trigger;
  }
}

export function TriggerEditor({ t, onChange, locale }: { t: Trigger; onChange: (t: Trigger) => void; locale: Locale }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select className={inp} value={t.kind} onChange={(e) => onChange(defaultTrigger(e.target.value as Trigger['kind']))}>
        {KINDS.map((k) => (
          <option key={k} value={k}>{tr(locale, KIND_L[k])}</option>
        ))}
      </select>
      {t.kind === 'gift' && (
        <>
          <input className={cx(inp, 'w-32')} list="gift-names" value={t.gift ?? ''} placeholder={L('أي هدية', 'Any gift')} onChange={(e) => onChange({ ...t, gift: e.target.value || undefined })} />
          <datalist id="gift-names">{SIM_GIFTS.map((g) => <option key={g.id} value={g.id}>{g.name[locale]}</option>)}</datalist>
          <label className="text-xs text-muted">{L('كل', 'every')}</label>
          <input type="number" min={1} className={cx(inp, 'w-20')} value={t.every ?? 1} onChange={(e) => onChange({ ...t, every: Math.max(1, Number(e.target.value)) })} />
          <input type="number" min={0} className={cx(inp, 'w-24')} placeholder={L('قيمة ≥', 'value ≥')} value={t.minValue ?? ''} onChange={(e) => onChange({ ...t, minValue: e.target.value === '' ? undefined : Number(e.target.value) })} />
          <input type="number" min={0} className={cx(inp, 'w-24')} placeholder={L('قيمة ≤', 'value ≤')} value={t.maxValue ?? ''} onChange={(e) => onChange({ ...t, maxValue: e.target.value === '' ? undefined : Number(e.target.value) })} />
          <select className={inp} value={t.scope ?? 'global'} onChange={(e) => onChange({ ...t, scope: e.target.value as 'global' | 'user' })}>
            <option value="global">{L('عدّ للجميع', 'count all viewers')}</option>
            <option value="user">{L('عدّ لكل مشاهد', 'count per viewer')}</option>
          </select>
        </>
      )}
      {t.kind === 'likes' && <><label className="text-xs text-muted">{L('كل', 'every')}</label><input type="number" min={1} className={cx(inp, 'w-24')} value={t.every} onChange={(e) => onChange({ ...t, every: Math.max(1, Number(e.target.value)) })} /></>}
      {t.kind === 'comment' && (
        <>
          <input className={cx(inp, 'w-32')} value={t.command} onChange={(e) => onChange({ ...t, command: e.target.value })} />
          <select className={inp} value={t.match ?? 'exact'} onChange={(e) => onChange({ ...t, match: e.target.value as 'exact' })}>
            <option value="exact">{L('مطابق', 'exact')}</option>
            <option value="startsWith">{L('يبدأ بـ', 'starts with')}</option>
            <option value="contains">{L('يحتوي', 'contains')}</option>
          </select>
        </>
      )}
      {t.kind === 'donation' && <><input type="number" min={0} className={cx(inp, 'w-24')} value={t.minAmount ?? 0} onChange={(e) => onChange({ ...t, minAmount: Number(e.target.value) })} /><input className={cx(inp, 'w-16')} maxLength={3} placeholder="SAR" value={t.currency ?? ''} onChange={(e) => onChange({ ...t, currency: e.target.value.toUpperCase() || undefined })} /></>}
      {t.kind === 'raid' && <input type="number" min={0} className={cx(inp, 'w-24')} value={t.minViewers ?? 0} onChange={(e) => onChange({ ...t, minViewers: Number(e.target.value) })} />}
    </div>
  );
}

function Num({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; step?: number }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <input type="number" className={cx(inp, 'w-24')} value={value} min={min} max={max} step={step} onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value))))} />
    </label>
  );
}

export function RulesEditor({ locale, gameId, rules, teams, onRules, onTeams, hub }: { locale: Locale; gameId: string; rules: RuleInput[]; teams: Partial<TeamConfig>; onRules: (r: RuleInput[]) => void; onTeams: (t: Partial<TeamConfig>) => void; hub: HubClient | null }) {
  const L = (ar: string, en: string) => tr(locale, { ar, en });
  const meta = GAME_MODULES[gameId]?.meta;
  const [open, setOpen] = useState<string | null>(rules[0]?.id ?? null);
  const [msg, setMsg] = useState<{ tone: 'neon' | 'danger'; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const upd = (i: number, r: RuleInput) => onRules(rules.map((x, k) => (k === i ? r : x)));
  const effName = (id: string) => {
    const e = meta?.effects.find((x) => x.id === id);
    return e ? tr(locale, e.name) : id;
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ format: 'batoot-ruleset', version: 1, name: `${meta?.name[locale]} — ${new Date().toISOString().slice(0, 10)}`, game: gameId, rules, teams }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `batoot-${gameId}-rules.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importJson = async (f: File) => {
    try {
      const rs = parseRuleset(JSON.parse(await f.text()));
      if (rs.game !== gameId) throw new Error(L(`الملف مخصص للعبة ${rs.game}`, `File is for game ${rs.game}`));
      onRules(rs.rules);
      onTeams(rs.teams);
      setMsg({ tone: 'neon', text: L(`تم استيراد ${rs.rules.length} قاعدة`, `Imported ${rs.rules.length} rules`) });
    } catch (e) {
      setMsg({ tone: 'danger', text: `${L('ملف غير صالح', 'Invalid file')}: ${e instanceof Error ? e.message.slice(0, 200) : ''}` });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Btn size="sm" onClick={() => {
          const id = `rule-${Date.now().toString(36)}`;
          onRules([...rules, { id, trigger: { kind: 'gift', gift: 'Rose', every: 1, scope: 'global' }, effect: { id: meta?.effects[0]?.id ?? 'boost' } }]);
          setOpen(id);
        }}>+ {L('قاعدة جديدة', 'New rule')}</Btn>
        <select className={inp} defaultValue="" onChange={(e) => {
          const p = meta?.presets.find((x) => x.id === e.target.value);
          if (p) {
            onRules(p.rules);
            onTeams(p.teams ?? { enabled: false });
            setMsg({ tone: 'neon', text: L(`تم تحميل «${p.name.ar}»`, `Loaded “${p.name.en}”`) });
          }
          e.target.value = '';
        }}>
          <option value="" disabled>{L('مجموعات جاهزة…', 'Presets…')}</option>
          {meta?.presets.map((p) => <option key={p.id} value={p.id}>{tr(locale, p.name)}</option>)}
        </select>
        <Btn size="sm" variant="soft" onClick={exportJson}>⬇ {L('تصدير JSON', 'Export JSON')}</Btn>
        <Btn size="sm" variant="soft" onClick={() => file.current?.click()}>⬆ {L('استيراد', 'Import')}</Btn>
        <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        <span className="ms-auto text-xs text-muted">{rules.length} {L('قاعدة', 'rules')}</span>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

      <div className="glass rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" className="accent-[#39FF88]" checked={!!teams.enabled} onChange={(e) => onTeams({ ...teams, enabled: e.target.checked })} />
            {L('نظام الفريقين: المساعدون ضد المخربين', 'Teams: Helpers vs Saboteurs')}
          </label>
          {teams.enabled && (
            <>
              <select className={inp} value={teams.mode ?? 'comment'} onChange={(e) => onTeams({ ...teams, mode: e.target.value as TeamConfig['mode'] })}>
                <option value="comment">{L('الاختيار بالتعليق', 'Pick by comment')}</option>
                <option value="gift">{L('حسب نوع الهدية', 'By gift type')}</option>
                <option value="auto">{L('توزيع تلقائي متوازن', 'Auto-balance')}</option>
              </select>
              <input className={cx(inp, 'w-44')} value={(teams.helperKeywords ?? ['!help', 'مساعد', '1']).join('، ')} onChange={(e) => onTeams({ ...teams, helperKeywords: e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean) })} title={L('كلمات المساعدين', 'Helper keywords')} />
              <input className={cx(inp, 'w-44')} value={(teams.saboteurKeywords ?? ['!sabotage', 'مخرب', '2']).join('، ')} onChange={(e) => onTeams({ ...teams, saboteurKeywords: e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean) })} title={L('كلمات المخربين', 'Saboteur keywords')} />
              {teams.mode === 'gift' && (
                <>
                  <input className={cx(inp, 'w-44')} placeholder={L('هدايا المساعدين', 'Helper gifts')} value={(teams.helperGifts ?? []).join('، ')} onChange={(e) => onTeams({ ...teams, helperGifts: e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean) })} />
                  <input className={cx(inp, 'w-44')} placeholder={L('هدايا المخربين', 'Saboteur gifts')} value={(teams.saboteurGifts ?? []).join('، ')} onChange={(e) => onTeams({ ...teams, saboteurGifts: e.target.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean) })} />
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {rules.map((r, i) => {
          const isOpen = open === r.id;
          const e = r.effect;
          return (
            <div key={r.id} className={cx('glass rounded-xl', r.enabled === false && 'opacity-50')}>
              <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                <input type="checkbox" className="accent-[#39FF88]" checked={r.enabled !== false} onChange={(ev) => upd(i, { ...r, enabled: ev.target.checked })} />
                <button onClick={() => setOpen(isOpen ? null : r.id)} className="flex flex-1 flex-wrap items-center gap-2 text-start text-sm">
                  <Badge tone="muted">{tr(locale, KIND_L[r.trigger.kind])}{r.trigger.kind === 'gift' ? ` ${r.trigger.gift ?? ''}${(r.trigger.every ?? 1) > 1 ? ` ×${r.trigger.every}` : ''}` : r.trigger.kind === 'likes' ? ` ${r.trigger.every}` : r.trigger.kind === 'comment' ? ` ${r.trigger.command}` : ''}</Badge>
                  <span className="text-muted">←</span>
                  <span className="font-bold">{effName(e.id)}</span>
                  {r.team && r.team !== 'any' && <Badge tone={r.team === 'helpers' ? 'neon' : 'danger'}>{r.team === 'helpers' ? L('مساعدون', 'Helpers') : L('مخربون', 'Saboteurs')}</Badge>}
                  <span className="font-tech text-xs text-muted">p{r.priority ?? 5}{r.cooldownMs ? ` • ${(r.cooldownMs / 1000).toFixed(0)}s` : ''}</span>
                </button>
                <button title={L('اختبار التأثير', 'Test effect')} className="rounded-lg bg-white/5 px-2 py-1 text-xs font-bold hover:bg-neon/20" onClick={() => hub?.send({ t: 'control', a: 'effect.test', v: { effect: e.id, strength: e.strength ?? 1, durationMs: e.durationMs ?? 5000 } })}>▶</button>
                <button title={L('نسخ', 'Duplicate')} className="rounded-lg bg-white/5 px-2 py-1 text-xs hover:bg-white/10" onClick={() => onRules([...rules.slice(0, i + 1), { ...r, id: `${r.id}-copy-${Date.now().toString(36).slice(-3)}` }, ...rules.slice(i + 1)])}>⧉</button>
                <button title={L('حذف', 'Delete')} className="rounded-lg bg-white/5 px-2 py-1 text-xs text-danger hover:bg-danger/20" onClick={() => onRules(rules.filter((_, k) => k !== i))}>✕</button>
              </div>
              {isOpen && (
                <div className="space-y-3 border-t border-white/5 px-3 pb-4 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-16 text-xs font-bold text-muted">{L('المحفّز', 'Trigger')}</span>
                    <TriggerEditor t={r.trigger as Trigger} locale={locale} onChange={(t) => upd(i, { ...r, trigger: t })} />
                    <select className={inp} value={r.team ?? 'any'} onChange={(ev) => upd(i, { ...r, team: ev.target.value as RuleInput['team'] })}>
                      <option value="any">{L('أي فريق', 'Any team')}</option>
                      <option value="helpers">{L('المساعدون فقط', 'Helpers only')}</option>
                      <option value="saboteurs">{L('المخربون فقط', 'Saboteurs only')}</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="flex flex-col gap-1 text-xs text-muted">
                      {L('التأثير', 'Effect')}
                      <select className={inp} value={e.id} onChange={(ev) => upd(i, { ...r, effect: { ...e, id: ev.target.value } })}>
                        {meta?.effects.map((x) => <option key={x.id} value={x.id}>{tr(locale, x.name)} {x.team === 'helpers' ? '🛡️' : x.team === 'saboteurs' ? '💣' : ''}</option>)}
                      </select>
                    </label>
                    <Num label={L('القوة', 'Strength')} value={e.strength ?? 1} min={0.1} max={10} step={0.5} onChange={(n) => upd(i, { ...r, effect: { ...e, strength: n } })} />
                    <Num label={L('عدد مرات التنفيذ', 'Repeats')} value={e.repeat ?? 1} min={1} max={50} onChange={(n) => upd(i, { ...r, effect: { ...e, repeat: n } })} />
                    <Num label={L('الفاصل (ms)', 'Interval (ms)')} value={e.repeatIntervalMs ?? 400} min={50} max={60000} step={50} onChange={(n) => upd(i, { ...r, effect: { ...e, repeatIntervalMs: n } })} />
                    <Num label={L('المدة (ms)', 'Duration (ms)')} value={e.durationMs ?? 5000} min={0} max={600000} step={500} onChange={(n) => upd(i, { ...r, effect: { ...e, durationMs: n } })} />
                    <Num label={L('الانتظار (ms)', 'Cooldown (ms)')} value={r.cooldownMs ?? 0} min={0} max={3600000} step={500} onChange={(n) => upd(i, { ...r, cooldownMs: n })} />
                    <Num label={L('الأولوية', 'Priority')} value={r.priority ?? 5} min={1} max={10} onChange={(n) => upd(i, { ...r, priority: n })} />
                    <Num label={L('حد/دقيقة', 'Max/min')} value={r.maxPerMinute ?? 0} min={0} max={10000} onChange={(n) => upd(i, { ...r, maxPerMinute: n })} />
                    <label className="flex flex-col gap-1 text-xs text-muted">
                      {L('الهدايا المتتالية', 'Consecutive gifts')}
                      <select className={inp} value={r.combine ?? 'strength'} onChange={(ev) => upd(i, { ...r, combine: ev.target.value as RuleInput['combine'] })}>
                        <option value="strength">{L('دمج كقوة أكبر', 'Merge into strength')}</option>
                        <option value="repeat">{L('دمج كتكرارات', 'Merge into repeats')}</option>
                        <option value="separate">{L('كل هدية تأثير منفصل', 'Each gift separately')}</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
