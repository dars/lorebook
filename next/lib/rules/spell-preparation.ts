import type { Character } from '@/lib/domain/character';
import { classLevel } from '@/lib/classes/rules';
import { PREPARED_SPELLS } from './level-tables';

/** 戲法與始終準備法術都不占一般名額；法術書只代表已抄錄。 */
export function spellPreparationSummary(c: Character) {
  const leveled = c.spells.filter(spell => spell.level > 0);
  const ordinary = leveled.filter(spell => spell.prepared && !spell.alwaysPrepared).length;
  const alwaysPrepared = leveled.filter(spell => spell.alwaysPrepared).length;
  const cap = classLevel(c)?.spells ?? PREPARED_SPELLS[c.classNameEn]?.[c.level - 1] ?? 0;
  return {
    ordinary,
    cap,
    alwaysPrepared,
    total: ordinary + alwaysPrepared,
    cantrips: [...c.cantrips, ...c.spells].filter(spell => spell.level === 0).length,
  };
}
