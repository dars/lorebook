import { afterEach, describe, expect, it } from 'vitest';
import { Character, Equipment, EquipmentResource, parseCharacter } from '@/lib/domain/character';
import { characterActions, useCharacterStore } from '@/lib/state/character-store';
import { adjustEquipmentResource, recoverEquipmentResources } from './equipment-resources';

const item = (extra = {}) => Equipment.parse({ name: '自訂護符', equipped: true, requiresAttunement: true, attuned: true,
  resources: [{ name: '引導神力', max: 1, current: 1, recovery: 'long' }], ...extra });
const fixture = () => Character.parse({ id: 'equipment-resources', name: '測試', classNameEn: 'Cleric', level: 3,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(key => [key, { score: 14, modifier: 2 }])),
  resources: [{ name: '引導神力', nameEn: 'Channel Divinity', max: 2, current: 1, recovery: 'long' }], equipment: [item()] });
const current = () => useCharacterStore.getState().character!;
const load = (c: Character) => { useCharacterStore.getState().clear(); useCharacterStore.getState().load(c); };

afterEach(() => useCharacterStore.getState().clear());

describe('裝備的獨立資源', () => {
  it('同名職業資源、物品及物品內資源都分開消耗；數量不倍增次數', () => {
    const c = fixture(); c.equipment.push(item({ quantity: 5 }));
    c.equipment[0].resources!.push({ name: '引導神力', max: 2, current: 2, recovery: 'manual' });
    load(c);
    characterActions.adjustEquipmentResource(0, 0, -1);
    expect(current().resources).toEqual(c.resources);
    expect(current().equipment.map(e => e.resources?.map(r => r.current))).toEqual([[0, 2], [1]]);
    characterActions.adjustResource('引導神力', -1);
    expect(current().resources[0].current).toBe(0);
    expect(current().equipment[0].resources![1].current).toBe(2);
  });

  it('卸下、重新同調、編輯與重載都保留已用次數', () => {
    load(fixture());
    characterActions.adjustEquipmentResource(0, 0, -1);
    characterActions.toggleEquipped(0);
    characterActions.toggleEquipped(0);
    characterActions.updateItem(0, { ...current().equipment[0], attuned: false });
    characterActions.updateItem(0, { ...current().equipment[0], attuned: true, name: '改名的自訂護符' });
    const reloaded = parseCharacter(JSON.parse(JSON.stringify(current())));
    load(reloaded);
    expect(current().equipment[0].resources![0]).toMatchObject({ current: 0, max: 1 });
    expect(current().resources[0]).toMatchObject({ current: 1, max: 2 });
  });

  it.each([{ equipped: false }, { attuned: false }, { quantity: 0 }, { equippable: false }, { itemType: 'consumable' }])('未啟用裝備 %j 不能消耗資源', extra => {
    const c = fixture(); c.equipment = [item(extra)];
    expect(adjustEquipmentResource(c, 0, 0, -1)).toBe(c);
    c.equipment[0].resources![0].current = 0;
    expect(adjustEquipmentResource(c, 0, 0, 1).equipment[0].resources![0].current).toBe(1);
  });

  it('未要求同調的自訂裝備可使用，不依名稱增設同調條件', () => {
    const c = fixture(); c.equipment = [item({ requiresAttunement: false, attuned: false })];
    expect(adjustEquipmentResource(c, 0, 0, -1).equipment[0].resources![0].current).toBe(0);
  });

  it('短休不回復裝備；長休只回復標示長休者，即使已卸下', () => {
    const c = fixture();
    c.equipment = [item({ equipped: false, resources: [{ name: '長休次數', current: 0, max: 1, recovery: 'long' }, { name: '黎明次數', current: 0, max: 2, recovery: 'manual' }] })];
    load(c);
    characterActions.shortRest();
    expect(current().resources[0].current).toBe(2);
    expect(current().equipment[0].resources!.map(r => r.current)).toEqual([0, 0]);
    characterActions.longRest();
    expect(current().equipment[0].resources!.map(r => r.current)).toEqual([1, 0]);
    characterActions.adjustEquipmentResource(0, 1, 1);
    expect(current().equipment[0].resources!.map(r => r.current)).toEqual([1, 1]);
  });

  it('錯誤索引與非整數不改資料，回復及消耗皆不超出範圍', () => {
    const c = fixture();
    for (const [i, j, delta] of [[-1, 0, -1], [0, 99, -1], [0, 0, NaN], [0, 0, 0.5]]) {
      expect(adjustEquipmentResource(c, i, j, delta)).toBe(c);
    }
    const spent = adjustEquipmentResource(c, 0, 0, -9);
    expect(spent.equipment[0].resources![0].current).toBe(0);
    expect(adjustEquipmentResource(spent, 0, 0, 9).equipment[0].resources![0].current).toBe(1);
    expect(c.equipment[0].resources![0].current).toBe(1);
    const plain = Equipment.parse({ name: '繩索' });
    expect(recoverEquipmentResources(plain)).toBe(plain);
    expect(plain).not.toHaveProperty('resources');
  });

  it('資源結構拒絕空名稱、無效次數與超過上限的剩餘量', () => {
    for (const patch of [{ name: '' }, { name: '  ' }, { max: 0 }, { max: 1001 }, { current: -1 }, { current: 2 }, { current: 0.5 }, { recovery: 'short' }]) {
      expect(EquipmentResource.safeParse({ name: '次數', current: 1, max: 1, recovery: 'long', ...patch }).success).toBe(false);
    }
  });
});
