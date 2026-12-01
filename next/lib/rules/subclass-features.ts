import type { Character, CharacterFeature } from '@/lib/domain/character';

/** 索引必須取自完整快照，不能在等級或空白名稱過濾後重新編號。 */
export function subclassFeatureSnapshots(
  subclass: NonNullable<Character['customSubclass']>,
  level: number,
  fromLevel = 0,
): CharacterFeature[] {
  return subclass.features.flatMap((feature, index) =>
    feature.level >= fromLevel && feature.level <= level && feature.name.trim()
      ? [{ name: feature.name, nameEn: '', description: feature.description,
        source: `子職：${subclass.name}`, isCustom: true, subclassFeatureKey: `${subclass.id}/${index}` }]
      : []);
}

/**
 * 只撤回帶來源鍵的授予。無鍵的相同文字可能是玩家手填，不能擅自認領；
 * 保留原物件並跳過重複授予，日後降級或換子職也不刪除此類未知舊資料。
 */
export function syncSubclassFeatures(c: Character): Character {
  const manual = c.features.filter(feature => !feature.subclassFeatureKey);
  const active = c.customSubclass?.classEn === c.classNameEn
    ? subclassFeatureSnapshots(c.customSubclass, c.level) : [];
  const generated = active.filter(feature => !manual.some(old =>
    old.source === feature.source && old.name === feature.name && old.description === feature.description));
  return { ...c, features: [...manual, ...generated] };
}
