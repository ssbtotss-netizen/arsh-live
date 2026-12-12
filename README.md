# Batoot Gaming | بطوط قيمنق

منصة سعودية للبث التفاعلي: ألعاب أصلية تتحكم فيها هدايا المشاهدين، مودات لألعاب الكمبيوتر، أوفرلاي وتنبيهات متحركة، محاكي بث، لوحة تحكم من الجوال، واشتراكات — لـ TikTok LIVE وYouTube وTwitch وKick.

## 🆕 v0.3.0 — منصة المكنسة الخارقة للإنتاج

موقع كامل على خادم واحد (`apps/hoover`):
- **الحسابات ولوحة التحكم**: لوحة صانع المحتوى مع البداية بثماني خطوات، ومعالج START LIVE، والمراقبة.
- **الروابط الأربعة لكل صانع محتوى**: GAME، STREAM، OVERLAY، VIEWER.
- **الربط الحقيقي**: TikTok LIVE عبر مزود مُدار، و Streamlabs عبر Socket API الرسمي مع DONATION X2.
- **مكتبة الهدايا الذكية**: بطاقات وصور، SMART و AUTO GIFT SETUP، والهدايا المكتشفة من البث.
- **الحفظ والاستعادة**: حالة اللعبة تُحفظ تلقائياً وتُستعاد.
- **قوائم البث**: ستة تصاميم.

```bash
pnpm install && pnpm --filter @batoot/hoover build
HOOVER_DATA=/tmp/batoot node apps/hoover/server/server.mjs   # http://localhost:4600
```

- النشر: [docs/DEPLOY.md](docs/DEPLOY.md) (Render Blueprint في `render.yaml`، تقريباً 7.25$ شهرياً).
- التفاصيل وتقرير الاختبارات: [docs/SUPER_HOOVER.md](docs/SUPER_HOOVER.md).
- التقدم: [PROGRESS.md](PROGRESS.md).

![الصفحة الرئيسية](docs/screenshots/home.png)

**تجربة بدون تثبيت:** `pnpm --filter @batoot/web demo` يبني صفحة واحدة مستقلة (`apps/web/demo/dist/batoot-demo.html`) تعمل بدون خادم. فيها الألعاب الثلاث، وهدايا محاكاة، والتنبيهات، ونظام الفريقين، وأرقام المحرك الحية. تفتح على الجوال مباشرة.

| الاستوديو | برنامج Windows | الجوال |
|---|---|---|
| ![](docs/screenshots/studio-neon.png) | ![](docs/screenshots/desktop-app.png) | ![](docs/screenshots/demo-mobile.png) |
| ![](docs/screenshots/studio-rules.png) | ![](docs/screenshots/desktop-mods.png) | ![](docs/screenshots/play-portrait.png) |
| ![](docs/screenshots/studio-stress.png) | ![](docs/screenshots/admin-orders.png) | ![](docs/screenshots/remote-mobile.png) |

كل الصور في [docs/screenshots](docs/screenshots) التُقطت من النسخة الفعلية أثناء الاختبار.

## ماذا يوجد في المستودع؟

```
apps/
  hoover/     المكنسة الخارقة (Three.js) — شاشة البث + لوحة التحكم + خادم الأحداث
  web/        الموقع + الاستوديو + صفحات مصادر المتصفح (Next.js 16, Tailwind 4) — يُصدَّر كملفات ثابتة
  server/     خادم المنصة (NestJS 11 + PostgreSQL/PGlite + Redis اختياري + WebSocket)
  desktop/    برنامج Windows (Electron 45): المحور في Worker مستقل + خادم OBS محلي + اقتران الجوال
packages/
  shared/        النماذج المشتركة: الأحداث، القواعد، الباقات، الكتالوج، البروتوكول
  event-engine/  محرك الأحداث: منع التكرار، الطابور، الأولويات، الضغط العكسي، المحاكي، اختبار الضغط
  connectors/    طبقات ربط المنصات: Twitch EventSub، YouTube Live Chat، Kick، مصدر TikTok المصرّح
  games/         محرك الألعاب + 3 ألعاب + مشغل التنبيهات المتحركة
  mod-manager/   مدير المودات + جسر Minecraft (داتاباك + RCON)
  sdk/           SDK المطورين + ملف batoot-gaming.json + أداة validate/simulate
docs/            التحليل المرجعي، البنية، متطلبات المنصات، صور الواجهات
```

## التشغيل المحلي (5 دقائق)

المتطلبات: Node.js 22+ و pnpm 10+.

```bash
pnpm install
pnpm dev            # الموقع على http://localhost:3000 والخادم على http://localhost:4000
```

- لا تحتاج قاعدة بيانات للتجربة: الخادم يستخدم **PGlite** (PostgreSQL مضمّن) ويحفظ في `apps/server/data/pglite`.
- افتح `http://localhost:3000/ar/studio/` لتجربة المحاكي والألعاب والقواعد والتنبيهات والأوفرلاي بدون أي حساب.
- لجعل حساب ما مديراً: `ADMIN_EMAILS=you@example.com pnpm dev:server` ثم سجّل بهذا البريد وافتح `/ar/admin/`.

### الأوامر

| الأمر | الوظيفة |
|---|---|
| `pnpm dev` | الموقع + الخادم بوضع التطوير |
| `pnpm test` | كل الاختبارات (62 اختباراً في 6 حزم) |
| `pnpm typecheck` | فحص الأنواع لكل الحزم |
| `pnpm build` | بناء الموقع (ملفات ثابتة في `apps/web/out`) والخادم (`apps/server/dist/main.js`) |
| `pnpm --filter @batoot/web demo` | بناء صفحة التجربة المستقلة (ملف HTML واحد) |
| `pnpm desktop:dev` | تشغيل برنامج الكمبيوتر محلياً (بعد بناء الموقع) |
| `pnpm desktop:dist:win` | بناء مثبت Windows (على جهاز Windows أو عبر CI) |
| `pnpm sdk validate examples/storm-pack` | فحص ملف batoot-gaming.json لإضافة (المسار نسبةً لمجلد `packages/sdk`) |
| `pnpm sdk simulate examples/storm-pack` | تشغيل إضافة على أحداث محاكاة |

## متغيرات البيئة

الخادم: انسخ `apps/server/.env.example` إلى `apps/server/.env`. أهمها:

| المتغير | الوصف |
|---|---|
| `DATABASE_URL` | PostgreSQL للإنتاج (بدونه يُستخدم PGlite) |
| `REDIS_URL` | اختياري — لتوزيع رسائل WebSocket بين عدة نسخ من الخادم |
| `WEB_URL`, `WEB_ORIGINS`, `PUBLIC_API_URL` | روابط الموقع والخادم وCORS |
| `ADMIN_EMAILS` | بريد المدراء |
| `MOYASAR_SECRET_KEY`, `MOYASAR_WEBHOOK_SECRET` | بوابة ميسّر — تبقى في الخادم فقط |
| `BANK_IBAN`, `BANK_BENEFICIARY` | تفعيل الدفع بالتحويل البنكي |
| `SELLER_VAT_NUMBER` | الرقم الضريبي على الفواتير |
| `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` | تطبيق مطور Kick لربط القنوات رسمياً |

الموقع (`apps/web/.env.example`): `NEXT_PUBLIC_API_URL` و `NEXT_PUBLIC_DOWNLOAD_URL`.

## النشر

**Docker (الأسهل):**

```bash
cp apps/server/.env.example apps/server/.env   # عدّل القيم
docker compose up -d --build                    # PostgreSQL + Redis + الخادم :4000 + الموقع :3000
```

**بدون Docker:** الموقع ملفات ثابتة (`apps/web/out`) تُرفع لأي استضافة/CDN (Cloudflare Pages، Netlify، Nginx، GitHub Pages). الخادم يعمل بـ `node apps/server/dist/main.js` على أي خدمة Node (Render، Railway، VPS) مع PostgreSQL.

## برنامج Windows

```bash
pnpm --filter @batoot/web build
cd apps/desktop && node build.mjs && npx electron-builder --win nsis --x64
```

- المثبت `BatootGaming-Setup-<version>.exe` يُبنى تلقائياً في GitHub Actions على `windows-latest` (ملف `.github/workflows/ci.yml`).
- التوقيع الرقمي: ضع شهادة Code Signing في أسرار المستودع `WIN_CSC_LINK` و `WIN_CSC_KEY_PASSWORD`.
- التحديثات التلقائية: اضبط `BATOOT_UPDATE_URL` (خادم ملفات عادي)؛ electron-updater يتحقق من بصمة SHA-512 قبل التثبيت.

## الأمان باختصار

كلمات المرور بـ Argon2id، الجلسات مخزنة كبصمات SHA-256، كوكي httpOnly + حماية CSRF، تحديد معدل الطلبات، تحقق الدفع من البوابة مباشرة (لا تفعيل من صفحة الرجوع)، توقيع RSA لإشعارات Kick، مفاتيح مستقلة لكل أوفرلاي، الخادم المحلي للبرنامج يرفض اتصالات المواقع الأخرى ويشترط رموزاً، أسماء المشاهدين تُنظف قبل أي أمر Minecraft، وفحص أمني آلي للإضافات قبل المراجعة البشرية. التفاصيل في [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## ربط المنصات

راجع [docs/PLATFORMS.md](docs/PLATFORMS.md) لما تحتاجه كل منصة (مفاتيح، صلاحيات، روابط إعادة توجيه) — وخصوصاً ملاحظة TikTok: لا توجد واجهة رسمية عامة لقراءة أحداث البث، والمنصة لا تتجاوز أي حماية ولا تطلب كلمات مرور.

---

### English summary

Batoot Gaming is an Arabic-first interactive streaming platform: original browser games driven by viewer gifts, a mod manager (Minecraft bridge via datapack + RCON), 14 live overlays, 15 animated alerts + 2 scenes, a live simulator with stress testing, phone remote via temporary QR pairing, subscriptions (Moyasar + bank transfer, server-side verification), agencies, a super-admin dashboard, and a developer SDK (`batoot-gaming.json`). Monorepo: Next.js 16 static site, NestJS 11 API (PostgreSQL/PGlite, optional Redis), Electron 45 desktop app with the event hub in a worker thread. Run `pnpm install && pnpm dev`, open `/en/studio/`. See [PROGRESS.md](PROGRESS.md) for exact status and known gaps.
