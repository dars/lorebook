import { afterEach, describe, expect, it } from 'vitest';
import { Character, Equipment, parseCharacter } from '@/lib/domain/character';
import { CustomSubclass } from '@/lib/subclasses/types';
import { LimitedUse } from '@/lib/homebrew/limited-use';
import { characterActions, useCharacterStore } from '@/lib/state/character-store';
import { speciesResources } from '@/lib/creation/build';
import { SpeciesOption, SPECIES } from '@/lib/creation/data';
import { syncSubclassResources, spendSubclassFeature, subclassFeatureResource } from './subclass-resources';
import { limitedUseMax } from './limited-use';
import { channelResource, spendClericPower } from './cleric';
import { applyLevelUp, planFor } from './level-up';

const subclass = CustomSubclass.parse({
  id: 'custom', name: '自創領域', classEn: 'Cleric', levels: [3, 6, 17], features: [
    { level: 3, name: '祈禱', limitedUse: { uses: 'spellcasting', recovery: 'long' } },
    { level: 3, name: '引導甲', sharedResource: 'Channel Divinity' },
    { level: 3, name: '引導乙', sharedResource: 'Channel Divinity' },
    { level: 6, name: '未來引導', sharedResource: 'Channel Divinity' },
  ],
});
const make = (level = 5) => parseCharacter(Character.parse({
  id: 'test', name: '牧師', className: '牧師', classNameEn: 'Cleric', level,
  proficiencyBonus: 3, spellcastingAbility: 'WIS', customSubclass: subclass,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: k === 'wis' ? 18 : 10, modifier: k === 'wis' ? 4 : 0 }])),
}));
const load = (c: Character) => useCharacterStore.getState().load(c);
const current = () => useCharacterStore.getState().character!;
afterEach(() => useCharacterStore.getState().clear());

describe('自訂能力依施法屬性計次', () => {
  it('智力、感知、魅力皆可跟隨角色，並支援指定屬性及最低次數', () => {
    for (const [code, key] of [['INT', 'int_'], ['WIS', 'wis'], ['CHA', 'cha']] as const) {
      const c = make(); c.spellcastingAbility = code; c.abilityScores[key] = { score: 16, modifier: 3, proficientSave: false };
      expect(limitedUseMax({ uses: 'spellcasting', recovery: 'long' }, 2, c)).toBe(3);
    }
    const c = make(); c.abilityScores.int_ = { score: 8, modifier: -1, proficientSave: false };
    expect(limitedUseMax({ uses: 'spellcasting', ability: 'INT', recovery: 'long' }, 2, c)).toBe(1);
    expect(limitedUseMax({ uses: 'spellcasting', ability: 'INT', minimumUses: 0, recovery: 'long' }, 2, c)).toBe(0);
    expect(LimitedUse.safeParse({ uses: 'spellcasting', recovery: 'long', minimumUses: -1 }).success).toBe(false);
  });

  it('屬性、裝備、載入與休息皆同步，屬性增加不重置消耗', () => {
    load(spendSubclassFeature(spendSubclassFeature(make(), 0), 0));
    expect(subclassFeatureResource(current(), 0)).toMatchObject({ max: 4, current: 2 });
    useCharacterStore.getState().update(c => ({ ...c, abilityScores: { ...c.abilityScores, wis: { ...c.abilityScores.wis, score: 20, modifier: 5 } } }));
    expect(subclassFeatureResource(current(), 0)).toMatchObject({ max: 5, current: 3 });
    useCharacterStore.getState().update(c => ({ ...c, equipment: [Equipment.parse({ name: '感知護符', equipped: true, equippable: true, effects: [{ kind: 'abilityFloor', ability: 'wis', value: 22 }] })] }));
    expect(subclassFeatureResource(current(), 0)).toMatchObject({ max: 6, current: 4 });
    expect(subclassFeatureResource(parseCharacter(current()), 0)).toMatchObject({ max: 6, current: 4 });
    characterActions.shortRest();
    expect(subclassFeatureResource(current(), 0)?.current).toBe(4);
    characterActions.longRest();
    expect(subclassFeatureResource(current(), 0)?.current).toBe(6);
    useCharacterStore.getState().update(c => ({ ...c, equipment: [] }));
    expect(subclassFeatureResource(current(), 0)).toMatchObject({ max: 5, current: 5 });
  });

  it('種族資源保留計次設定，沒有自訂子職也會更新', () => {
    const c = make(); c.customSubclass = null;
    const species = SpeciesOption.parse({ ...SPECIES[0], cn: '自創', en: '', speed: '30', size: '中型', abilities: [{ name: '種族能力', uses: 'spellcasting', ability: 'WIS', minimumUses: 0, recovery: 'short' }] });
    c.resources = speciesResources(species, 3, c);
    expect(c.resources[0]).toMatchObject({ max: 4, current: 4, scaling: 'spellcasting' });
    c.resources[0].current = 1;
    c.abilityScores.wis = { score: 20, modifier: 5, proficientSave: false };
    expect(syncSubclassResources(c).resources[0]).toMatchObject({ max: 5, current: 2 });
  });
});

describe('自訂子職共用引導神力', () => {
  it('兩個自訂能力與內建神聖火花共用同一池，零次不能使用，未取得不能使用', () => {
    const c = make();
    expect(c.resources.filter(r => r.nameEn === 'Channel Divinity')).toHaveLength(1);
    expect(c.resources.filter(r => r.subclassFeatureKey)).toHaveLength(1);
    const spent = spendSubclassFeature(c, 1);
    expect(subclassFeatureResource(spent, 2)?.current).toBe(1);
    const empty = spendClericPower(spent, 'spark');
    expect(channelResource(empty)?.current).toBe(0);
    expect(() => spendSubclassFeature(empty, 2)).toThrow('剩餘次數不足');
    expect(() => spendSubclassFeature(c, 3)).toThrow('尚未取得');
    expect(subclassFeatureResource(empty, 0)?.current).toBe(4);
    expect(channelResource(parseCharacter(empty))?.current).toBe(0);
  });

  it('升級增加上限，短休只回復一次，長休回滿，聖騎士亦可共用', () => {
    const c = spendSubclassFeature(make(), 1);
    const six = applyLevelUp(c, planFor(c, 0), {});
    expect(channelResource(six)).toMatchObject({ max: 3, current: 2 });
    expect(subclassFeatureResource(six, 3)).toBe(channelResource(six));
    const eighteen = applyLevelUp(make(17), planFor(make(17), 0), {});
    expect(channelResource(eighteen)?.max).toBe(4);
    load(spendSubclassFeature(spendSubclassFeature(six, 1), 2));
    characterActions.shortRest(); expect(channelResource(current())?.current).toBe(1);
    characterActions.longRest(); expect(channelResource(current())?.current).toBe(3);
    const paladin = parseCharacter({ ...make(), classNameEn: 'Paladin', customSubclass: { ...subclass, classEn: 'Paladin' } });
    expect(channelResource(spendSubclassFeature(paladin, 1))?.current).toBe(1);
  });

  it('同名獨立資源不會被誤扣，資料拒絕不相容職業與雙重計次', () => {
    const c = make();
    c.resources.unshift({ ...c.resources[0], name: '引導神力', nameEn: '', subclassFeatureKey: 'another/0', max: 9, current: 9 });
    expect(channelResource(c)?.max).toBe(2);
    expect(spendSubclassFeature(c, 1).resources[0].current).toBe(9);
    expect(CustomSubclass.safeParse({ ...subclass, classEn: 'Wizard' }).success).toBe(false);
    expect(CustomSubclass.safeParse({ ...subclass, features: [{ ...subclass.features[1], limitedUse: { uses: 1, recovery: 'long' } }] }).success).toBe(false);
  });
});
