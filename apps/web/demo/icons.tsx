// يُشغَّل وقت البناء فقط: يحوّل أيقونات الهدايا الأصلية (React SVG) إلى نصوص SVG للصفحة التجريبية المستقلة
import { renderToStaticMarkup } from 'react-dom/server';
import { SIM_GIFTS } from '@batoot/shared';
import { GiftIcon } from '../src/components/gift-icon';

export const icons: Record<string, string> = Object.fromEntries(SIM_GIFTS.map((g) => [g.icon, renderToStaticMarkup(<GiftIcon icon={g.icon} size={38} />)]));
