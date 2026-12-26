import type { Character, Spell } from '@/lib/domain/character';
import { abilityKey, equipmentAttackBonus, equipmentSpellDcBonus } from './equipment-effects';
import { combatStats } from './combat-rolls';
import { spellAttackFor, spellSaveDcFor } from './ability';

const damageNames: Record<string, string> = {
  radiant: '光耀', necrotic: '黯蝕', fire: '火焰', cold: '寒冷', lightning: '閃電',
  thunder: '雷鳴', acid: '強酸', poison: '毒素', psychic: '心靈', force: '力場',
  piercing: '穿刺', bludgeoning: '鈍擊', slashing: '揮砍', healing: '治療',
};

const saveNames: Record<string, string> = {
  strength: '力量', dexterity: '敏捷', constitution: '體質', intelligence: '智力', wisdom: '感知', charisma: '魅力',
};

const signed = (n: number) => n < 0 ? String(n) : `+${n}`;

// 角色快照的傷害欄可能留白。只讀基本敘述中有明確用途的骰式，保留原文供查閱。
export function spellSummary(c: Character, spell: Spell, damage: string, description: string) {
  const stats = combatStats(c);
  const ability = spell.spellAbility || c.spellcastingAbility;
  const modifier = stats.abilityScores[abilityKey(ability)]?.modifier;
  const separate = ability !== c.spellcastingAbility && modifier !== undefined;
  const hit = separate ? spellAttackFor(c.proficiencyBonus, modifier) + equipmentAttackBonus(c, 'spell') : stats.spellAttack;
  const dc = separate ? spellSaveDcFor(c.proficiencyBonus, modifier) + equipmentSpellDcBonus(c) : stats.spellDc;
  const base = description.split(/升環|使用更高|以更高|更高環階|At Higher Levels|Using a Higher-Level/i)[0];
  const englishSave = base.match(/(?:make|succeed on) (?:a |an )?(strength|dexterity|constitution|intelligence|wisdom|charisma) saving throw/i);
  const save = base.match(/(力量|敏捷|體質|智力|感知|魅力)\s*豁免(?![^。，；]{0,6}(?:加值|具有優勢|獲得優勢))/)?.[1]
    ?? (englishSave && saveNames[englishSave[1].toLowerCase()]);
  const attack = /(?:進行|發動|作出|做出)[^。，；]{0,12}法術攻擊|make (?:a |an )?(?:ranged |melee )?spell attack/i.test(base);
  const checks: string[] = [];
  if (attack && (ability || hit)) checks.push(`命中 ${signed(hit)}`);
  if (save && dc > 0) checks.push(`${save} DC ${dc}`);

  const roll = base.match(/(?:受到|造成|承受|額外受到|額外造成|附加造成)\s*(\d+d\d+(?:\s*[+＋-]\s*\d+)?)\s*(光耀|光輝|黯蝕|死靈|火焰|火|寒冷|冰冷|閃電|雷鳴|強酸|毒素|心靈|力場|穿刺|鈍擊|揮砍|劈砍)?傷害/i)
    ?? base.match(/(?:takes?|deals?)\s+(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+(\w+) damage/i);
  let value = damage;
  let type = spell.damageType || '';
  if (roll && (!damage || damage === roll[1]) && !/額外|附加/.test(roll[0])) {
    value = damage || roll[1];
    type ||= roll[2] || '';
  }
  if (!damage && !spell.homebrewId && /^(?:Mass )?(?:Healing Word|Cure Wounds)$/.test(spell.nameEn)) {
    const dice = base.match(/\b(\d+d\d+)\s*(?:加|[+＋]|plus)/i)?.[1];
    if (dice && modifier !== undefined) {
      value = dice + signed(modifier);
      type = '治療';
    }
  }
  const label = damageNames[type.toLowerCase()] ?? type;
  if (value && !spell.homebrewId && spell.nameEn === 'Scorching Ray') value = '每道 ' + value;
  if (value && !spell.homebrewId && spell.nameEn === 'Magic Missile') value = '每發 ' + value;
  return { meta: checks.join(' · '), value: [value, value && !value.includes(label) ? label : ''].filter(Boolean).join(' ') };
}
