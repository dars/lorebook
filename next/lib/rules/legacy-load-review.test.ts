import { afterEach, describe, expect, it } from 'vitest';
import { Character, CharacterFeature, ClassResource, Equipment, Spell, parseCharacter } from '@/lib/domain/character';
import { ClassFeatureDefinition, classKey, emptyClass } from '@/lib/classes/types';
import { CustomSubclass } from '@/lib/subclasses/types';
import { useCharacterStore, characterActions } from '@/lib/state/character-store';
import { syncSubclassSpells } from './subclass-spells';
import { updateSubclassFromLibrary } from './update-subclass';
import { channelResource } from './cleric';
import { applyLevelUp, planFor } from './level-up';

const make = () => Character.parse({ id: 'legacy-review', name: '合成角色', classNameEn: 'Cleric', level: 6,
  spellcastingAbility: 'WIS', proficiencyBonus: 3,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: 18, modifier: 4 }])) });
const reload = (c: Character) => parseCharacter(JSON.parse(JSON.stringify(c)));
const spell = (name = 'Mage Armor') => Spell.parse({ name, nameEn: name, level: 1, description: '角色保存的說明' });
const subclass = () => CustomSubclass.parse({ id: 'legacy-domain', name: '自訂領域', classEn: 'Cleric', levels: [3, 6], features: [
  { level: 3, name: '授法', spellGrants: [{ level: 3, spell: spell() }] },
  { level: 3, name: '獨立能力', limitedUse: { uses: 'spellcasting', ability: 'WIS', recovery: 'long' } },
] });
afterEach(() => useCharacterStore.getState().clear());

describe('複審：舊資料載入與保存不遺失內容', () => {
  it('自創職業經完整載入管線仍保留相同子職來源的手填能力', () => {
    const c = make();
    c.customClass = emptyClass('legacy-class'); c.classNameEn = classKey(c.customClass.id);
    c.customSubclass = { ...subclass(), classEn: c.classNameEn };
    const manual = CharacterFeature.parse({ name: '玩家補充', source: `子職：${c.customSubclass.name}`, description: '不可被快照替換', isCustom: true });
    c.features.push(manual);
    const result = reload(c);
    expect(result.features).toContainEqual(manual);
    expect(result.features.filter(f => f.subclassFeatureKey)).toHaveLength(2);
    expect(reload(result)).toEqual(result);
  });

  it('自創職業來源標籤也不刪手填文字，舊相同能力不認領，新授予依鍵撤回', () => {
    const c = make(); c.customClass = emptyClass('legacy-class'); c.classNameEn = classKey(c.customClass.id);
    c.customClass.features = [ClassFeatureDefinition.parse({ id: 'first', name: '舊能力', level: 1, description: '原文' }),
      ClassFeatureDefinition.parse({ id: 'six', name: '六級能力', level: 6 })];
    c.features = [CharacterFeature.parse({ name: '玩家筆記', source: `自創職業：${c.customClass.name} Lv1`, description: '保留', isCustom: true }),
      CharacterFeature.parse({ name: '舊能力', source: `自創職業：${c.customClass.name} Lv1`, description: '原文', isCustom: true })];
    const result = reload(c);
    expect(result.features.slice(0, 2)).toEqual(c.features);
    expect(result.features.filter(f => f.name === '舊能力')).toHaveLength(1);
    expect(result.features.find(f => f.name === '六級能力')?.customClassFeatureKey).toBe('legacy-class/feature/six');
    const down = reload({ ...result, level: 3 });
    expect(down.features).toEqual(c.features);
    expect(reload(down)).toEqual(down);
  });

  it('子職先授予、後來附加獨立來源，重載及移除子職都保留法術與免費使用消耗', () => {
    const c = syncSubclassSpells({ ...make(), customSubclass: subclass() });
    c.spells[0].castingSources!.push({ source: 'item:wand', title: '自創魔杖', ability: 'INT', free: 'long' });
    c.resources.push(ClassResource.parse({ name: '魔杖免費施放', max: 1, current: 0, progressionSource: 'item:wand' }));
    const loaded = reload(c);
    expect(loaded.spells[0].castingSources?.map(s => s.source)).toContain('item:wand');
    const removed = reload({ ...loaded, customSubclass: null });
    expect(removed.spells).toHaveLength(1);
    expect(removed.spells[0]).toMatchObject({ progressionSource: 'item:wand', spellAbility: 'INT' });
    expect(removed.resources.find(r => r.progressionSource === 'item:wand')?.current).toBe(0);
    expect(reload(removed)).toEqual(removed);
  });

  it('邪術師載入時新附加的祈喚來源不被子職覆層吞掉', () => {
    const c = make(); c.classNameEn = 'Warlock'; c.spellcastingAbility = 'CHA';
    c.customSubclass = { ...subclass(), classEn: 'Warlock' };
    c.features.push(CharacterFeature.parse({ name: '影甲', nameEn: 'Armor of Shadows', source: '職業：邪術師 Lv2' }));
    const loaded = reload(syncSubclassSpells(c));
    expect(loaded.spells[0].castingSources).toContainEqual(expect.objectContaining({ source: 'invocation/Armor of Shadows', free: 'atWill' }));
    expect(reload(loaded)).toEqual(loaded);
    expect(reload({ ...loaded, customSubclass: null }).spells).toHaveLength(1);
  });

  it('舊自動授予缺少地形選擇快照時，不把有效的大地法術當成失效資料', () => {
    const c = make(); c.classNameEn = 'Druid'; c.subclassEn = 'Circle of the Land';
    c.spells = [{ ...spell('Blur'), progressionSource: 'automatic', alwaysPrepared: true }];
    expect(reload(c).spells).toEqual(c.spells);
    expect(reload(reload(c)).spells).toEqual(c.spells);
  });

  it('有明確地形選擇時仍撤回不符合的舊自動授予，且保留另一來源的施法屬性', () => {
    const c = make(); c.classNameEn = 'Druid'; c.subclassEn = 'Circle of the Land';
    c.progression = { selections: { land: ['Polar'] }, restSpent: {}, grantedSkills: [], grantedTools: [], grantedLanguages: [] };
    c.spells = [{ ...spell('Blur'), progressionSource: 'automatic', spellAbility: 'WIS', castingSources: [
      { source: 'automatic', title: '大地法術', ability: 'WIS' },
      { source: 'feat/spell', title: '另一授予', ability: 'CHA', free: 'long' },
    ] }, { ...spell('Burning Hands'), progressionSource: 'automatic' }];
    const result = reload(c);
    expect(result.spells).toHaveLength(1);
    expect(result.spells[0]).toMatchObject({ progressionSource: 'feat/spell', spellAbility: 'CHA', alwaysPrepared: true });
    expect(result.spells[0].castingSources).toEqual([c.spells[0].castingSources![1]]);
    expect(reload(result)).toEqual(result);
  });

  it('祈喚只有舊文字特性而沒有選擇快照時，仍保留自動授予與免費施法來源', () => {
    const c = make(); c.classNameEn = 'Warlock';
    c.features.push(CharacterFeature.parse({ name: '深海贈禮', nameEn: 'Gift of the Depths', source: '職業：邪術師 Lv5' }));
    c.spells = [{ ...spell('Water Breathing'), level: 3, progressionSource: 'automatic', alwaysPrepared: true }];
    expect(reload(c).spells).toEqual(c.spells);
  });

  it('只有中文子職名稱的舊固定法術，以及無法辨識的自動自創內容不被刪除', () => {
    const c = make(); c.subclass = '生命領域';
    c.spells = [
      { ...spell('Bless'), progressionSource: 'automatic', alwaysPrepared: true },
      { ...spell('自訂法術'), homebrewId: 'legacy-homebrew', progressionSource: 'automatic' },
      { ...spell('Legacy Grant'), progressionSource: 'automatic' },
    ];
    expect(reload(c).spells).toEqual(c.spells);
  });

  it('載入保留未標記但同名的手動資源，職業池優先依英文識別且不回滿', () => {
    const c = make();
    const manual = ClassResource.parse({ name: '引導神力', max: 7, current: 5, recovery: 'long' });
    const official = ClassResource.parse({ name: '引導神力', nameEn: 'Channel Divinity', max: 3, current: 0, recovery: 'short' });
    c.resources = [manual, official];
    const result = reload(c);
    expect(result.resources).toContainEqual(manual);
    expect(channelResource(result)).toMatchObject({ max: 3, current: 0 });
    expect(reload(result).resources).toEqual(result.resources);
    const down = reload({ ...result, level: 1 });
    expect(down.resources).toEqual([manual]);
    expect(reload(down).resources).toEqual([manual]);
  });

  it('收藏更新不能藉由移除次數設定丟棄已消耗資源', () => {
    const c = reload({ ...make(), customSubclass: subclass() });
    c.resources.find(r => r.subclassFeatureKey)!.current = 0;
    const next = subclass(); delete next.features[1].limitedUse;
    expect(() => updateSubclassFromLibrary(c, next)).toThrow('已消耗');
    expect(c.resources.find(r => r.subclassFeatureKey)?.current).toBe(0);
  });

  it('同名手填與專長池不套用引導神力短休規則，升級也不改專長上限或消耗', () => {
    const c = reload(make());
    c.resources = c.resources.map(r => ({ ...r, current: 0 }));
    const manual = ClassResource.parse({ name: '引導神力', max: 7, current: 5, recovery: 'long' });
    const feat = ClassResource.parse({ name: '引導神力', nameEn: 'Channel Divinity', max: 5, current: 0, recovery: 'long', progressionSource: 'feat/pool' });
    c.resources.push(manual, feat);
    useCharacterStore.getState().load(c);
    characterActions.shortRest();
    const rested = useCharacterStore.getState().character!;
    expect(channelResource(rested)?.current).toBe(1);
    expect(rested.resources).toContainEqual(manual);
    expect(rested.resources).toContainEqual(feat);
    const leveled = applyLevelUp(rested, planFor(rested, 0), {});
    expect(leveled.resources).toContainEqual(feat);
    expect(reload(leveled).resources).toEqual(leveled.resources);
  });

  it('一般編輯、重複載入與保存保留所有獨立消耗，dirty資料不被舊伺服器快照覆蓋', () => {
    const c = reload({ ...make(), customSubclass: subclass(),
      equipment: [Equipment.parse({ name: '自創護符', resources: [{ name: '次數', max: 1, current: 0, recovery: 'long' }] })],
    });
    c.resources = c.resources.map(r => ({ ...r, current: 0 }));
    c.resources.push(ClassResource.parse({ name: '專長免費施法', max: 1, current: 0, progressionSource: 'feat/spell' }));
    useCharacterStore.getState().load(c);
    characterActions.adjustHp(-1);
    const edited = useCharacterStore.getState().character!;
    useCharacterStore.getState().load({ ...c, resources: c.resources.map(r => ({ ...r, current: r.max })) });
    expect(useCharacterStore.getState().character).toBe(edited);
    const result = reload(edited);
    expect(result.resources).toEqual(c.resources);
    expect(result.equipment).toEqual(c.equipment);
    expect(reload(result)).toEqual(result);
  });
});
