import type { Character, ClassResource } from '@/lib/domain/character';
import { effectiveAbility } from '@/lib/rules/equipment-effects';
import { syncSubclassFeatures } from '@/lib/rules/subclass-features';
import type { CustomClass } from './types';
export const classLevel = (c: Character, level = c.level) => c.customClass?.levels[Math.max(0, Math.min(19, level - 1))];
export const customSlots = (c: CustomClass, level: number) => Object.fromEntries(c.levels[level - 1].slots.flatMap((n, i) => n ? [[i + 1, n]] : []));
export function syncCustomClass(c: Character): Character {
  const def = c.customClass;
  if (!def) return c;
  const selected = c.progression?.selections['class-subclass']?.[0];
  if (!c.customSubclass && selected && c.level >= Math.min(...def.subclassLevels)) {
    const subclass = classSubclasses(c).find(s => s.id === selected);
    if (subclass) c = { ...c, customSubclass: subclass, subclass: subclass.name, subclassEn: subclass.nameEn };
  }
  // 舊文字沒有來源鍵，不能只因來源標籤相同就當成可刪除的系統授予。
  const features = c.features.filter(f => !f.customClassFeatureKey);
  const granted = def.features.filter(f => f.level <= c.level).map(f => ({ name: f.name, nameEn: '', description: f.description, source: `自創職業：${def.name} Lv${f.level}`, isCustom: true, customClassFeatureKey: `${def.id}/feature/${f.id}` }));
  if (def.proficiencies.length) granted.push({ name: '職業裝備與工具熟練', nameEn: '', description: def.proficiencies.join('、'), source: `自創職業：${def.name}`, isCustom: true, customClassFeatureKey: `${def.id}/proficiencies` });
  features.push(...granted.filter(f => !features.some(old => old.name === f.name && old.source === f.source && old.description === f.description)));
  const resources = c.resources.filter(r => !r.nameEn.startsWith('custom-class-resource:'));
  for (const r of def.resources.filter(r => r.fromLevel <= c.level)) {
    const key = `custom-class-resource:${def.id}:${r.id}`;
    const old = c.resources.find(x => x.nameEn === key);
    const ability = (def.spellAbility === 'INT' ? 'int_' : def.spellAbility.toLowerCase()) as keyof Character['abilityScores'];
    const max = r.formula === 'levelTable' ? r.values[c.level - 1] : r.formula === 'proficiency' ? c.proficiencyBonus : r.formula === 'spellcasting' ? Math.max(r.minimum, ability ? effectiveAbility(c, ability).modifier : 0) : r.value;
    resources.push({ name: r.name, nameEn: key, max, current: old ? Math.max(0, Math.min(max, old.current + max - old.max)) : max, recovery: r.recovery, display: 'pips', dieFaces: 0, unit: '' } as ClassResource);
  }
  return syncSubclassFeatures({ ...c, features, resources });
}
export function classSubclasses(c: Character) {
  return c.customClass?.subclasses.map(s => ({ ...s, classEn: c.classNameEn, levels: c.customClass!.subclassLevels })) ?? [];
}

/** 內嵌法術清單優先，分享來源刪除後仍可升級選用。 */
export function withClassSpells<T extends import('@/lib/catalog/types').CatalogSpell>(spells: T[], def?: CustomClass) {
  const map = new Map<string, import('@/lib/spells/choice-catalog').ChoiceSpell>(spells.map(s => [s.id, s]));
  for (const s of def?.spellList ?? []) map.set(s.id, s);
  return [...map.values()];
}
