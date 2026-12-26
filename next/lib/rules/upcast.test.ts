import { expect, it } from 'vitest';
import { combatCatalog, spellCombat } from '@/lib/catalog/spell-combat';
import { DEMO_CHARACTERS } from '@/lib/demo/characters';
import { Spell } from '@/lib/domain/character';
import { previewAt, previewSlots } from './upcast';

const c = DEMO_CHARACTERS[0];
const byName = (name: string) => combatCatalog.find(r => r.nameEn === name)!;
function value(name: string, level: number) {
  const row = byName(name);
  return previewAt(c, Spell.parse(row), row, level)?.value;
}

it('所有 SRD 升環公式從最低環到九環都有結果', () => {
  const rows = combatCatalog.filter(r => value(r.nameEn, r.level));
  expect(rows).toHaveLength(109);
  for (const row of rows) {
    expect(row.level).toBeGreaterThan(0);
    for (let l = row.level; l <= 9; l++) {
      expect(value(row.nameEn, l)).toMatch(/^(?!.*(?:undefined|NaN)).+$/);
    }
    expect(value(row.nameEn, 9)).not.toEqual(value(row.nameEn, row.level));
  }
});

it('舊角色只剩中文名稱仍可升環，保留用完的法術位且不修改快照', () => {
  const spell = Spell.parse({ name: '治療真言', level: 1 });
  const row = spellCombat(spell)!;
  const character = { ...c, spells: [spell], spellSlots: [
    { level: 3, total: 2, used: 2 }, { level: 2, total: 0, used: 0 }, { level: 1, total: 4, used: 1 },
  ] };
  const before = structuredClone(character);
  expect(previewSlots(character, row).map(s => s.level)).toEqual([1, 3]);
  expect(previewAt(character, spell, row, 3)?.value).toBe('6d4+3 治療');
  expect(previewAt(character, { ...spell, spellAbility: 'CHA' }, row, 3)?.value).toBe('6d4-1 治療');
  expect(previewAt(character, spell, row, 3)?.breakdown).toContain('2d4 ＋ 4d4 · 施法調整值 +3');
  expect(character).toEqual(before);
  expect(previewSlots(character, spellCombat({ ...spell, homebrewId: 'custom' }))).toEqual([]);
  expect(previewSlots(character, byName('Shield'))).toEqual([]);
  expect(previewSlots(character, byName('Fireball')).map(s => s.level)).toEqual([3]);
});

it('升環只調整指定段落、固定值或投射物數量', () => {
  expect(value('Ice Knife', 3)).toMatch(/1d10.*4d6/);
  expect(value('Ice Storm', 5)).toMatch(/3d10.*4d6/);
  expect(value('Wall of Ice', 7)).toMatch(/12d6.*6d6/);
  expect(value('Disintegrate', 8)).toContain('16d6+40');
  expect(value('Heal', 8)).toContain('90 HP');
  expect(value('Cure Wounds', 4)).toContain('8d8+3');
  expect(value('Scorching Ray', 4)).toContain('5 道 · 每道 2d6');
  expect(value('Magic Missile', 2)).toContain('4 發 · 每發 1d4+1');
  expect(value('Fireball', 2)).toBeUndefined();
});

it('目標數、專注、持續時間、召喚物依環級變化', () => {
  expect(value('Bless', 3)).toContain('5 個目標');
  expect(value('Bestow Curse', 5)).toContain('無需專注');
  expect(value('Hex', 2)).toContain('4 小時');
  expect(value("Hunter's Mark", 2)).toContain('1 小時');
  expect(value('Summon Dragon', 6)).toMatch(/AC 20.*HP 60.*3 次.*1d6\+10/);
});
