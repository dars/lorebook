import { z } from 'zod';
import { LimitedUse } from '@/lib/homebrew/limited-use';
import { Spell } from '@/lib/domain/spell';

import levels from './feature-levels.json';

/**
 * 自訂子職業。
 *
 * 特性等級**由母職業推導**而非自由填寫：12 個職業的子職特性等級各不相同且
 * 無規律（戰士 3/7/10/15/18、牧師 3/6/17、盜賊 3/9/13/17），要使用者自填
 * 等於要他先去查規則書。
 *
 * 特性可設定有限次數，於取得等級產生角色卡資源；其他敘述仍為顯示文字。
 */

export const SubclassFeature = z.object({
  level: z.number().int(),
  name: z.string(),
  description: z.string().default(''),
  /** 解鎖等級獨立於能力等級（例如 3 級能力在 5／7／9 級再授予法術）。 */
  spellGrants: z.array(z.object({ level: z.number().int().min(1).max(20), spell: Spell, ability: z.enum(['INT', 'WIS', 'CHA']).optional() })).optional(),
  limitedUse: LimitedUse.optional(),
  /** 高等級調整同一資源池；未填時不依子職名稱推測升級規則。 */
  resourceUpgrades: z.array(z.object({
    level: z.number().int().min(1).max(20),
    limitedUse: LimitedUse,
  })).optional(),
  classResourceId: z.string().max(160).optional(),
  sharedResource: z.literal('Channel Divinity').optional(),
});

export const CustomSubclass = z.object({
  id: z.string(),
  name: z.string(),
  nameEn: z.string().default(''),
  /** 母職業英文名。角色卡存的是 classNameEn，一律以英文名為關聯鍵。 */
  classEn: z.string(),
  /**
   * 本子職的等級清單，**儲存時固定**。
   *
   * 不在讀取時重新推導：內容庫的等級表日後變動（規則勘誤或資料修正）時，
   * 既有自訂子職維持原樣——與整個 App 的快照哲學一致。要跟進新表就重新
   * 編輯一次。
   */
  levels: z.array(z.number().int()),
  features: z.array(SubclassFeature).default([]),
}).refine(s => s.features.every(f => (!f.classResourceId || (s.classEn.startsWith('homebrew-class:') && !f.limitedUse && !f.sharedResource)) && (!f.sharedResource || (!f.limitedUse && ['Cleric', 'Paladin'].includes(s.classEn)))), {
  message: '共用引導神力僅適用牧師或聖騎士，且不能同時設定獨立次數',
}).refine(s => s.features.every(f => !resourceUpgradeIssue(f, s.levels)), {
  message: '資源升級須屬於獨立次數能力，使用較高的子職特性等級，且每個等級只能設定一次',
});

export type SubclassFeature = z.infer<typeof SubclassFeature>;
export type CustomSubclass = z.infer<typeof CustomSubclass>;

export function resourceUpgradeIssue(feature: SubclassFeature, levels: number[]): string | null {
  const upgrades = feature.resourceUpgrades ?? [];
  if (!upgrades.length) return null;
  if (!feature.limitedUse || feature.sharedResource || feature.classResourceId) return '資源升級僅適用獨立次數能力';
  if (new Set(upgrades.map(u => u.level)).size !== upgrades.length ||
      upgrades.some(u => !Number.isInteger(u.level) || u.level <= feature.level || !levels.includes(u.level))) {
    return '資源升級須使用較高的子職特性等級，且每個等級只能設定一次';
  }
  if (upgrades.some(u => !LimitedUse.safeParse(u.limitedUse).success)) return '資源升級的有限次數設定無效';
  return null;
}

/**
 * 各職業的子職特性等級。
 *
 * 自 `class_features`（source=XPHB、is_subclass=true）匯出的快照。SRD 資料
 * 極少變動，因此靜態內建而非每次查詢——建立自訂子職時不必連內容庫。
 * 上游資料若更新，重新執行匯出即可（見 openspec design D1）。
 */
export const SUBCLASS_FEATURE_LEVELS = levels as Record<string, number[]>;

export const featureLevelsFor = (classEn: string): number[] =>
  SUBCLASS_FEATURE_LEVELS[classEn] ?? [];

export const NAME_MAX = 30;
export const FEATURE_NAME_MAX = 30;
export const FEATURE_DESC_MAX = 500;

/**
 * 結構驗證。**只管合法性，不管平衡**——強度是 DM 的職責，App 不替桌上的人
 * 做裁決（與自訂背景一致）。
 */
export function validate(b: Partial<CustomSubclass>): string | null {
  if (!b.name?.trim()) return '請填寫名稱';
  if (!b.classEn || featureLevelsFor(b.classEn).length === 0) {
    return '請選擇母職業';
  }
  const features = (b.features ?? []).filter((f) => f.name.trim());
  // 3 級是取得子職的等級；沒有該級特性的子職在規則上不成立。
  if (!features.some((f) => f.level === 3)) {
    return '至少需要一個 3 級特性——3 級是取得子職的等級';
  }
  for (const feature of features) {
    if (!featureLevelsFor(b.classEn).includes(feature.level)) {
      return '特性等級需符合母職業的子職等級';
    }
    const upgradeIssue = resourceUpgradeIssue(feature, featureLevelsFor(b.classEn));
    if (upgradeIssue) return upgradeIssue;
    if (feature.sharedResource && (feature.limitedUse || !['Cleric', 'Paladin'].includes(b.classEn))) return '共用引導神力僅適用牧師或聖騎士，且不能同時設定獨立次數';
    if (feature.limitedUse && !LimitedUse.safeParse(feature.limitedUse).success) {
      return '有限次數能力需選擇合法次數與短休或長休';
    }
  }
  return null;
}

export const isValid = (b: Partial<CustomSubclass>) => validate(b) === null;

/** 去掉名稱空白的特性條目——UI 上允許暫時留空，儲存時不寫入。 */
export const cleanFeatures = (features: SubclassFeature[]) =>
  features.filter((f) => f.name.trim()).map((f) => ({ ...f, name: f.name.trim() }));
