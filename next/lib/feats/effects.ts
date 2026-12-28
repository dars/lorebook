import { skillLabel } from '@/lib/rules/skill-label';
import creationData from '@/lib/creation/creation-data.json';
import { z } from 'zod';
import type { Character } from '@/lib/domain/character';

export const FeatEffect = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ac'), value: z.number().int().min(-20).max(20), condition: z.enum(['always', 'armored', 'unarmored', 'shield']).default('always') }),
  z.object({ kind: z.literal('weapon'), attack: z.number().int().min(-20).max(20), damage: z.number().int().min(-20).max(20), scope: z.enum(['all', 'melee', 'ranged', 'unarmed']).default('all') }),
  z.object({ kind: z.literal('skill'), skill: z.string().min(1).max(80), value: z.number().int().min(-20).max(20) }),
]);
export type FeatEffect = z.infer<typeof FeatEffect>;
/** 角色持有快照才生效；同一不可重複專長不因重複匯入疊加。 */
export function featEffects(c: Pick<Character, 'features'>): FeatEffect[] {
  const seen = new Set<string>();
  return c.features.flatMap(f => {
    const feat = f.homebrewFeat;
    if (!feat || (!feat.repeatable && seen.has(feat.id))) return [];
    seen.add(feat.id);
    return feat.effects ?? [];
  });
}
export function featAcBonus(c: Character) {
  const armor = c.equipment.some(e => e.quantity > 0 && e.equipped && e.itemType === 'armor' && ['light', 'medium', 'heavy'].includes(e.armorCategory));
  const shield = c.equipment.some(e => e.quantity > 0 && e.equipped && e.itemType === 'armor' && e.armorCategory === 'shield');
  return featEffects(c).reduce((sum, e) => sum + (e.kind === 'ac' && (e.condition === 'always' || (e.condition === 'armored' && armor) || (e.condition === 'unarmored' && !armor) || (e.condition === 'shield' && shield)) ? e.value : 0), 0);
}
export function featWeaponBonus(c: Character, scope: 'melee' | 'ranged' | 'unarmed') {
  return featEffects(c).reduce((sum, e) => e.kind === 'weapon' && (e.scope === scope || (e.scope === 'all' && scope !== 'unarmed')) ? { attack: sum.attack + e.attack, damage: sum.damage + e.damage } : sum, { attack: 0, damage: 0 });
}
export const featSkillBonus = (c: Pick<Character, 'features'>, name: string, nameEn: string) =>
  featEffects(c).reduce((sum, e) => sum + (e.kind === 'skill' &&
    (e.skill === nameEn || skillLabel(e.skill) === skillLabel(name)) ? e.value : 0), 0);
export function featEffectLabel(e: FeatEffect) {
  const signed = (n: number) => `${n >= 0 ? '+' : ''}${n}`;
  if (e.kind === 'ac') return `${({ always: '常駐', armored: '著甲時', unarmored: '未著甲時', shield: '持盾時' })[e.condition]} AC ${signed(e.value)}`;
  if (e.kind === 'skill') return `${skillLabel(creationData.skills.find(s => s.nameEn === e.skill)?.name ?? e.skill)} ${signed(e.value)}`;
  return `${({ all: '所有武器', melee: '近戰武器', ranged: '遠程武器', unarmed: '徒手' })[e.scope]}命中 ${signed(e.attack)}／傷害 ${signed(e.damage)}`;
}
