import type { Character, Spell } from '@/lib/domain/character';
import { effectiveAbility } from './equipment-effects';
import { spellCombat } from '@/lib/catalog/spell-combat';
import { agonizingBlastBonus } from './warlock';

const dice: Record<string, number> = {
  'Acid Splash': 6, 'Chill Touch': 10, 'Fire Bolt': 10, 'Poison Spray': 12,
  'Ray of Frost': 8, 'Sacred Flame': 8, 'Shocking Grasp': 8, 'Starry Wisp': 8,
  'Thorn Whip': 6, Thunderclap: 6, 'Vicious Mockery': 6, 'Produce Flame': 8,
  'Sorcerous Burst': 8,
};

/** 只推導顯示值，避免升級或重讀時重複套用傷害與加值。 */
export function cantripDisplay(spell: Spell, level: number, character?: Character) {
  const { description, damage } = spell;
  if (spell.level !== 0 || spell.homebrewId) return { damage, description };

  const row = spellCombat(spell);
  const nameEn = row?.nameEn ?? spell.nameEn;
  const tier = Number(level >= 5) + Number(level >= 11) + Number(level >= 17);
  let bonus = character ? agonizingBlastBonus(character, spell) : '';
  if (character && character.level >= 7 && row?.potentClass && row.potentClass === character.classNameEn &&
      (!spell.spellAbility || spell.spellAbility === 'WIS')) {
    const branch = row.potentClass === 'Cleric' ? 'blessed-strikes' : 'elemental-fury';
    const choice = character.progression?.selections[branch]?.[0] ??
      character.features.find(f => !f.isCustom && f.progressionSource === branch)?.nameEn;
    if (choice === 'Potent Spellcasting') {
      const mod = effectiveAbility(character, 'wis').modifier;
      bonus = mod >= 0 ? '+' + mod : String(mod);
    }
  }
  if (nameEn === 'Eldritch Blast') {
    const beams = tier + 1;
    const perBeam = `1d10${bonus}`;
    const targets = beams > 1 ? '可以集中攻擊同一個目標，也可以分別攻擊不同目標。' : '';
    return {
      damage: `${beams} 道 × ${bonus ? `(${perBeam})` : perBeam}`,
      description: `你向射程內的生物或物體射出 ${beams} 道射線。${targets}每道射線分別進行一次遠程法術攻擊，命中時造成 ${perBeam} 力場傷害。`,
    };
  }

  const die = dice[nameEn];
  if (die) {
    const roll = `${tier + 1}d${die}${bonus}`;
    // 舊快照可能把升級表也寫在內文，只替換第一個完整的基礎傷害骰。
    const base = new RegExp(`(?<![0-9])1d${die}(?![0-9])`, 'i');
    return { damage: roll, description: description.replace(base, roll) };
  }

  let base = damage;
  if (nameEn === 'True Strike') base = tier ? `武器傷害＋${tier}d6` : '武器傷害';
  if (nameEn === 'Shillelagh') base = ['1d8', '1d10', '1d12', '2d6'][tier];
  return { damage: base ? base + bonus : '', description };
}

export function cantripDamage(spell: Spell, level: number): string {
  return cantripDisplay(spell, level).damage;
}
