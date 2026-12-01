import { reconcileClericFeatures } from './cleric-features';
import { effectiveAbility, equipmentStats } from './equipment-effects';
import type { Character, ClassResource } from '../domain/character';
import { deriveClassResources, findClassResource } from './class-resources';
export const isLifeCleric = (c:Character) => c.classNameEn==='Cleric' && !c.customSubclass && c.subclassEn==='Life Domain';
export const blessedStrikeChoice = (c:Character) => c.progression?.selections['blessed-strikes']?.[0] ?? c.features.find(f=>f.progressionSource==='blessed-strikes')?.nameEn;
export const sparkDice = (c:Character) => c.level>=18?4:c.level>=13?3:c.level>=7?2:1;
export const channelResource = (c:Character) => findClassResource(c, 'Channel Divinity');
export const interventionResource = (c:Character) => findClassResource(c, 'Divine Intervention', '神聖介入');
/** 重載、升級與修正等級共用；只撤銷內建授予，不碰玩家自創的資源。 */
export function backfillCleric(c: Character): Character {
 if (c.classNameEn !== 'Cleric') return c;
 const features = reconcileClericFeatures(c, isLifeCleric(c));
 const channel = deriveClassResources('Cleric', c.level, c.abilityScores).find(r => r.nameEn === 'Channel Divinity');
 const oldChannel = channelResource(c);
 const oldIntervention = interventionResource(c);
 const nextChannel = channel ? { ...channel, current: oldChannel ? Math.min(channel.max, Math.max(0, oldChannel.current + channel.max - oldChannel.max)) : channel.max } : undefined;
 const nextIntervention: ClassResource | undefined = c.level >= 10 ? { name: '神聖介入', nameEn: 'Divine Intervention', max: 1, current: (c.divineInterventionRests ?? 0) > 0 ? 0 : Math.min(1, Math.max(0, oldIntervention?.current ?? 1)), recovery: 'long', display: 'pips', dieFaces: 0, unit: '次' } : undefined;
 // 只更新辨識出的那一池，其他同名手填資源與順序均保留。
 const resources = c.resources.flatMap(r => r === oldChannel ? (nextChannel ? [nextChannel] : r.nameEn ? [] : [r]) : r === oldIntervention ? (nextIntervention ? [nextIntervention] : r.nameEn ? [] : [r]) : [r]);
 if (!oldChannel && nextChannel) resources.push(nextChannel);
 if (!oldIntervention && nextIntervention) resources.push(nextIntervention);
 return { ...c, features, resources };
}
export function interventionAfterLongRest(c:Character,r:ClassResource):ClassResource {
 if(c.classNameEn==='Cleric'&&r===interventionResource(c)&&(c.divineInterventionRests??0)>1)return {...r,current:0};
 return {...r,current:r.max};
}
export type ClericPower={id:string;name:string;description:string;resource?:string};
export function clericPowers(c:Character):ClericPower[]{
 if(c.classNameEn!=='Cleric')return [];
 const out:ClericPower[]=[];
 if(c.level>=2){
  out.push({id:'spark',name:'神聖火花',resource:'Channel Divinity',description:`魔法動作；30 呎內另一名可見生物恢復 ${isLifeCleric(c)&&c.level>=17?sparkDice(c)*8:`${sparkDice(c)}d8`}＋${effectiveAbility(c, 'wis').modifier} HP，或造成 ${sparkDice(c)}d8＋${effectiveAbility(c, 'wis').modifier} 黯蝕／光輝傷害（體質豁免 DC ${equipmentStats(c).spellDc}，成功傷害減半）。消耗 1 次引導神力。`});
  out.push({id:'turn',name:c.level>=5?'驅散不死／灼燒不死':'驅散不死',resource:'Channel Divinity',description:`魔法動作；30 呎內選定不死生物感知豁免 DC ${equipmentStats(c).spellDc}，失敗則恐懼、失能並遠離你，持續 1 分鐘。受到傷害、你失能或死亡時結束。${c.level>=5?`灼燒不死：可對失敗者造成 ${Math.max(1,effectiveAbility(c, 'wis').modifier)}d8 光輝傷害，這次傷害不解除驅散；共用同一次引導神力，不額外扣次數。`:''}`});
 }
 if(isLifeCleric(c)&&c.level>=3)out.push({id:'preserve',name:'保存生命',resource:'Channel Divinity',description:`魔法動作；分配最多 ${c.level*5} HP 給 30 呎內浴血生物，每個目標最多恢復至最大 HP 的一半。可包含自己；不加生命門徒。`});
 if(c.level>=10)out.push({id:'intervention',name:c.level>=20?'神聖介入／高等神聖介入':'神聖介入',resource:'Divine Intervention',description:`魔法動作：施放任一 5 環以下、不以反應施放的牧師法術，不消耗法術位或材料。一般使用長休恢復。${c.level>=20?'也可選祈願術；此時改為擲 2d4，完成該次數的長休後才恢復。':''}`});
 return out;
}
export function spendClericPower(c:Character,id:string,wishRests?:number):Character {
 const power=clericPowers(c).find(p=>p.id===id);
 if(!power?.resource)throw Error('目前沒有此能力。');
 const r=power.resource==='Channel Divinity'?channelResource(c):interventionResource(c);
 if(!r||r.current<1||(id==='intervention'&&(c.divineInterventionRests??0)>0))throw Error('能力次數不足或仍在等待長休恢復。');
 if(wishRests!==undefined&&(id!=='intervention'||c.level<20||!Number.isInteger(wishRests)||wishRests<2||wishRests>8))throw Error('祈願術需要20級，請輸入2d4的合計（2–8）。');
 return {...c,resources:c.resources.map(x=>x===r?{...x,current:x.current-1}:x),...(id==='intervention'?{divineInterventionRests:wishRests??0}:{})};
}
export type HealingTarget={name:string;current:number;max:number;amount:number;self?:boolean};
export function preserveLife(c:Character,targets:HealingTarget[]):Character {
 if(!targets.length||targets.filter(t=>t.self).length>1)throw Error('請填寫治療目標。');
 let total=0,selfHealing=0;
 for(const t of targets){
  const current=t.self?c.currentHp:t.current,max=t.self?equipmentStats(c).maxHp:t.max;
  if(![current,max,t.amount].every(Number.isInteger)||current<0||max<1||current>max||t.amount<0||current>Math.floor(max/2)||t.amount>Math.floor(max/2)-current)throw Error('保存生命只能治療浴血目標，且不能超過最大HP的一半。');
  total+=t.amount;if(t.self)selfHealing=t.amount;
 }
 if(total<1||total>c.level*5)throw Error(`總治療量須介於1與${c.level*5}。`);
 const result=spendClericPower(c,'preserve');
 return {...result,currentHp:c.currentHp+selfHealing};
}
export const discipleHealingBonus=(c:Character,slotLevel:number)=>isLifeCleric(c)&&c.level>=3&&Number.isInteger(slotLevel)&&slotLevel>=1&&slotLevel<=9?2+slotLevel:0;
