import type { Character } from '@/lib/domain/character';
import { abilityKey, EQUIPMENT_ABILITIES, equipmentAttackBonus, type equipmentStats } from './equipment-effects';
import { hasAlert } from './progression/options';

/** 依角色卡實際總值拆解。舊卡可能保留額外調整，不把差額歸給未持有的專長。 */
export function combatRollBreakdown(
  c: Character,
  stats: ReturnType<typeof equipmentStats>,
  kind: 'initiative' | 'spellAttack',
) {
  const parts: { label: string; value: number }[] = [];
  const key = kind === 'initiative' ? 'dex' : abilityKey(c.spellcastingAbility);
  const ability = EQUIPMENT_ABILITIES.find(([k]) => k === key);
  if (ability) {
    parts.push({ label: ability[1] + '調整值', value: c.abilityScores[key].modifier });
    if (kind === 'spellAttack') {
      parts.push({ label: '熟練', value: c.proficiencyBonus });
    } else if (hasAlert(c) && c.initiative !== c.abilityScores.dex.modifier) {
      parts.push({ label: '警覺（熟練）', value: c.proficiencyBonus });
    }
    const delta = stats.abilityScores[key].modifier - c.abilityScores[key].modifier;
    if (delta) parts.push({ label: '裝備（' + ability[1] + '）', value: delta });
  } else {
    parts.push({ label: '角色卡法術命中', value: c.spellAttack });
  }
  if (kind === 'spellAttack') {
    const bonus = equipmentAttackBonus(c, 'spell');
    if (bonus) parts.push({ label: '裝備命中', value: bonus });
  }
  const remainder = stats[kind] - parts.reduce((total, part) => total + part.value, 0);
  if (remainder) parts.push({ label: '其他調整', value: remainder });
  return parts;
}
