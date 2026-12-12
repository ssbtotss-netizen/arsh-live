/**
 * هدايا المحاكي. الأيقونات رسومات أصلية خاصة ببطوط قيمنق (ليست صور هدايا المنصات).
 * أثناء البث الحقيقي تُعرض صور الهدايا التي ترسلها المنصة نفسها في الحدث.
 * القيم تقريبية لأغراض المحاكاة فقط.
 */
export type GiftTier = 'common' | 'rare' | 'epic' | 'legendary';

export interface SimGift {
  id: string;
  name: { ar: string; en: string };
  value: number;
  icon: string;
  tier: GiftTier;
}

export const SIM_GIFTS: SimGift[] = [
  { id: 'Rose', name: { ar: 'وردة', en: 'Rose' }, value: 1, icon: 'rose', tier: 'common' },
  { id: 'Heart', name: { ar: 'قلب', en: 'Heart' }, value: 5, icon: 'heart', tier: 'common' },
  { id: 'Star', name: { ar: 'نجمة', en: 'Star' }, value: 20, icon: 'star', tier: 'common' },
  { id: 'Crown', name: { ar: 'تاج', en: 'Crown' }, value: 99, icon: 'crown', tier: 'rare' },
  { id: 'Rocket', name: { ar: 'صاروخ', en: 'Rocket' }, value: 500, icon: 'rocket', tier: 'epic' },
  { id: 'Dragon', name: { ar: 'تنين', en: 'Dragon' }, value: 1000, icon: 'dragon', tier: 'epic' },
  { id: 'Lion', name: { ar: 'أسد', en: 'Lion' }, value: 29999, icon: 'lion', tier: 'legendary' },
  { id: 'Universe', name: { ar: 'المجرة', en: 'Universe' }, value: 44999, icon: 'galaxy', tier: 'legendary' },
];

export const TIER_COLORS: Record<GiftTier, string> = {
  common: '#7CFFB2',
  rare: '#4FD1FF',
  epic: '#B46BFF',
  legendary: '#FFC94D',
};

/** أسماء مشاهدين للمحاكي — تظهر دائماً بوسم «تجريبي» */
export const SIM_VIEWER_NAMES = [
  'أبو فهد', 'نوره', 'سلطان', 'ريم', 'خالد', 'جود', 'مشاري', 'لمى', 'تركي', 'هيا',
  'فيصل', 'دانة', 'Saad', 'Lulu', 'Majed', 'Sara', 'Rakan', 'Amal', 'Bader', 'Shahad',
];
