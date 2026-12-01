import { describe, expect, it } from 'vitest';
import { Character, Equipment, EquipmentEffect, parseCharacter } from '@/lib/domain/character';
import { effectiveAbility, equipmentStats, equipmentAcBonus, equipmentWeaponBonus, equipmentEffectActive, canEquip, effectiveSavingThrow, equipmentSaveBonus, EQUIPMENT_ABILITIES } from './equipment-effects';
import { attackEntries } from './attacks';
import { computeAc } from './ac';
import { applyLevelUp, planFor } from './level-up';
import { effectiveSpellDc } from './sorcerer';
import { applyChoices } from './progression/engine';
import { syncEquipmentAbilityResources } from './equipment-effects';

const base = () => Character.parse({ id: 'equipment', name: '測試', classNameEn: 'Fighter', level: 4, maxHp: 30, currentHp: 20, proficiencyBonus: 2, initiative: 3, passivePerception: 13,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(key => [key, { score: 14, modifier: 2, proficientSave: true }])),
  skills: [{ name: '運動', nameEn: 'Athletics', abilityType: 'STR', modifier: 6, proficient: true, expertise: true }, { name: '察覺', nameEn: 'Perception', abilityType: 'WIS', modifier: 4, proficient: true }],
});
const gauntlets = (extra = {}) => Equipment.parse({ name: '食人魔力量護手', nameEn: 'Gauntlets of Ogre Power', itemType: 'gear', equipped: true, requiresAttunement: true, attuned: true, effects: [{ kind: 'abilityFloor', ability: 'str', value: 19 }], ...extra });

describe('裝備效果', () => {
  it('舊物品預設無效果；結構驗證拒絕非整數與無效範圍', () => {
    expect(Equipment.parse({ name: '繩索' })).toMatchObject({ effects: [], attuned: false, requiresAttunement: false });
    for (const value of [0, 31, 19.5, NaN]) expect(EquipmentEffect.safeParse({ kind: 'abilityFloor', ability: 'str', value }).success).toBe(false);
  });
  it('力量14變19並保留基值、熟練與技能額外加值', () => {
    const c = base(); c.equipment = [gauntlets()];
    expect(effectiveAbility(c, 'str')).toMatchObject({ score: 19, modifier: 4, proficientSave: true });
    expect(equipmentStats(c).skills[0].modifier).toBe(8);
    expect(effectiveAbility(c, 'str').modifier + c.proficiencyBonus).toBe(6);
    expect(c.abilityScores.str.score).toBe(14);
    expect(c.skills[0].modifier).toBe(6);
    c.equipment[0].equipped = false;
    expect(effectiveAbility(c, 'str').score).toBe(14);
  });
  it('原本力量20不降低；多個下限取高不相加', () => {
    const c = base(); c.equipment = [gauntlets(), Equipment.parse({ name: '力量腰帶', equipped: true, effects: [{ kind: 'abilityFloor', ability: 'str', value: 23 }] })];
    expect(effectiveAbility(c, 'str').score).toBe(23);
    c.equipment.pop(); c.abilityScores.str = { score: 20, modifier: 5, proficientSave: false };
    expect(effectiveAbility(c, 'str').score).toBe(20);
  });
  it('攜帶、未同調、耗盡及消耗品不啟用效果', () => {
    for (const extra of [{ equipped: false }, { attuned: false }, { quantity: 0 }, { itemType: 'consumable' }]) {
      const c = base(); c.equipment = [gauntlets(extra)];
      expect(equipmentEffectActive(c.equipment[0])).toBe(false);
      expect(effectiveAbility(c, 'str').score).toBe(14);
    }
  });
  it('同名副本與數量不乘算效果，不同物品加值相加並依上限決定', () => {
    const c = base();
    const ring = Equipment.parse({ name: '力量戒指', equipped: true, quantity: 5, effects: [{ kind: 'abilityBonus', ability: 'str', value: 2, max: 20 }] });
    c.equipment = [ring, ring, Equipment.parse({ name: '力量披風', equipped: true, effects: [{ kind: 'abilityBonus', ability: 'str', value: 8, max: 18 }] })];
    expect(effectiveAbility(c, 'str').score).toBe(20);
    c.equipment.reverse(); expect(effectiveAbility(c, 'str').score).toBe(20);
    c.equipment.push(gauntlets()); expect(effectiveAbility(c, 'str').score).toBe(20);
  });
  it('力量攻擊與傷害同步，靈巧武器仍取有效力量／敏捷較高者', () => {
    const c = base(); c.equipment = [gauntlets(), Equipment.parse({ name: '長劍', nameEn: 'Longsword', itemType: 'weapon', equipped: true, damage: '1d8' }), Equipment.parse({ name: '匕首', nameEn: 'Dagger', itemType: 'weapon', equipped: true, damage: '1d4', finesse: true })];
    expect(attackEntries(c).map(a => [a.hitBonus, a.damage])).toEqual([[6, '1d8+4'], [6, '1d4+4'], [6, '5']]);
  });
  it('武器加值僅作用本武器，未同調時不加，不影響徒手', () => {
    const c = base(); const weapon = Equipment.parse({ name: '魔劍', nameEn: 'Longsword', itemType: 'weapon', equipped: true, damage: '1d8', effects: [{ kind: 'weaponBonus', attack: 1, damage: 2 }] });
    c.equipment = [weapon, gauntlets()];
    expect(equipmentWeaponBonus(weapon)).toEqual({ attack: 1, damage: 2 });
    expect(attackEntries(c).map(a => [a.hitBonus, a.damage])).toEqual([[7, '1d8+6'], [6, '5']]);
    weapon.requiresAttunement = true;
    expect(equipmentWeaponBonus(weapon)).toEqual({ attack: 0, damage: 0 });
  });
  it('AC 加值疊加於敏捷或護甲公式，來源顯示裝備加值', () => {
    const c = base(); c.equipment = [Equipment.parse({ name: '守護披風', equipped: true, effects: [{ kind: 'acBonus', value: 1 }, { kind: 'abilityFloor', ability: 'dex', value: 19 }] })];
    expect(equipmentAcBonus(c)).toBe(1);
    expect(computeAc(c)).toEqual({ value: 15, label: '無甲・敏捷・裝備 +1' });
    c.equipment.push(Equipment.parse({ name: '板甲', itemType: 'armor', armorCategory: 'heavy', equipped: true, acBase: 18 }));
    expect(computeAc(c).value).toBe(19);
  });
  it('敏捷、感知、體質與施法差額保留既有額外加值', () => {
    const c = base(); c.spellcastingAbility = 'WIS'; c.spellDc = 13; c.spellAttack = 5;
    c.equipment = [Equipment.parse({ name: '自訂裝備', equipped: true, effects: ['dex', 'wis', 'con'].map(ability => ({ kind: 'abilityFloor', ability, value: 19 })) })];
    expect(equipmentStats(c)).toMatchObject({ initiative: 5, passivePerception: 15, maxHp: 38, spellDc: 15, spellAttack: 7 });
    expect(effectiveSpellDc(c)).toBe(15);
  });
  it('重載不重複套用；升級ASI使用基礎力量14並保留護手效果', () => {
    const c = base(); c.level = 3; c.equipment = [gauntlets()];
    const loaded = parseCharacter(JSON.parse(JSON.stringify(c)));
    expect(effectiveAbility(loaded, 'str').score).toBe(19);
    expect(effectiveAbility(parseCharacter(loaded), 'str').score).toBe(19);
    const next = applyLevelUp(loaded, planFor(loaded, 0), { asi: { STR: 2 } });
    expect(next.abilityScores.str.score).toBe(16);
    expect(effectiveAbility(next, 'str').score).toBe(19);
  });
  it('穿戴體質護符升級並加CON時，基值獨立且保留已受傷量', () => {
    const c = base(); c.level = 3; c.currentHp = 32;
    c.equipment = [Equipment.parse({ name: '體質護符', equipped: true, effects: [{ kind: 'abilityFloor', ability: 'con', value: 19 }] })];
    expect(equipmentStats(c).maxHp - c.currentHp).toBe(4);
    const next = applyLevelUp(c, planFor(c, 0), { asi: { CON: 2 } });
    expect(next.abilityScores.con.score).toBe(16);
    expect(effectiveAbility(next, 'con').score).toBe(19);
    expect(equipmentStats(next).maxHp - next.currentHp).toBe(4);
    expect(equipmentStats(parseCharacter(next)).maxHp).toBe(equipmentStats(next).maxHp);
  });
  it('補選永久CON提升不會把護符加值重算到HP，且重套不累積', () => {
    const c = base(); c.currentHp = 34;
    c.equipment = [Equipment.parse({ name: '體質護符', equipped: true, effects: [{ kind: 'abilityFloor', ability: 'con', value: 19 }] })];
    const choices = { 'feat-4': ['ASI'], 'feat-4/ability': ['CON:2'] };
    const catalog = { spells: [], items: [], feats: [] };
    const next = applyChoices(c, choices, catalog, 'backfill', false);
    expect(next.abilityScores.con.score).toBe(16);
    expect(equipmentStats(next).maxHp).toBe(38);
    expect(next.currentHp).toBe(34);
    expect(applyChoices(next, choices, catalog, 'backfill', false).currentHp).toBe(34);
  });
  it('能力相關資源穿脫保留已用次數，重載不會回滿', () => {
    const c = base(); c.classNameEn = 'Bard';
    c.resources = [{ name: '吟遊激勵', nameEn: 'Bardic Inspiration', current: 1, max: 2, recovery: 'long', display: 'pips', dieFaces: 6, unit: '次' }];
    c.equipment = [Equipment.parse({ name: '魅力項鍊', equipped: true, effects: [{ kind: 'abilityFloor', ability: 'cha', value: 19 }] })];
    const next = syncEquipmentAbilityResources(c);
    expect(next.resources[0]).toMatchObject({ max: 4, current: 3 });
    expect(parseCharacter(next).resources[0]).toMatchObject({ max: 4, current: 3 });
    next.equipment[0].equipped = false;
    expect(syncEquipmentAbilityResources(next).resources[0]).toMatchObject({ max: 2, current: 1 });
  });
  it('感知裝備也更新神聖職責加在智力技能上的額外修正', () => {
    const c = base(); c.progression = { selections: { 'divine-order': ['Thaumaturge'] }, restSpent: {}, grantedSkills: [], grantedTools: [], grantedLanguages: [] };
    c.skills = [{ name: '奧秘', nameEn: 'Arcana', abilityType: 'INT', modifier: 4, proficient: false, expertise: false }];
    c.equipment = [Equipment.parse({ name: '感知裝備', equipped: true, effects: [{ kind: 'abilityFloor', ability: 'wis', value: 19 }] })];
    expect(equipmentStats(c).skills[0].modifier).toBe(6);
  });

});


describe('明確設定的豁免與施法效果', () => {
  const cloak = (extra = {}) => Equipment.parse({ name: '自訂守護披風', equipped: true, requiresAttunement: true, attuned: true,
    effects: [{ kind: 'acBonus', value: 1 }, { kind: 'saveBonus', ability: 'all', value: 1 }], ...extra });
  const focus = (value: number, extra = {}) => Equipment.parse({ name: `自訂法器 +${value}`, equipped: true, requiresAttunement: true, attuned: true,
    effects: [{ kind: 'attackBonus', scope: 'spell', value }, { kind: 'spellDcBonus', value }], ...extra });

  it.each([8, 18, 19, 20])('護手將基礎力量 %i 提升至至少19，不改永久值', score => {
    const c = base(); c.abilityScores.str = { score, modifier: Math.floor((score - 10) / 2), proficientSave: true };
    c.equipment = [gauntlets()];
    expect(effectiveAbility(c, 'str').score).toBe(Math.max(score, 19));
    expect(c.abilityScores.str.score).toBe(score);
  });

  it('披風設定 AC 與所有豁免後，同時加到熟練及未熟練豁免，不改技能或攻擊', () => {
    const c = base(); c.abilityScores.dex.proficientSave = false;
    const before = equipmentStats(c), attacks = attackEntries(c);
    c.equipment = [cloak(), gauntlets()];
    expect(computeAc(c).value).toBe(13);
    expect(EQUIPMENT_ABILITIES.map(([key]) => effectiveSavingThrow(c, key))).toEqual([7, 3, 5, 5, 5, 5]);
    c.equipment = [cloak()];
    expect(equipmentStats(c)).toEqual(before);
    expect(attackEntries(c)).toEqual(attacks);
  });

  it('單一屬性豁免與所有豁免相加，同名未啟用副本不擋住效果', () => {
    const c = base();
    c.equipment = [cloak({ attuned: false }), cloak(), cloak({ quantity: 8 }), Equipment.parse({ name: '自訂體質護符', equipped: true, effects: [{ kind: 'saveBonus', ability: 'con', value: 2 }] })];
    expect(equipmentSaveBonus(c, 'con')).toBe(3);
    expect(equipmentSaveBonus(c, 'str')).toBe(1);
    expect(computeAc(c).value).toBe(13);
  });

  it.each([1, 2, 3])('明確設定 +%i 法器：保留自訂基值，獨立增加法術命中與 DC', value => {
    const c = base(); c.spellcastingAbility = 'WIS'; c.spellAttack = 7; c.spellDc = 15;
    const attacks = attackEntries(c);
    c.equipment = [focus(value), Equipment.parse({ name: '自訂感知裝備', equipped: true, effects: [{ kind: 'abilityFloor', ability: 'wis', value: 19 }] })];
    const saved = JSON.stringify(c);
    expect(equipmentStats(c)).toMatchObject({ spellAttack: 9 + value, spellDc: 17 + value });
    expect(effectiveSpellDc(c)).toBe(17 + value);
    expect(attackEntries(c)).toEqual(attacks);
    expect(JSON.stringify(c)).toBe(saved);
    expect(equipmentStats(parseCharacter(parseCharacter(JSON.parse(saved))))).toMatchObject({ spellAttack: 9 + value, spellDc: 17 + value });
    expect(c.equipment[0].effects).toEqual(focus(value).effects);
  });

  it.each([{ equipped: false }, { attuned: false }, { quantity: 0 }, { equippable: false }, { itemType: 'consumable' }])('停用條件 %j 同時停止 AC、豁免、命中與DC加值', extra => {
    const c = base(); c.spellAttack = 7; c.spellDc = 15;
    const before = equipmentStats(c);
    c.equipment = [cloak(extra), focus(3, extra)];
    expect(equipmentStats(c)).toEqual(before);
    expect(computeAc(c).value).toBe(12);
    expect(EQUIPMENT_ABILITIES.map(([key]) => effectiveSavingThrow(c, key))).toEqual([4, 4, 4, 4, 4, 4]);
  });

  it('名稱不推定效果或同調；僅有 AC 的披風不給豁免，空效果護符不給加值', () => {
    const c = base(); c.spellAttack = 7; c.spellDc = 15;
    c.equipment = [cloak({ effects: [{ kind: 'acBonus', value: 1 }], requiresAttunement: false, attuned: false }), Equipment.parse({ name: '自訂護符', nameEn: 'Amulet of the Devout', equipped: true })];
    const loaded = parseCharacter(c);
    expect(loaded.equipment).toEqual(c.equipment);
    expect(computeAc(loaded).value).toBe(13);
    expect(effectiveSavingThrow(loaded, 'str')).toBe(4);
    expect(equipmentStats(loaded)).toMatchObject({ spellAttack: 7, spellDc: 15 });
  });

  it('DC 加值不增加命中、沒有施法 DC 時仍為零，且不重複套用', () => {
    const c = base(); c.spellDc = 0; c.spellAttack = 7;
    c.equipment = [Equipment.parse({ name: '自訂DC法器', equipped: true, effects: [{ kind: 'spellDcBonus', value: 2 }] })];
    expect(equipmentStats(c)).toMatchObject({ spellAttack: 7, spellDc: 0 });
    c.spellDc = 15; c.equipment.push(c.equipment[0]);
    expect(equipmentStats(c)).toMatchObject({ spellAttack: 7, spellDc: 17 });
    c.classNameEn = 'Sorcerer'; c.innateSorceryActive = true;
    expect(effectiveSpellDc(c)).toBe(18);
  });

  it('拒絕無效豁免／DC 數值及屬性，但接受自訂加值', () => {
    for (const kind of ['saveBonus', 'spellDcBonus']) {
      for (const value of [0, 11, 1.5, NaN]) expect(EquipmentEffect.safeParse({ kind, value }).success).toBe(false);
      expect(EquipmentEffect.safeParse({ kind, value: 4 }).success).toBe(true);
    }
    expect(EquipmentEffect.safeParse({ kind: 'saveBonus', value: 1, ability: 'STR' }).success).toBe(false);
  });
});

describe('可裝備相容判定', () => {
  it('舊武器護甲、已穿戴或有效果的裝備保持可裝備，其餘普通物品不顯示入口', () => {
    for (const values of [{ itemType: 'weapon' }, { itemType: 'armor' }, { equipped: true }, { effects: [{ kind: 'abilityFloor', ability: 'str', value: 19 }] }]) {
      expect(canEquip(Equipment.parse({ name: '舊物品', ...values }))).toBe(true);
    }
    expect(canEquip(Equipment.parse({ name: '繩索' }))).toBe(false);
    expect(canEquip(Equipment.parse({ name: '自訂護手', equippable: true }))).toBe(true);
    expect(canEquip(Equipment.parse({ name: '藥水', itemType: 'consumable', equippable: true }))).toBe(false);
  });
  it('明確停用可裝備優先於穿戴或效果，且解析會清除穿戴狀態', () => {
    const c = base();
    c.equipment = [gauntlets({ equippable: false })];
    expect(c.equipment[0].equipped).toBe(false);
    expect(canEquip(c.equipment[0])).toBe(false);
    expect(effectiveAbility(c, 'str').score).toBe(14);
    const armor = Equipment.parse({ name: '護甲', itemType: 'armor', armorCategory: 'heavy', acBase: 18, equipped: true });
    c.equipment.push({ ...armor, equippable: false });
    expect(computeAc(c).value).toBe(12);
    c.equipment.push({ ...Equipment.parse({ name: '武器', itemType: 'weapon', equipped: true, damage: '1d8' }), equippable: false });
    expect(attackEntries(c)).toHaveLength(1);
  });
});

describe('非武器裝備的獨立命中加值', () => {
  const bracers = (scope = 'weapon', extra = {}) => Equipment.parse({ name: '精準護腕', itemType: 'gear', equipped: true, effects: [{ kind: 'attackBonus', value: 2, scope }], ...extra });
  const armed = () => {
    const c = base(); c.spellAttack = 5; c.spellDc = 13;
    c.equipment = [Equipment.parse({ name: '劍', nameEn: 'Longsword', itemType: 'weapon', equipped: true, damage: '1d8' }), Equipment.parse({ name: '弓', nameEn: 'Shortbow', itemType: 'weapon', equipped: true, damage: '1d6' })];
    return c;
  };
  it.each([
    ['weapon', [6,6,4], 5], ['melee', [6,4,4], 5], ['ranged', [4,6,4], 5],
    ['unarmed', [4,4,6], 5], ['spell', [4,4,4], 7], ['all', [6,6,6], 7],
  ])('%s 僅加指定命中，不增加傷害、豁免DC或基值', (scope, hits, spell) => {
    const c=armed(), damage=attackEntries(c).map(a=>a.damage);
    c.equipment.push(bracers(scope as string));
    expect(attackEntries(c).map(a=>a.hitBonus)).toEqual(hits);
    expect(attackEntries(c).map(a=>a.damage)).toEqual(damage);
    expect(equipmentStats(c)).toMatchObject({spellAttack:spell,spellDc:13});
    expect(c.spellAttack).toBe(5);
  });
  it('卸下、未同調或數量為零即不生效，重新裝備與重載不累加', () => {
    for(const extra of [{equipped:false},{requiresAttunement:true,attuned:false},{quantity:0}]) {
      const c=armed();c.equipment.push(bracers('all',extra));
      expect(attackEntries(c).map(a=>a.hitBonus)).toEqual([4,4,4]);expect(equipmentStats(c).spellAttack).toBe(5);
    }
    const c=armed();c.equipment.push(bracers());
    expect(attackEntries(parseCharacter(parseCharacter(c))).map(a=>a.hitBonus)).toEqual([6,6,4]);
    c.equipment[2].equipped=false;expect(attackEntries(c)[0].hitBonus).toBe(4);
    c.equipment[2].equipped=true;expect(attackEntries(c)[0].hitBonus).toBe(6);
  });
  it('同名副本不疊加，可與武器本身的附魔共存', () => {
    const c=armed();c.equipment[0].effects=[{kind:'weaponBonus',attack:1,damage:1}];
    c.equipment.push(bracers(),bracers('weapon',{quantity:5}));
    expect(attackEntries(c)[0]).toMatchObject({hitBonus:7,damage:'1d8+3'});
    expect(attackEntries(c)[1]).toMatchObject({hitBonus:6,damage:'1d6+2'});
  });
  it('契約武器也取得護腕命中加值，傷害不變', () => {
    const c=armed();c.classNameEn='Warlock';
    c.features.push({name:'刃之契約',nameEn:'Pact of the Blade',description:'',source:'',isCustom:false});
    c.progression={selections:{'invocations':['Pact of the Blade']},restSpent:{},grantedSkills:[],grantedTools:[],grantedLanguages:[]};
    c.pactWeapon={name:'契約劍',nameEn:'Longsword',damage:'1d8',damageType:'slashing'} as Character['pactWeapon'];
    const before=attackEntries(c).find(a=>a.name.startsWith('契約武器'));
    expect(before).toBeDefined(); c.equipment.push(bracers());
    const after=attackEntries(c).find(a=>a.name.startsWith('契約武器'));
    expect(after?.hitBonus).toBe(before!.hitBonus!+2);expect(after?.damage).toBe(before!.damage);
  });
});
