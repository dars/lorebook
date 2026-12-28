import { featureText } from '@/lib/catalog/character-labels';
import weapons from '@/lib/catalog/weapons.json';
import { damageLabel } from './damage-labels';
import type { CharacterFeature, Equipment } from '@/lib/domain/character';

// 顯示層共用譯名，保留英文識別字供舊角色與攻擊規則比對。效果摘要依 SRD 5.2.1 第 91 頁。
const masteries = {
  Cleave: ['劈砍', '近戰命中後，可再攻擊原目標 5 呎內且在觸及範圍內的另一生物。第二次攻擊的傷害只計入負的屬性調整值，每回合一次。'],
  Graze: ['擦傷', '未命中時，可造成等同攻擊所用屬性調整值的同類型傷害。'],
  Nick: ['迅斬', '輕型武器的額外攻擊可納入攻擊動作，不耗附贈動作，每回合一次。'],
  Push: ['推撞', '命中時可將大型或更小的目標沿直線推離至多 10 呎。'],
  Sap: ['弱化', '命中後，目標在你下回合開始前的下一次攻擊擲骰具有劣勢。'],
  Slow: ['遲滯', '命中並造成傷害後，可使目標速度降低 10 呎，直到你下回合開始。效果不疊加。'],
  Topple: ['擊倒', '命中時可迫使目標進行體質豁免，失敗則倒地。DC 為 8＋攻擊所用屬性調整值＋熟練加值。'],
  Vex: ['擾亂', '命中並造成傷害後，你在下回合結束前對該目標的下一次攻擊擲骰具有優勢。'],
};
export function masteryInfo(value: string) {
  const key = value.split('|')[0].trim().toLowerCase();
  const match = Object.entries(masteries).find(([en]) => en.toLowerCase() === key);
  if (match) return { en: match[0], name: match[1][0], note: match[1][1] };
}

export function masteryLabel(value: string) {
  const m = masteryInfo(value);
  return m ? m.name + '（' + m.en + '）' : value;
}

export function masteryDetail(value: string) {
  const m = masteryInfo(value);
  return m ? masteryLabel(value) + '：' + m.note : value;
}

const properties = new Map(Object.entries({
  finesse: '靈巧', versatile: '多用途', thrown: '投擲', light: '輕型', heavy: '重型',
  'two-handed': '雙手', reach: '觸及', ammunition: '彈藥', loading: '裝填',
  special: '特殊', range: '射程', reload: '再裝填', burst: '連發',
}));

function parseProperty(value: string) {
  const text = value.trim().replace(/^靈活/, '多用途');
  const translated = [...properties].find(([, name]) => text === name || text.startsWith(name + ' (') || text.startsWith(name + '('));
  value = translated ? translated[0] + text.slice(translated[1].length) : value;
  const match = /^([a-z-]+|two handed)(\s*\(.*\))?$/i.exec(value.trim());
  if (!match) return;
  const key = match[1].toLowerCase().replace(' ', '-');
  const cn = properties.get(key);
  if (!cn) return;
  const en = key[0].toUpperCase() + key.slice(1);
  const detail = match[2]?.trim().slice(1, -1).replace(/^range\s+/i, '');
  const extra = detail && (key === 'thrown' || key === 'ammunition') ? '射程 ' + detail + ' 呎' : detail;
  return { key, detail, label: cn + '（' + en + '）' + (extra ? ' ' + extra : '') };
}

export const propertyLabel = (value: string) => parseProperty(value)?.label ?? value;

const notes: Record<string, string> = {
  finesse: '可選力量或敏捷，命中與傷害須使用同一屬性。',
  versatile: '雙手持用進行近戰攻擊時，改用較高的傷害骰。',
  thrown: '可擲出進行遠程攻擊。超過一般射程時攻擊擲骰具有劣勢，不能超過最大射程。',
  light: '自己的回合以此武器執行攻擊動作後，可用附贈動作以另一把輕型武器額外攻擊一次，傷害只計入負的屬性調整值。',
  heavy: '近戰武器要求力量至少 13，遠程武器要求敏捷至少 13，未達要求時攻擊擲骰具有劣勢。',
  'two-handed': '攻擊時須雙手持用。',
  reach: '以此武器攻擊或決定機會攻擊的觸及範圍時，觸及距離增加 5 呎。',
  ammunition: '每次攻擊消耗一份彈藥。超過一般射程時攻擊擲骰具有劣勢，不能超過最大射程。',
  loading: '每次使用動作、附贈動作或反應射擊時，最多只能發射一發。',
  special: '詳見武器說明。',
};

export function propertyDetail(value: string) {
  const prop = parseProperty(value);
  if (!prop) return value;
  if (prop.key === 'versatile' && prop.detail) {
    return '多用途（Versatile）：雙手持用進行近戰攻擊時，傷害骰改為 ' + prop.detail + '。';
  }
  return [prop.label, notes[prop.key]].filter(Boolean).join('：');
}

// 舊裝備未保存精通。只在顯示時查詢隨站發佈的 SRD 5.2.1 武器表，不寫回角色。
const byName = new Map(weapons.flatMap(w => [[w.nameEn.toLowerCase(), w], [w.name, w]] as const));
function lookup(name: string) {
  return byName.get(name.trim().replace(/\s*\+[1-3]$/, '').toLowerCase());
}

export function weaponInfo(item: Pick<Equipment, 'name' | 'nameEn' | 'properties' | 'damageType' | 'source' | 'catalogRef'>) {
  const row = item.source === 'catalog' || item.catalogRef
    ? lookup(item.nameEn) ?? lookup(item.catalogRef) ?? lookup(item.name)
    : undefined;
  return {
    properties: item.properties.length ? item.properties : row?.properties ?? [],
    damageType: item.damageType || row?.damageType || '',
    mastery: row?.mastery,
    nameEn: row?.nameEn || item.nameEn,
  };
}

export function featureDescription(f: CharacterFeature) {
  if (f.isCustom || !(f.progressionSource === 'mastery' || f.name.startsWith('武器精通'))) return featureText(f);
  const row = lookup(f.nameEn);
  const chunks = f.description.split(/ · |、/);
  const keys = chunks.flatMap(part => {
    const info = masteryInfo(part.match(/^.+（([^）]+)）$/)?.[1] ?? part);
    return info ? [info.en] : [];
  });
  if (!keys.length) return featureText(f);
  const extra = chunks.filter(part => part !== row?.nameEn && !keys.some(k => part === k || part === masteryLabel(k)));
  return [
    row && [row.nameEn, row.damage, damageLabel(row.damageType)].join(' '),
    ...keys.map(masteryDetail),
    ...(row?.properties ?? []).map(propertyDetail),
    ...extra,
  ].filter(Boolean).join('\n');
}
