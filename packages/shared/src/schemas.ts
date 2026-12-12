import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z
  .string()
  .min(10, 'كلمة المرور 10 أحرف على الأقل')
  .max(200)
  .refine((p) => /[A-Za-z؀-ۿ]/.test(p) && /\d/.test(p), 'يجب أن تحتوي على حروف وأرقام');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(2).max(40),
  acceptTerms: z.literal(true),
});
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });

export const checkoutSchema = z.object({
  planId: z.enum(['pro', 'ultimate', 'agency']),
  period: z.enum(['month', 'year']),
  method: z.enum(['moyasar', 'bank_transfer']).default('moyasar'),
  coupon: z.string().trim().toUpperCase().max(40).optional(),
});

export const ticketSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(2).max(60),
  category: z.enum(['general', 'billing', 'technical', 'agency', 'developer', 'report']),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(5000),
});

export const overlayStyleSchema = z.object({
  primary: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#39FF88'),
  secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#B46BFF'),
  text: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#FFFFFF'),
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#0B0C12'),
  opacity: z.number().min(0).max(1).default(0.85),
  font: z.enum(['alexandria', 'plex', 'chakra']).default('alexandria'),
  scale: z.number().min(0.5).max(2.5).default(1),
  direction: z.enum(['rtl', 'ltr']).default('rtl'),
  layout: z.enum(['column', 'row', 'grid']).default('column'),
  animation: z.enum(['slide', 'pop', 'glow', 'none']).default('slide'),
  maxItems: z.number().int().min(1).max(20).default(5),
  title: z.string().max(40).default(''),
});
export type OverlayStyle = z.infer<typeof overlayStyleSchema>;

export const overlayConfigSchema = z.object({
  type: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  style: overlayStyleSchema,
});
export type OverlayConfig = z.infer<typeof overlayConfigSchema>;

export const kickConnectSchema = z.object({ broadcasterUserId: z.number().int().positive() });
