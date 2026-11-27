import { Spell } from '@/lib/domain/spell';
import { spendSubclassFeature } from './subclass-resources';
import { shortRestResource } from './paladin';
import { describe, it, expect } from 'vitest';
import { Character, Equipment, parseCharacter } from '@/lib/domain/character';
import { emptyClass, CustomClass, ClassFeatureDefinition, ClassResourceDefinition, ClassChoicePool, classKey } from '@/lib/classes/types';
import { toClassOption } from '@/lib/classes/options';
import { withClassSpells, classSubclasses } from '@/lib/classes/rules';
import { planFor, applyLevelUp, needsSubclassPick } from './level-up';
import { choiceGroups } from './progression/groups';
import { applyChoices, validateChoices } from './progression/engine';
import { attacksPerAction, attackEntries } from './attacks';
import { buildCharacter } from '@/lib/creation/build';
import { SPECIES, BACKGROUNDS } from '@/lib/creation/data';
import { CustomFeat } from '@/lib/feats/types';
import { computeAc } from './ac';
import { equipmentStats } from './equipment-effects';
import { applyStartingEquipment } from './progression/equipment';
import { CatalogItem, CatalogSpell } from '@/lib/catalog/types';
import { parseHomebrew } from '@/lib/homebrew/types';
import { collectRow } from '@/lib/homebrew/collect';
const base = () => Character.parse({ id: 'c', name: '測試', classNameEn: 'test', level: 1, abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: 10, modifier: 0 }])), skills: [{ name: '感知', nameEn: 'Perception', abilityType: 'WIS', proficient: true, modifier: 2 }] });
function definition() { const c = emptyClass('engineer'); c.name = '工坊旅人'; c.spellAbility = 'INT'; c.levels = c.levels.map((l, i) => ({ ...l, slots: [i ? 3 : 2, 0, 0, 0, 0, 0, 0, 0, 0], cantrips: 1, spells: 1, attacks: i >= 4 ? 2 : 1 })); c.spellList = [CatalogSpell.parse({ id: 'bolt', name: '光束', eng_name: 'Ray', level: 0 }), CatalogSpell.parse({ id: 'ward', name: '護符術', eng_name: 'Ward', level: 1 })]; c.resources = [ClassResourceDefinition.parse({ id: 'power', name: '能量', formula: 'levelTable', values: Array.from({ length: 20 }, (_, i) => i + 2) })]; c.features = [ClassFeatureDefinition.parse({ id: 'a', name: '修補', level: 1, resourceId: 'power' }), ClassFeatureDefinition.parse({ id: 'b', name: '充能', level: 2, resourceId: 'power' })]; c.startingEquipment = [{ label: '旅費', gold: 25, items: [] }]; c.subclassLevels = [2, 6]; c.subclasses = [{ id: 'maker', name: '製作者', nameEn: '', features: [{ level: 2, name: '造物', description: '測試' }] }]; return CustomClass.parse(c); }
function created() { return buildCharacter({ name: '測試', species: SPECIES[0], cls: toClassOption(definition()), background: BACKGROUNDS[0], base: { STR: 10, DEX: 10, CON: 10, INT: 16, WIS: 10, CHA: 10 }, bonusMode: '2/1', plus2: 'STR', plus1: 'CON', classSkills: [], speciesSkills: [], cantrips: [], spells: [] }, 'c'); }
describe('自創職業完整流程', () => {
  it('創角以獨立身分保存，生命骰、法術位、特性與資源生效', () => { const c = created(); expect(c.classNameEn).toBe(classKey('engineer')); expect(c.customClass?.name).toBe('工坊旅人'); expect(c.hitDieFaces).toBe(8); expect(c.spellSlots[0].total).toBe(2); expect(c.features.some(f => f.name === '修補')).toBe(true); expect(c.resources.find(r => r.name === '能量')?.max).toBe(2); expect(c.features.some(f => f.nameEn === 'Second Wind')).toBe(false); });
  it('升級走自訂表、保留消耗，重載不回滿且不重複特性', () => { let c = created(); c.resources[0].current = 0; c.spellSlots[0].used = 1; const plan = planFor(c, 0); expect(plan.pickSubclass).toBe(true); c = applyLevelUp(c, plan, {}); expect(c.resources[0].current).toBe(1); expect(c.spellSlots[0]).toMatchObject({ total: 3, used: 1 }); expect(needsSubclassPick(c)).toBe(true); expect(classSubclasses(c)[0].classEn).toBe(c.classNameEn); const twice = parseCharacter(parseCharacter(c)); expect(twice.resources).toEqual(c.resources); expect(twice.features.filter(f => f.name === '修補')).toHaveLength(1); for (let level = 3; level <= 20; level++)c = applyLevelUp(c, planFor(c, 0), {}); expect(c.level).toBe(20); expect(attacksPerAction(c)).toBe(2); expect(c.resources[0].max).toBe(21); });
  it('選法術使用內嵌清單，金幣與背景獨立且不重複領取', () => { const c = created(), catalog = { spells: withClassSpells([], c.customClass), items: [] }; const groups = choiceGroups(c, catalog); expect(groups.find(g => g.id === 'cantrips')?.options.map(o => o.id)).toEqual(['bolt']); expect(groups.find(g => g.id === 'prepared')?.options.map(o => o.id)).toEqual(['ward']); const selected = { equipment: ['0'], 'background-equipment': ['1'], cantrips: ['bolt'], prepared: ['ward'] }; const applied = applyChoices(c, selected, catalog, 'creation', false); expect(applied.currency.gp).toBe(75); expect(applied.cantrips[0].name).toBe('光束'); expect(applyChoices(parseCharacter(applied), applied.progression!.selections, catalog, 'backfill', false).currency.gp).toBe(75); });
  it('自創職業裝備遵守自動裝備選項且不穿上第二件護甲', () => {
    const c = created();
    c.customClass!.startingEquipment = [{label:'裝備',gold:0,items:[{name:'皮甲',nameEn:'Leather Armor',catalogId:'armor',quantity:1}]}];
    const items=[CatalogItem.parse({id:'armor',name:'皮甲',eng_name:'Leather Armor',category:'armor',armor_category:'light',ac_base:11})];
    expect(applyStartingEquipment(c,{equipment:['0']},items,true).equipment[0].equipped).toBe(true);
    expect(applyStartingEquipment(c,{equipment:['0']},items,false).equipment[0].equipped).toBe(false);
    c.equipment=[Equipment.parse({name:'原護甲',itemType:'armor',armorCategory:'light',equipped:true})];
    expect(applyStartingEquipment(c,{equipment:['0']},items,true).equipment[1].equipped).toBe(false);
  });
  it('學會與啟用分開，不能啟用未學會的能力', () => { const c = created(); c.customClass!.choices = [ClassChoicePool.parse({ id: 'craft', name: '製作', options: [ClassFeatureDefinition.parse({ id: 'one', name: '一', level: 1 }), ClassFeatureDefinition.parse({ id: 'two', name: '二', level: 1 })] })]; const catalog = { spells: [], items: [] }; expect(validateChoices(c, { 'class-known-craft': ['one'], 'class-active-craft': ['two'] }, catalog, 'creation', false).some(i => i.group === 'class-active-craft')).toBe(true); expect(validateChoices(c, { 'class-known-craft': ['one'], 'class-active-craft': ['one'] }, catalog, 'creation', false)).toEqual([]); });
  it('分享副本保留完整成長、法術與子職，來源修改不影響角色', () => { const def = definition(), content = parseHomebrew('class', def)!; const row = collectRow(content, { id: 'copy', userId: 'u', token: 't', sourceUpdatedAt: null }); const copy = CustomClass.parse(row.data); expect(copy.id).toBe('copy'); expect(copy.spellList).toEqual(def.spellList); expect(copy.subclasses).toEqual(def.subclasses); const c = created(); def.features = []; expect(c.customClass!.features).toHaveLength(2); expect(parseHomebrew('class', { ...def, levels: [] })).toBeNull(); });
  it('沒有子職時不要求補選，缺施法屬性或候選不足會阻擋', () => { const c = created(); c.customClass!.subclassLevels = []; c.customClass!.subclasses = []; expect(needsSubclassPick({ ...c, level: 20 })).toBe(false); expect(CustomClass.safeParse({ ...definition(), spellAbility: '' }).success).toBe(false); expect(CustomClass.safeParse({ ...definition(), skillCount: 3, skillChoices: [] }).success).toBe(false); });
});
describe('自創職業資源與隨附內容', () => {
  it('一級可選子職，子職共享資源與母職能力共用扣次數', () => {
    const c=created(); c.customClass!.subclassLevels=[1];
    c.customClass!.subclasses[0].features=[{level:1,name:'共用充能',description:'',classResourceId:'power'}];
    const catalog={spells:withClassSpells([],c.customClass),items:[]};
    const picked=applyChoices(c,{'class-subclass':['maker']},catalog,'creation',false);
    expect(picked.customSubclass?.name).toBe('製作者');
    expect(picked.features.filter(f=>f.name==='共用充能')).toHaveLength(1);
    const spent=spendSubclassFeature(picked,0);
    expect(spent.resources.find(r=>r.name==='能量')?.current).toBe(1);
    expect(parseCharacter(spent).resources.find(r=>r.name==='能量')?.current).toBe(1);
    expect(shortRestResource(spent,spent.resources[0]).current).toBe(1);
  });
  it('隨附自創法術保留動作、傷害與來源識別', () => {
    const c=created();const homebrew=Spell.parse({homebrewId:'custom-ray',name:'自創光束',level:0,castKind:'bonus',damage:'1d8'});
    c.customClass!.spellList=[c.customClass!.spellList[1],{...CatalogSpell.parse({id:'custom:custom-ray',name:'自創光束',level:0}),homebrew}];
    const reloaded=parseCharacter(c),catalog={spells:withClassSpells([],reloaded.customClass),items:[]};
    const picked=applyChoices(reloaded,{cantrips:['custom:custom-ray']},catalog,'creation',false);
    expect(picked.cantrips[0]).toMatchObject({homebrewId:'custom-ray',castKind:'bonus',damage:'1d8'});
  });
});
describe('自創專長數值效果', () => {
  const feat = () => CustomFeat.parse({ id: 'f', name: '練習', category: 'style', effects: [{ kind: 'ac', condition: 'armored', value: 1 }, { kind: 'weapon', scope: 'ranged', attack: 2, damage: 1 }, { kind: 'skill', skill: 'Perception', value: 3 }] });
  const feature = () => ({ name: '練習', nameEn: 'Defense', description: '', source: '戰鬥風格', isCustom: true, homebrewFeat: feat() });
  it('條件式 AC 隨穿脫生效，不用名稱觸發內建規則', () => { const c = base(); c.features = [feature()]; expect(computeAc(c).value).toBe(10); c.equipment = [Equipment.parse({ name: '皮甲', itemType: 'armor', armorCategory: 'light', acBase: 11, equipped: true })]; expect(computeAc(c).value).toBe(12); c.equipment[0].equipped = false; expect(computeAc(c).value).toBe(10); });
  it('只影響指定武器類型，徒手獨立', () => { const c = base(); c.features = [feature()]; c.equipment = [Equipment.parse({ name: '短弓', nameEn: 'Shortbow', itemType: 'weapon', damage: '1d6', equipped: true })]; const a = attackEntries(c); expect(a[0].hitBonus).toBe(c.proficiencyBonus + 2); expect(a[0].damage).toBe('1d6+1'); expect(a[1].hitBonus).toBe(c.proficiencyBonus); });
  it('技能與被動感知同步，重算、重載不永久灌值', () => { const c = base(); c.features = [feature()]; expect(equipmentStats(c).skills[0].modifier).toBe(5); expect(equipmentStats(c).passivePerception).toBe(c.passivePerception + 3); expect(equipmentStats(parseCharacter(c)).skills[0].modifier).toBe(5); expect(c.skills[0].modifier).toBe(2); });
  it('不可重複專長去重，可重複明確疊加，刪除特性即停止生效', () => { const c = base(); c.features = [feature(), feature()]; expect(equipmentStats(c).skills[0].modifier).toBe(5); c.features.forEach(f => f.homebrewFeat!.repeatable = true); expect(equipmentStats(c).skills[0].modifier).toBe(8); c.features = []; expect(equipmentStats(c).skills[0].modifier).toBe(2); });
  it('舊資料保持文字效果，分享保留結構化加值', () => { expect(CustomFeat.parse({ id: 'old', name: '舊專長', category: 'origin' }).effects).toEqual([]); expect(parseHomebrew('feat', feat())?.data).toEqual(feat()); expect(CustomFeat.safeParse({ ...feat(), effects: [{ kind: 'ac', value: Infinity }] }).success).toBe(false); });
});
