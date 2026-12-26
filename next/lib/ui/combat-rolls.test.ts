import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CombatRolls } from '@/components/decision/decision-view';
import { Character, Equipment } from '@/lib/domain/character';

const card = () => Character.parse({
  id: 'rolls', name: '測試', initiative: -1,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(key => [
    key, key === 'str' ? { score: 6, modifier: -2 } : { score: 8, modifier: -1 },
  ])),
});
const render = (c: Character) =>
  renderToStaticMarkup(createElement(CombatRolls, { c })).replace(/<[^>]+>/g, '');

it('保留負先攻與零命中，不替無資料的武器或非施法者猜測加值', () => {
  const c = card();
  c.equipment = [Equipment.parse({ name: '未知', itemType: 'weapon', equipped: true })];
  expect(render(c)).toBe('先攻d20 -1徒手命中d20 +0');
});

it('分開顯示武器、徒手與法術命中，並跟隨裝備變動', () => {
  const c = card();
  c.spellcastingAbility = 'WIS';
  c.spellAttack = 3;
  c.equipment = [
    Equipment.parse({ name: '短弓', nameEn: 'Shortbow', itemType: 'weapon', equipped: true, damage: '1d6',
      effects: [{ kind: 'weaponBonus', attack: 1, damage: 2 }] }),
    Equipment.parse({ name: '護符', equipped: true, effects: [
      { kind: 'abilityFloor', ability: 'dex', value: 19 },
      { kind: 'attackBonus', scope: 'spell', value: 2 },
    ] }),
  ];
  const text = render(c);
  expect(text).toContain('先攻d20 +4');
  expect(text).toContain('短弓命中d20 +7');
  expect(text).toContain('法術命中d20 +5');
  expect(text).toContain('徒手命中d20 +0');
  c.equipment.forEach(item => { item.equipped = false; });
  expect(render(c)).toBe('先攻d20 -1法術命中d20 +3徒手命中d20 +0');
});
