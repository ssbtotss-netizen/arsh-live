# ربط منصات البث — المتطلبات بدقة

المبدأ: نستخدم الوسائل الرسمية أو المصرّح بها فقط، لا نطلب ولا نخزن كلمات مرور المنصات، ولا نتجاوز أي حماية. كل منصة في طبقة مستقلة: تعطلها لا يوقف البقية، وحالة الاتصال تظهر مباشرة مع إعادة اتصال تلقائية.

| المنصة | الطريقة | الحالة | ما تحتاجه أنت |
|---|---|---|---|
| Twitch | EventSub عبر WebSocket (رسمي) | منفذ، مختبر على محاكي البروتوكول | تطبيق في dev.twitch.tv: Client ID + إضافة رابط الاستوديو كـ OAuth Redirect URL |
| YouTube Live | YouTube Data API v3 — liveChatMessages (رسمي) | منفذ، مختبر على محاكي | OAuth Client (Web) في Google Cloud بصلاحية `youtube.readonly` + رابط إعادة التوجيه. الحصة اليومية الافتراضية محدودة: للبث الطويل اطلب زيادة الحصة |
| Kick | Public API + Webhooks موقعة RSA (رسمي) | منفذ، مختبر بتوقيع حقيقي في الاختبارات | تطبيق مطور Kick: `KICK_CLIENT_ID` و`KICK_CLIENT_SECRET`، ورابط Webhook عام: `https://<api>/integrations/kick/webhook` |
| TikTok LIVE | مصدر أحداث تختاره يرسل للخادم | نقطة الاستقبال جاهزة ومختبرة | **قرار**: مزوّد خارجي أو وصول رسمي (انظر بالأسفل) |

## Twitch
الصلاحيات المطلوبة: `moderator:read:followers channel:read:subscriptions bits:read user:read:chat`.
الأحداث: المتابعة، الاشتراك، رسائل الاشتراك، إهداء الاشتراكات، Bits (كهدايا بقيمة 1 لكل Bit)، الغارات، الدردشة.

## YouTube
الأحداث: الدردشة، Super Chat وSuper Sticker (كدونيشن بالمبلغ والعملة)، العضويات الجديدة والإنجازات، العضويات المهداة.
رسائل ما قبل الاتصال تُعلَّم `replayed` فلا تطلق تأثيرات قديمة.

## Kick
بعد OAuth (PKCE) يشترك الخادم تلقائياً في: `chat.message.sent`، `channel.followed`، `channel.subscription.new/renewal/gifts`، `kicks.gifted`.
كل Webhook يُرفض إن لم يكن توقيعه صحيحاً أو كان أقدم من 10 دقائق أو مكرراً (`Kick-Event-Message-Id`). الأحداث تصل للبرنامج عبر WebSocket الخادم.

## TikTok LIVE — لماذا يحتاج قراراً؟
TikTok لا يوفر حالياً واجهة رسمية عامة لقراءة الهدايا والتعليقات أثناء البث. أغلب الأدوات في السوق (ومنها الموقع المرجعي) تقرأ البث بطرق غير رسمية. التزاماً بشرطك، لم نضمّن أي اتصال غير رسمي. الخيارات:

1. **مزوّد خارجي مدفوع** يعطيك مفتاح API ويتحمل الاتصال (مثل Euler Stream). قبل الاعتماد عليه راجع شروطه ومدى توافقها مع شروط TikTok، لأن بعض المزودين يعتمدون هم أيضاً على طرق غير رسمية. بعدها نكتب جسراً صغيراً يرسل الأحداث لنقطة الاستقبال أدناه.
2. **طلب وصول رسمي من TikTok** (عبر TikTok for Developers أو فريق الشراكات) إن توفر لحسابك.

### واجهة الاستقبال (جاهزة)
```
POST /integrations/tiktok/relay
Authorization: Bearer <مفتاح المصدر من لوحة التحكم>
Content-Type: application/json

{ "events": [
  { "id": "7412345", "type": "gift", "occurredAt": 1765460000000,
    "user": { "id": "u1", "name": "نوره", "avatarUrl": "https://..." },
    "gift": { "id": "5655", "name": "Rose", "count": 3, "unitValue": 1, "streakId": "g-77", "streakEnd": false } },
  { "id": "7412346", "type": "like", "user": { "id": "u2", "name": "Saad" }, "likes": 15 },
  { "id": "7412347", "type": "comment", "user": { "id": "u3", "name": "Fahad" }, "text": "!help" }
] }
```
- حتى 100 حدث في الطلب، كل حدث يُنظف ويُعاد ترقيم معرّفه بـ `tiktok:` ويُمنع تكراره في المحرك.
- سلاسل الهدايا: أرسل العدد التراكمي مع نفس `streakId` — المحرك يحسب الفرق ولا يكرر العدّ.
