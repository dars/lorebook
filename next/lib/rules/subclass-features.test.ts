import { describe, expect, it } from 'vitest';
import { Character, CharacterFeature, parseCharacter } from '@/lib/domain/character';
import { CustomSubclass } from '@/lib/subclasses/types';
import { subclassFeatureSnapshots, syncSubclassFeatures } from './subclass-features';
import { applyLevelUp, applySubclassPick, planFor } from './level-up';
import { updateSubclassFromLibrary } from './update-subclass';

const snapshot = () => CustomSubclass.parse({ id: 'domain', name: '自創領域', classEn: 'Cleric', levels: [3, 6, 17], features: [
  { level: 3, name: '初階能力', description: '初階說明' },
  { level: 6, name: '六級能力', description: '六級說明' },
  { level: 17, name: '高階能力', description: '高階說明' },
] });
const make = (level = 6) => Character.parse({
  id: 'subclass-features', name: '測試', className: '牧師', classNameEn: 'Cleric', level, hitDieFaces: 8,
  subclass: '自創領域', customSubclass: snapshot(),
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: 10, modifier: 0 }])),
});

describe('自創子職文字授予來源', () => {
  it('過濾空白及未取得特性仍保留原始快照索引，升級預覽與授予使用相同來源鍵', () => {
    const subclass = snapshot();
    subclass.features.unshift({ level: 3, name: '  ', description: '' });
    expect(subclassFeatureSnapshots(subclass, 6).map(f => f.subclassFeatureKey)).toEqual(['domain/1', 'domain/2']);
    expect(subclassFeatureSnapshots(subclass, 6, 6).map(f => f.subclassFeatureKey)).toEqual(['domain/2']);
  });

  it.each(['Cleric', 'Wizard', 'Fighter'])('%s 解析會依角色內嵌快照補回遺漏特性，JSON往返不重複', classEn => {
    const c = make();
    c.classNameEn = classEn;
    c.customSubclass!.classEn = classEn;
    const result = parseCharacter(c);
    expect(result.features.filter(f => f.subclassFeatureKey).map(f => f.subclassFeatureKey)).toEqual(['domain/0', 'domain/1']);
    expect(parseCharacter(JSON.parse(JSON.stringify(result)))).toEqual(result);
    expect(c.features).toEqual([]);
  });

  it('降級只撤回已知來源鍵；取消子職、切換子職或母職業不保留舊授予', () => {
    const c = syncSubclassFeatures(make(17));
    expect(syncSubclassFeatures({ ...c, level: 3 }).features.map(f => f.subclassFeatureKey)).toEqual(['domain/0']);
    expect(syncSubclassFeatures({ ...c, level: 2 }).features).toEqual([]);
    expect(syncSubclassFeatures({ ...c, customSubclass: null }).features).toEqual([]);
    expect(syncSubclassFeatures({ ...c, classNameEn: 'Wizard' }).features).toEqual([]);
    const next = { ...snapshot(), id: 'replacement', name: '新領域' };
    expect(syncSubclassFeatures({ ...c, customSubclass: next }).features.map(f => f.subclassFeatureKey)).toEqual(['replacement/0', 'replacement/1', 'replacement/2']);
  });

  it('解析會撤回降級及移除的已知授予，而不改動未知自創文字', () => {
    const manual = CharacterFeature.parse({ name: '玩家筆記', description: '自訂效果', source: '子職：自創領域', isCustom: true });
    const c = parseCharacter({ ...make(17), features: [manual] });
    const down = parseCharacter({ ...c, level: 3 });
    expect(down.features.filter(f => f.subclassFeatureKey).map(f => f.subclassFeatureKey)).toEqual(['domain/0']);
    const removed = parseCharacter({ ...down, customSubclass: null, subclass: '' });
    expect(removed.features.filter(f => f.subclassFeatureKey)).toEqual([]);
    expect(removed.features).toContainEqual(manual);
  });

  it('無鍵舊文字完全相符時不重複、不認領；降級或移除子職仍保留原文', () => {
    const legacy = { ...subclassFeatureSnapshots(snapshot(), 3)[0] };
    delete legacy.subclassFeatureKey;
    const c = { ...make(3), features: [legacy] };
    const result = syncSubclassFeatures(c);
    expect(result.features).toEqual([legacy]);
    expect(result.features[0]).toBe(legacy);
    expect(result.features[0].subclassFeatureKey).toBeUndefined();
    expect(syncSubclassFeatures({ ...result, level: 1 }).features).toEqual([legacy]);
    expect(syncSubclassFeatures({ ...result, customSubclass: null }).features).toEqual([legacy]);
  });

  it.each(['source', 'name', 'description'] as const)('只有%s不同的手動文字也保留，不當作同一授予', field => {
    const legacy = { ...subclassFeatureSnapshots(snapshot(), 3)[0] };
    delete legacy.subclassFeatureKey;
    const manual = { ...legacy, [field]: '玩家修改' };
    const result = syncSubclassFeatures({ ...make(3), features: [manual] });
    expect(result.features).toHaveLength(2);
    expect(result.features[0]).toBe(manual);
    expect(result.features[1].subclassFeatureKey).toBe('domain/0');
  });

  it('重複舊鍵重建為單一授予；快照刪除能力時只清除有鍵的文字', () => {
    const c = syncSubclassFeatures(make());
    c.features.push(c.features[0]);
    expect(syncSubclassFeatures(c).features).toHaveLength(2);
    c.customSubclass!.features = [c.customSubclass!.features[0]];
    expect(syncSubclassFeatures(c).features.map(f => f.subclassFeatureKey)).toEqual(['domain/0']);
  });

  it('直接升級補回以前漏掉的快照能力，且不需呼叫端另外傳入特性', () => {
    const c = make(6);
    const result = applyLevelUp(c, planFor(c, 0), {});
    expect(result.features.filter(f => f.subclassFeatureKey).map(f => f.name)).toEqual(['初階能力', '六級能力']);
  });

  it('從收藏更新重建已知鍵，保留相同來源的未知手動文字', () => {
    const c = syncSubclassFeatures(make());
    const unknown = CharacterFeature.parse({ name: '初階能力', description: '手動備註', source: '子職：自創領域', isCustom: true });
    c.features.push(unknown);
    const next = snapshot();
    next.name = '新版領域';
    next.features.reverse();
    next.features[2].description = '新說明';
    const result = updateSubclassFromLibrary(c, next);
    expect(result.features).toContainEqual(unknown);
    expect(result.features.filter(f => f.subclassFeatureKey).map(f => [f.name, f.subclassFeatureKey])).toEqual([
      ['六級能力', 'domain/1'], ['初階能力', 'domain/2'],
    ]);
    expect(result.features.find(f => f.subclassFeatureKey === 'domain/2')?.description).toBe('新說明');
  });

  it.each(['pick', 'level'] as const)('%s 明確傳null可由自創切回內建子職，移除舊鍵並授予生命領域', mode => {
    const c = parseCharacter(make());
    const manual = CharacterFeature.parse({ name: '手動筆記', source: '子職：自創領域', isCustom: true });
    c.features.push(manual);
    const choice = { subclass: '生命領域', subclassEn: 'Life Domain', customSubclass: null };
    const result = mode === 'pick' ? applySubclassPick(c, choice) : applyLevelUp(c, planFor(c, 0), choice);
    expect(result.customSubclass).toBeNull();
    expect(result.features.filter(f => f.subclassFeatureKey)).toEqual([]);
    expect(result.features.some(f => f.nameEn === 'Blessed Healer')).toBe(true);
    expect(result.features).toContainEqual(manual);
    expect(parseCharacter(result)).toEqual(result);
  });

  it.each(['pick', 'level'] as const)('%s 未傳自創子職時保留既有快照與授予', mode => {
    const c = parseCharacter(make());
    const result = mode === 'pick'
      ? applySubclassPick(c, { subclass: c.subclass, subclassEn: c.subclassEn })
      : applyLevelUp(c, planFor(c, 0), {});
    expect(result.customSubclass).toEqual(c.customSubclass);
    expect(result.features.filter(f => f.subclassFeatureKey).map(f => f.subclassFeatureKey)).toEqual(['domain/0', 'domain/1']);
  });
});
