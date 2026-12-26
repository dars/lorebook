import type { Character } from '@/lib/domain/character';
import { abilityKey, EQUIPMENT_ABILITIES, equipmentAttackBonus, equipmentStats, equipmentSpellDcBonus } from './equipment-effects';
import { spellAttackFor, spellSaveDcFor } from './ability';
import { innateActive } from './sorcerer';
import { hasAlert } from './progression/options';

export function combatStats(c: Character) {
  const stats = equipmentStats(c);
  // 部分早期存檔只有施法屬性和法術；缺少衍生欄位時用當下屬性和裝備補算。
  const base = stats.abilityScores[abilityKey(c.spellcastingAbility)];
  if (base && !c.spellDc && (c.spells.length || c.cantrips.length || c.spellbook?.length)) {
    stats.spellDc = spellSaveDcFor(c.proficiencyBonus, base.modifier) + equipmentSpellDcBonus(c);
    if (!c.spellAttack) stats.spellAttack = spellAttackFor(c.proficiencyBonus, base.modifier) + equipmentAttackBonus(c, 'spell');
  }
  if (stats.spellDc > 0 && innateActive(c)) stats.spellDc += 1;
  return stats;
}

/** 依角色卡實際總值拆解。舊卡可能保留額外調整，不把差額歸給未持有的專長。 */
export function combatRollBreakdown(
  c: Character,
  stats: ReturnType<typeof equipmentStats>,
  kind: 'initiative' | 'spellAttack' | 'spellDc',
) {
  const parts: { label: string; value: number }[] = [];
  const key = kind === 'initiative' ? 'dex' : abilityKey(c.spellcastingAbility);
  const ability = EQUIPMENT_ABILITIES.find(([k]) => k === key);
  if (ability) {
    if (kind === 'spellDc') parts.push({ label: '基礎', value: 8 });
    parts.push({ label: ability[1] + '調整值', value: c.abilityScores[key].modifier });
    if (kind !== 'initiative') {
      parts.push({ label: '熟練', value: c.proficiencyBonus });
    } else if (hasAlert(c) && c.initiative !== c.abilityScores.dex.modifier) {
      parts.push({ label: '警覺（熟練）', value: c.proficiencyBonus });
    }
    const delta = stats.abilityScores[key].modifier - c.abilityScores[key].modifier;
    if (delta) parts.push({ label: '裝備（' + ability[1] + '）', value: delta });
  } else if (kind === 'spellDc') {
    parts.push({ label: '角色卡法術 DC', value: c.spellDc });
  } else {
    parts.push({ label: '角色卡法術命中', value: c.spellAttack });
  }
  if (kind === 'spellAttack') {
    const bonus = equipmentAttackBonus(c, 'spell');
    if (bonus) parts.push({ label: '裝備命中', value: bonus });
  }
  if (kind === 'spellDc') {
    const bonus = equipmentSpellDcBonus(c);
    if (bonus) parts.push({ label: '裝備 DC', value: bonus });
    if (innateActive(c)) parts.push({ label: '天生術法', value: 1 });
  }
  const remainder = stats[kind] - parts.reduce((total, part) => total + part.value, 0);
  if (remainder) parts.push({ label: '其他調整', value: remainder });
  return parts;
}
