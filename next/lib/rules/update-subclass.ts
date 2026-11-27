import type { Character } from '@/lib/domain/character';
import { CustomSubclass } from '@/lib/subclasses/types';
import { subclassFeatureResource, syncSubclassResources } from './subclass-resources';

/** 更新的是角色快照，不能藉由重新套用收藏回滿資源。 */
export function updateSubclassFromLibrary(c: Character, input: CustomSubclass): Character {
  const next = CustomSubclass.parse(input);
  const previous = c.customSubclass;
  if (!previous || next.classEn !== c.classNameEn) throw Error('請選擇與角色母職業相同的自創子職。');
  if (next.features.some(f => f.classResourceId && !c.customClass?.resources.some(r => r.id === f.classResourceId))) throw Error('此子職參照角色沒有的職業資源。');
  const matches = new Map<number, number>();
  const used = new Set<number>();
  next.features.forEach((f, i) => {
    const old = previous.features.findIndex((p, j) => !used.has(j) && p.level === f.level && p.name === f.name);
    if (old >= 0) { matches.set(i, old); used.add(old); }
  });
  // 同一級僅剩一對未配對特性時，允許更名；多對時不猜測資源歸屬。
  next.features.forEach((f, i) => {
    if (matches.has(i)) return;
    const old = previous.features.flatMap((p, j) => !used.has(j) && p.level === f.level ? [j] : []);
    const remaining = next.features.filter((p, j) => !matches.has(j) && p.level === f.level);
    if (old.length === 1 && remaining.length === 1) { matches.set(i, old[0]); used.add(old[0]); }
  });
  if (previous.features.some((_, j) => !used.has(j) && (subclassFeatureResource(c, j)?.current ?? 0) < (subclassFeatureResource(c, j)?.max ?? 0))) {
    throw Error('有已消耗的能力無法對應新版。請先在收藏保留原能力名稱與等級，更新後再調整。');
  }
  const source = `子職：${previous.name}`;
  let result = syncSubclassResources({
    ...c, customSubclass: next, subclass: next.name, subclassEn: next.nameEn,
    features: [...c.features.filter(f => f.source !== source), ...next.features.filter(f => f.level <= c.level && f.name.trim()).map(f => ({ name: f.name, nameEn: '', description: f.description, source: `子職：${next.name}`, isCustom: true }))],
    resources: c.resources.filter(r => !r.subclassFeatureKey?.startsWith(`${previous.id}/`)),
  });
  for (const [i, j] of matches) {
    const old = subclassFeatureResource(c, j), current = subclassFeatureResource(result, i);
    if (!old || !current) continue;
    // 同一共用池原本已保留，不可再次扣除；獨立池換共用池則帶入舊消耗。
    if (!old.subclassFeatureKey && !current.subclassFeatureKey) continue;
    const spent = Math.max(0, old.max - old.current);
    result = { ...result, resources: result.resources.map(r => r === current ? { ...r, current: Math.max(0, r.current - spent) } : r) };
  }
  return result;
}
