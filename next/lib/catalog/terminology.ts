import terms from './terms.json';
import itemNames from './item-references.json';
import { skillLabel } from '../rules/skill-label';
import { CONDITIONS } from '../rules/conditions';
import { skills } from '../creation/creation-data.json';

// 英文識別字不改。每列第一項為顯示名稱，其餘僅供辨識已發行版本。
export const abilityScoreImprovement = terms['Ability Score Improvement'][0];
const names = new Map(Object.entries(terms));
export function termName(en: string, name: string) {
  const row = names.get(en);
  return row?.includes(name) ? row[0] : name;
}

export function searchTerms(en: string | null) {
  return en ? names.get(en)?.join(' ') ?? '' : '';
}

export function catalogName<T extends { name: string; eng_name: string | null }>(row: T): T {
  const name = termName(row.eng_name ?? '', row.name);
  return name === row.name ? row : { ...row, name };
}

const items = new Map(Object.entries(itemNames));
items.set('Spell Scroll', '法術卷軸');
const rules = new Map(Object.entries({
  Advantage: '優勢', 'Long Jump': '跳遠', Utilize: '使用',
}));

// 分開查找，避免把 Shield（盾牌）誤當成法術「護盾術」。
export function referenceLabel(tag: string, en: string, display: string) {
  switch (tag) {
    case 'skill': return skillLabel(skills.find(s => s.nameEn === en)?.name ?? display);
    case 'hazard': return en === 'extreme cold' ? '極端寒冷' : display;
    case 'item': return items.get(en) ?? termName(en, display);
    case 'spell': return termName(en, display);
    case 'condition': return CONDITIONS.find(c => c.nameEn === en)?.name ?? display;
    case 'action':
    case 'variantrule': return rules.get(en) ?? display;
    default: return display;
  }
}

// 舊目錄內文已攤平成純文字，僅對原版規則套用，勿用於筆記或自創內容。
// 短詞不能直接替換（例如「戟」會命中「三叉戟」）。
const phrases = new Map<string, string>();
for (const [name, ...aliases] of names.values()) {
  for (const alias of aliases) if (alias.length >= 3) phrases.set(alias, name);
}
const pattern = new RegExp([...phrases.keys()].sort((a,b) => b.length-a.length).join('|'), 'g');
export function ruleText(text: string) {
  return text.replace(pattern, word => phrases.get(word)!)
    .replaceAll('|feats.html', '')
    .replaceAll('category=FS', '戰鬥風格專長').replaceAll('class=Cleric', '牧師法術清單')
    .replaceAll('type=simple weapon;martial weapon', '簡易武器或軍用武器')
    .replaceAll('type=simple weapon', '簡易武器').replaceAll('type=martial weapon', '軍用武器')
    .replaceAll('type=Heavy Armor', '重甲')
    .replaceAll('Push|XPHB|推撞', '推撞').replaceAll('Sap|XPHB|削弱', '弱化').replaceAll('Slow|XPHB|減速', '遲滯')
    .replaceAll('2h|XPHB|雙手', '雙手').replaceAll('V|XPHB|泛用', '多用途').replaceAll('L|XPHB|輕型', '輕型')
    .replaceAll('感知（感知', '感知（察覺').replaceAll('被動感知', '被動察覺')
    .replaceAll('威嚇、感知、隱匿', '威嚇、察覺、隱匿')
    .replaceAll('使用戟與連枷', '使用斧槍與連枷')
    .replaceAll('武藝骰', '武術骰').replaceAll('光輝傷害', '光耀傷害')
    .replaceAll('掩蔽', '掩護').replace(/(\d)\s*尺/g, '$1 呎')
    .replaceAll('立方尺', '立方呎').replaceAll('平方尺', '平方呎')
    .replace(/([一-鿿]{2,})（\1）/g, '$1');
}
