import weapons from '@/lib/catalog/weapons.json';
import { damageLabel, weaponDamageTypes } from './damage-labels';
import { Equipment } from '@/lib/domain/character';
import { expect, it } from 'vitest';
import { ABILITY_LABEL } from '@/lib/creation/data';
import { featEffectLabel } from '@/lib/feats/effects';
import { weaponInfo, propertyDetail, featureDescription, masteryDetail, masteryLabel, propertyLabel } from './weapon-labels';
import { isPerception, skillLabel } from './skill-label';

it('感知屬性與察覺技能分開呈現，新舊技能名稱都能識別', () => {
  expect(ABILITY_LABEL.WIS).toBe('感知');
  for (const name of ['感知', '察覺', 'Perception']) {
    expect(isPerception({ name, nameEn: '' })).toBe(true);
    expect(skillLabel(name)).toBe('察覺');
    expect(featEffectLabel({ kind: 'skill', skill: name, value: 2 })).toBe('察覺 +2');
  }
});

it('詞條翻譯保留投擲射程、彈藥射程、雙手骰與自訂文字', () => {
  expect(propertyLabel('thrown (range 20/60)')).toBe('投擲（Thrown） 射程 20/60 呎');
  expect(propertyLabel('ammunition (150/600)')).toBe('彈藥（Ammunition） 射程 150/600 呎');
  expect(propertyLabel('Versatile (1d10)')).toBe('多用途（Versatile） 1d10');
  expect(propertyLabel('自訂詞條')).toBe('自訂詞條');
  for (const key of ['light', 'heavy', 'reach', 'two-handed', 'loading', 'finesse']) {
    expect(propertyLabel(key)).toMatch(/^[一-龥]+（/);
  }
});

it('八種精通含中文名與效果，舊角色的精通說明不會重複翻譯', () => {
  for (const key of ['Cleave', 'Graze', 'Nick', 'Push', 'Sap', 'Slow', 'Topple', 'Vex']) {
    expect(masteryDetail(key)).toContain('（' + key + '）：');
  }
  expect(masteryLabel('sap|XPHB')).toBe('弱化（Sap）');
  const f = { name: '武器精通 · 匕首', nameEn: 'Dagger', source: '職業', description: 'Dagger · Nick', isCustom: false };
  const description = featureDescription(f);
  expect(description).toContain('迅斬（Nick）：輕型武器的額外攻擊');
  expect(description).toContain('穿刺（Piercing）');
  expect(description).toContain('射程 20/60 呎');
  expect(featureDescription({ ...f, description })).toBe(description);
  expect(featureDescription({ ...f, isCustom: true })).toBe(f.description);
});

it('38 種目錄武器均有雙語傷害、精通效果及每個詞條的說明', () => {
  expect(weapons).toHaveLength(38);
  for (const w of weapons) {
    const item = Equipment.parse({ name: w.name, nameEn: w.nameEn, source: 'catalog', itemType: 'weapon' });
    const info = weaponInfo(item);
    expect(info.mastery).toBe(w.mastery);
    expect(masteryDetail(w.mastery)).toContain('）：');
    expect(damageLabel(info.damageType)).toMatch(/（\w+）/);
    expect(info.properties).toEqual(w.properties);
    for (const prop of w.properties) expect(propertyDetail(prop)).toMatch(/（[\w-]+）.*：.+/);
  }
});

it('保留魔法武器、自訂傷害和玩家文字，不替同名自創武器指定精通', () => {
  const item = Equipment.parse({ name: '長劍', nameEn: 'Longsword +1', itemType: 'weapon', damageType: 'fire', properties: ['自訂能力'] });
  expect(weaponInfo(item).mastery).toBeUndefined();
  expect(weaponInfo({ ...item, source: 'catalog' })).toMatchObject({ mastery: 'Sap', damageType: 'fire', properties: ['自訂能力'] });
  expect(damageLabel('特殊傷害')).toBe('特殊傷害');
  expect(damageLabel('劈砍')).toBe('揮砍（Slashing）');
  for (const key of weaponDamageTypes) expect(damageLabel(key)).toMatch(/（\w+）/);
});
