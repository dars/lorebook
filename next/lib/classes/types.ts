import { Spell } from '@/lib/domain/spell';
import { z } from 'zod';
import { BackgroundKits } from '@/lib/backgrounds/equipment';
import { CatalogSpell } from '@/lib/catalog/types';
import { SubclassFeature } from '@/lib/subclasses/types';
const id = z.string().min(1).max(160).regex(/^[A-Za-z0-9_-]+$/);
const name = z.string().trim().min(1).max(120);
const count = z.number().int().min(0).max(99);
const level = z.number().int().min(1).max(20);
export const ClassLevel = z.object({
  slots: z.array(z.number().int().min(0).max(20)).length(9).default([0, 0, 0, 0, 0, 0, 0, 0, 0]),
  cantrips: count.default(0), spells: count.default(0), asi: z.boolean().default(false), attacks: z.number().int().min(1).max(10).default(1),
});
export const ClassResourceDefinition = z.object({
  id, name, fromLevel: level.default(1), formula: z.enum(['fixed', 'proficiency', 'spellcasting', 'levelTable']).default('fixed'),
  value: count.default(1), minimum: count.default(1), values: z.array(count).length(20).default(Array(20).fill(1)), recovery: z.enum(['short', 'long']).default('long'),
});
export const ClassFeatureDefinition = z.object({ id, name, level, description: z.string().max(20000).default(''), resourceId: z.string().default('') });
export const ClassChoicePool = z.object({ id, name, level: level.default(1), counts: z.array(count).length(20).default(Array(20).fill(1)), activeCounts: z.array(count).length(20).default(Array(20).fill(1)), replace: z.enum(['level', 'long']).default('level'), options: z.array(ClassFeatureDefinition).max(100).default([]) });
export const CustomClass = z.object({
  id, name, nameEn: z.string().max(120).default(''), description: z.string().max(20000).default(''),
  hitDie: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]).default(8),
  primaryAbilities: z.array(z.enum(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])).min(1).max(6).default(['INT']),
  saves: z.array(z.enum(['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'])).length(2).default(['CON', 'INT']),
  skillCount: z.number().int().min(0).max(18).default(2), skillChoices: z.array(z.string().min(1).max(80)).max(18).default([]),
  proficiencies: z.array(z.string().min(1).max(120)).max(50).default([]),
  spellAbility: z.enum(['', 'STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']).default(''), spellMode: z.enum(['prepared', 'known']).default('prepared'),
  spellList: z.array(CatalogSpell.extend({ homebrew: Spell.optional() })).max(500).default([]),
  levels: z.array(ClassLevel).length(20),
  features: z.array(ClassFeatureDefinition).max(200).default([]), resources: z.array(ClassResourceDefinition).max(50).default([]),
  choices: z.array(ClassChoicePool).max(20).default([]), startingEquipment: BackgroundKits.default([]),
  subclassLevels: z.array(level).max(20).default([]),
  subclasses: z.array(z.object({ id, name, nameEn: z.string().default(''), features: z.array(SubclassFeature).max(100).default([]) })).max(30).default([]),
}).superRefine((c, ctx) => {
  const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (new Set(c.saves).size !== 2) issue('豁免熟練需選兩種不同屬性');
  if (c.skillCount > new Set(c.skillChoices).size) issue('技能候選不足');
  if (!c.spellAbility && (c.levels.some(l => l.spells || l.cantrips || l.slots.some(Boolean)) || c.resources.some(r => r.formula === 'spellcasting'))) issue('請設定施法屬性或清除施法成長');
  for (const [i,row] of c.levels.entries()) {
    const ring=Math.max(0,...row.slots.flatMap((n,j)=>n?[j+1]:[]));
    if(row.cantrips>c.spellList.filter(s=>s.level===0).length || row.spells>c.spellList.filter(s=>s.level>0&&s.level<=ring).length) {issue(`${i+1} 級法術清單候選不足，請加入法術或調整可選數量`);break;}
  }
  for(const pool of c.choices) for(let i=pool.level-1;i<20;i++) if(pool.counts[i]>pool.options.filter(o=>o.level<=i+1).length || pool.activeCounts[i]>pool.counts[i]) {issue(`${pool.name}於 ${i+1} 級的學會／啟用數量超過可選範圍`);break;}
  if (c.subclassLevels.length && !c.subclasses.length) issue('設定子職等級後，請新增至少一個子職');
  if (new Set(c.subclassLevels).size !== c.subclassLevels.length) issue('子職等級不能重複');
  if (c.features.some(f => f.resourceId && !c.resources.some(r => r.id === f.resourceId))) issue('能力參照不存在的資源');
  for (const list of [c.features, c.resources, c.choices, c.subclasses]) if (new Set(list.map(x => x.id)).size !== list.length) issue('項目識別碼重複');
  for (const pool of c.choices) if (new Set(pool.options.map(x => x.id)).size !== pool.options.length) issue('選項識別碼重複');
  if (c.subclasses.some(s => s.features.some(f => f.classResourceId && (f.limitedUse || !c.resources.some(r => r.id === f.classResourceId))))) issue('子職資源不存在或與獨立次數衝突');
  if (c.subclasses.some(s => s.features.some(f => !c.subclassLevels.includes(f.level) || f.sharedResource))) issue('子職特性等級需符合母職業，資源請設定獨立次數');
});
export type CustomClass = z.infer<typeof CustomClass>;
export type ClassFeatureDefinition = z.infer<typeof ClassFeatureDefinition>;
export const classKey = (id: string) => `homebrew-class:${id}`;
export function emptyClass(id: string): CustomClass { return CustomClass.parse({ id, name: '未命名職業', skillCount: 0, levels: Array.from({ length: 20 }, (_, i) => ({ asi: [4, 8, 12, 16, 19].includes(i + 1) })) }); }
