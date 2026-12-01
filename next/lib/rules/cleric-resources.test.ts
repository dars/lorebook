import { afterEach, describe, expect, it } from 'vitest';
import { Character, Equipment, parseCharacter } from '@/lib/domain/character';
import { characterActions, useCharacterStore } from '@/lib/state/character-store';
import { CustomSubclass } from '@/lib/subclasses/types';
import { deriveClassResources } from './class-resources';
import { backfillCleric, channelResource, clericPowers, interventionResource, sparkDice, spendClericPower } from './cleric';
import { spendSubclassFeature, subclassFeatureResource } from './subclass-resources';

const cleric = (level: number, wis = 4) => backfillCleric(Character.parse({
  id: 'cleric-resources', name: '牧師', classNameEn: 'Cleric', level, spellcastingAbility: 'WIS',
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: k === 'wis' ? 10 + wis * 2 : 10, modifier: k === 'wis' ? wis : 0 }])),
}));
afterEach(() => useCharacterStore.getState().clear());

describe('牧師資源 SRD 5.2 邊界', () => {
  it.each(Array.from({ length: 20 }, (_, i) => i + 1))('%i 級火花與引導神力上限、短休上限及長休', level => {
    const c = cleric(level);
    const max = level < 2 ? 0 : level < 6 ? 2 : level < 18 ? 3 : 4;
    const dice = level < 7 ? 1 : level < 13 ? 2 : level < 18 ? 3 : 4;
    expect(deriveClassResources('Cleric', level, c.abilityScores).find(r => r.nameEn === 'Channel Divinity')?.max ?? 0).toBe(max);
    expect(clericPowers(c).some(p => p.id === 'spark')).toBe(level >= 2);
    if (!max) { expect(() => spendClericPower(c, 'spark')).toThrow(); return; }
    expect(sparkDice(c)).toBe(dice);
    expect(clericPowers(c).find(p => p.id === 'spark')?.description).toContain(`${dice}d8＋4`);
    for (let current = 0; current <= max; current++) {
      useCharacterStore.getState().clear();
      useCharacterStore.getState().load({ ...c, resources: c.resources.map(r => ({ ...r, current })) });
      characterActions.shortRest();
      expect(channelResource(useCharacterStore.getState().character!)?.current).toBe(Math.min(max, current + 1));
      characterActions.longRest();
      expect(channelResource(useCharacterStore.getState().character!)?.current).toBe(max);
    }
  });

  it.each([-2, 0, 1, 3, 5])('灼燒不死用感知 %i 決定骰數，最低 1d8，5 級取得', wis => {
    expect(clericPowers(cleric(4, wis)).find(p => p.id === 'turn')?.description).not.toContain('灼燒不死');
    const c = cleric(5, wis);
    expect(clericPowers(c).find(p => p.id === 'turn')?.description).toContain(`${Math.max(1, wis)}d8`);
    expect(channelResource(spendClericPower(c, 'turn'))?.current).toBe(1);
    const equipped = { ...c, equipment: [Equipment.parse({ name: '自訂感知物品', equipped: true, equippable: true, effects: [{ kind: 'abilityFloor', ability: 'wis', value: 22 }] })] };
    expect(clericPowers(equipped).find(p => p.id === 'turn')?.description).toContain('6d8');
  });

  it('舊中文資源可供自訂能力共用，重載補英文識別且不回滿', () => {
    const c = cleric(5);
    c.customSubclass = CustomSubclass.parse({ id: 'user', name: '使用者領域', classEn: 'Cleric', levels: [3, 6, 17], features: [{ name: '使用者引導', level: 3, sharedResource: 'Channel Divinity' }] });
    c.resources = c.resources.map(r => ({ ...r, nameEn: '', current: 1 }));
    expect(subclassFeatureResource(c, 0)).toBe(channelResource(c));
    const spent = spendSubclassFeature(c, 0);
    expect(channelResource(spent)?.current).toBe(0);
    const reloaded = parseCharacter(spent);
    expect(channelResource(reloaded)).toMatchObject({ nameEn: 'Channel Divinity', current: 0 });
    expect(reloaded.resources).toHaveLength(1);
  });

  it('同名來源資源不阻止補建、不被扣除，也不受祈願術長休冷卻影響', () => {
    const c = cleric(20);
    c.customSubclass = CustomSubclass.parse({ id: 'user', name: '使用者領域', classEn: 'Cleric', levels: [3, 6, 17], features: [{ level: 3, name: '自訂介入', limitedUse: { uses: 3, recovery: 'long' } }] });
    const custom = { ...interventionResource(c)!, subclassFeatureKey: 'user/0', max: 3, current: 2 };
    const result = backfillCleric({ ...c, resources: [custom, { ...channelResource(c)!, progressionSource: 'user/other' }] });
    expect(result.resources).toHaveLength(4);
    const used = spendClericPower(result, 'intervention', 3);
    expect(used.resources[0].current).toBe(2);
    useCharacterStore.getState().load(used);
    characterActions.longRest();
    expect(useCharacterStore.getState().character!.resources[0].current).toBe(3);
    expect(interventionResource(useCharacterStore.getState().character!)?.current).toBe(0);
  });
});
