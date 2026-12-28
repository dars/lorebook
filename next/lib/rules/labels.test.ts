import { expect, it } from 'vitest';
import { ABILITY_LABEL } from '@/lib/creation/data';
import { featEffectLabel } from '@/lib/feats/effects';
import { featureDescription, masteryDetail, masteryLabel, propertyLabel } from './weapon-labels';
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
  expect(description).toBe('Dagger · 迅斬（Nick）');
  expect(featureDescription({ ...f, description })).toBe(description);
  expect(featureDescription({ ...f, isCustom: true })).toBe(f.description);
});
