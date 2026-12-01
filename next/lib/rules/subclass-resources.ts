import { syncCustomClass } from '@/lib/classes/rules';
import type { Character, ClassResource } from '@/lib/domain/character';
import type { SubclassFeature } from '@/lib/subclasses/types';
import { findClassResource } from './class-resources';
import { limitedUseMax, limitedUseScaling, syncSpellcastingResources } from './limited-use';

/** 升級設定屬於原始特性，排序與更名不會多建一池資源。 */
export function subclassLimitedUse(feature: SubclassFeature, level: number) {
  return [...(feature.resourceUpgrades ?? [])]
    .filter(upgrade => upgrade.level > feature.level && upgrade.level <= level)
    .sort((a, b) => b.level - a.level)[0]?.limitedUse ?? feature.limitedUse;
}

/** 只讀角色快照；重載不回滿，來源內容的刪改也不會改動已取得的能力。 */
export function syncSubclassResources(c: Character): Character {
  c = syncCustomClass(c);
  const subclass = c.customSubclass;
  const active = subclass?.classEn === c.classNameEn ? subclass.features.flatMap((feature, index) =>
    feature.level <= c.level && !feature.sharedResource && !feature.classResourceId && feature.limitedUse && feature.name.trim()
      ? [{ feature, key: `${subclass.id}/${index}` }] : [],
  ) : [];
  const keys = new Set(active.map(({ key }) => key));
  // 只清理由快照產生的資源；玩家手填且沒有來源鍵的資源保持原樣。
  const resources = c.resources.filter(r => !r.subclassFeatureKey || keys.has(r.subclassFeatureKey));
  active.forEach(({ feature, key }) => {
    const existing = resources.findIndex((r) => r.subclassFeatureKey === key);
    const old = existing < 0 ? undefined : resources[existing];
    const use = subclassLimitedUse(feature, c.level)!;
    const { recovery } = use;
    const max = limitedUseMax(use, c.proficiencyBonus, c);
    const resource: ClassResource = {
      name: feature.name,
      nameEn: '',
      subclassFeatureKey: key,
      max,
      current: old ? Math.min(max, Math.max(0, old.current + max - old.max)) : max,
      recovery,
      display: 'pips',
      dieFaces: 0,
      unit: '',
      ...limitedUseScaling(use),
    };
    if (existing < 0) resources.push(resource);
    else resources[existing] = resource;
  });
  // 先決定升級後的公式再同步其他資源，避免舊公式先夾限次數而遺失消耗量。
  return syncSpellcastingResources({ ...c, resources });
}

/** 以快照中的特性索引辨識，避免同名能力扣到另一池資源。 */
export function subclassFeatureResource(c: Character, index: number): ClassResource | undefined {
  const s = c.customSubclass;
  const f = s?.features[index];
  if (!s || !f || !f.name.trim() || f.level > c.level || s.classEn !== c.classNameEn) return;
  if (f.classResourceId && c.customClass) return c.resources.find(r=>r.nameEn===`custom-class-resource:${c.customClass!.id}:${f.classResourceId}`);
  if (f.sharedResource && ['Cleric', 'Paladin'].includes(c.classNameEn)) {
    return findClassResource(c, 'Channel Divinity');
  }
  if (f.limitedUse) return c.resources.find(r => r.subclassFeatureKey === `${s.id}/${index}`);
}

export function spendSubclassFeature(c: Character, index: number): Character {
  const resource = subclassFeatureResource(c, index);
  if (!resource) throw new Error('尚未取得此能力或找不到對應資源。');
  if (resource.current < 1) throw new Error('剩餘次數不足。');
  return { ...c, resources: c.resources.map(r => r === resource ? { ...r, current: r.current - 1 } : r) };
}
