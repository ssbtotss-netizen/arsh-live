/**
 * الباقات الأولية المقترحة. هذه قيم البذرة (seed) فقط — المصدر الفعلي للأسعار جدول plans في قاعدة البيانات
 * ويمكن تعديلها من لوحة الإدارة.
 */
export type PlanId = 'free' | 'pro' | 'ultimate' | 'agency';
export type BillingPeriod = 'month' | 'year';

export interface PlanLimits {
  platforms: number;
  seats: number;
  proContent: boolean;
  mobileControl: boolean;
  cloudSettings: boolean;
  prioritySupport: boolean;
  agencyPanel: boolean;
}

export interface PlanDef {
  id: PlanId;
  name: { ar: string; en: string };
  /** بالريال السعودي شاملة ضريبة القيمة المضافة */
  priceMonthly: number;
  priceYearly: number;
  currency: 'SAR';
  highlight?: boolean;
  features: { ar: string[]; en: string[] };
  limits: PlanLimits;
}

export const VAT_RATE = 0.15;

export const DEFAULT_PLANS: PlanDef[] = [
  {
    id: 'free',
    name: { ar: 'مجاني', en: 'Free' },
    priceMonthly: 0,
    priceYearly: 0,
    currency: 'SAR',
    features: {
      ar: ['ألعاب ومودات مجانية', 'ربط حساب بث واحد', 'محاكي البث', 'أوفرلاي أساسي'],
      en: ['Free games & mods', 'Link one streaming account', 'Live simulator', 'Basic overlays'],
    },
    limits: { platforms: 1, seats: 1, proContent: false, mobileControl: false, cloudSettings: false, prioritySupport: false, agencyPanel: false },
  },
  {
    id: 'pro',
    name: { ar: 'برو', en: 'Pro' },
    priceMonthly: 49,
    priceYearly: 490,
    currency: 'SAR',
    highlight: true,
    features: {
      ar: ['مكتبة الألعاب والمودات المشمولة', 'أنيميشن احترافي', 'تخصيص متقدم', 'تأثيرات إضافية'],
      en: ['Included games & mods library', 'Pro animations', 'Advanced customization', 'Extra effects'],
    },
    limits: { platforms: 1, seats: 1, proContent: true, mobileControl: false, cloudSettings: false, prioritySupport: false, agencyPanel: false },
  },
  {
    id: 'ultimate',
    name: { ar: 'ألتيميت', en: 'Ultimate' },
    priceMonthly: 79,
    priceYearly: 790,
    currency: 'SAR',
    features: {
      ar: ['جميع مميزات برو', 'دعم المنصات المتعددة', 'التحكم من الجوال', 'إعدادات سحابية', 'أولوية الدعم'],
      en: ['Everything in Pro', 'Multi-platform', 'Mobile control', 'Cloud settings', 'Priority support'],
    },
    limits: { platforms: 4, seats: 1, proContent: true, mobileControl: true, cloudSettings: true, prioritySupport: true, agencyPanel: false },
  },
  {
    id: 'agency',
    name: { ar: 'الوكالات', en: 'Agency' },
    priceMonthly: 299,
    priceYearly: 2990,
    currency: 'SAR',
    features: {
      ar: ['إدارة 10 حسابات مبدئياً', 'لوحة خاصة بالوكالات', 'إدارة اشتراكات صناع المحتوى', 'إحصائيات الوكالة', 'صلاحيات الموظفين'],
      en: ['Manage 10 accounts', 'Agency dashboard', 'Manage creator subscriptions', 'Agency analytics', 'Staff permissions'],
    },
    limits: { platforms: 4, seats: 10, proContent: true, mobileControl: true, cloudSettings: true, prioritySupport: true, agencyPanel: true },
  },
];

/** تفصيل السعر الشامل للضريبة إلى صافي + ضريبة (بالهللة لتجنب أخطاء الكسور) */
export function splitVat(totalHalalas: number, rate = VAT_RATE) {
  const net = Math.round(totalHalalas / (1 + rate));
  return { net, vat: totalHalalas - net, total: totalHalalas };
}
