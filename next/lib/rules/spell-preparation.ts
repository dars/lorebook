import type { Character, Spell } from '@/lib/domain/character';
import { classLevel } from '@/lib/classes/rules';
import { PREPARED_SPELLS } from './level-tables';

export function isOrdinaryPrepared(spell: Spell) {
  return spell.level > 0 && spell.prepared && !spell.alwaysPrepared;
}

/** 戲法與始終準備法術都不占一般名額；法術書只代表已抄錄。 */
export function spellPreparationSummary(c: Character) {
  const ordinary = c.spells.filter(isOrdinaryPrepared).length;
  const alwaysPrepared = c.spells.filter(spell => spell.level > 0 && spell.alwaysPrepared).length;
  const cap = classLevel(c)?.spells ?? PREPARED_SPELLS[c.classNameEn]?.[c.level - 1] ?? 0;
  return {
    ordinary,
    cap,
    alwaysPrepared,
    total: ordinary + alwaysPrepared,
    cantrips: [...c.cantrips, ...c.spells].filter(spell => spell.level === 0).length,
  };
}
