import { describe, expect, it } from 'vitest';
import { Character, parseCharacter } from '@/lib/domain/character';
import { CustomFeat, featChoiceId } from '@/lib/feats/types';
import { choiceGroups, type ChoiceCatalog } from './progression/groups';
import { applyChoices, validateChoices } from './progression/engine';
import { applyBackgroundEquipment, backgroundEquipmentIssue } from './progression/background-equipment';
import { BACKGROUNDS, CLASSES, SPECIES } from '@/lib/creation/data';
import { buildCharacter } from '@/lib/creation/build';
import { CatalogItem } from '@/lib/catalog/types';
import { parseHomebrew } from '@/lib/homebrew/types';
import { collectRow } from '@/lib/homebrew/collect';
import { BackgroundKits } from '@/lib/backgrounds/equipment';
import { CustomBackground } from '@/lib/backgrounds/types';

const origin = CustomFeat.parse({ id: 'custom-origin', category: 'origin', name: '自創警覺', nameEn: 'Alert', description: '自訂敘述' });
const style = CustomFeat.parse({ id: 'custom-style', category: 'style', name: '自創防禦', nameEn: 'Defense', description: '自訂敘述' });
const catalog: ChoiceCatalog = { spells: [], items: [], customFeats: [origin, style] };
const character = () => Character.parse({ id: 'test', name: '測試', classNameEn: 'Fighter', className: '戰士', speciesEn: 'Human', level: 1, abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: 10, modifier: 0 }])) });
const selections = { 'human-origin': [featChoiceId(origin.id)], 'fighting-style': [featChoiceId(style.id)] };

describe('自創起源專長與戰鬥風格', () => {
  it('分類只進入合資格選單，同名 SRD 效果不會自動套用', () => {
    const c = character();
    const groups = choiceGroups(c, catalog);
    expect(groups.find(g => g.id === 'human-origin')?.options.some(o => o.id === featChoiceId(origin.id))).toBe(true);
    expect(groups.find(g => g.id === 'human-origin')?.options.some(o => o.id === featChoiceId(style.id))).toBe(false);
    const picked = applyChoices(c, selections, catalog, 'creation', false);
    expect(picked.features.filter(f => f.homebrewFeat)).toHaveLength(2);
    expect(picked.features.filter(f => f.homebrewFeat).every(f => f.isCustom)).toBe(true);
    expect(picked.initiative).toBe(c.initiative);
    const nonhuman = { ...c, speciesEn: 'Elf' };
    expect(choiceGroups(nonhuman, catalog).some(g => g.id === 'human-origin')).toBe(false);
  });
  it('來源修改、刪除與重載後仍保存原有快照', () => {
    const picked = parseCharacter(applyChoices(character(), selections, catalog, 'creation', false));
    const edited = { ...catalog, customFeats: [{ ...origin, name: '來源改名', description: '新效果' }] };
    const again = applyChoices(picked, picked.progression!.selections, edited, 'backfill', false);
    expect(again.features.find(f => f.homebrewFeat?.id === origin.id)?.description).toBe('自訂敘述');
    const noLibrary = applyChoices(again, again.progression!.selections, { ...catalog, customFeats: [] }, 'backfill', false);
    expect(noLibrary.features.filter(f => f.homebrewFeat)).toHaveLength(2);
  });
  it('背景已有的不可重複專長不可再從人類取得，可重複設定例外', () => {
    const c = character();
    c.features.push({ name: origin.name, nameEn: origin.nameEn, description: origin.description, source: '背景：自創', isCustom: true, homebrewFeat: origin });
    expect(validateChoices(c, selections, catalog, 'creation', false).some(x => x.group === 'human-origin')).toBe(true);
    c.features[0].homebrewFeat = { ...origin, repeatable: true };
    expect(validateChoices(c, selections, catalog, 'creation', false)).toEqual([]);
  });
  it('戰士升級替換戰鬥風格後，保留新選項的快照', () => {
    const picked = applyChoices(character(), selections, catalog, 'creation', false);
    const newer = CustomFeat.parse({ ...style, id: 'other-style', name: '另一風格' });
    const changed = applyChoices({ ...picked, level: 2 }, { ...selections, 'fighting-style': [featChoiceId(newer.id)] }, { ...catalog, customFeats: [newer] }, 'level', false);
    expect(changed.features.find(f => f.progressionSource === 'fighting-style')?.homebrewFeat?.id).toBe(newer.id);
  });
  it('分享收藏會換 id，保留分類與純文字，不接受無效分類', () => {
    for (const feat of [origin, style]) {
      const content = parseHomebrew('feat', feat)!;
      const copy = collectRow(content, { id: 'copy', userId: 'other', token: 'share', sourceUpdatedAt: null });
      expect(copy.data).toEqual({ ...feat, id: 'copy' });
      expect(feat.id).not.toBe('copy');
    }
    expect(parseHomebrew('feat', { ...style, category: 'class' })).toBeNull();
    expect(CustomBackground.safeParse({ id: 'b', name: '背景', abilities: [], skills: [], originFeat: '風格', customOriginFeat: style }).success).toBe(false);
  });
});

const kits = [{ label: '裝備', gold: 8, items: [{ name: '護符', nameEn: '', quantity: 2 }] }, { label: '金幣', gold: 50, items: [] }];
describe('背景起始物資', () => {
  it('與職業金幣分開累加，保存、重新載入、休息補選不重複領取', () => {
    const c = { ...character(), backgroundEquipment: kits };
    const s = { 'equipment': ['2'], 'background-equipment': ['1'] };
    const picked = applyChoices(c, s, catalog, 'creation', false);
    expect(picked.currency.gp).toBe(205);
    const again = applyChoices(parseCharacter(picked), picked.progression!.selections, catalog, 'backfill', false);
    expect(again.currency.gp).toBe(205);
    expect(applyBackgroundEquipment(again, { 'background-equipment': ['0'] }, []).currency.gp).toBe(205);
  });
  it('已領取不發放；自填物品帶數量，系統裝備帶入規則資料', () => {
    const c = { ...character(), backgroundEquipment: kits };
    expect(applyBackgroundEquipment(c, { 'background-equipment': ['already'] }, [])).toBe(c);
    const picked = applyBackgroundEquipment(c, { 'background-equipment': ['0'] }, []);
    expect(picked.equipment[0]).toMatchObject({ name: '護符', quantity: 2, priceCp: 0 });
    const item = CatalogItem.parse({ id: 'dagger', name: '匕首', eng_name: 'Dagger', category: '武器', subcategory: '簡易近戰', data: { weapon: true, dmg1: '1d4', dmgType: 'P', property: ['F', 'L', 'T'] } });
    const withCatalog = { ...c, backgroundEquipment: [{ label: '武器', gold: 0, items: [{ name: '匕首', nameEn: 'Dagger', catalogId: 'dagger', quantity: 3 }] }] };
    expect(applyBackgroundEquipment(withCatalog, { 'background-equipment': ['0'] }, [item]).equipment[0]).toMatchObject({ quantity: 3, source: 'catalog' });
    expect(backgroundEquipmentIssue(withCatalog, { 'background-equipment': ['0'] }, [])).toContain('匕首');
  });
  it('系統通用遊戲組會領取實際選定的種類', () => {
    const c = { ...character(), backgroundEquipment: [{ label: '遊戲組', gold: 0, items: [{ name: '遊戲組', nameEn: 'Gaming Set', catalogId: 'generic', quantity: 1 }] }] };
    const cards = CatalogItem.parse({ id: 'cards', name: '紙牌', eng_name: 'Playing Cards', category: '工具', data: {} });
    const picked = applyBackgroundEquipment(c, { 'background-equipment': ['0'], 'background-gaming-set': ['Playing Cards'] }, [cards]);
    expect(picked.equipment[0].name).toBe('紙牌');
    expect(backgroundEquipmentIssue(c, { 'background-equipment': ['0'] }, [cards])).toContain('遊戲組');
  });
  it('內建背景金幣與裝備選項完整，新角色保存背景快照，舊角色不補發', () => {
    expect(BACKGROUNDS.map(b => [b.en, b.startingEquipment?.map(k => k.gold)])).toEqual([['Soldier', [14, 50]], ['Sage', [8, 50]], ['Acolyte', [8, 50]], ['Criminal', [16, 50]]]);
    const c = buildCharacter({ name: '測試', species: SPECIES[0], cls: CLASSES.find(c => c.en === 'Fighter')!, background: BACKGROUNDS[0], base: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 }, bonusMode: '2/1', plus2: 'STR', plus1: 'CON', classSkills: [], speciesSkills: [], cantrips: [], spells: [] }, 'new-character');
    expect(c.backgroundEquipment).toEqual(BACKGROUNDS[0].startingEquipment);
    expect(choiceGroups(parseCharacter(character()), catalog).some(g => g.id === 'background-equipment')).toBe(false);
    expect(BackgroundKits.safeParse([{ ...kits[0], gold: -1 }]).success).toBe(false);
    expect(BackgroundKits.safeParse([{ ...kits[0], items: [{ name: '', quantity: 0 }] }]).success).toBe(false);
  });
  it('分享背景保留物資與專長快照，收藏後內容不丟失', () => {
    const content = parseHomebrew('background', { id: 'bg', name: '自創', abilities: ['STR', 'DEX', 'CON'], skills: ['運動', '求生'], originFeat: origin.name, originFeatCustom: true, customOriginFeat: origin, startingEquipment: kits })!;
    const copy = collectRow(content, { id: 'bg-copy', userId: 'player', token: 'share', sourceUpdatedAt: null });
    expect((copy.data as CustomBackground).startingEquipment).toEqual(kits);
    expect((copy.data as CustomBackground).customOriginFeat).toEqual(origin);
  });
});
