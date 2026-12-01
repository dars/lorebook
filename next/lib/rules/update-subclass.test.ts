import { describe, expect, it } from 'vitest';
import { Character, parseCharacter } from '@/lib/domain/character';
import { CustomSubclass } from '@/lib/subclasses/types';
import { updateSubclassFromLibrary } from './update-subclass';
import { syncSubclassResources } from './subclass-resources';

const snapshot = () => CustomSubclass.parse({ id: 'light', name: '光之領域', classEn: 'Cleric', levels: [3, 6, 17], features: [
  { level: 3, name: '曙光', description: '舊說明' },
  { level: 3, name: '閃光', limitedUse: { uses: 3, recovery: 'long' } },
] });
function character() {
  const c = syncSubclassResources(Character.parse({ id: 'adrian', name: '測試', classNameEn: 'Cleric', level: 5, currentHp: 21, maxHp: 40,
    spellcastingAbility: 'WIS', abilityScores: Object.fromEntries(['str','dex','con','int_','wis','cha'].map(k=>[k,{score:k==='wis'?18:10,modifier:k==='wis'?4:0}])), customSubclass: snapshot(), subclass: '光之領域',
    resources: [{name:'引導神力',nameEn:'Channel Divinity',max:2,current:1,recovery:'long',display:'pips',dieFaces:0,unit:''}],
    features: [{ name: '曙光', source: '子職：光之領域', description: '舊說明', isCustom: true, subclassFeatureKey: 'light/0' }, { name: '其他', source: '自訂', description: '保留' }],
  }));
  c.resources.find(r => r.subclassFeatureKey)!.current = 1;
  return c;
}
describe('從收藏更新子職', () => {
  it('更新說明與資源公式，保持已消耗兩次，保留其他角色資料', () => {
    const c = character(), next = snapshot();
    next.features[0].sharedResource = 'Channel Divinity';
    next.features[0].description = '新說明';
    next.features[1].limitedUse = { uses: 'spellcasting', ability: 'WIS', minimumUses: 1, recovery: 'long' };
    const result = updateSubclassFromLibrary(c, next);
    expect(result.resources.find(r => r.subclassFeatureKey)).toMatchObject({ max: 4, current: 2 });
    expect(result.resources.find(r => r.nameEn === 'Channel Divinity')?.current).toBe(1);
    expect(result.features.find(f => f.name === '曙光')?.description).toBe('新說明');
    expect(result.features.some(f => f.name === '其他')).toBe(true);
    expect(result.level).toBe(5); expect(result.currentHp).toBe(21);
    expect(result.equipment).toEqual(c.equipment); expect(result.spellSlots).toEqual(c.spellSlots);
    expect(c.customSubclass?.features[0].description).toBe('舊說明');
    expect(parseCharacter(result).resources.find(r => r.subclassFeatureKey)).toMatchObject({max:4,current:2});
  });
  it('能力重新排序、收藏副本換 id，不會扣錯資源或回滿', () => {
    const next = snapshot(); next.id = 'copy'; next.name = '新版'; next.features.reverse();
    const result = updateSubclassFromLibrary(character(), next);
    expect(result.resources.find(r => r.subclassFeatureKey)).toMatchObject({subclassFeatureKey:'copy/0',current:1});
    expect(result.features.some(f => f.source === '子職：光之領域')).toBe(false);
    expect(result.features.filter(f=>f.source==='子職：新版')).toHaveLength(2);
  });
  it('同級唯一更名仍保留消耗，重複更新不重複能力或再扣次數', () => {
    const next = snapshot(); next.features[1].name = '守護閃光';
    const once = updateSubclassFromLibrary(character(), next);
    const twice = updateSubclassFromLibrary(once, next);
    expect(twice.resources).toEqual(once.resources); expect(twice.features).toEqual(once.features);
    expect(twice.resources.find(r=>r.subclassFeatureKey)?.current).toBe(1);
  });
  it('獨立次數改共用資源時，舊消耗帶入共用池', () => {
    const next=snapshot(); delete next.features[1].limitedUse; next.features[1].sharedResource='Channel Divinity';
    const result=updateSubclassFromLibrary(character(),next);
    expect(result.resources.some(r=>r.subclassFeatureKey)).toBe(false);
    expect(result.resources.find(r=>r.nameEn==='Channel Divinity')?.current).toBe(0);
  });
  it('刪除未消耗的能力會清除舊資源，未到等級的能力不提前發放', () => {
    const c=character(); c.resources.find(r=>r.subclassFeatureKey)!.current=3;
    const next=snapshot(); next.features=[next.features[0],{level:6,name:'未來',description:'',limitedUse:{uses:2,recovery:'long'}}];
    const result=updateSubclassFromLibrary(c,next);
    expect(result.resources.some(r=>r.subclassFeatureKey)).toBe(false);
    expect(result.features.some(f=>f.name==='未來')).toBe(false);
    expect(result.customSubclass?.features.some(f=>f.name==='未來')).toBe(true);
  });
  it('有消耗且無法配對的能力會阻擋，不默默重置', () => {
    const next=snapshot(); next.features=[];
    expect(()=>updateSubclassFromLibrary(character(),next)).toThrow('無法對應');
  });
  it('拒絕不同母職業或沒有自創子職的角色', () => {
    expect(()=>updateSubclassFromLibrary(character(),{...snapshot(),classEn:'Wizard'})).toThrow('母職業');
    expect(()=>updateSubclassFromLibrary({...character(),customSubclass:null},snapshot())).toThrow('母職業');
  });
});
