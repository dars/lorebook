import { spellCombat, type SpellCombat, type SpellEffect } from '@/lib/catalog/spell-combat';
import type { Character, Spell } from '@/lib/domain/character';
import { abilityKey, equipmentAttackBonus, equipmentSpellDcBonus } from './equipment-effects';
import { combatStats } from './combat-rolls';
import { spellAttackFor, spellSaveDcFor } from './ability';

export const damageNames: Record<string, string> = {
  radiant: '光耀', necrotic: '黯蝕', fire: '火焰', cold: '寒冷', lightning: '閃電',
  thunder: '雷鳴', acid: '強酸', poison: '毒素', psychic: '心靈', force: '力場',
  piercing: '穿刺', bludgeoning: '鈍擊', slashing: '揮砍', healing: '治療',
};

const saveNames: Record<string, string> = {
  strength: '力量', dexterity: '敏捷', constitution: '體質', intelligence: '智力', wisdom: '感知', charisma: '魅力',
};

const signed = (n: number) => n < 0 ? String(n) : `+${n}`;

export function effectText(effect: SpellEffect, modifier: number | undefined, override?: string) {
  let roll = override || effect.roll;
  if (effect.modifier && !override) {
    if (modifier === undefined) roll += roll ? '＋施法調整值' : '施法調整值';
    else roll += roll ? signed(modifier) : String(modifier);
  }
  const types = effect.types?.map(t => damageNames[t] ?? t) ?? [];
  const label = effect.kind === 'heal' ? '治療' : effect.kind === 'temporary' ? '臨時 HP'
    : types.length > 2 ? '多種屬性' : types.join('／');
  return [effect.label, roll, label].filter(Boolean).join(' ');
}

function catalogSummary(row: SpellCombat, spell: Spell, damage: string, modifier: number | undefined,
  hit: number | undefined, dc: number) {
  const checks: string[] = [];
  if (row.attack === 'weapon') {
    checks.push(row.nameEn === 'Alter Self' ? '徒手命中（施法屬性）' : '武器命中（施法屬性）');
  } else if (row.attack) checks.push(hit === undefined ? '法術攻擊' : `命中 ${signed(hit)}`);
  if (row.saves || row.check) {
    const target = row.saves?.map(key => saveNames[key]).join('／') ?? `${row.check}檢定`;
    checks.push([target, (row.fixedDc ?? dc) > 0 ? `DC ${row.fixedDc ?? dc}` : ''].filter(Boolean).join(' '));
  }

  // 戲法與獵人印記的骰數已依角色等級算好。舊快照有明確自訂值時不重複加調整值。
  const primary = row.effects?.[0];
  const custom = spell.level > 0 && damage && damage.replaceAll(' ', '') !== primary?.roll;
  const effects = custom ? [{
    kind: primary?.kind ?? 'damage', roll: damage,
    types: spell.damageType ? [spell.damageType] : primary?.types, label: primary?.label,
  }] : row.effects;
  const value = effects?.map(effect => {
    const scaled = spell.level === 0 && damage && row.effects?.length === 1 ? damage : undefined;
    if (scaled && row.nameEn === 'Shillelagh') return effectText({ ...effect, roll: scaled }, modifier);
    return effectText(effect, modifier, scaled);
  }).join(' · ') ?? '';
  return { meta: checks.join(' · '), value };
}

export function spellNumbers(c: Character, spell: Spell) {
  const stats = combatStats(c);
  const ability = (spell.spellAbility || c.spellcastingAbility || spell.castingSources?.find(s => s.ability)?.ability || '').toUpperCase();
  const modifier = stats.abilityScores[abilityKey(ability)]?.modifier;
  const separate = ability !== c.spellcastingAbility.toUpperCase() && modifier !== undefined;
  const hit = separate ? spellAttackFor(c.proficiencyBonus, modifier) + equipmentAttackBonus(c, 'spell') : stats.spellAttack;
  const dc = separate ? spellSaveDcFor(c.proficiencyBonus, modifier) + equipmentSpellDcBonus(c) : stats.spellDc;
  return { ability, modifier, hit, dc };
}

export function spellSummary(c: Character, spell: Spell, damage: string, description: string) {
  const { ability, modifier, hit, dc } = spellNumbers(c, spell);
  const row = spellCombat(spell);
  if (row) return catalogSummary(row, spell, damage, modifier, ability || hit ? hit : undefined, dc);

  // 只有自創或無法識別的舊法術需要以文字輔助顯示。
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
