import type { Spell } from '@/lib/domain/character';
import rows from './spell-combat.json';

export type SpellEffect = {
  kind: 'damage' | 'heal' | 'temporary' | 'special';
  roll: string;
  label?: string;
  modifier?: boolean;
  types?: string[];
};

export type SpellCombat = {
  id: string;
  name: string;
  nameEn: string;
  level: number;
  attack?: 'melee' | 'ranged' | 'weapon';
  saves?: string[];
  check?: string;
  fixedDc?: number;
  potentClass?: 'Cleric' | 'Druid';
  effects?: SpellEffect[];
};

// SRD 5.2 的最低環資料隨前端發佈。舊角色和離線角色不必連資料庫或重存快照。
export const combatCatalog = rows as SpellCombat[];
const normalize = (s: string) => s.trim().toLowerCase().replace(/[’‘]/g, "'");
const ids = new Map(combatCatalog.map(row => [row.id, row]));
const english = new Map(combatCatalog.map(row => [normalize(row.nameEn), row]));
const chinese = new Map(combatCatalog.map(row => [row.name, row]));

// 舊中文譯名只在沒有英文名和內容庫 ID 時採用。
for (const [alias, nameEn] of [
  ['至聖斬', 'Divine Smite'],
  ['治療真言', 'Healing Word'], ['群體治療真言', 'Mass Healing Word'],
  ['治癒傷勢', 'Cure Wounds'], ['聖火術', 'Sacred Flame'],
]) {
  const row = english.get(normalize(nameEn));
  if (row && !chinese.has(alias)) chinese.set(alias, row);
}

// 自創法術只比對試算來源，不改變原本的戰鬥摘要、授予來源或法術身分。
export function matchingCustomSpell(spell: Spell) {
  if (!spell.homebrewId || spell.level < 1) return;
  const source = spell.rulesSource;
  if (source?.edition && source.edition !== '2024') return;
  const en = normalize(spell.nameEn).replace(/\s+/g, ' ');
  const name = spell.name.trim();
  const translated = chinese.get(name);
  const row = en ? english.get(en) : translated ?? english.get(normalize(name));
  if (!row || row.level !== spell.level || (translated && translated !== row)) return;
  if (source?.catalogId && source.catalogId !== row.id) return;
  return row;
}

export function spellCombat(spell: Pick<Spell, 'name' | 'nameEn' | 'level' | 'rulesSource' | 'homebrewId'>) {
  if (spell.homebrewId || (spell.rulesSource?.edition && spell.rulesSource.edition !== '2024')) return;
  const id = spell.rulesSource?.catalogId;
  const row = (id && ids.get(id)) ||
    (spell.nameEn.trim() ? english.get(normalize(spell.nameEn)) : chinese.get(spell.name.trim()));
  return row?.level === spell.level ? row : undefined;
}
