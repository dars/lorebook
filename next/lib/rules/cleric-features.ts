import type { Character, CharacterFeature } from '../domain/character';

export const divineStrikeDice = (level: number) => level >= 14 ? '2d8' : '1d8';

const feature = (level: number, name: string, nameEn: string, description: string, life = false): CharacterFeature => ({
  name, nameEn, description, source: `${life ? '子職：生命領域' : '職業：牧師'} Lv${level}`, isCustom: false,
});

/**
 * 規則來源：https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf
 * 印刷頁36的 Cleric Features 表是取得等級依據；施法與神聖職責見36–37頁，
 * 引導神力、子職、ASI、灼燒不死見37頁，其餘職業能力見38頁，生命領域見40頁。
 * 下列文字是繁中摘要；既有內容庫（XPHB、srd52）說明保留，缺漏才使用摘要。
 * ASI／史詩恩賜只是成長紀錄，不代表已選專長，也不在這裡套用能力值加成。
 * 子職選項僅含SRD生命領域；其他領域的自創快照不從官方出版內容推測或補寫。
 */
const CLASS_FEATURES = [
  feature(1, '施法', 'Spellcasting', '以感知施放牧師法術，可用聖徽作為法器。1級學會3個牧師戲法、準備4個一環法術；數量與法術位依牧師等級表成長。每升牧師等級可替換1個牧師戲法，長休後可更換已備法術並恢復法術位。其他特性固定授予的法術不占準備名額。'),
  feature(1, '神聖職責', 'Divine Order', '選擇守護者或奇術師。守護者取得軍用武器熟練與重甲訓練；奇術師多學會1個牧師戲法，智力（奧秘、宗教）檢定加感知修正（至少＋1）。'),
  feature(2, '引導神力', 'Channel Divinity', '每次使用時選擇神聖火花、驅散不死或已取得的其他引導神力效果。2級有2次，6級增至3次，18級增至4次；短休恢復1次，長休恢復全部。'),
  feature(2, '神聖火花', 'Divine Spark', '魔法動作，對30呎內另一名可見生物恢復1d8＋感知修正HP，或造成等量黯蝕／光耀傷害（體質豁免成功減半）。消耗1次引導神力；7／13／18級分別增至2／3／4d8。'),
  feature(2, '驅散不死', 'Turn Undead', '魔法動作消耗1次引導神力。30呎內選定的不死生物感知豁免失敗則恐懼、失能並盡量遠離你，持續1分鐘。受到傷害、你失能或死亡時提早結束。'),
  feature(3, '牧師子職業', 'Cleric Subclass', '選擇子職業，取得符合目前牧師等級的子職能力。'),
  ...[4, 8, 12, 16].map(level => feature(level, '能力值提升', 'Ability Score Improvement', '本級可選擇能力值提升或其他符合條件的專長。此為成長紀錄，實際選擇與加值另行保存。')),
  feature(5, '灼燒不死', 'Sear Undead', '驅散不死時可擲等同感知修正數量的d8（至少1d8），對豁免失敗者造成總和的光耀傷害；此傷害不解除驅散，也不額外消耗引導神力。'),
  feature(7, '祝福打擊', 'Blessed Strikes', '選擇神聖打擊或強效施法，只套用所選的分支。'),
  feature(10, '神聖介入', 'Divine Intervention', '魔法動作施放任一5環以下、不以反應施放的牧師法術，不消耗法術位或材料；長休後恢復。'),
  feature(14, '精通祝福打擊', 'Improved Blessed Strikes', '強化原先的祝福打擊選擇：神聖打擊增至2d8；強效施法在牧師戲法造成傷害時，可給自己或60呎內另一生物兩倍感知修正的臨時生命值。'),
  feature(19, '史詩恩賜', 'Epic Boon', '選擇史詩恩賜或其他符合條件的專長。'),
  feature(20, '高等神聖介入', 'Greater Divine Intervention', '神聖介入可選擇祈願術；選擇時改為完成2d4次長休後才能再次使用神聖介入。'),
];

const LIFE_FEATURES = [
  feature(3, '生命領域', 'Life Domain', '生命領域的能力著重治療與維持生命。', true),
  feature(3, '生命領域法術', 'Life Domain Spells', '達到3／5／7／9級時取得對應的生命領域固定已備法術，不占職業準備名額。', true),
  feature(3, '生命門徒', 'Disciple of Life', '以法術位施放的法術在施放回合治療時，每個目標額外恢復2＋法術位環數HP。免費施放與引導神力不適用。', true),
  feature(3, '保存生命', 'Preserve Life', '魔法動作消耗1次引導神力，把牧師等級×5 HP分給30呎內的浴血生物（可含自己），每個目標最多恢復至最大HP的一半。', true),
  feature(6, '祝福醫者', 'Blessed Healer', '以法術位施法治療其他生物後，自己恢復2＋法術位環數HP。', true),
  feature(17, '至高治療', 'Supreme Healing', '法術或引導神力的治療骰直接取最高值；不影響傷害骰。', true),
];

export const featureLevel = (f: CharacterFeature) => Number(f.source.match(/\bLv\s*(\d+)\b/i)?.[1] ?? 0);
export const isSubclassPlaceholder = (f: Pick<CharacterFeature, 'name' | 'nameEn' | 'isCustom'>) =>
  !f.isCustom && (/^Subclass Feature$/i.test(f.nameEn) || /^子職業特性$/.test(f.name));

/** 只管理可辨識的內建牧師授予；同名的自創、物種與專長內容不得被清掉。 */
export function reconcileClericFeatures(c: Character, life: boolean): CharacterFeature[] {
  const classNames = new Set(CLASS_FEATURES.map(f => f.nameEn));
  const lifeNames = new Set(LIFE_FEATURES.map(f => f.nameEn));
  const branches = ['Protector', 'Thaumaturge', 'Divine Strike', 'Potent Spellcasting'];
  const classOwned = (f: CharacterFeature) => !f.isCustom && (/^職業[：:]/.test(f.source) || ['divine-order', 'blessed-strikes'].includes(f.progressionSource ?? ''));
  const lifeOwned = (f: CharacterFeature) => !f.isCustom && lifeNames.has(f.nameEn) && (/^子職(?:業)?[：:]/.test(f.source) || /^職業[：:]/.test(f.source));
  const managed = (f: CharacterFeature) => lifeOwned(f) || classOwned(f) && (classNames.has(f.nameEn) || branches.includes(f.nameEn));
  const features = c.features.filter(f => !isSubclassPlaceholder(f) && !managed(f) && !(classOwned(f) && featureLevel(f) > c.level));
  for (const f of [...CLASS_FEATURES, ...(life ? LIFE_FEATURES : [])]) {
    if (featureLevel(f) > c.level) continue;
    const old = c.features.find(x => managed(x) && x.nameEn === f.nameEn && (f.nameEn !== 'Ability Score Improvement' || featureLevel(x) === featureLevel(f)));
    features.push({ ...f, ...(old ? { description: old.description || f.description } : {}) });
  }
  for (const [key, level, options] of [
    ['divine-order', 1, ['Protector', 'Thaumaturge']],
    ['blessed-strikes', 7, ['Divine Strike', 'Potent Spellcasting']],
  ] as const) {
    const prior = c.features.filter(f => classOwned(f) && options.some(v => v === f.nameEn));
    // 舊匯入常同時帶入兩個分支；只有明確的選擇或唯一舊分支才可推定。
    const saved = c.progression?.selections[key];
    const selected = saved ? saved[0] : [...new Set(prior.map(f => f.nameEn))].length === 1 ? prior[0].nameEn : undefined;
    if (c.level < level || !options.some(v => v === selected)) continue;
    const descriptions: Record<string, [string, string]> = {
      Protector: ['守護者', '取得軍用武器熟練與重甲訓練。'],
      Thaumaturge: ['奇術師', '額外學會1個牧師戲法；智力（奧秘、宗教）檢定加感知修正（至少＋1）。'],
      'Divine Strike': ['神聖打擊', `自己的每回合一次武器攻擊命中時，額外造成 ${divineStrikeDice(c.level)} 黯蝕或光耀傷害。`],
      'Potent Spellcasting': ['強效施法', `牧師戲法傷害加感知修正。${c.level >= 14 ? '戲法造成傷害後，可給自己或60呎內另一生物等同兩倍感知修正的臨時生命值。' : ''}`],
    };
    const [name, description] = descriptions[selected!];
    features.push({ ...feature(level, name, selected!, description), progressionSource: key });
  }
  return features;
}

/** 預覽與保存共用授予結果，不能把內容庫中的兩個選項都列成「新取得」。 */
export function clericLevelUpFeatures(c: Character, proposed: CharacterFeature[], level: number): CharacterFeature[] {
  return c.features.filter(f => featureLevel(f) === level || proposed.some(p => p.isCustom === f.isCustom &&
    (p.nameEn ? p.nameEn === f.nameEn && (!featureLevel(p) || featureLevel(p) === featureLevel(f)) : p.name === f.name && p.source === f.source)));
}
