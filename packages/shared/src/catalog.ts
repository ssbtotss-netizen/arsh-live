import type { PlanId } from './plans';

/**
 * كتالوج المتجر — يحتوي فقط على منتجات موجودة فعلياً في هذا المستودع.
 * أي عنصر لم يُنفّذ بعد يظهر في خارطة الطريق بحالة واضحة (planned) ولا يُعرض كمنتج جاهز.
 */
export type ProductKind = 'game' | 'mod' | 'animation' | 'video' | 'overlay' | 'preset' | 'sound';
export type ProductAccess = 'free' | 'subscription' | 'purchase';
export type ProductStatus = 'available' | 'beta' | 'in-development' | 'planned';
type L = { ar: string; en: string };

export interface Product {
  id: string;
  kind: ProductKind;
  name: L;
  summary: L;
  access: ProductAccess;
  minPlan: PlanId;
  /** سعر الشراء المستقل بالريال (للمنتجات access=purchase) */
  price?: number;
  status: ProductStatus;
  version: string;
  compatibility: string[];
  requirements: L;
  tags: string[];
  /** مرجع المعاينة الحية: معرّف اللعبة أو التنبيه أو الأوفرلاي */
  preview: string;
  accent: string;
  changelog: { version: string; date: string; notes: L }[];
}

const RELEASE = '2026-12-11';
const first = (n: L) => [{ version: '0.1.0', date: RELEASE, notes: n }];
const browserReq: L = {
  ar: 'متصفح حديث (Chrome / Edge) أو برنامج بطوط قيمنق على Windows 10/11 — يعمل كمصدر متصفح في OBS وStreamlabs وTikTok LIVE Studio',
  en: 'Modern browser (Chrome / Edge) or the Batoot Gaming app on Windows 10/11 — works as a browser source in OBS, Streamlabs and TikTok LIVE Studio',
};

export const GAMES: Product[] = [
  {
    id: 'neon-rush', kind: 'game', status: 'available', version: '0.1.0', access: 'free', minPlan: 'free', accent: '#39FF88',
    name: { ar: 'سباق النيون', en: 'Neon Rush' },
    summary: {
      ar: 'سباق سيارات تفاعلي على طريق نيون: الهدايا تضع العوائق أو تمنحك النيترو والدرع، والهدية القوية تُطلق شاحنة الزعيم.',
      en: 'Interactive neon highway racer: gifts drop obstacles or grant nitro and shields, big gifts unleash the boss truck.',
    },
    compatibility: ['browser', 'desktop', 'portrait', 'landscape', 'keyboard', 'gamepad'],
    requirements: browserReq, tags: ['racing', 'helpers-vs-saboteurs'], preview: 'neon-rush',
    changelog: first({ ar: 'الإصدار الأول: 10 مستويات، 10 تأثيرات، شاحنة الزعيم، وضع الشبح.', en: 'First release: 10 stages, 10 effects, boss truck, ghost mode.' }),
  },
  {
    id: 'duck-dash', kind: 'game', status: 'available', version: '0.1.0', access: 'free', minPlan: 'free', accent: '#FFD23F',
    name: { ar: 'سباق البط', en: 'Duck Dash' },
    summary: {
      ar: 'كل مشاهد يدخل السباق ببطته باسمه وصورته، والهدايا تدفع بطته للأمام أو تُطلق الدوامات على المتصدر.',
      en: 'Every viewer races their own named duck — gifts push it ahead or unleash whirlpools on the leader.',
    },
    compatibility: ['browser', 'desktop', 'portrait', 'landscape', 'keyboard', 'gamepad'],
    requirements: browserReq, tags: ['racing', 'viewers', 'party'], preview: 'duck-dash',
    changelog: first({ ar: 'الإصدار الأول: جولات متعددة، حتى 16 بطة، لوحة الفائزين.', en: 'First release: multi-round, up to 16 ducks, winners board.' }),
  },
  {
    id: 'zombie-escape', kind: 'game', status: 'available', version: '0.1.0', access: 'subscription', minPlan: 'pro', accent: '#B46BFF',
    name: { ar: 'الهروب من الزومبي', en: 'Zombie Escape' },
    summary: {
      ar: 'اصمد 10 موجات حتى تصل المروحية: المخربون يرسلون زومبي بأسمائهم، والمساعدون يرسلون الذخيرة والحلفاء والضربات الجوية.',
      en: 'Survive 10 waves until the chopper arrives: saboteurs send named zombies, helpers send ammo, allies and airstrikes.',
    },
    compatibility: ['browser', 'desktop', 'portrait', 'landscape', 'keyboard', 'gamepad', 'mouse'],
    requirements: browserReq, tags: ['survival', 'shooter', 'helpers-vs-saboteurs'], preview: 'zombie-escape',
    changelog: first({ ar: 'الإصدار الأول: 10 موجات، زعيم كل 5 موجات، 10 تأثيرات.', en: 'First release: 10 waves, boss every 5 waves, 10 effects.' }),
  },
];

/** بقية مكتبة الألعاب المطلوبة — تظهر كخارطة طريق فقط */
export const ROADMAP_GAMES: L[] = [
  { ar: 'سباق الخيول', en: 'Horse Race' }, { ar: 'تحدي البركان', en: 'Volcano Challenge' },
  { ar: 'صعود الجبل', en: 'Mountain Climb' }, { ar: 'تحدي السقوط', en: 'Fall Challenge' },
  { ar: 'تحدي الجسر', en: 'Bridge Challenge' }, { ar: 'حرب الفرق', en: 'Team War' },
  { ar: 'تحدي كرة القدم', en: 'Football Challenge' }, { ar: 'سباق الشاحنات', en: 'Truck Race' },
  { ar: 'النجاة من الكوارث', en: 'Disaster Survival' }, { ar: 'الهروب من السجن', en: 'Prison Escape' },
  { ar: 'تحدي المتاهة', en: 'Maze Challenge' }, { ar: 'تحدي الوحوش', en: 'Monster Challenge' },
  { ar: 'الدفاع عن القلعة', en: 'Castle Defense' }, { ar: 'تحدي الحفرة', en: 'Pit Challenge' },
  { ar: 'حرب المشاهدين', en: 'Viewers War' }, { ar: 'سباق الدبابات', en: 'Tank Race' },
  { ar: 'تحدي آخر الناجين', en: 'Last Survivor' },
];

export const MODS: Product[] = [
  {
    id: 'minecraft-bridge', kind: 'mod', status: 'beta', version: '0.1.0', access: 'free', minPlan: 'free', accent: '#5BD45B',
    name: { ar: 'جسر ماينكرافت (Java)', en: 'Minecraft Bridge (Java)' },
    summary: {
      ar: 'داتاباك رسمي + اتصال RCON بخادمك: الهدايا تستدعي وحوشاً بأسماء المشاهدين، تغيّر الطقس والجاذبية وحجم اللاعب، وتشفي اللاعب.',
      en: 'Official datapack + RCON to your own server: gifts summon mobs named after viewers, change weather, gravity and player size, heal the player.',
    },
    compatibility: ['Minecraft Java 1.20.5+', 'Vanilla / Paper server', 'Windows 10/11'],
    requirements: {
      ar: 'برنامج بطوط قيمنق + خادم Minecraft Java محلي أو خاص بك (RCON). لا يُستخدم في الخوادم العامة التي تمنع ذلك.',
      en: 'Batoot Gaming app + a local or own Minecraft Java server (RCON). Not for public servers that forbid it.',
    },
    tags: ['sandbox'], preview: 'minecraft-bridge',
    changelog: first({ ar: 'نسخة تجريبية: تثبيت/إزالة/نسخ احتياطي، 11 تأثيراً، مختبرة على محاكي بروتوكول RCON.', en: 'Beta: install/remove/backup, 11 effects, tested against an RCON protocol mock.' }),
  },
];

export const ROADMAP_MODS: { name: L; note: L }[] = [
  { name: { ar: 'GTA V (وضع القصة)', en: 'GTA V (Story Mode)' }, note: { ar: 'عبر ScriptHookV — وضع القصة فقط، ممنوع في GTA Online', en: 'Via ScriptHookV — Story Mode only, never GTA Online' } },
  { name: { ar: 'BeamNG.drive', en: 'BeamNG.drive' }, note: { ar: 'مود Lua رسمي الصيغة', en: 'Official Lua mod format' } },
  { name: { ar: 'Euro Truck Simulator 2 / American Truck Simulator', en: 'Euro Truck Simulator 2 / American Truck Simulator' }, note: { ar: 'عبر SDK الرسمي من SCS', en: 'Via the official SCS SDK' } },
  { name: { ar: 'Assetto Corsa', en: 'Assetto Corsa' }, note: { ar: 'تطبيقات Lua/Python المسموحة', en: 'Allowed Lua/Python apps' } },
  { name: { ar: 'Farming Simulator', en: 'Farming Simulator' }, note: { ar: 'مودات Lua الرسمية', en: 'Official Lua mods' } },
  { name: { ar: 'Roblox', en: 'Roblox' }, note: { ar: 'عبر تجربة Roblox مصرّح بها وHttpService', en: 'Via an authorized Roblox experience + HttpService' } },
];

const alert = (id: string, ar: string, en: string, cat: string, accent: string, access: ProductAccess = 'free'): Product => ({
  id, kind: 'animation', status: 'available', version: '0.1.0', access, minPlan: access === 'free' ? 'free' : 'pro', accent,
  name: { ar, en },
  summary: { ar: `تنبيه متحرك أصلي من فئة «${cat}» يعرض اسم المشاهد وصورته مع صوت مصمم خصيصاً.`, en: `Original animated alert (${en}) showing the viewer's name and avatar with a custom-synthesized sound.` },
  compatibility: ['browser-source', 'desktop'], requirements: browserReq, tags: [cat], preview: id,
  changelog: first({ ar: 'الإصدار الأول', en: 'First release' }),
});

export const ANIMATIONS: Product[] = [
  alert('neon-pulse', 'نبضة النيون', 'Neon Pulse', 'النيون', '#39FF88'),
  alert('inferno', 'الجحيم', 'Inferno', 'النار', '#FF6A2B', 'subscription'),
  alert('thunderstrike', 'ضربة البرق', 'Thunderstrike', 'البرق', '#7FD8FF', 'subscription'),
  alert('frostbite', 'لسعة الجليد', 'Frostbite', 'الجليد', '#A8F0FF'),
  alert('cosmos', 'الكون', 'Cosmos', 'الفضاء', '#9B7BFF', 'subscription'),
  alert('coronation', 'التتويج', 'Coronation', 'التتويج', '#FFC94D', 'subscription'),
  alert('royal-seal', 'الختم الملكي', 'Royal Seal', 'الملوك', '#E0B04A', 'subscription'),
  alert('dragon-wake', 'صحوة التنين', 'Dragon Wake', 'التنانين', '#FF3D6E', 'subscription'),
  alert('turbo-drift', 'درفت توربو', 'Turbo Drift', 'السيارات', '#39FF88'),
  alert('victory-burst', 'انفجار النصر', 'Victory Burst', 'الانتصار', '#FFD23F'),
  alert('defeat-glitch', 'خلل الهزيمة', 'Defeat Glitch', 'الخسارة', '#FF4D6D'),
  alert('mega-support', 'الدعم الأسطوري', 'Mega Support', 'الدعم القوي', '#B46BFF', 'subscription'),
  alert('new-follower', 'متابع جديد', 'New Follower', 'المتابعون', '#39FF88'),
  alert('new-sub', 'مشترك جديد', 'New Subscriber', 'الاشتراكات', '#C07BFF'),
  alert('donation-rain', 'مطر الدعم', 'Donation Rain', 'الدونيشن', '#4FFFC4'),
];

export const VIDEOS: Product[] = [
  { ...alert('firestorm-scene', 'مشهد العاصفة النارية', 'Firestorm Scene', 'فيديو', '#FF6A2B', 'subscription'), kind: 'video',
    summary: { ar: 'مشهد سينمائي متحرك مدته 12 ثانية مع صوت كامل، يعرض اسم الداعم وصورته وسط عاصفة نارية.', en: 'A 12-second cinematic animated scene with full audio, featuring the supporter in a firestorm.' } },
  { ...alert('throne-scene', 'مشهد العرش', 'Throne Scene', 'فيديو', '#FFC94D', 'subscription'), kind: 'video',
    summary: { ar: 'مشهد تتويج متحرك مدته 10 ثوانٍ: الداعم يصعد العرش وسط الأضواء.', en: 'A 10-second coronation scene: the supporter ascends the throne under spotlights.' } },
];

const ov = (id: string, ar: string, en: string, accent: string, access: ProductAccess = 'free'): Product => ({
  id, kind: 'overlay', status: 'available', version: '0.1.0', access, minPlan: access === 'free' ? 'free' : 'pro', accent,
  name: { ar, en },
  summary: { ar: `أوفرلاي «${ar}» برابط مصدر متصفح مستقل، يتحدّث مباشرة في البث عند تعديل الإعدادات.`, en: `“${en}” overlay with its own browser-source link; updates live when you change its settings.` },
  compatibility: ['OBS', 'Streamlabs', 'TikTok LIVE Studio'], requirements: browserReq, tags: ['overlay'], preview: id,
  changelog: first({ ar: 'الإصدار الأول', en: 'First release' }),
});

export const OVERLAYS: Product[] = [
  ov('gift-commands', 'قائمة الهدايا وتأثيراتها', 'Gift Commands', '#39FF88'),
  ov('helpers-list', 'قائمة المساعدين', 'Helpers List', '#39FF88'),
  ov('saboteurs-list', 'قائمة المخربين', 'Saboteurs List', '#FF4D6D'),
  ov('top-supporters', 'أقوى الداعمين', 'Top Supporters', '#FFC94D'),
  ov('player-ranking', 'ترتيب اللاعبين', 'Player Ranking', '#4FD1FF', 'subscription'),
  ov('challenge-goals', 'أهداف التحدي', 'Challenge Goals', '#B46BFF', 'subscription'),
  ov('game-stage', 'مراحل اللعبة', 'Game Stage', '#4FD1FF'),
  ov('score-counter', 'عداد النقاط', 'Score Counter', '#39FF88'),
  ov('health-bar', 'شريط الصحة', 'Health Bar', '#FF4D6D'),
  ov('time-left', 'الوقت المتبقي', 'Time Left', '#FFD23F'),
  ov('last-supporter', 'آخر داعم', 'Last Supporter', '#B46BFF'),
  ov('last-follower', 'آخر متابع', 'Last Follower', '#39FF88'),
  ov('best-player', 'أفضل لاعب', 'Best Player', '#FFC94D', 'subscription'),
  ov('win-loss', 'الفوز والخسارة', 'Win / Loss', '#4FD1FF'),
];

export const PRESETS: Product[] = GAMES.map((g) => ({
  ...g, id: `preset-${g.id}`, kind: 'preset' as const, access: 'free' as const, minPlan: 'free' as const,
  name: { ar: `إعدادات جاهزة: ${g.name.ar}`, en: `Preset: ${g.name.en}` },
  summary: { ar: 'مجموعة قواعد ربط هدايا متوازنة (مساعدون ضد مخربين) قابلة للاستيراد والتعديل.', en: 'A balanced helpers-vs-saboteurs gift rule set, importable and editable.' },
}));

export const ALL_PRODUCTS: Product[] = [...GAMES, ...MODS, ...ANIMATIONS, ...VIDEOS, ...OVERLAYS, ...PRESETS];

export function findProduct(id: string): Product | undefined {
  return ALL_PRODUCTS.find((p) => p.id === id);
}

export const CHANGELOG: { version: string; date: string; items: L[] }[] = [
  {
    version: '0.1.0',
    date: RELEASE,
    items: [
      { ar: 'إطلاق البنية الأساسية: الموقع، الخادم، برنامج الكمبيوتر، محرك الأحداث.', en: 'Core foundation: website, server, desktop app, event engine.' },
      { ar: 'محاكي البث مع وضع اختبار الضغط وقياس زمن الاستجابة.', en: 'Live simulator with stress test and latency metrics.' },
      { ar: 'ثلاث ألعاب أصلية قابلة للعب: سباق النيون، سباق البط، الهروب من الزومبي.', en: 'Three original playable games: Neon Rush, Duck Dash, Zombie Escape.' },
      { ar: '14 أوفرلاي و15 تنبيهاً متحركاً ومشهدان.', en: '14 overlays, 15 animated alerts and 2 scenes.' },
      { ar: 'جسر ماينكرافت التجريبي ومدير المودات (تثبيت، إزالة، نسخ احتياطي، إصلاح).', en: 'Minecraft bridge beta and the mod manager (install, remove, backup, repair).' },
    ],
  },
];
