import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CombatRolls } from '@/components/decision/decision-view';
import { Character, CharacterFeature, Equipment } from '@/lib/domain/character';

const card = () => Character.parse({
  id: 'rolls', name: '測試', initiative: -1,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(key => [
    key, key === 'str' ? { score: 6, modifier: -2 } : { score: 8, modifier: -1 },
  ])),
});
const render = (c: Character, selected: string | null = null) =>
  renderToStaticMarkup(createElement(CombatRolls, {
    c, selection: { selected, onSelect: () => {} },
  })).replace(/<[^>]+>/g, '');

it('非施法者只顯示先攻，施法者保留零命中加值', () => {
  const c = card();
  expect(render(c)).toBe('先攻-1');
  c.spellcastingAbility = 'WIS';
  expect(render(c)).toBe('先攻-1法術命中+0');
});

it('快捷按鈕只顯示先攻與法術命中，並跟隨裝備變動', () => {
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

it('先攻說明只列生效的敏捷與警覺，不顯示骰面輸入', () => {
  const c = card();
  expect(render(c, '先攻')).toContain('敏捷調整值 -1');
  c.initiative = 1;
  expect(render(c, '先攻')).toContain('其他調整 +2 = +1');
  c.features = [CharacterFeature.parse({ name: '警覺', nameEn: 'Alert', source: '專長' })];
  expect(render(c, '先攻')).toContain('敏捷調整值 -1 · 警覺（熟練） +2 = +1');
  const html = renderToStaticMarkup(createElement(CombatRolls, {
    c, selection: { selected: '先攻', onSelect: () => {} },
  }));
  expect(html).not.toMatch(/<input|骰面/);
});

it('法術命中依施法屬性、熟練與生效裝備拆解，卸下後同步更新', () => {
  const c = card();
  c.spellcastingAbility = 'WIS';
  c.abilityScores.wis = { ...c.abilityScores.wis, score: 18, modifier: 4 };
  c.proficiencyBonus = 3;
  c.spellAttack = 7;
  c.equipment = [Equipment.parse({ name: '護符', equipped: true, effects: [
    { kind: 'attackBonus', scope: 'spell', value: 1 },
  ] })];
  expect(render(c, '法術命中')).toContain('感知調整值 +4 · 熟練 +3 · 裝備命中 +1 = +8');
  c.equipment[0].equipped = false;
  expect(render(c, '法術命中')).toContain('感知調整值 +4 · 熟練 +3 = +7');
  c.spellcastingAbility = '';
  expect(render(c, '法術命中')).toContain('角色卡法術命中 +7');
});

it('法術 DC 不帶正號，拆解裝備和天生術法，命中裝備不加到 DC', () => {
  const c = card();
  c.classNameEn = 'Sorcerer';
  c.innateSorceryActive = true;
  c.spellcastingAbility = 'CHA';
  c.proficiencyBonus = 2;
  c.spellDc = 9;
  c.equipment = [Equipment.parse({ name: '法器', equipped: true, effects: [
    { kind: 'spellDcBonus', value: 1 }, { kind: 'attackBonus', scope: 'spell', value: 2 },
  ] })];
  const text = render(c, '法術 DC');
  expect(text).toContain('法術 DC11');
  expect(text).toContain('基礎 8 · 魅力調整值 -1 · 熟練 +2 · 裝備 DC +1 · 天生術法 +1 = 11');
});
