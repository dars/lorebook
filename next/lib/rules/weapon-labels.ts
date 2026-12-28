import type { CharacterFeature } from '@/lib/domain/character';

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

export function featureDescription(f: CharacterFeature) {
  if (f.isCustom || !(f.progressionSource === 'mastery' || f.name.startsWith('武器精通'))) return f.description;
  return f.description.split(/( · |、)/).map(masteryLabel).join('');
}

const properties = new Map(Object.entries({
  finesse: '靈巧', versatile: '多用途', thrown: '投擲', light: '輕型', heavy: '重型',
  'two-handed': '雙手', reach: '觸及', ammunition: '彈藥', loading: '裝填',
  special: '特殊', range: '射程', reload: '再裝填', burst: '連發',
}));

export function propertyLabel(value: string) {
  const match = /^([a-z-]+|two handed)(\s*\(.*\))?$/i.exec(value.trim());
  if (!match) return value;
  const key = match[1].toLowerCase().replace(' ', '-');
  const cn = properties.get(key);
  if (!cn) return value;
  const en = key[0].toUpperCase() + key.slice(1);
  const detail = match[2]?.trim().slice(1, -1).replace(/^range\s+/i, '');
  const extra = detail && (key === 'thrown' || key === 'ammunition') ? '射程 ' + detail + ' 呎' : detail;
  return cn + '（' + en + '）' + (extra ? ' ' + extra : '');
}
