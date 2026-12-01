import { Children, createElement, isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Character, Equipment, Spell, parseCharacter } from '@/lib/domain/character';
import { CustomSubclass } from '@/lib/subclasses/types';
import { CatalogSpell } from '@/lib/catalog/types';
import { SpellsTab } from '@/components/character/tabs/rest-tabs';
import { CharacterPrintSheet } from '@/components/character/character-print-sheet';
import { SpellCard } from '@/components/character/spell-card';
import { EntryCard } from '@/components/character/entry-card';
import { abilityModifier, proficiencyBonusFor } from './ability';
import { applyLevelUp, planFor } from './level-up';
import { CANTRIPS_KNOWN, CLASS_PROGRESSION, PREPARED_SPELLS, spellSlotTotalsFor } from './level-tables';
import { choiceGroups } from './progression/groups';
import { applyChoices } from './progression/engine';
import { spellPreparationSummary } from './spell-preparation';
import { syncSubclassSpells } from './subclass-spells';
import { computeAc } from './ac';
import { attackEntries } from './attacks';
import { effectiveAbility, effectiveSavingThrow, equipmentStats } from './equipment-effects';

/**
 * 單職牧師驗收：目前模型只有 classNameEn + level，不支援多職業。
 * 此表不能用總等級冒充牧師等級，也不驗證多職業法術位合併或跨職準備。
 * 全部角色、子職、法術與物品皆為合成資料，不讀取實際帳號或角色 ID。
 * 期望值獨立列出，避免以待測函式生成自己的答案；依專案 SRD 5.2 規則基準。
 */
const TABLE = [
  // 等級、PB、戲法、一般準備上限、1–9 環法術位（省略尾端零）
  [1, 2, 3, 4, [2]],
  [2, 2, 3, 5, [3]],
  [3, 2, 3, 6, [4, 2]],
  [4, 2, 4, 7, [4, 3]],
  [5, 3, 4, 9, [4, 3, 2]],
  [6, 3, 4, 10, [4, 3, 3]],
  [7, 3, 4, 11, [4, 3, 3, 1]],
  [8, 3, 4, 12, [4, 3, 3, 2]],
  [9, 4, 4, 14, [4, 3, 3, 3, 1]],
  [10, 4, 5, 15, [4, 3, 3, 3, 2]],
  [11, 4, 5, 16, [4, 3, 3, 3, 2, 1]],
  [12, 4, 5, 16, [4, 3, 3, 3, 2, 1]],
  [13, 5, 5, 17, [4, 3, 3, 3, 2, 1, 1]],
  [14, 5, 5, 17, [4, 3, 3, 3, 2, 1, 1]],
  [15, 5, 5, 18, [4, 3, 3, 3, 2, 1, 1, 1]],
  [16, 5, 5, 18, [4, 3, 3, 3, 2, 1, 1, 1]],
  [17, 6, 5, 19, [4, 3, 3, 3, 2, 1, 1, 1, 1]],
  [18, 6, 5, 20, [4, 3, 3, 3, 3, 1, 1, 1, 1]],
  [19, 6, 5, 21, [4, 3, 3, 3, 3, 2, 1, 1, 1]],
  [20, 6, 5, 22, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
] as const;

function cleric(level = 6, wis = 18): Character {
  const scores = { str: 14, dex: 14, con: 14, int_: 10, wis, cha: 10 };
  let c = Character.parse({
    id: 'synthetic-cleric-audit', name: '合成驗收牧師', className: '牧師', classNameEn: 'Cleric', level: 1,
    proficiencyBonus: 2, hitDieFaces: 8, maxHp: 10, currentHp: 10, spellcastingAbility: 'WIS',
    spellDc: 10 + abilityModifier(wis), spellAttack: 2 + abilityModifier(wis),
    abilityScores: Object.fromEntries(Object.entries(scores).map(([key, score]) => [key, {
      score, modifier: abilityModifier(score), proficientSave: ['wis', 'cha'].includes(key),
    }])),
    spellSlots: [{ level: 1, total: 2, used: 0 }],
  });
  // 不選會改變 WIS 的 ASI／專長，以隔離等級表與施法屬性兩個變因。
  while (c.level < level) c = applyLevelUp(c, planFor(c, 0), {});
  return c;
}

const spell = (name: string, level: number) => Spell.parse({
  name, nameEn: `Synthetic ${name}`, level, prepared: true,
  rulesSource: { edition: '自訂', source: '合成驗收資料' },
});

function sixthLevel() {
  const c = cleric();
  c.spells = Array.from({ length: 10 }, (_, i) => spell(`一般法術${i + 1}`, i % 3 + 1));
  c.cantrips = Array.from({ length: 4 }, (_, i) => spell(`戲法${i + 1}`, 0));
  c.subclass = '合成領域';
  c.customSubclass = CustomSubclass.parse({
    id: 'synthetic-domain-audit', name: '合成領域', classEn: 'Cleric', levels: [3, 6, 17],
    features: [{ level: 3, name: '合成授法', spellGrants: [
      ...Array.from({ length: 6 }, (_, i) => ({ level: i < 4 ? 3 : 5, spell: spell(`領域法術${i + 1}`, Math.floor(i / 2) + 1), ability: 'WIS' })),
      { level: 7, spell: spell('未解鎖授法', 4) },
    ] }],
  });
  return syncSubclassSpells(c);
}

describe('單職牧師 1–20 級完整表', () => {
  it.each(TABLE)('%i 級 PB、戲法、準備數與各環法術位', (level, pb, cantrips, prepared, slots) => {
    const totals = Object.fromEntries(slots.map((total, i) => [i + 1, total]));
    expect(CLASS_PROGRESSION.Cleric).toBe('full');
    expect(proficiencyBonusFor(level)).toBe(pb);
    expect(CANTRIPS_KNOWN.Cleric[level - 1]).toBe(cantrips);
    expect(PREPARED_SPELLS.Cleric[level - 1]).toBe(prepared);
    expect(spellSlotTotalsFor('full', level)).toEqual(totals);
    for (const wis of [8, 10, 18, 20]) {
      const c = cleric(level, wis);
      expect(c.proficiencyBonus).toBe(pb);
      expect(c.spellSlots).toEqual(slots.map((total, i) => ({ level: i + 1, total, used: 0 })));
      expect(spellPreparationSummary(c).cap).toBe(prepared);
      const groups = choiceGroups(c, { items: [], spells: [] });
      expect(groups.find(g => g.id === 'prepared')?.count).toBe(prepared);
      expect(groups.find(g => g.id === 'cantrips')?.count).toBe(cantrips);
      expect(equipmentStats(c).spellDc).toBe(8 + pb + abilityModifier(wis));
      expect(equipmentStats(c).spellAttack).toBe(pb + abilityModifier(wis));
    }
  });
});

describe('合成 6 級牧師條件驗收', () => {
  it('另選專長的一環法術與兩個戲法後，明確為已準備 17 個／戲法 6 個', () => {
    const c = sixthLevel();
    c.speciesEn = 'Human';
    const catalog = { items: [], spells: [
      CatalogSpell.parse({ id: 'synthetic-feat-cantrip-a', name: '合成專長戲法甲', eng_name: 'Synthetic Feat Cantrip A', level: 0, classes: ['Cleric'] }),
      CatalogSpell.parse({ id: 'synthetic-feat-cantrip-b', name: '合成專長戲法乙', eng_name: 'Synthetic Feat Cantrip B', level: 0, classes: ['Cleric'] }),
      CatalogSpell.parse({ id: 'synthetic-feat-spell', name: '合成專長一環法術', eng_name: 'Synthetic Feat Level One', level: 1, classes: ['Cleric'] }),
    ] };
    const selections = {
      'human-origin': ['Magic Initiate'],
      'human-origin/list': ['Cleric'],
      'human-origin/ability': ['WIS'],
      'human-origin/cantrips': ['synthetic-feat-cantrip-a', 'synthetic-feat-cantrip-b'],
      'human-origin/spell': ['synthetic-feat-spell'],
    };
    const result = applyChoices(c, selections, catalog, 'backfill', false);
    const expected = { ordinary: 10, cap: 10, alwaysPrepared: 7, total: 17, cantrips: 6 };
    expect(spellPreparationSummary(result)).toEqual(expected);
    expect(result.spells).toHaveLength(17);
    expect(result.cantrips).toHaveLength(6);
    expect(result.spells.find(s => s.name === '合成專長一環法術')).toMatchObject({
      level: 1, prepared: true, alwaysPrepared: true,
      castingSources: [{ source: 'human-origin/spell', ability: 'WIS', free: 'long' }],
    });
    expect(result.resources.find(r => r.progressionSource === 'human-origin/spell/synthetic-feat-spell')).toMatchObject({ max: 1, current: 1, recovery: 'long' });
    expect(result.spellSlots).toEqual(c.spellSlots);
    expect(result.proficiencyBonus).toBe(3);
    expect(spellPreparationSummary(parseCharacter(JSON.parse(JSON.stringify(result))))).toEqual(expected);
    expect(spellPreparationSummary(applyChoices(result, selections, catalog, 'backfill', false))).toEqual(expected);
    const summary = '已準備 17 個：一般 10 / 10 個 ＋ 始終準備 7 個（不占一般名額）；戲法 6 個（另計）';
    for (const component of [SpellsTab, CharacterPrintSheet]) {
      expect(renderToStaticMarkup(createElement(component, { c: result }))).toContain(summary);
    }
  });

  it('明確授予六個法術才有 10 個一般＋6 個始終準備；四個戲法另計', () => {
    const c = sixthLevel();
    expect(c.proficiencyBonus).toBe(3);
    expect(c.spellSlots.map(s => s.total)).toEqual([4, 3, 3]);
    expect(spellPreparationSummary(c)).toEqual({ ordinary: 10, cap: 10, alwaysPrepared: 6, total: 16, cantrips: 4 });
    expect(c.spells.some(s => s.name === '未解鎖授法')).toBe(false);
    expect(spellPreparationSummary(syncSubclassSpells(c))).toEqual(spellPreparationSummary(c));
    const reloaded = parseCharacter(JSON.parse(JSON.stringify(c)));
    expect(spellPreparationSummary(reloaded)).toEqual(spellPreparationSummary(c));
    expect(parseCharacter(reloaded)).toEqual(reloaded);
  });

  it('僅有子職名稱、職業不符或授予條件未滿都不能推測額外法術', () => {
    const c = sixthLevel();
    expect(spellPreparationSummary(syncSubclassSpells({ ...c, customSubclass: null })).alwaysPrepared).toBe(0);
    expect(spellPreparationSummary(syncSubclassSpells({ ...c, customSubclass: { ...c.customSubclass!, classEn: 'Wizard' } })).alwaysPrepared).toBe(0);
    const gated = structuredClone(c);
    gated.customSubclass!.features[0].level = 17;
    expect(spellPreparationSummary(syncSubclassSpells(gated)).alwaysPrepared).toBe(0);
    expect(spellPreparationSummary(syncSubclassSpells({ ...c, level: 4 })).alwaysPrepared).toBe(4);
  });

  it('同一道法術的手動與子職來源合併，撤回子職後保留手動準備', () => {
    const c = sixthLevel();
    c.customSubclass!.features[0].spellGrants!.push({ level: 3, spell: spell('一般法術1', 1) });
    const granted = syncSubclassSpells(c);
    expect(granted.spells.filter(s => s.name === '一般法術1')).toHaveLength(1);
    expect(spellPreparationSummary(granted)).toMatchObject({ ordinary: 9, alwaysPrepared: 7, total: 16 });
    const removed = syncSubclassSpells({ ...granted, customSubclass: null });
    expect(spellPreparationSummary(removed)).toMatchObject({ ordinary: 10, alwaysPrepared: 0, total: 10 });
    expect(removed.spells.find(s => s.name === '一般法術1')?.prepared).toBe(true);
  });

  it('畫面與列印摘要一致，法術卡的展開註腳與列印保留同一授予來源', () => {
    const c = sixthLevel();
    const granted = c.spells.find(s => s.name === '領域法術1')!;
    // 舊快照即使 prepared=false，始終準備仍須生效。
    granted.prepared = false;
    const summary = '已準備 16 個：一般 10 / 10 個 ＋ 始終準備 6 個（不占一般名額）；戲法 4 個（另計）';
    const ui = renderToStaticMarkup(createElement(SpellsTab, { c }));
    const printed = renderToStaticMarkup(createElement(CharacterPrintSheet, { c }));
    expect(ui).toContain(summary);
    expect(printed).toContain(summary);
    expect(printed).not.toContain('領域法術1（未準備）');
    expect(printed).not.toContain('領域法術1準備狀態');
    expect(printed).toContain('規則來源：自訂 · 合成驗收資料');
    // EntryCard 初始收合；檢查實際傳入的註腳，不假裝 SSR 會顯示展開內容。
    const card = SpellCard({ spell: granted, character: c, characterLevel: 6, interactive: false });
    const entry = Children.toArray(card.props.children).find(child => isValidElement(child) && child.type === EntryCard);
    expect(isValidElement<{ footnote: string }>(entry)).toBe(true);
    if (!isValidElement<{ footnote: string }>(entry)) throw Error('缺少法術卡');
    for (const text of ['子職：合成領域 · 合成授法 · WIS', '始終準備 · 不占職業已備名額', '合成驗收資料']) {
      expect(entry.props.footnote).toContain(text);
      expect(printed).toContain(text);
    }
    expect(printed).toContain('1 環 4 / 4');
    expect(printed).toContain('2 環 3 / 3');
    expect(printed).toContain('3 環 3 / 3');
  });
});

function equippedSixthLevel() {
  const c = sixthLevel();
  c.equipment = [
    Equipment.parse({ name: '合成中甲', itemType: 'armor', armorCategory: 'medium', acBase: 14, equipped: true }),
    Equipment.parse({ name: '合成盾', itemType: 'armor', armorCategory: 'shield', equipped: true }),
    Equipment.parse({ name: '合成鈍器', itemType: 'weapon', equipped: true, damage: '1d6' }),
    Equipment.parse({ name: '合成力量護手', equipped: true, requiresAttunement: true, attuned: true, effects: [{ kind: 'abilityFloor', ability: 'str', value: 19 }] }),
    Equipment.parse({ name: '合成守護披風', equipped: true, requiresAttunement: true, attuned: true, effects: [{ kind: 'acBonus', value: 1 }, { kind: 'saveBonus', ability: 'all', value: 1 }] }),
    Equipment.parse({ name: '合成法器', equipped: true, requiresAttunement: true, attuned: true, effects: [{ kind: 'attackBonus', scope: 'spell', value: 2 }, { kind: 'spellDcBonus', value: 2 }] }),
  ];
  return c;
}

describe('6 級裝備效果僅在明確設定且啟用時生效', () => {
  it('護手、披風與法器各自作用，永久數值與準備名額不變', () => {
    const c = equippedSixthLevel();
    const before = structuredClone(c);
    expect(effectiveAbility(c, 'str').score).toBe(19);
    expect(c.abilityScores.str.score).toBe(14);
    expect(computeAc(c).value).toBe(19);
    expect(effectiveSavingThrow(c, 'str')).toBe(5);
    expect(effectiveSavingThrow(c, 'wis')).toBe(8);
    expect(effectiveSavingThrow(c, 'cha')).toBe(4);
    expect(equipmentStats(c)).toMatchObject({ spellAttack: 9, spellDc: 17 });
    expect(attackEntries(c).find(a => a.name === '合成鈍器')).toMatchObject({ hitBonus: 7, damage: '1d6+4' });
    expect(spellPreparationSummary(c)).toMatchObject({ ordinary: 10, cap: 10, alwaysPrepared: 6 });
    expect(c).toEqual(before);
    const reloaded = parseCharacter(parseCharacter(JSON.parse(JSON.stringify(c))));
    expect(computeAc(reloaded).value).toBe(19);
    expect(equipmentStats(reloaded)).toMatchObject({ spellAttack: 9, spellDc: 17 });
  });

  it.each([{ equipped: false }, { attuned: false }, { quantity: 0 }, { equippable: false }])('魔法物品停用條件 %j 回復基礎數值', condition => {
    const c = equippedSixthLevel();
    c.equipment = c.equipment.map((item, i) => i < 3 ? item : { ...item, ...condition });
    expect(effectiveAbility(c, 'str').score).toBe(14);
    expect(computeAc(c).value).toBe(18);
    expect(effectiveSavingThrow(c, 'str')).toBe(2);
    expect(effectiveSavingThrow(c, 'wis')).toBe(7);
    expect(equipmentStats(c)).toMatchObject({ spellAttack: 7, spellDc: 15 });
    expect(attackEntries(c).find(a => a.name === '合成鈍器')).toMatchObject({ hitBonus: 5, damage: '1d6+2' });
  });

  it('只有名稱或說明不推定加值；額外 WIS 只改施法數值，不增加準備上限', () => {
    const c = equippedSixthLevel();
    c.equipment = c.equipment.map(item => ({ ...item, effects: [], description: '名稱與說明不是效果設定' }));
    expect(computeAc(c).value).toBe(18);
    expect(equipmentStats(c)).toMatchObject({ spellAttack: 7, spellDc: 15 });
    c.equipment.push(Equipment.parse({ name: '合成感知裝備', equipped: true, effects: [{ kind: 'abilityFloor', ability: 'wis', value: 22 }] }));
    expect(equipmentStats(c)).toMatchObject({ spellAttack: 9, spellDc: 17 });
    expect(spellPreparationSummary(c).cap).toBe(10);
    expect(choiceGroups(c, { items: [], spells: [] }).find(g => g.id === 'prepared')?.count).toBe(10);
  });
});
