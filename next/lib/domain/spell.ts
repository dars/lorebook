import { z } from 'zod';
export const SpellCastKind = z.enum(['action', 'bonus', 'reaction', 'other']);
export const Spell = z.object({
  /** 內容版本與授予來源分開；舊快照缺少時不猜測版本。 */
  rulesSource: z.object({ edition: z.string(), source: z.string(), catalogId: z.string().optional() }).optional(),
  /** 子職授予是可撤回的覆層，保存原本的手動／其他來源準備狀態。 */
  subclassGrantBase: z.object({ created: z.boolean(), prepared: z.boolean(), alwaysPrepared: z.boolean().optional(), spellAbility: z.string().optional() }).optional(),
  spellAbility: z.string().optional(),
  castingSources: z.array(z.object({source:z.string(),title:z.string(),ability:z.string().optional(),free:z.enum(['atWill','short','long']).optional()})).optional(),
  alwaysPrepared: z.boolean().optional(),
  progressionSource: z.string().optional(),
  homebrewId: z.string().optional(),
  /** 自創法術的資格快照；來源修改或刪除後仍能判斷學派與儀式名額。 */
  homebrewSchool: z.string().optional(),
  homebrewRitual: z.boolean().optional(),
  name: z.string(),
  nameEn: z.string().default(''),
  level: z.number().int(),
  description: z.string().default(''),
  upgrade: z.string().default(''),
  damage: z.string().default(''),
  damageType: z.string().default(''),
  range: z.string().default(''),
  /** 純顯示字串（如 '1 動作'）——邏輯判斷一律看 castKind。 */
  castingTime: z.string().default('1 action'),
  castKind: SpellCastKind.default('action'),
  prepared: z.boolean().default(true),
  concentration: z.boolean().default(false),
});

export type Spell = z.infer<typeof Spell>;
export type SpellCastKind = z.infer<typeof SpellCastKind>;
