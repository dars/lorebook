import { z } from 'zod';
export const StartingItem = z.object({
  name: z.string().trim().min(1).max(120),
  nameEn: z.string().max(120).default(''),
  catalogId: z.string().max(160).optional(),
  quantity: z.number().int().min(1).max(999),
});
export const BackgroundKit = z.object({
  label: z.string().trim().min(1).max(80),
  gold: z.number().int().min(0).max(1000000),
  items: z.array(StartingItem).max(50),
});
export const BackgroundKits = z.array(BackgroundKit).max(10);
export type BackgroundKit = z.infer<typeof BackgroundKit>;
