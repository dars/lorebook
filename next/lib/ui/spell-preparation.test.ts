import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Character, Spell } from '@/lib/domain/character';
import { emptyClass } from '@/lib/classes/types';
import { SpellsTab } from '@/components/character/tabs/rest-tabs';
import { CharacterPrintSheet } from '@/components/character/character-print-sheet';

const character = () => Character.parse({ id: 'preparation-ui', name: '測試', classNameEn: 'Cleric', level: 3,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(key => [key, { score: 10, modifier: 0 }])),
});
const render = (c: Character) => [SpellsTab, CharacterPrintSheet].map(component => renderToStaticMarkup(createElement(component, { c })));

describe('畫面與列印法術準備一致', () => {
  it('沒有始終準備法術或未選法術時仍顯示一般名額及零值', () => {
    const c = character();
    for (const html of render(c)) expect(html).toContain('已準備 0 個：一般 0 / 6 個 ＋ 始終準備 0 個（不占一般名額）；戲法 0 個（另計）');
    c.spells = [Spell.parse({ name: '一般', level: 1, prepared: true })];
    for (const html of render(c)) expect(html).toContain('已準備 1 個：一般 1 / 6 個 ＋ 始終準備 0 個');
  });

  it('始終準備只計一次，戲法與未準備法術不占名額', () => {
    const c = character();
    c.spells = [
      Spell.parse({ name: '一般', level: 1, prepared: true }),
      Spell.parse({ name: '未準備', level: 1, prepared: false }),
      Spell.parse({ name: '領域法術', level: 1, prepared: false, alwaysPrepared: true }),
    ];
    c.cantrips = [Spell.parse({ name: '戲法', level: 0, prepared: true, alwaysPrepared: true })];
    for (const html of render(c)) expect(html).toContain('已準備 2 個：一般 1 / 6 個 ＋ 始終準備 1 個（不占一般名額）；戲法 1 個（另計）');
    const printed = render(c)[1];
    expect(printed).not.toContain('領域法術（未準備）');
    expect(printed).not.toContain('領域法術準備狀態');
    expect(printed).not.toContain('戲法準備狀態');
    expect(printed).toContain('始終準備 · 不占職業已備名額');
    expect(printed).toContain('未準備（未準備）');
    expect(printed).toContain('起始：已準備');
    expect(printed).toContain('起始：未準備');
  });

  it('兩處都採用自創職業當級上限', () => {
    const c = character();
    c.customClass = emptyClass('custom');
    c.customClass.levels[2].spells = 9;
    for (const html of render(c)) expect(html).toContain('一般 0 / 9 個');
  });

  it('六級牧師的聖焰在法術頁和列印版使用相同傷害，保留規則來源與原始骰值', () => {
    const c = character();
    c.level = 6;
    c.cantrips = [Spell.parse({
      name: '聖焰', nameEn: 'Sacred Flame', level: 0, damage: '1d8',
      description: '豁免失敗時受到 1d8 光耀傷害。',
      rulesSource: { edition: '2024', source: 'SRD 5.2.1' },
    })];

    const [tab, printed] = render(c);
    expect(tab).toContain('2d8');
    expect(printed).toContain('受到 2d8 光耀傷害。');
    expect(printed).toContain('規則來源：2024 · SRD 5.2.1');
    expect(c.cantrips[0].description).toContain('1d8');
    expect(c.cantrips[0].damage).toBe('1d8');
  });

  it('列印保留每個施法來源、屬性與免費施放限制，沒有來源時保留法術屬性', () => {
    const c = character();
    c.spells = [Spell.parse({ name: '來源法術', level: 1, alwaysPrepared: true, rulesSource: { edition: '2024', source: 'SRD 5.2.1' }, castingSources: [
      { source: 'domain', title: '生命領域法術', ability: 'WIS' },
      { source: 'feat', title: '魔法入門', ability: 'INT', free: 'long' },
      { source: 'short', title: '短休來源', free: 'short' },
      { source: 'mastery', title: '法術精通', free: 'atWill' },
    ] }), Spell.parse({ name: '自選法術', level: 1, spellAbility: 'CHA' })];
    const printed = render(c)[1];
    expect(printed).toContain('來源：生命領域法術 · WIS；魔法入門 · INT · 長休恢復一次免費施放；短休來源 · 短休或長休恢復一次免費施放；法術精通 · 最低環無限施放');
    expect(printed).toContain('來源：施法屬性：CHA');
    expect(printed).toContain('規則來源：2024 · SRD 5.2.1');
  });
});
