import { z } from 'zod';

export const USES_CHOICES = [1, 2, 3, 'proficiency', 'spellcasting'] as const;

/** 種族與子職共用次數、回復時機，避免兩份設定逐漸分歧。 */
export const LimitedUse = z.object({
  uses: z.union(USES_CHOICES.map((uses) => z.literal(uses))),
  recovery: z.enum(['short', 'long']),
  ability: z.enum(['INT', 'WIS', 'CHA']).optional(),
  minimumUses: z.union([z.literal(0), z.literal(1)]).optional(),
});

export type LimitedUse = z.infer<typeof LimitedUse>;

export function limitedUseLabel(value: LimitedUse): string {
  const recovery = value.recovery === 'short' ? '短休' : '長休';
  if (value.uses === 'spellcasting') {
    const ability = value.ability ? { INT: '智力', WIS: '感知', CHA: '魅力' }[value.ability] : '施法屬性';
    return `${ability}調整值次數（至少 ${value.minimumUses ?? 1} 次）／${recovery}`;
  }
  return `${value.uses === 'proficiency' ? '熟練加值' : value.uses} 次／${recovery}`;
}
