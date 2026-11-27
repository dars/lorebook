import type { CustomClass } from './types';
import { classKey } from './types';
import type { ClassOption } from '@/lib/creation/data';
export function toClassOption(c: CustomClass): ClassOption {
  return { cn: c.name, en: classKey(c.id), hitDie: c.hitDie, spellAbility: c.spellAbility, saves: c.saves, primaryAbilities: c.primaryAbilities, skillCount: c.skillCount, skillChoices: c.skillChoices, cantripsKnown: c.levels[0].cantrips, preparedSpells: c.levels[0].spells, level1Slots: c.levels[0].slots[0], unarmoredDefense: '', description: c.description, customClass: c };
}
