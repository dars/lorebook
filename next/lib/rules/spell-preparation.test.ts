import { describe, expect, it } from 'vitest';
import { Character, Spell } from '@/lib/domain/character';
import { emptyClass } from '@/lib/classes/types';
import { spellPreparationSummary } from './spell-preparation';

const character = () => Character.parse({ id: 'preparation', name: '測試', classNameEn: 'Cleric', level: 3,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(key => [key, { score: 10, modifier: 0 }])),
});

describe('法術準備摘要', () => {
  it('一般與始終準備分開計數，排除未準備、法術書與戲法', () => {
    const c = character();
    c.spells = [
      Spell.parse({ name: '一般', level: 1, prepared: true }),
      Spell.parse({ name: '未準備', level: 1, prepared: false }),
      Spell.parse({ name: '始終準備', level: 2, prepared: true, alwaysPrepared: true }),
      Spell.parse({ name: '舊快照', level: 2, prepared: false, alwaysPrepared: true }),
      Spell.parse({ name: '誤置戲法', level: 0, prepared: true, alwaysPrepared: true }),
    ];
    c.cantrips = [Spell.parse({ name: '戲法', level: 0, prepared: true })];
    c.spellbook = [Spell.parse({ name: '僅抄錄', level: 1, prepared: true })];
    expect(spellPreparationSummary(c)).toEqual({ ordinary: 1, cap: 6, alwaysPrepared: 2, total: 3, cantrips: 2 });
  });

  it.each([['Cleric', 1, 4], ['Wizard', 14, 18], ['Sorcerer', 1, 2], ['Paladin', 5, 6], ['Ranger', 1, 2], ['Fighter', 3, 0], ['Unknown', 1, 0]])('以 %s %i 級的準備表取得上限 %i', (classNameEn, level, cap) => {
    expect(spellPreparationSummary({ ...character(), classNameEn, level }).cap).toBe(cap);
  });

  it('自創職業讀當級 spells，零名額也覆蓋標準職業表', () => {
    const c = character();
    c.customClass = emptyClass('custom');
    c.customClass.levels[2].spells = 7;
    c.customClass.levels[3].spells = 0;
    expect(spellPreparationSummary(c).cap).toBe(7);
    expect(spellPreparationSummary({ ...c, level: 4 }).cap).toBe(0);
  });

  it('超過名額仍顯示實際數量，不截斷或修改角色', () => {
    const c = character();
    c.spells = Array.from({ length: 7 }, (_, i) => Spell.parse({ name: `${i}`, level: 1, prepared: true }));
    const before = structuredClone(c);
    expect(spellPreparationSummary(c)).toMatchObject({ ordinary: 7, cap: 6, alwaysPrepared: 0, total: 7 });
    expect(c).toEqual(before);
  });
});
