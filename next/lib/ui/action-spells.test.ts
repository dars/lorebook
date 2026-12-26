import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ActionsSection } from '@/components/decision/actions-section';
import { DEMO_CHARACTERS } from '@/lib/demo/characters';
import { Spell } from '@/lib/domain/character';

function render(spells: Spell[]) {
  const c = { ...DEMO_CHARACTERS[0], spells };
  return renderToStaticMarkup(createElement(ActionsSection, { c })).replace(/<[^>]+>/g, '');
}

it('施法與附贈動作各提醒一次，附贈與反應法術以純數字顯示環級並排除未準備法術', () => {
  const text = render([
    Spell.parse({ name: '治療傷勢', level: 1 }),
    Spell.parse({ name: '群體治療真言', level: 3, castKind: 'bonus', alwaysPrepared: true }),
    Spell.parse({ name: '護盾術', level: 1, castKind: 'reaction' }),
    Spell.parse({ name: '未備附贈', level: 1, castKind: 'bonus', prepared: false }),
    Spell.parse({ name: '未備反應', level: 1, castKind: 'reaction', prepared: false }),
  ]);
  expect(text.match(/每回合只能消耗一個法術位施法/g)).toHaveLength(2);
  expect(text).toContain('3群體治療真言');
  expect(text).toContain('1護盾術');
  expect(text).not.toContain('未備');
});

it('只剩戲法和未準備法術時不顯示法術位提醒，保留機會攻擊', () => {
  const text = render([Spell.parse({ name: '虔誠護盾', level: 1, castKind: 'bonus', prepared: false })]);
  expect(text).not.toMatch(/虔誠護盾|每回合只能消耗/);
  expect(text).toContain('無附贈動作');
  expect(text).toContain('機會攻擊');
});

it('施法區僅顯示分組名稱，專注法術在收合時仍有標示', () => {
  const text = render(DEMO_CHARACTERS[0].spells);
  expect(text).toContain('戲法1環');
  expect(text).not.toMatch(/施法·|戲法·|1環·/);
  expect(text).toContain('◇ 專注');
});
