import { FeatEffect } from './effects';
import { z } from 'zod';

/** 身分與分類獨立於名稱；自創的「警覺」不套用系統警覺的效果。 */
export const CustomFeat = z.object({
  id: z.string().min(1).max(160).regex(/^[A-Za-z0-9_-]+$/),
  name: z.string().trim().min(1).max(120),
  nameEn: z.string().max(120).default(''),
  category: z.enum(['origin', 'style']),
  description: z.string().max(20000).default(''),
  effects: z.array(FeatEffect).max(30).default([]),
  repeatable: z.boolean().default(false),
});
export type CustomFeat = z.infer<typeof CustomFeat>;
export const featChoiceId = (id: string) => `homebrew-feat:${id}`;
