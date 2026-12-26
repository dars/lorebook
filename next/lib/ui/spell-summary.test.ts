import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SpellCard } from '@/components/character/spell-card';
import { DEMO_CHARACTERS } from '@/lib/demo/characters';
import { Spell } from '@/lib/domain/character';

const cleric = DEMO_CHARACTERS[0];
const render = (spell: Spell, character = cleric) =>
  renderToStaticMarkup(createElement(SpellCard, { spell, character, combat: true })).replace(/<[^>]+>/g, '');

it('收合的法術卡顯示命中、豁免、戲法成長和治療，不改動快照', () => {
  const [cure, , , bolt] = cleric.spells;
  expect(render(cure)).toContain('2d8+3 治療');
  expect(render(bolt)).toContain('命中 +54d6 光耀');
  expect(render(cleric.cantrips[0], { ...cleric, level: 7 })).toContain('敏捷 DC 132d8 光耀');
  expect(bolt.damage).toBe('');
});

it('另有施法屬性的法術採用自己的調整值，優先使用明確傷害欄', () => {
  const spell = { ...cleric.spells[3], spellAbility: 'CHA', damage: '3d6', damageType: 'fire' };
  expect(render(spell)).toContain('命中 +13d6 火焰');
});

it('保留專注狀態，不將升環或條件加骰當成基礎傷害', () => {
  const spell = Spell.parse({ name: '試驗', level: 1, concentration: true,
    description: '命中時額外造成 1d6 火焰傷害。升環後造成 2d6 火焰傷害。' });
  const text = render(spell, { ...cleric, concentrationSpell: spell.name });
  expect(text).toContain('◆ 專注中');
  expect(text).not.toMatch(/d6/);
});
