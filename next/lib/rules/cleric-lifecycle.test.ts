import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ActionsSection } from '@/components/decision/actions-section';
import { attackEntries } from './attacks';
import { describe, expect, it } from 'vitest';
import { Character, CharacterFeature, Equipment, Spell, parseCharacter } from '../domain/character';
import { backfillCleric, channelResource, interventionResource } from './cleric';
import { clericLevelUpFeatures } from './cleric-features';
import { applyLevelUp, applySubclassPick, planFor } from './level-up';

const make = (level: number) => Character.parse({
  id: 'cleric-lifecycle', name: '牧師', className: '牧師', classNameEn: 'Cleric', level,
  subclass: '生命領域', subclassEn: 'Life Domain', spellcastingAbility: 'WIS', hitDieFaces: 8,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(k => [k, { score: 14, modifier: 2 }])),
});
const feature = (nameEn: string, level: number, source = '職業：牧師') => CharacterFeature.parse({
  name: nameEn === 'Subclass Feature' ? '子職業特性' : nameEn, nameEn, source: `${source} Lv${level}`, description: '內容庫說明',
});
const choices = (c: Character, selections: Record<string, string[]>) => ({
  ...c, progression: { selections, grantedSkills: [], grantedTools: [], grantedLanguages: [], restSpent: {} },
});
const custom = { id: 'light', name: '自創光明', nameEn: 'Light Domain', classEn: 'Cleric', levels: [3, 6, 17], features: [
  { level: 3, name: '曙光', description: '' }, { level: 3, name: '守護', description: '' },
] };

describe('牧師特性生命週期', () => {
  it.each(Array.from({ length: 20 }, (_, i) => i + 1))('%i級的固定特性符合2024取得等級，重載不重複', level => {
    const c = parseCharacter(make(level));
    const expected = [
      [1, 'Spellcasting'], [1, 'Divine Order'], [2, 'Channel Divinity'], [2, 'Divine Spark'], [2, 'Turn Undead'],
      [3, 'Cleric Subclass'], [5, 'Sear Undead'], [7, 'Blessed Strikes'], [10, 'Divine Intervention'],
      ...[4, 8, 12, 16].map(at => [at, 'Ability Score Improvement']),
      [14, 'Improved Blessed Strikes'], [19, 'Epic Boon'], [20, 'Greater Divine Intervention'],
      [3, 'Life Domain'], [3, 'Life Domain Spells'], [3, 'Disciple of Life'], [3, 'Preserve Life'], [6, 'Blessed Healer'], [17, 'Supreme Healing'],
    ].filter(([at]) => Number(at) <= level).map(([, name]) => name);
    expect(c.features.map(f => f.nameEn).sort()).toEqual(expected.sort());
    expect(parseCharacter(c)).toEqual(c);
  });

  it('無內容庫時也補齊ASI成長紀錄，各級保留自己的說明，不套用能力值或假造專長', () => {
    const c = make(16);
    c.features = [feature('Ability Score Improvement', 4), { ...feature('Ability Score Improvement', 8), description: '八級紀錄' }];
    const result = parseCharacter(c);
    const asi = result.features.filter(f => f.nameEn === 'Ability Score Improvement');
    expect(asi.map(f => f.source)).toEqual([4, 8, 12, 16].map(level => `職業：牧師 Lv${level}`));
    expect(asi[0].description).toBe('內容庫說明');
    expect(asi[1].description).toBe('八級紀錄');
    expect(result.features.some(f => f.source.startsWith('專長'))).toBe(false);
    expect(result.abilityScores).toEqual(c.abilityScores);
    expect(result.maxHp).toBe(c.maxHp);
  });

  it('20級快照降至1級撤銷高階職業、生命領域與資源，保留玩家自創資料及法術快照', () => {
    const high = parseCharacter(choices(make(20), { 'divine-order': ['Protector'], 'blessed-strikes': ['Divine Strike'] }));
    const homebrew = { ...feature('Supreme Healing', 17, '自創'), isCustom: true };
    const down = parseCharacter({ ...high, level: 1, features: [...high.features, homebrew] });
    expect(down.features.filter(f => !f.isCustom).map(f => f.nameEn)).toEqual(['Spellcasting', 'Divine Order', 'Protector']);
    expect(down.features).toContainEqual(homebrew);
    expect(channelResource(down)).toBeUndefined();
    expect(interventionResource(down)).toBeUndefined();
    expect(down.spells).toEqual(high.spells);
    expect(down.abilityScores).toEqual(high.abilityScores);
    expect(down.maxHp).toBe(high.maxHp);
  });

  it('18→6→5級引導神力依上限差額換算，重載不回滿；10→9級撤銷神聖介入', () => {
    const high = parseCharacter(make(18));
    channelResource(high)!.current = 2;
    const six = parseCharacter({ ...high, level: 6 });
    expect(channelResource(six)).toMatchObject({ max: 3, current: 1 });
    const five = parseCharacter({ ...six, level: 5 });
    expect(channelResource(five)).toMatchObject({ max: 2, current: 0 });
    expect(parseCharacter(five).resources).toEqual(five.resources);
    expect(interventionResource(parseCharacter({ ...high, level: 9 }))).toBeUndefined();
  });

  it('舊中文資源轉為穩定名稱，保留消耗且不碰同名子職資源', () => {
    const c = parseCharacter(make(10));
    c.customSubclass = { ...custom, features: [{ level: 3, name: '引導神力', description: '', limitedUse: { uses: 3, recovery: 'short' } }] };
    c.resources = c.resources.map(r => ({ ...r, nameEn: '', current: 0 }));
    const own = { ...c.resources[0], subclassFeatureKey: 'light/0', current: 1 };
    c.customSubclass = { ...custom, features: [{ level: 3, name: own.name, description: '', limitedUse: { uses: 3, recovery: 'short' } }] };
    c.resources.unshift(own);
    const result = parseCharacter(c);
    expect(channelResource(result)?.current).toBe(0);
    expect(interventionResource(result)?.current).toBe(0);
    expect(result.resources).toContainEqual(own);
    expect(parseCharacter(result)).toEqual(result);
  });

  it('生命領域改為自創領域或未選子職時撤銷生命領域特性，保留同名自創能力', () => {
    const life = parseCharacter(make(17));
    const own = { ...feature('Blessed Healer', 3, '子職：自創光明'), isCustom: true };
    for (const changed of [{ subclass: '', subclassEn: '', customSubclass: null }, { subclass: custom.name, subclassEn: custom.nameEn, customSubclass: custom }]) {
      const result = parseCharacter({ ...life, ...changed, features: [...life.features, own] });
      expect(result.features.some(f => !f.isCustom && ['Life Domain', 'Life Domain Spells', 'Disciple of Life', 'Preserve Life', 'Blessed Healer', 'Supreme Healing'].includes(f.nameEn))).toBe(false);
      expect(result.features).toContainEqual(own);
    }
  });

  it.each([6, 17])('自創領域升至%i級不顯示或保存空白子職佔位，也不捏造自創能力', level => {
    const c = { ...make(level - 1), subclass: custom.name, subclassEn: custom.nameEn, customSubclass: custom };
    const proposed = [feature('Subclass Feature', level)];
    const result = applyLevelUp(c, planFor(c, 0), { features: proposed });
    expect(result.features.some(f => f.nameEn === 'Subclass Feature')).toBe(false);
    expect(result.features.filter(f => f.source.startsWith('子職')).map(f => f.name)).toEqual(['曙光', '守護']);
    expect(clericLevelUpFeatures(result, proposed, level)).toEqual([]);
  });

  it('神聖職責與祝福打擊只保留明確選擇，移除舊內容庫的另一分支', () => {
    const c = choices(make(14), { 'divine-order': ['Protector'], 'blessed-strikes': ['Divine Strike'] });
    c.features = ['Protector', 'Thaumaturge', 'Divine Strike', 'Potent Spellcasting'].map(name => feature(name, name.includes('Spellcasting') || name === 'Divine Strike' ? 7 : 1));
    const result = parseCharacter(c);
    expect(result.features.some(f => ['Thaumaturge', 'Potent Spellcasting'].includes(f.nameEn))).toBe(false);
    expect(result.features.find(f => f.nameEn === 'Divine Strike')?.description).toContain('2d8');
    const thirteen = parseCharacter({ ...result, level: 13 });
    expect(thirteen.features.find(f => f.nameEn === 'Divine Strike')?.description).toContain('1d8');
    expect(thirteen.features.some(f => f.nameEn === 'Improved Blessed Strikes')).toBe(false);
    expect(parseCharacter({ ...thirteen, level: 6 }).features.some(f => f.nameEn === 'Divine Strike')).toBe(false);
  });

  it('未完成選擇時不授予內容庫兩個分支，舊單一分支保留；自創佔位名稱不刪除', () => {
    const c = make(7);
    c.features = [feature('Divine Strike', 7), feature('Potent Spellcasting', 7)];
    expect(backfillCleric(c).features.some(f => ['Divine Strike', 'Potent Spellcasting'].includes(f.nameEn))).toBe(false);
    const own = { ...feature('Subclass Feature', 6, '子職：自創'), isCustom: true };
    c.features = [c.features[0], own];
    expect(backfillCleric(c).features.filter(f => f.nameEn === 'Divine Strike')).toHaveLength(1);
    expect(backfillCleric(c).features).toContainEqual(own);
  });

  it('升級預覽使用保存後的選擇分支與強化說明', () => {
    const c = choices(make(6), { 'blessed-strikes': ['Potent Spellcasting'] });
    const proposed = ['Blessed Strikes', 'Divine Strike', 'Potent Spellcasting'].map(name => feature(name, 7));
    const result = applyLevelUp(c, planFor(c, 0), { features: proposed });
    expect(clericLevelUpFeatures(result, proposed, 7).map(f => f.nameEn)).toEqual(['Blessed Strikes', 'Potent Spellcasting']);
  });

  it('ASI預覽不會把同名的舊等級紀錄再次列為新取得', () => {
    const c = parseCharacter(make(8));
    expect(clericLevelUpFeatures(c, [feature('Ability Score Improvement', 8)], 8).map(f => f.source)).toEqual(['職業：牧師 Lv8']);
  });

  it('延後補選生命領域也補齊累積特性，不動等級或HP', () => {
    const c = { ...make(6), subclass: '', subclassEn: '' };
    const result = applySubclassPick(c, { subclass: '生命領域', subclassEn: 'Life Domain' });
    expect(result.features.some(f => f.nameEn === 'Blessed Healer')).toBe(true);
    expect(result.level).toBe(c.level);
    expect(result.maxHp).toBe(c.maxHp);
  });

  it('升級與補選入口同步子職法術快照，不需再呼叫選項引擎', () => {
    const subclass = { ...custom, features: [{ level: 3, name: '自創賜法', description: '', spellGrants: [
      { level: 3, spell: Spell.parse({ name: '測試治療', level: 1, homebrewId: 'healing' }) },
      { level: 6, spell: Spell.parse({ name: '測試庇護', level: 3, homebrewId: 'ward' }) },
    ] }] };
    const old = { ...make(5), subclass: subclass.name, subclassEn: subclass.nameEn, customSubclass: subclass };
    const upgraded = applyLevelUp(old, planFor(old, 0), {});
    expect(upgraded.spells.map(s => s.homebrewId)).toEqual(['healing', 'ward']);
    const picked = applySubclassPick({ ...make(6), subclass: '', subclassEn: '' }, { subclass: subclass.name, customSubclass: subclass });
    expect(picked.spells).toEqual(upgraded.spells);
    expect(picked.spells.every(s => s.alwaysPrepared && s.castingSources?.length)).toBe(true);
  });

  it('同名的物種與專長授予不屬於職業清理範圍', () => {
    const c = make(1);
    c.features = [feature('Spellcasting', 1, '種族：測試'), feature('Ability Score Improvement', 4, '專長')];
    const result = parseCharacter(c);
    expect(result.features).toEqual(expect.arrayContaining(c.features));
  });

  it('直接升級也取得快照定義的文字特性，呼叫端已傳入來源鍵時不重複授予', () => {
    const subclass = { ...custom, features: [...custom.features, { level: 6, name: '自創六級能力', description: '玩家提供的規則' }] };
    const c = { ...make(5), subclass: subclass.name, subclassEn: subclass.nameEn, customSubclass: subclass };
    const plan = planFor(c, 0);
    const withoutFeatures = applyLevelUp(c, plan, {});
    expect(parseCharacter(withoutFeatures).features.find(f => f.name === '自創六級能力')?.subclassFeatureKey).toBe('light/2');
    const granted = CharacterFeature.parse({ name: '自創六級能力', description: '玩家提供的規則', source: `子職：${subclass.name}`, isCustom: true, subclassFeatureKey: 'light/2' });
    const withFeatures = applyLevelUp(c, plan, { features: [granted] });
    expect(parseCharacter(withFeatures).features.filter(f => f.name === granted.name)).toEqual([granted]);
    expect(parseCharacter(withFeatures).customSubclass).toEqual(subclass);
  });
});


describe('神聖打擊的武器提示', () => {
  const armed = (level: number, branch = 'Divine Strike') => {
    const c = choices(make(level), { 'blessed-strikes': [branch] });
    c.abilityScores.str = { ...c.abilityScores.str, score: 18, modifier: 4 };
    c.equipment = [Equipment.parse({ name: '硬頭錘', nameEn: 'Mace', itemType: 'weapon', damage: '1d6', equipped: true })];
    return c;
  };

  it.each([[7, '1d8'], [13, '1d8'], [14, '2d8'], [20, '2d8']] as const)('%i 級只在武器列列出條件加骰', (level, die) => {
    const c = armed(level);
    const entries = attackEntries(c);
    expect(entries.find(a => a.nameEn === 'Mace')).toMatchObject({ damage: '1d6+4', divineStrike: die });
    expect(entries.find(a => a.unarmed)?.divineStrike).toBeUndefined();
    const html = renderToStaticMarkup(createElement(ActionsSection, { c }));
    expect(html).toContain(`神聖打擊 +${die}`);
    expect(html).toContain('自己的回合用武器命中生物');
    expect(html).toContain('每回合限一次');
    expect(html).not.toContain(`1d6+4+${die}`);
  });

  it('神聖打擊在各武器卡框內常駐，徒手卡不顯示', () => {
    const c = armed(7);
    c.equipment.push(Equipment.parse({ name: '釘頭錘 +1', nameEn: 'Morningstar +1', itemType: 'weapon', damage: '1d8', equipped: true, properties: ['重型'] }));
    const html = renderToStaticMarkup(createElement(ActionsSection, { c }));
    const cards = html.split('overflow-hidden rounded-[10px] border border-border');
    for (const name of ['硬頭錘', '釘頭錘 +1']) {
      const card = cards.find(part => part.includes(`>${name}<`));
      expect(card).toMatch(/神聖打擊 \+1d8<\/strong> 光耀或黯蝕傷害/);
      expect(card).toContain('每回合限一次。</p></div></div>');
    }
    expect(html.match(/神聖打擊 \+1d8/g)).toHaveLength(2);
  });

  it('低等級、未選、強效施法和其他職業不顯示神聖打擊', () => {
    for (const c of [armed(6), armed(7, ''), armed(7, 'Potent Spellcasting'), { ...armed(7), classNameEn: 'Fighter' }]) {
      expect(attackEntries(c).every(a => !a.divineStrike)).toBe(true);
    }
  });
});
