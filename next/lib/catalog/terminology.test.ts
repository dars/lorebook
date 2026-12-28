import { expect, it } from 'vitest';
import { CharacterFeature, ClassResource, Spell } from '@/lib/domain/character';
import { GUIDE_CLASSES } from '@/lib/guide/classes';
import { classCn } from '@/lib/creation/data';
import { featureName, featureText, resourceName, sizeLabel, creatureLabel, spellName, spellText } from './character-labels';
import { catalogText } from './fivetools';
import { catalogName, ruleText, termName, searchTerms } from './terminology';
import terms from './terms.json';
import legacy from './legacy-text.json';

it('職業指南、目錄與每個舊譯名皆指向相同名稱', () => {
  const guide = JSON.stringify(GUIDE_CLASSES);
  let matches = 0;
  for (const [en, [name, ...aliases]] of Object.entries(terms)) {
    for (const alias of aliases) {
      expect(catalogName({ eng_name: en, name: alias }).name).toBe(name);
      expect(termName(en, name)).toBe(name);
    }
    if (guide.includes(' ' + en + '"') || guide.includes(' ' + en + '・') || guide.includes(' ' + en + '：')) {
      expect(guide).toContain(name + ' ' + en);
      matches++;
    }
  }
  expect(matches).toBeGreaterThanOrEqual(64);
});

it('技能和屬性分開翻譯，法術與同名裝備也不混用', () => {
  expect(catalogText(['感知（{@skill Perception|XPHB|感知}或{@skill Survival|XPHB|求生}）'])).toBe('感知（察覺或求生）');
  expect(catalogText(['{@item Shield|XPHB}、{@spell Shield|XPHB|護盾術}'])).toBe('盾牌、護盾術');
  expect(catalogText(['{@spell Divine Smite|XPHB|神聖斬}、{@spell Heal|XPHB|醫療術}'])).toBe('至聖斬、治癒術');
  expect(catalogText(['三叉戟、{@item Halberd|XPHB|戟}、{@skill Acrobatics|XPHB}'])).toBe('三叉戟、斧槍、特技');
  expect(catalogText(['{@5etools 專長|feats.html}、{@itemProperty V|XPHB|泛用}、{@itemMastery Sap|XPHB|削弱}'])).toBe('專長、多用途、弱化');
  expect(searchTerms('Divine Smite')).toContain('神聖斬');
  expect(searchTerms('Divine Smite')).toContain('至聖斬');
  expect(classCn('Cleric')).toBe('牧師');
  expect(sizeLabel('Medium')).toBe('中型（Medium）');
  expect(creatureLabel('Humanoid')).toBe('類人生物（Humanoid）');
});

it('只更新符合原始快照的舊版說明，保留自創及玩家編輯內容', () => {
  for (const [nameEn, entries] of Object.entries(legacy)) {
    for (const description of entries) {
      const f = Object.freeze(CharacterFeature.parse({ name: '我的能力', nameEn, description }));
      expect(featureText(f)).not.toBe(description);
      expect(ruleText(featureText(f))).toBe(featureText(f));
      expect(featureText({ ...f, isCustom: true })).toBe(description);
      expect(featureText({ ...f, description: description + '！' })).toBe(description + '！');
      expect(featureName(f)).toBe('我的能力');
    }
  }
  const mark = Object.freeze(Spell.parse({ name: '獵人印記', nameEn: "Hunter's Mark", level: 1, description: legacy["Hunter's Mark"][0] }));
  expect(spellText(mark)).toContain('感知（察覺或求生）');
  expect(spellText({ ...mark, homebrewId: 'mine' })).toBe(mark.description);
  expect(spellText({ ...mark, description: '自訂感知（感知）' })).toBe('自訂感知（感知）');
  const smite = { ...mark, name: '神聖斬', nameEn: 'Divine Smite' };
  expect(spellName(smite)).toBe('至聖斬');
  expect(spellName({ ...smite, homebrewId: 'mine' })).toBe('神聖斬');
  expect(spellName({ ...smite, name: '神聖斬 +1' })).toBe('神聖斬 +1');
});

it('舊職業資源只調整標籤，不動操作鍵或自創子職資源', () => {
  const r = Object.freeze(ClassResource.parse({ name: '荒野變身', nameEn: 'Wild Shape' }));
  expect(resourceName(r)).toBe('荒野變形');
  expect(resourceName({ ...r, subclassFeatureKey: 'mine' })).toBe('荒野變身');
  expect(r.name).toBe('荒野變身');
});

it('能力值提升的目錄、舊角色和說明一致，保留自訂文字', () => {
  const nameEn = 'Ability Score Improvement';
  const description = '你獲得屬性值提升專長，或另一個你符合資格的自選專長。';
  const f = CharacterFeature.parse({ nameEn, name: '屬性值提升', description });
  expect(featureName(f)).toBe('能力值提升');
  expect(featureText(f)).toBe('你獲得能力值提升專長，或另一個你符合資格的自選專長。');
  expect(catalogText(['{@feat Ability Score Improvement|XPHB|屬性值提升}專長'])).toBe('能力值提升專長');
  expect(featureName({ ...f, isCustom: true })).toBe(f.name);
  expect(featureText({ ...f, description: description + '備註' })).toBe(description + '備註');
});
