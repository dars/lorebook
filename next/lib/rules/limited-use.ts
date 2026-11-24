import type { Character, ClassResource } from '@/lib/domain/character';
import type { LimitedUse } from '@/lib/homebrew/limited-use';
import { effectiveAbility } from './equipment-effects';

type CastingContext = Pick<Character, 'spellcastingAbility' | 'abilityScores' | 'equipment'>;

export function limitedUseMax(use: LimitedUse, pb: number, c?: CastingContext): number {
  if (use.uses === 'proficiency') return pb;
  if (use.uses !== 'spellcasting') return use.uses;
  const ability = use.ability ?? c?.spellcastingAbility;
  const key = ability === 'INT' ? 'int_' : ability === 'WIS' ? 'wis' : ability === 'CHA' ? 'cha' : undefined;
  // 尚未有施法屬性的角色仍可保存設定；指定屬性或取得施法後即重算。
  const modifier = c && key ? effectiveAbility(c, key).modifier : 0;
  return Math.max(use.minimumUses ?? 1, modifier);
}

export function limitedUseScaling(use: LimitedUse): Partial<ClassResource> {
  if (use.uses === 'proficiency') return { scaling: 'proficiency' };
  if (use.uses !== 'spellcasting') return {};
  return { scaling: 'spellcasting', ...(use.ability ? { usageAbility: use.ability } : {}), minimumUses: use.minimumUses ?? 1 };
}

/** 保留已花用次數；載入與屬性變動都不會把資源回滿。 */
export function syncSpellcastingResources(c: Character): Character {
  return { ...c, resources: c.resources.map(r => {
    if (r.scaling !== 'spellcasting') return r;
    const max = limitedUseMax({ uses: 'spellcasting', recovery: 'long', ability: r.usageAbility, minimumUses: r.minimumUses }, c.proficiencyBonus, c);
    return max === r.max ? r : { ...r, max, current: Math.min(max, Math.max(0, r.current + max - r.max)) };
  }) };
}
