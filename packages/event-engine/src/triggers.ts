import type { LiveEvent, Trigger } from '@batoot/shared';

/** توحيد النص العربي للمقارنة: إزالة التشكيل والتطويل وتوحيد الألف والياء */
export function normalizeText(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
    .toLowerCase();
}

export function commentMatches(text: string, command: string, mode: 'exact' | 'startsWith' | 'contains'): boolean {
  const t = normalizeText(text);
  const c = normalizeText(command);
  if (!c) return false;
  if (mode === 'exact') return t === c;
  if (mode === 'startsWith') return t === c || t.startsWith(c + ' ') || t.startsWith(c);
  return t.includes(c);
}

/**
 * عدد «التفعيلات» التي يولّدها الحدث لمحفّز معين.
 * counters تحفظ المتبقي من العدّ بين الأحداث (مثلاً 10 وردات أو 1000 تكبيسة).
 * giftDelta هو عدد الهدايا الجديدة فعلياً بعد احتساب سلاسل الهدايا المتكررة.
 */
export function activations(
  trigger: Trigger,
  e: LiveEvent,
  counterKey: string,
  counters: Map<string, number>,
  giftDelta: number,
): number {
  switch (trigger.kind) {
    case 'gift': {
      if (e.type !== 'gift' || !e.gift || giftDelta <= 0) return 0;
      if (trigger.gift) {
        const want = trigger.gift.toLowerCase();
        if (e.gift.name.toLowerCase() !== want && e.gift.id.toLowerCase() !== want) return 0;
      }
      if (trigger.minValue !== undefined && e.gift.unitValue < trigger.minValue) return 0;
      if (trigger.maxValue !== undefined && e.gift.unitValue > trigger.maxValue) return 0;
      const key = trigger.scope === 'user' ? `${counterKey}|${e.platform}:${e.user.id}` : counterKey;
      return accumulate(counters, key, giftDelta, trigger.every);
    }
    case 'likes': {
      if (e.type !== 'like' || !e.likes) return 0;
      return accumulate(counters, counterKey, e.likes, trigger.every);
    }
    case 'follow':
      return e.type === 'follow' ? 1 : 0;
    case 'share':
      return e.type === 'share' ? 1 : 0;
    case 'subscribe':
      return e.type === 'subscribe' ? 1 : 0;
    case 'join':
      return e.type === 'join' ? 1 : 0;
    case 'raid':
      return e.type === 'raid' && (e.viewers ?? 0) >= trigger.minViewers ? 1 : 0;
    case 'comment':
      return e.type === 'comment' && e.text && commentMatches(e.text, trigger.command, trigger.match) ? 1 : 0;
    case 'donation': {
      if (e.type !== 'donation' || !e.amount) return 0;
      if (trigger.currency && trigger.currency.toUpperCase() !== e.amount.currency.toUpperCase()) return 0;
      return e.amount.value >= trigger.minAmount ? 1 : 0;
    }
  }
}

function accumulate(counters: Map<string, number>, key: string, add: number, every: number): number {
  const total = (counters.get(key) ?? 0) + add;
  const fires = Math.floor(total / every);
  counters.set(key, total - fires * every);
  return fires;
}

/** وصف مختصر للمحفّز يُعرض في أوفرلاي «قائمة الهدايا» */
export function describeTrigger(t: Trigger, lang: 'ar' | 'en' = 'ar'): string {
  const ar = lang === 'ar';
  switch (t.kind) {
    case 'gift':
      return `${t.every > 1 ? `${t.every} × ` : ''}${t.gift || (ar ? 'أي هدية' : 'Any gift')}${t.minValue ? ` (≥${t.minValue})` : ''}`;
    case 'likes':
      return ar ? `${t.every} تكبيسة` : `${t.every} taps`;
    case 'follow':
      return ar ? 'متابعة جديدة' : 'New follow';
    case 'share':
      return ar ? 'مشاركة' : 'Share';
    case 'subscribe':
      return ar ? 'اشتراك' : 'Subscription';
    case 'join':
      return ar ? 'دخول مشاهد' : 'Viewer joined';
    case 'raid':
      return ar ? 'غارة' : 'Raid';
    case 'comment':
      return ar ? `تعليق «${t.command}»` : `Comment “${t.command}”`;
    case 'donation':
      return ar ? `دعم ≥ ${t.minAmount}${t.currency ? ' ' + t.currency : ''}` : `Donation ≥ ${t.minAmount}${t.currency ? ' ' + t.currency : ''}`;
  }
}
