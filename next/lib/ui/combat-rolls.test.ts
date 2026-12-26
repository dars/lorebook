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

it('非施法者只顯示先攻，施法者保留零命中加值', () => {
  const c = card();
  expect(render(c)).toBe('先攻-1');
  c.spellcastingAbility = 'WIS';
  expect(render(c)).toBe('先攻-1法術命中+0');
});

it('狀態卡只顯示先攻與法術命中，並跟隨裝備變動', () => {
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
  expect(render(c)).toBe('先攻+4法術命中+5');
  c.equipment.forEach(item => { item.equipped = false; });
  expect(render(c)).toBe('先攻-1法術命中+3');
});
