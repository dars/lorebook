import type { Character, CharacterFeature, ClassResource, Spell } from '@/lib/domain/character';
import { sizeCn } from '@/lib/creation/data';
import legacy from './legacy-text.json';
import { ruleText, termName } from './terminology';

// 只比對舊版目錄原文，不對玩家的敘述做搜尋取代。快照離線也能使用。
const originals = new Map(Object.entries(legacy));
// 上一版已移除連結殘碼，但當時儲存的能力值提升仍是舊譯名。
const asi = 'Ability Score Improvement';
const oldAsi = legacy[asi];
originals.set(asi, [...oldAsi, ...oldAsi.map(text => text.replaceAll('|feats.html', ''))]);
function description(en: string, text: string) {
  return originals.get(en.replaceAll('’', "'"))?.includes(text) ? ruleText(text) : text;
}

export function featureName(f: CharacterFeature) {
  return f.isCustom ? f.name : termName(f.nameEn, f.name);
}

export function featureText(f: CharacterFeature) {
  return f.isCustom ? f.description : description(f.nameEn, f.description);
}

export function resourceName(r: ClassResource) {
  return r.subclassFeatureKey || r.progressionSource ? r.name : termName(r.nameEn, r.name);
}

export function subclassName(c: Character) {
  return c.customSubclass ? c.subclass : termName(c.subclassEn, c.subclass);
}

export function featureSource(c: Character, source: string) {
  if (!c.subclass || c.customSubclass) return source;
  const label = subclassName(c);
  if (source === c.subclass) return label;
  return source.replace(/^(子職業?[：:])([^ ]+)(?= Lv\d+|$)/, (full, prefix, name) =>
    name === c.subclass ? prefix + label : full);
}

export function spellName(s: Spell) {
  return s.homebrewId ? s.name : termName(s.nameEn, s.name);
}

export function spellText(s: Spell) {
  return s.homebrewId ? s.description : description(s.nameEn, s.description);
}

export const creatureLabel = (value: string) => value === 'Humanoid' ? '類人生物（Humanoid）' : value;
export const sizeLabel = (value: string) => sizeCn(value) === value ? value : sizeCn(value) + '（' + value + '）';
