import type { LiveEvent } from '@batoot/shared';

type KickUser = { user_id?: number | null; username?: string | null; profile_picture?: string | null; is_anonymous?: boolean };

/** تحويل أحداث Kick الرسمية إلى النموذج الموحّد */
export function normalizeKick(type: string, messageId: string, p: Record<string, any>): LiveEvent | null {
  const u = (x?: KickUser) =>
    x && !x.is_anonymous && x.user_id
      ? { id: String(x.user_id), name: x.username ?? 'Kick', avatarUrl: x.profile_picture || undefined }
      : { id: 'anonymous', name: 'مجهول' };
  const base = { id: `kick:${messageId}`, platform: 'kick' as const, occurredAt: Date.parse(p.created_at ?? '') || undefined };
  switch (type) {
    case 'chat.message.sent':
      return { ...base, type: 'comment', user: u(p.sender), text: String(p.content ?? '').replace(/\[emote:\d+:[^\]]+\]/g, '').trim() };
    case 'channel.followed':
      return { ...base, type: 'follow', user: u(p.follower) };
    case 'channel.subscription.new':
    case 'channel.subscription.renewal':
      return { ...base, type: 'subscribe', user: u(p.subscriber), months: Number(p.duration) || 1 };
    case 'channel.subscription.gifts':
      return { ...base, type: 'gift', user: u(p.gifter), gift: { id: 'kick-gifted-sub', name: 'Gifted Sub', count: Array.isArray(p.giftees) ? p.giftees.length : 1, unitValue: 100 } };
    case 'kicks.gifted':
      return { ...base, type: 'gift', user: u(p.sender), text: p.gift?.message, gift: { id: String(p.gift?.name ?? 'Kicks'), name: String(p.gift?.name ?? 'Kicks'), count: 1, unitValue: Number(p.gift?.amount) || 0 } };
    default:
      return null;
  }
}

