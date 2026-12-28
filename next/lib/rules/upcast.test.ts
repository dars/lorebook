import { expect, it } from 'vitest';
import { combatCatalog, spellCombat } from '@/lib/catalog/spell-combat';
import { DEMO_CHARACTERS } from '@/lib/demo/characters';
import { Spell } from '@/lib/domain/character';
import { customPreviewRow, previewAt, previewSlots } from './upcast';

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

it('舊自創法術只借用同名同環的試算公式，保留角色儲存的內容與剩餘格數', () => {
  const character = { ...c, spellSlots: [{ level: 4, total: 1, used: 1 }] };
  const snapshots = [
    { name: '火球術', nameEn: '  FIREBALL ', level: 3, description: '自訂範圍，受到8d6點火焰傷害。', range: '90 呎' },
    { name: '燃燒之手', level: 1, description: '受到3d6點火焰傷害。', upgrade: '每高一環傷害提升1d6' },
    { name: '灼熱射線', nameEn: 'Scorching Ray', level: 2, description: '每道 2d6 點火焰傷害', upgrade: '每環多一道射線' },
    { name: '治療真言', level: 1, spellAbility: 'CHA', damage: '2d4', damageType: 'healing' },
  ].map((s, i) => Spell.parse({ ...s, homebrewId: 'custom-' + i, castingTime: '自訂動作' }));
  const before = structuredClone({ character, snapshots });
  const values = snapshots.map(spell => {
    const row = customPreviewRow(spell)!;
    expect(spellCombat(spell)).toBeUndefined();
    expect(previewSlots(character, row)).toEqual(character.spellSlots);
    return previewAt(character, spell, row, 4)?.value;
  });
  expect(values).toEqual(['9d6 火焰', '6d6 火焰', '5 道 · 每道 2d6 火焰', '8d4-1 治療']);
  expect({ character, snapshots }).toEqual(before);
});

it('自創法術名稱、版本、環級、傷害或升環公式衝突時不帶入 SRD 數值', () => {
  const spell = Spell.parse({ homebrewId: 'mine', name: '火球術', nameEn: 'Fireball', level: 3 });
  for (const edit of [
    { nameEn: 'My Fireball' }, { name: '燃燒之手' }, { level: 2 }, { level: 0 },
    { rulesSource: { edition: '2014', source: 'custom' } },
    { damage: '8d6+5' }, { damageType: 'cold' }, { description: '造成8d6寒冷傷害' },
    { description: '造成 12d6 點火焰傷害' }, { upgrade: '每環多 2d6' },
    { description: '8d6 火焰傷害。升環增加 1d10。' }, { upgrade: '不可升環' },
  ]) expect(customPreviewRow({ ...spell, ...edit })).toBeUndefined();
});
