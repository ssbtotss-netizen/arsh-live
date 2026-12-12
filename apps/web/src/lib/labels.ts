/** تسميات مشتركة بين مكونات الخادم والعميل */
export const ACCESS_LABEL = {
  free: { ar: 'مجاني', en: 'Free' },
  subscription: { ar: 'ضمن الاشتراك', en: 'In subscription' },
  purchase: { ar: 'شراء مستقل', en: 'One-time purchase' },
};
export const STATUS_LABEL = {
  available: { ar: 'متاح', en: 'Available' },
  beta: { ar: 'نسخة تجريبية', en: 'Beta' },
  'in-development': { ar: 'قيد التطوير', en: 'In development' },
  planned: { ar: 'مخطط', en: 'Planned' },
};

/** وسوم التوافق في المتجر — ما ليس هنا (أسماء برامج وإصدارات) يُعرض كما هو */
export const COMPAT_LABEL: Record<string, { ar: string; en: string }> = {
  browser: { ar: 'المتصفح', en: 'Browser' },
  desktop: { ar: 'برنامج الكمبيوتر', en: 'Desktop app' },
  portrait: { ar: 'طولي', en: 'Portrait' },
  landscape: { ar: 'عرضي', en: 'Landscape' },
  keyboard: { ar: 'لوحة المفاتيح', en: 'Keyboard' },
  gamepad: { ar: 'يد التحكم', en: 'Gamepad' },
  mouse: { ar: 'الفأرة', en: 'Mouse' },
  'browser-source': { ar: 'مصدر متصفح', en: 'Browser source' },
};
