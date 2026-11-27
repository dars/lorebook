import { syncCustomClass } from '@/lib/classes/rules';
import type { Character, ClassResource } from '@/lib/domain/character';
import { limitedUseMax, limitedUseScaling, syncSpellcastingResources } from './limited-use';

/** 只讀角色快照；重載不回滿，來源內容的刪改也不會改動已取得的能力。 */
export function syncSubclassResources(c: Character): Character {
  c = syncCustomClass(syncSpellcastingResources(c));
  const subclass = c.customSubclass;
  if (!subclass) return c;

  const resources = [...c.resources];
  subclass.features.forEach((feature, index) => {
    if (feature.level > c.level || feature.sharedResource || feature.classResourceId || !feature.limitedUse || !feature.name.trim()) return;
    const key = `${subclass.id}/${index}`;
    const existing = resources.findIndex((r) => r.subclassFeatureKey === key);
    const old = existing < 0 ? undefined : resources[existing];
    const { recovery } = feature.limitedUse;
    const max = limitedUseMax(feature.limitedUse, c.proficiencyBonus, c);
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
      ...limitedUseScaling(feature.limitedUse),
    };
    if (existing < 0) resources.push(resource);
    else resources[existing] = resource;
  });
  return { ...c, resources };
}

/** 以快照中的特性索引辨識，避免同名能力扣到另一池資源。 */
export function subclassFeatureResource(c: Character, index: number): ClassResource | undefined {
  const s = c.customSubclass;
  const f = s?.features[index];
  if (!s || !f || !f.name.trim() || f.level > c.level || s.classEn !== c.classNameEn) return;
  if (f.classResourceId && c.customClass) return c.resources.find(r=>r.nameEn===`custom-class-resource:${c.customClass!.id}:${f.classResourceId}`);
  if (f.sharedResource && ['Cleric', 'Paladin'].includes(c.classNameEn)) {
    return c.resources.find(r => !r.subclassFeatureKey && r.nameEn === 'Channel Divinity');
  }
  if (f.limitedUse) return c.resources.find(r => r.subclassFeatureKey === `${s.id}/${index}`);
}

export function spendSubclassFeature(c: Character, index: number): Character {
  const resource = subclassFeatureResource(c, index);
  if (!resource) throw new Error('尚未取得此能力或找不到對應資源。');
  if (resource.current < 1) throw new Error('剩餘次數不足。');
  return { ...c, resources: c.resources.map(r => r === resource ? { ...r, current: r.current - 1 } : r) };
}
