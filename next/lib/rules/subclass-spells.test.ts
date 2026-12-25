import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChoiceEditor } from '@/components/progression/choice-editor';
import { previewPreparation } from './progression/choice-spells';
import { spellPreparationSummary } from './spell-preparation';
import { describe, expect, it } from 'vitest';
import { Character, Spell, parseCharacter } from '@/lib/domain/character';
import { CustomSubclass } from '@/lib/subclasses/types';
import { CatalogSpell } from '@/lib/catalog/types';
import { spellFromCatalog } from '@/lib/creation/spell-from-catalog';
import { applySpellSelection } from '@/lib/spells/selection';
import { mergeChoiceSpells } from '@/lib/spells/choice-catalog';
import { applyChoices, validateChoices } from './progression/engine';
import { normalizePreparedSelections } from './progression/granted-spells';
import { choiceGroups } from './progression/groups';
import { syncSubclassSpells } from './subclass-spells';
import { updateSubclassFromLibrary } from './update-subclass';

const spell = (name: string, level = 1) => Spell.parse({ name, nameEn: name, level });
const domain = CustomSubclass.parse({ id: 'synthetic-domain', name: '測試領域', classEn: 'Cleric', levels: [3,6,17], features: [{
  level: 3, name: '領域法術', spellGrants: [
    ...['Burning Hands','Faerie Fire','Scorching Ray','See Invisibility'].map((name,i) => ({ level:3, spell:spell(name,i < 2 ? 1 : 2) })),
    ...['Daylight','Fireball'].map(name => ({level:5,spell:spell(name,3)})),
    ...['Arcane Eye','Wall of Fire'].map(name => ({level:7,spell:spell(name,4)})),
    ...['Flame Strike','Scrying'].map(name => ({level:9,spell:spell(name,5)})),
  ],
}] });
const make = (level = 6) => Character.parse({ id:'synthetic',name:'測試牧師',classNameEn:'Cleric',className:'牧師',level,spellcastingAbility:'WIS',
  customSubclass:domain,subclass:domain.name,abilityScores:Object.fromEntries(['str','dex','con','int_','wis','cha'].map(k => [k,{score:10,modifier:0}])) });

describe('子職法術快照與來源', () => {
  it.each([[2,0],[3,4],[4,4],[5,6],[6,6],[7,8],[8,8],[9,10],[20,10]])('%i 級解鎖 %i 個，不受母職業清單限制', (level,count) => {
    const result=syncSubclassSpells(make(level));
    expect(result.spells).toHaveLength(count);
    expect(result.spells.every(s => s.alwaysPrepared && s.prepared && !s.homebrewId && s.castingSources?.[0].ability === 'WIS')).toBe(true);
  });
  it('反覆載入冪等；降級或取消子職會撤回授予', () => {
    const c=syncSubclassSpells(make(9));
    expect(syncSubclassSpells(c)).toEqual(c);
    expect(parseCharacter(JSON.parse(JSON.stringify(c))).spells).toEqual(c.spells);
    expect(syncSubclassSpells({...c,level:3}).spells).toHaveLength(4);
    expect(syncSubclassSpells({...c,customSubclass:null}).spells).toEqual([]);
    expect(syncSubclassSpells({...c,classNameEn:'Wizard'}).spells).toEqual([]);
  });
  it('重疊的手動法術保留原本快照與準備狀態，撤回後不會誤刪', () => {
    const old={...spell('Fireball',3),prepared:false,description:'玩家備註'};
    const c=syncSubclassSpells({...make(),spells:[old]});
    expect(c.spells.filter(s => s.nameEn === 'Fireball')).toHaveLength(1);
    expect(c.spells.find(s=>s.nameEn==='Fireball')?.description).toBe('玩家備註');
    const restored=syncSubclassSpells({...c,customSubclass:null}).spells[0];
    expect(restored).toMatchObject(old);
    expect(restored.alwaysPrepared).toBeUndefined();
    expect(applySpellSelection(c,'spells',c.spells,[]).spells).toEqual(c.spells);
  });
  it('同法術的專長與子職來源合併，移除子職仍保留專長和免費施法', () => {
    const feat={...spell('Burning Hands'),progressionSource:'feat/spell',alwaysPrepared:true,
      castingSources:[{source:'feat/spell',title:'專長',ability:'CHA',free:'long' as const}]};
    const c=syncSubclassSpells({...make(),spells:[feat]});
    expect(c.spells[0].castingSources).toHaveLength(2);
    expect(syncSubclassSpells({...c,customSubclass:null}).spells).toEqual([feat]);
  });
  it('同名自創是獨立內容，不按名稱覆寫使用者版本', () => {
    const custom={...spell('Fireball',3),homebrewId:'my-version'};
    const c=syncSubclassSpells({...make(),spells:[custom]});
    expect(c.spells).toHaveLength(7);
    expect(syncSubclassSpells({...c,customSubclass:null}).spells).toEqual([custom]);
  });
  it('先由子職授予的自創法術再被專長選取，專長不繼承子職的可撤回標記', () => {
    const custom={...spell('自創護佑'),homebrewId:'my-ward'};
    const c=make(3);
    c.species='人類'; c.speciesEn='Human';
    c.customSubclass!.features=[{level:3,name:'授法',description:'',spellGrants:[{level:3,spell:custom}]}];
    const granted=syncSubclassSpells(c);
    const choices=mergeChoiceSpells([],[],granted);
    const catalog = { spells: choices, items: [] };
    const selected=applyChoices(granted,{
      'human-origin':['Magic Initiate'], 'human-origin/list':['Cleric'],
      'human-origin/ability':['WIS'], 'human-origin/spell':['custom:my-ward'],
    },catalog,'backfill',false);
    expect(selected.spells).toHaveLength(1);
    const draft = selected.progression!.selections;
    const preparation = previewPreparation(selected, choiceGroups(selected, catalog, draft), draft, catalog);
    expect(preparation).toMatchObject(spellPreparationSummary(selected));
    expect(preparation.alwaysPrepared).toBe(1);
    expect(selected.spells[0].castingSources?.map(s=>s.source)).toEqual(['human-origin/spell','subclass-spell:synthetic-domain/0']);
    const removed=updateSubclassFromLibrary(selected,{...selected.customSubclass!,features:[{level:3,name:'授法',description:''}]});
    expect(removed.spells).toHaveLength(1);
    expect(removed.spells[0]).toMatchObject({homebrewId:'my-ward',progressionSource:'human-origin/spell',alwaysPrepared:true});
    expect(parseCharacter(JSON.parse(JSON.stringify(removed))).spells).toEqual(removed.spells);
  });
  it('兩個授予來源只顯示一個法術，移除其中一個仍保留另一個', () => {
    const c=make();
    c.customSubclass!.features.push({level:3,name:'額外來源',description:'',spellGrants:[{level:3,spell:spell('Burning Hands')}]});
    const synced=syncSubclassSpells(c);
    expect(synced.spells).toHaveLength(6);
    expect(synced.spells[0].castingSources).toHaveLength(2);
    const changed={...synced.customSubclass!,features:synced.customSubclass!.features.slice(1)};
    expect(updateSubclassFromLibrary(synced,changed).spells.map(s=>s.nameEn)).toEqual(['Burning Hands']);
  });
  it('一般準備名額排除子職法術；重新套用成長選擇仍保留授予', () => {
    const option=CatalogSpell.parse({id:'fireball',name:'火球術',eng_name:'Fireball',level:3,classes:['Wizard']});
    const c=make(), catalog={spells:[option],items:[]};
    expect(normalizePreparedSelections(c,{prepared:['fireball']},catalog.spells).prepared).toEqual([]);
    expect(choiceGroups(c,catalog).find(g=>g.id==='prepared')?.options).toEqual([]);
    const result=applyChoices(syncSubclassSpells(c),{},catalog,'backfill',false);
    expect(result.spells).toHaveLength(6);
    expect(result.spells.every(s=>s.alwaysPrepared)).toBe(true);
  });
  it('內容庫法術保留 2024 來源，新舊角色不靠名稱猜測版本', () => {
    expect(spellFromCatalog(CatalogSpell.parse({id:'spell-id',name:'測試',level:1})).rulesSource).toEqual({edition:'2024',source:'XPHB / SRD 5.2',catalogId:'spell-id'});
    expect(spell('舊法術').rulesSource).toBeUndefined();
  });
  it('生命領域固定授予在降級或換子職後撤回，保留同法術的專長來源', () => {
    const c={...make(9),customSubclass:null,subclassEn:'Life Domain',spells:[
      {...spell('Mass Cure Wounds',5),progressionSource:'automatic',alwaysPrepared:true},
      {...spell('Aid',2),progressionSource:'automatic',alwaysPrepared:true},
      {...spell('Bless'),progressionSource:'feat/spell',alwaysPrepared:true,castingSources:[{source:'feat/spell',title:'專長',free:'long' as const},{source:'automatic',title:'領域'}]},
    ]};
    expect(parseCharacter({...c,level:3}).spells.map(s=>s.nameEn)).toEqual(['Aid','Bless']);
    const changed=parseCharacter({...c,subclassEn:'',subclass:''});
    expect(changed.spells.map(s=>s.nameEn)).toEqual(['Bless']);
    expect(changed.spells[0].castingSources).toEqual([{source:'feat/spell',title:'專長',free:'long'}]);
    expect(changed.spells[0].alwaysPrepared).toBe(true);
  });
});


describe('補選預覽與角色卡共用一般準備名額', () => {
  const catalog = {
    spells: Array.from({ length: 13 }, (_, i) => CatalogSpell.parse({
      id: `spell-${i}`, name: `一般法術${i}`, eng_name: `Spell ${i}`, level: 1, classes: ['Cleric'],
    })),
    items: [],
  };
  function snapshot() {
    const c = make(7);
    c.spells = [
      ...catalog.spells.slice(0, 4).map(spellFromCatalog),
      { ...spell('專長法術'), alwaysPrepared: true },
      { ...spell('未準備'), prepared: false },
    ];
    c.cantrips = [spell('額外戲法', 0)];
    return syncSubclassSpells(c);
  }
  const preview = (c: Character, prepared: string[]) =>
    previewPreparation(c, choiceGroups(c, catalog, { prepared }), { prepared }, catalog);

  it('7 級手動 4 個、領域 8 個與專長 1 個，補選摘要及職業列均和角色卡一致', () => {
    const c = snapshot();
    const before = structuredClone(c);
    const html = renderToStaticMarkup(createElement(ChoiceEditor, {
      character: c, catalog, value: {}, onChange: () => {},
    }));
    expect(html).toContain('已準備 13 個：一般 4 / 11 個 ＋ 始終準備 9 個');
    expect(html.split('id="choice-prepared"')[1].split('</button>')[0]).toContain('一般 4 / 11');
    expect(html).toContain('一般法術0');
    expect(html).toContain('還可準備 7 個一般法術');
    expect(html).toContain('選項完成');
    expect(preview(c, [])).toMatchObject(spellPreparationSummary(c));
    expect(c).toEqual(before);
  });

  it('草稿新增、改掛來源、取消及儲存都不會漏算或重算', () => {
    const c = snapshot();
    expect(preview(c, ['spell-0']).ordinary).toBe(4);
    expect(preview(c, ['spell-0', 'spell-4']).ordinary).toBe(5);
    const seven = catalog.spells.slice(4, 11).map(s => s.id);
    const full = preview(c, seven);
    expect(full).toMatchObject({ ordinary: 11, alwaysPrepared: 9, total: 20 });
    const saved = applyChoices(c, { prepared: seven }, catalog, 'backfill', false);
    expect(full).toMatchObject(spellPreparationSummary(saved));
    expect(saved.spells.filter(s => !s.progressionSource && s.prepared && !s.alwaysPrepared)).toHaveLength(4);
    const reloaded = parseCharacter(JSON.parse(JSON.stringify(saved)));
    expect(preview(reloaded, seven)).toMatchObject(spellPreparationSummary(reloaded));
    const offline = { ...catalog, spells: [], spellError: '法術清單離線' };
    expect(previewPreparation(reloaded, choiceGroups(reloaded, offline), { prepared: seven }, offline))
      .toMatchObject(spellPreparationSummary(reloaded));
    expect(preview(saved, seven.slice(1)).ordinary).toBe(10);
    expect(validateChoices(c, { prepared: [...seven, 'spell-11'] }, catalog, 'backfill', false)
      .some(issue => issue.group === 'prepared')).toBe(true);
  });
});
