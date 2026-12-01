import { afterEach, describe, expect, it } from 'vitest';
import { Character, parseCharacter } from '@/lib/domain/character';
import { CustomSubclass, validate } from '@/lib/subclasses/types';
import { characterActions, useCharacterStore } from '@/lib/state/character-store';
import { channelResource, clericPowers } from './cleric';
import { applyLevelUp, planFor } from './level-up';
import { subclassFeatureResource, spendSubclassFeature, syncSubclassResources } from './subclass-resources';
import { updateSubclassFromLibrary } from './update-subclass';

// 使用者提供的兩項快照；不從 Light Domain 名稱補入缺失的官方內容。
const definition = () => CustomSubclass.parse({ id: 'user-light', name: 'Light Domain', nameEn: '', classEn: 'Cleric', levels: [3, 6, 17], features: [
  { level: 3, name: 'Radiance', sharedResource: 'Channel Divinity' },
  { level: 3, name: 'Warding', limitedUse: { uses: 'spellcasting', ability: 'WIS', recovery: 'long' } },
] });
const upgraded = () => {
  const s = definition();
  s.features[1].resourceUpgrades = [{ level: 6, limitedUse: { ...s.features[1].limitedUse!, recovery: 'short' } }];
  return s;
};
const make = (level = 5, subclass = definition()) => parseCharacter(Character.parse({
  id: 'light-test', name: '測試', classNameEn: 'Cleric', level, proficiencyBonus: 3, spellcastingAbility: 'WIS', customSubclass: subclass,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: k === 'wis' ? 18 : 10, modifier: k === 'wis' ? 4 : 0 }])),
}));
const resource = (c: Character) => subclassFeatureResource(c, 1)!;
afterEach(() => useCharacterStore.getState().clear());

describe('自訂子職同一資源的高等級設定', () => {
  it('缺少高等級快照時保持原設定，不依 Light Domain 名稱推測', () => {
    const c = make(20);
    expect(c.customSubclass?.features).toHaveLength(2);
    expect(resource(c)).toMatchObject({ max: 4, recovery: 'long' });
    expect(clericPowers(c).map(p => p.id)).toEqual(['spark', 'turn', 'intervention']);
    useCharacterStore.getState().load(spendSubclassFeature(c, 1));
    characterActions.shortRest();
    expect(resource(useCharacterStore.getState().character!).current).toBe(3);
  });

  it('升級、序列化、載入沿用一池並保留消耗，短休使用升級後的恢復時機', () => {
    const five = spendSubclassFeature(make(5, upgraded()), 1);
    expect(resource(five)).toMatchObject({ current: 3, recovery: 'long' });
    const six = applyLevelUp(five, planFor(five, 0), {});
    expect(resource(six)).toMatchObject({ subclassFeatureKey: 'user-light/1', max: 4, current: 3, recovery: 'short' });
    const reloaded = parseCharacter(JSON.parse(JSON.stringify(six)));
    expect(reloaded.resources).toEqual(six.resources);
    expect(reloaded.resources.filter(r => r.subclassFeatureKey)).toHaveLength(1);
    useCharacterStore.getState().load({ ...reloaded, resources: reloaded.resources.map(r => ({ ...r, current: 0 })) });
    characterActions.shortRest();
    expect(resource(useCharacterStore.getState().character!).current).toBe(4);
    expect(channelResource(useCharacterStore.getState().character!)?.current).toBe(1);
    characterActions.longRest();
    expect(channelResource(useCharacterStore.getState().character!)?.current).toBe(3);
  });

  it('收藏補上升級設定須明確更新快照，不回滿、重複更新也不多建資源', () => {
    const original = spendSubclassFeature(make(6), 1);
    const changed = updateSubclassFromLibrary(original, upgraded());
    expect(resource(original)).toMatchObject({ current: 3, recovery: 'long' });
    expect(resource(changed)).toMatchObject({ current: 3, recovery: 'short' });
    expect(updateSubclassFromLibrary(changed, upgraded()).resources).toEqual(changed.resources);
  });

  it('採最新已達等級設定，不依陣列順序；改公式時不遺留縮放或恢復消耗', () => {
    const s = upgraded();
    s.features[1].resourceUpgrades!.unshift({ level: 17, limitedUse: { uses: 3, recovery: 'long' } });
    const c = spendSubclassFeature(make(16, s), 1);
    // 同次同步把舊感知公式降到 1 次；必須先選新公式，才不會夾限掉已消耗的一次。
    c.abilityScores.wis = { score: 8, modifier: -1, proficientSave: false };
    const result = syncSubclassResources({ ...c, level: 17 });
    expect(resource(result)).toMatchObject({ max: 3, current: 2, recovery: 'long' });
    expect(resource(result).scaling).toBeUndefined();
    expect(resource(result).usageAbility).toBeUndefined();
    expect(syncSubclassResources(result).resources).toEqual(result.resources);
  });

  it.each(['duplicate', 'earlier', 'wrong-level', 'shared', 'invalid-use'] as const)('拒絕不合法的資源升級：%s', kind => {
    const s = upgraded();
    const f = s.features[1];
    if (kind === 'duplicate') f.resourceUpgrades!.push(f.resourceUpgrades![0]);
    if (kind === 'earlier') f.resourceUpgrades![0].level = 3;
    if (kind === 'wrong-level') f.resourceUpgrades![0].level = 7;
    if (kind === 'shared') { f.limitedUse = undefined; f.sharedResource = 'Channel Divinity'; }
    if (kind === 'invalid-use') f.resourceUpgrades![0].limitedUse = { uses: 0 } as never;
    expect(CustomSubclass.safeParse(s).success).toBe(false);
    expect(validate(s)).toContain('資源升級');
  });
});

describe('生成子職資源清理', () => {
  const withManual = () => {
    const c = spendSubclassFeature(make(6, upgraded()), 1);
    c.resources.push({ ...resource(c), name: '手填能力', nameEn: 'User ability', subclassFeatureKey: undefined, scaling: undefined, current: 2 });
    return c;
  };
  const manual = (c: Character) => c.resources.find(r => r.nameEn === 'User ability');

  it.each(['null', 'mismatch', 'downgrade', 'removed', 'shared', 'blank'] as const)('%s 清除失效來源鍵，保留手填資源', kind => {
    const c = withManual(), original = structuredClone(manual(c));
    if (kind === 'null') c.customSubclass = null;
    if (kind === 'mismatch') c.classNameEn = 'Wizard';
    if (kind === 'downgrade') c.level = 2;
    if (kind === 'removed') c.customSubclass!.features.pop();
    if (kind === 'shared') c.customSubclass!.features[1] = { level: 3, name: '共用能力', description: '', sharedResource: 'Channel Divinity' };
    if (kind === 'blank') c.customSubclass!.features[1].name = '  ';
    const result = syncSubclassResources(c);
    expect(result.resources.filter(r => r.subclassFeatureKey)).toEqual([]);
    expect(manual(result)).toEqual(original);
    expect(syncSubclassResources(result).resources).toEqual(result.resources);
  });

  it('切換快照移除舊鍵、只生成新子職資源，沒有來源鍵的同名能力不受影響', () => {
    const c = withManual();
    c.customSubclass = { ...upgraded(), id: 'replacement' };
    const result = syncSubclassResources(c);
    expect(result.resources.filter(r => r.subclassFeatureKey).map(r => r.subclassFeatureKey)).toEqual(['replacement/1']);
    expect(manual(result)).toEqual(manual(c));
    expect(subclassFeatureResource(result, 1)?.recovery).toBe('short');
  });

  it('降回升級門檻以下還原原恢復時機；未達級的新獨立資源移除', () => {
    const c = withManual();
    c.customSubclass!.features.push({ level: 6, name: '六級能力', description: '', limitedUse: { uses: 2, recovery: 'short' } });
    const six = syncSubclassResources(c);
    expect(six.resources.filter(r => r.subclassFeatureKey)).toHaveLength(2);
    const five = syncSubclassResources({ ...six, level: 5 });
    expect(resource(five)).toMatchObject({ current: 3, recovery: 'long' });
    expect(five.resources.filter(r => r.subclassFeatureKey)).toHaveLength(1);
    expect(manual(five)).toEqual(manual(c));
  });
});
