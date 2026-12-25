import { describe, expect, it } from 'vitest';
import { Character, Spell } from '@/lib/domain/character';
import { applySpellSelection, previewSpellSelection, selectionDelta, spellKey } from './selection';
import { spellPreparationSummary } from '@/lib/rules/spell-preparation';
import { emptyClass } from '@/lib/classes/types';
const a = Spell.parse({ name: '光亮術', nameEn: 'Light', level: 0, description: '角色版本' });
const b = Spell.parse({ name: '修復術', nameEn: 'Mending', level: 0 });
const custom = Spell.parse({ ...a, homebrewId: 'custom-1' });
const character = () => Character.parse({ id: 'hero', name: '冒險者', abilityScores: Object.fromEntries(['str','dex','con','int_','wis','cha'].map(key => [key,{score:10,modifier:0}])) });
describe('法術選擇草稿', () => {
  it('草稿增刪不改原陣列，反覆取消勾選可還原', () => {
    const initial = [a];
    expect(selectionDelta(initial, [b])).toEqual({ added: [b], removed: [a] });
    expect(initial).toEqual([a]);
    expect(selectionDelta(initial, [a])).toEqual({ added: [], removed: [] });
  });
  it('同名自創與系統法術身分不同，翻譯更新不影響身分', () => {
    expect(spellKey(a)).not.toBe(spellKey(custom));
    expect(spellKey(a)).toBe(spellKey({ ...a, name: '新譯名' }));
  });
  it('儲存只套用差異並保留最新角色及快照', () => {
    const current = { ...character(), name: '已變更', cantrips: [a, custom] };
    const result = applySpellSelection(current, 'cantrips', [a], [a, b]);
    expect(result.cantrips).toEqual([a, custom, b]);
    expect(result.name).toBe('已變更');
    expect(result.spellSlots).toEqual(current.spellSlots);
    expect(result.cantrips[0]).toBe(a);
  });
  it('移除專注法術清除專注，不移除其他法術', () => {
    const current = { ...character(), cantrips: [a, custom], concentrationSpell: a.name };
    const result = applySpellSelection(current, 'cantrips', [a], []);
    expect(result.cantrips).toEqual([custom]);
    expect(result.concentrationSpell).toBeNull();
  });
  it('並行加入不重複，沒有變更不復原別處的刪除', () => {
    const current = { ...character(), cantrips: [b] };
    expect(applySpellSelection(current, 'cantrips', [], [b]).cantrips).toEqual([b]);
    expect(applySpellSelection(current, 'cantrips', [a], [a]).cantrips).toEqual([b]);
  });
});

describe('管理法術的一般準備名額', () => {
  const ordinary = Array.from({ length: 13 }, (_, i) => Spell.parse({ name: `一般法術${i}`, level: 1 }));
  const free = Spell.parse({ name: '領域法術', level: 2, alwaysPrepared: true, progressionSource: 'automatic' });
  const custom = Spell.parse({ name: '收藏法術', homebrewId: 'custom-spell', level: 4 });
  const cleric = (count: number) => ({
    ...character(), level: 7, classNameEn: 'Cleric', cantrips: [a], spells: [...ordinary.slice(0, count), free],
  });

  it('超額角色完整保留，玩家自行取消並儲存才會回到上限', () => {
    const c = cleric(12);
    const draft = previewSpellSelection(c, 'spells', c.spells, c.spells);
    expect(draft.preparation).toEqual(spellPreparationSummary(c));
    expect(draft).toMatchObject({ full: true, excess: 1, preparation: { ordinary: 12, cap: 11, alwaysPrepared: 1, total: 13, cantrips: 1 } });
    expect(draft.character.spells).toEqual(c.spells);
    const fewer = c.spells.slice(1);
    const preview = previewSpellSelection(c, 'spells', c.spells, fewer);
    expect(preview).toMatchObject({ full: true, excess: 0, blocked: false });
    expect(c.spells).toHaveLength(13);
    const saved = applySpellSelection(c, 'spells', c.spells, fewer);
    expect(saved.spells).toEqual(fewer);
    expect(spellPreparationSummary(saved).ordinary).toBe(11);
  });

  it('多筆超額可分次減少，不能趁超額加入或替換其他一般法術', () => {
    const c = cleric(13);
    const fewer = c.spells.slice(1);
    expect(applySpellSelection(c, 'spells', c.spells, fewer).spells).toEqual(fewer);
    expect(applySpellSelection(c, 'spells', c.spells, [...fewer, custom])).toBe(c);
  });

  it('系統與自創共用名額，滿額可先取消再替換；授予法術不可用來騰出名額', () => {
    const c = cleric(11);
    for (const spell of [ordinary[11], custom]) {
      expect(applySpellSelection(c, 'spells', c.spells, [...c.spells, spell])).toBe(c);
      const swap = [...c.spells.slice(1), spell];
      expect(applySpellSelection(c, 'spells', c.spells, swap).spells).toEqual(swap);
    }
    expect(applySpellSelection(c, 'spells', c.spells, [...ordinary.slice(0, 11), custom])).toBe(c);
  });

  it('始終準備、未準備、戲法與法術書不占一般名額', () => {
    const c = cleric(11);
    const extras = [{ ...custom, alwaysPrepared: true }, { ...ordinary[11], prepared: false }];
    const draft = previewSpellSelection(c, 'spells', c.spells, [...c.spells, ...extras]);
    expect(draft).toMatchObject({ blocked: false, preparation: { ordinary: 11, alwaysPrepared: 2, total: 13 } });
    expect(applySpellSelection(c, 'cantrips', c.cantrips, [a, b]).cantrips).toEqual([a, b]);
    expect(applySpellSelection(c, 'spellbook', [], [custom]).spellbook?.[0].prepared).toBe(false);
  });

  it('使用最新角色的名額，面板開啟後別處新增的法術也會計入', () => {
    const initial = cleric(10);
    const latest = cleric(11);
    const draft = [...initial.spells, custom];
    expect(previewSpellSelection(initial, 'spells', initial.spells, draft).blocked).toBe(false);
    expect(applySpellSelection(latest, 'spells', initial.spells, draft)).toBe(latest);
  });

  it('採用自創職業的當級名額，不限制沒有職業準備表的舊角色', () => {
    const c = cleric(2);
    c.customClass = emptyClass('caster');
    c.customClass.levels[6].spells = 2;
    expect(applySpellSelection(c, 'spells', c.spells, [...c.spells, custom])).toBe(c);
    expect(applySpellSelection(character(), 'spells', [], [custom]).spells).toEqual([custom]);
  });
});

it('成長授予法術不可從一般面板移除',()=>{
 const managed={...a,progressionSource:'cantrips'};const c={...character(),cantrips:[managed]};
 expect(applySpellSelection(c,'cantrips',[managed],[]).cantrips).toEqual([managed]);
});
it('法術書與已備法術分開，刪除抄錄不清除正在專注的同名法術',()=>{
 const c={...character(),spellbook:[a],spells:[a],concentrationSpell:a.name};
 const result=applySpellSelection(c,'spellbook',[a],[]);
 expect(result.spellbook).toEqual([]);expect(result.spells).toEqual([a]);expect(result.concentrationSpell).toBe(a.name);
 expect(applySpellSelection(c,'spellbook',[a],[a,b]).spellbook?.[1].prepared).toBe(false);
});
