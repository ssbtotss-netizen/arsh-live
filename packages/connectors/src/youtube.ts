import type { LiveEvent } from '@batoot/shared';
import { BaseConnector, type Emit, type StatusCb } from './base';

type Item = {
  id: string;
  snippet: {
    type: string;
    publishedAt?: string;
    displayMessage?: string;
    superChatDetails?: { amountMicros: string; currency: string; userComment?: string };
    superStickerDetails?: { amountMicros: string; currency: string };
    membershipGiftingDetails?: { giftMembershipsCount: number };
    newSponsorDetails?: { memberLevelName?: string };
    memberMilestoneChatDetails?: { memberMonth?: number; userComment?: string };
  };
  authorDetails?: { channelId: string; displayName: string; profileImageUrl?: string };
};

/** تحويل رسائل YouTube Live Chat الرسمية إلى النموذج الموحّد */
export function normalizeYouTube(it: Item, replayed = false): LiveEvent | null {
  const a = it.authorDetails;
  const user = a ? { id: a.channelId, name: a.displayName, avatarUrl: a.profileImageUrl } : { id: 'yt', name: 'YouTube' };
  const base = { id: `youtube:${it.id}`, platform: 'youtube' as const, user, occurredAt: it.snippet.publishedAt ? Date.parse(it.snippet.publishedAt) : undefined, replayed };
  const s = it.snippet;
  switch (s.type) {
    case 'textMessageEvent':
      return { ...base, type: 'comment', text: s.displayMessage ?? '' };
    case 'superChatEvent':
      return { ...base, type: 'donation', amount: { value: Number(s.superChatDetails?.amountMicros ?? 0) / 1e6, currency: s.superChatDetails?.currency ?? 'USD' }, text: s.superChatDetails?.userComment };
    case 'superStickerEvent':
      return { ...base, type: 'donation', amount: { value: Number(s.superStickerDetails?.amountMicros ?? 0) / 1e6, currency: s.superStickerDetails?.currency ?? 'USD' } };
    case 'newSponsorEvent':
      return { ...base, type: 'subscribe', tier: s.newSponsorDetails?.memberLevelName, months: 1 };
    case 'memberMilestoneChatEvent':
      return { ...base, type: 'subscribe', months: s.memberMilestoneChatDetails?.memberMonth, text: s.memberMilestoneChatDetails?.userComment };
    case 'membershipGiftingEvent':
      return { ...base, type: 'gift', gift: { id: 'yt-gift-membership', name: 'Gifted Membership', count: s.membershipGiftingDetails?.giftMembershipsCount ?? 1, unitValue: 100 } };
    default:
      return null;
  }
}

export interface YouTubeOptions {
  accessToken: string;
  liveChatId?: string;
  api?: string;
  fetchImpl?: typeof fetch;
  /** الحد الأدنى بين الاستعلامات لحماية الحصة اليومية */
  minIntervalMs?: number;
}

/**
 * YouTube Live Streaming API (الرسمية) بالاستعلام الدوري مع احترام pollingIntervalMillis.
 * الصفحة الأولى تحتوي رسائل قبل الاتصال فتُعلَّم replayed فلا تُطلق تأثيرات قديمة.
 * ملاحظة: الحصة اليومية الافتراضية محدودة؛ البث الطويل يحتاج طلب زيادة الحصة من Google.
 */
export class YouTubeConnector extends BaseConnector {
  private timer?: ReturnType<typeof setTimeout>;
  private pageToken?: string;
  private chatId?: string;
  private first = true;
  polls = 0;

  constructor(
    private o: YouTubeOptions,
    emit: Emit,
    onStatus: StatusCb,
  ) {
    super('youtube', emit, onStatus);
  }

  private get f() {
    return this.o.fetchImpl ?? fetch;
  }
  private get api() {
    return this.o.api ?? 'https://www.googleapis.com/youtube/v3';
  }

  protected async open() {
    if (!this.o.accessToken) return this.fail('مطلوب تسجيل الدخول بحساب Google (OAuth)', true);
    this.chatId = this.o.liveChatId;
    if (!this.chatId) {
      const r = await this.f(`${this.api}/liveBroadcasts?part=snippet&broadcastStatus=active&broadcastType=all`, { headers: { Authorization: `Bearer ${this.o.accessToken}` } });
      if (r.status === 401) return this.fail('انتهت صلاحية تسجيل الدخول في Google', true);
      const j = (await r.json()) as { items?: { snippet?: { liveChatId?: string } }[] };
      this.chatId = j.items?.[0]?.snippet?.liveChatId;
      if (!this.chatId) throw new Error('لا يوجد بث مباشر نشط على القناة');
    }
    this.first = true;
    this.pageToken = undefined;
    this.setState('connected', 'live chat');
    await this.poll();
  }

  private async poll() {
    if (this.stopped) return;
    const q = new URLSearchParams({ liveChatId: this.chatId!, part: 'snippet,authorDetails', maxResults: '200' });
    if (this.pageToken) q.set('pageToken', this.pageToken);
    let wait = this.o.minIntervalMs ?? 2000;
    try {
      const r = await this.f(`${this.api}/liveChat/messages?${q}`, { headers: { Authorization: `Bearer ${this.o.accessToken}` } });
      this.polls++;
      if (r.status === 401) return this.fail('انتهت صلاحية تسجيل الدخول في Google', true);
      if (r.status === 403) {
        const j = (await r.json().catch(() => ({}))) as { error?: { errors?: { reason?: string }[] } };
        const reason = j.error?.errors?.[0]?.reason ?? 'forbidden';
        return this.fail(reason === 'quotaExceeded' || reason === 'rateLimitExceeded' ? 'تم تجاوز حصة YouTube API' : `YouTube رفض الطلب: ${reason}`);
      }
      if (r.status === 404 || r.status === 410) {
        this.setState('disconnected', 'انتهى البث');
        return;
      }
      if (!r.ok) throw new Error(`YouTube HTTP ${r.status}`);
      const j = (await r.json()) as { items?: Item[]; nextPageToken?: string; pollingIntervalMillis?: number; offlineAt?: string };
      for (const it of j.items ?? []) {
        const e = normalizeYouTube(it, this.first);
        if (e) {
          this.markEvent();
          this.emit(e);
        }
      }
      this.first = false;
      this.pageToken = j.nextPageToken;
      if (j.offlineAt) {
        this.setState('disconnected', 'انتهى البث');
        return;
      }
      wait = Math.max(wait, j.pollingIntervalMillis ?? 0);
    } catch (err) {
      return this.fail(err instanceof Error ? err.message : String(err));
    }
    this.timer = setTimeout(() => this.poll(), wait);
  }

  protected close() {
    clearTimeout(this.timer);
  }
}
