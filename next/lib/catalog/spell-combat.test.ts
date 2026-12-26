import { describe, expect, it } from 'vitest';
import { combatCatalog, spellCombat } from './spell-combat';
import { CatalogSpell } from './types';
import { spellFromCatalog } from '@/lib/creation/spell-from-catalog';
import { DEMO_CHARACTERS } from '@/lib/demo/characters';
import { Equipment, Progression, Spell } from '@/lib/domain/character';
import { cantripDisplay } from '@/lib/rules/cantrip-damage';
import { spellSummary } from '@/lib/rules/spell-summary';

const cleric = DEMO_CHARACTERS[0];
function legacy(nameEn: string) {
  const row = combatCatalog.find(s => s.nameEn === nameEn)!;
  return Spell.parse({ nameEn, name: row.name, level: row.level });
}
function summary(spell: Spell, c = cleric) {
  const { damage, description } = cantripDisplay(spell, c.level, c);
  return spellSummary(c, spell, damage, description);
}

describe('SRD 5.2 法術戰鬥資料', () => {
  it('全目錄的新快照、只有名稱的舊快照與沒有說明的快照可離線查得相同數值', () => {
    expect(combatCatalog).toHaveLength(339);
    expect(new Set(combatCatalog.map(r => r.id)).size).toBe(combatCatalog.length);
    for (const row of combatCatalog) {
      const old = legacy(row.nameEn);
      const fresh = spellFromCatalog(CatalogSpell.parse({
        id: row.id, name: row.name, eng_name: row.nameEn, level: row.level,
      }));
      expect(spellCombat(old)).toBe(row);
      expect(spellCombat({ ...old, nameEn: '' })).toBe(row);
      expect(spellCombat({ ...fresh, nameEn: '', name: '舊譯' })).toBe(row);
      const actual = summary(old);
      expect(summary(fresh), row.nameEn).toEqual(actual);
      expect(summary({ ...old, nameEn: '' }), row.nameEn).toEqual(actual);
      expect(actual.meta + actual.value).not.toMatch(/undefined|NaN/);
      if (row.attack && row.attack !== 'weapon') expect(actual.meta).toContain('命中 +5');
      if (row.saves || row.check) expect(actual.meta).toContain('DC ' + (row.fixedDc ?? 13));
      if (row.effects) expect(actual.value).not.toBe('');
    }
  });
  it('攻擊、豁免、混合傷害、持續傷害與固定 DC 分別計算', () => {
    expect(summary(legacy('Ice Knife'))).toEqual({ meta: '命中 +5 · 敏捷 DC 13', value: '命中 1d10 穿刺 · 爆炸 2d6 寒冷' });
    expect(summary(legacy('Flame Strike')).value).toBe('5d6 火焰 · 5d6 光耀');
    expect(summary(legacy('Acid Arrow')).value).toContain('延遲 2d4 強酸');
    expect(summary(legacy('Magic Missile'))).toEqual({ meta: '', value: '每發 1d4+1 力場' });
    expect(summary(legacy('Contact Other Plane')).meta).toBe('智力 DC 15');
    expect(summary(legacy('Haste')).meta).toBe('');
    expect(summary(legacy('Bless')).meta).toBe('');
  });
  it('保留舊譯，區分治療、暫時 HP、吸血與真正的傷害', () => {
    expect(summary(Spell.parse({ name: '治療真言', level: 1 })).value).toBe('2d4+3 治療');
    expect(summary(legacy('Mass Cure Wounds')).value).toBe('5d8+3 治療');
    expect(summary(legacy('Prayer of Healing')).value).toBe('2d8 治療');
    expect(summary(legacy('Heal')).value).toBe('70 治療');
    expect(summary(legacy('False Life')).value).toBe('2d4+4 臨時 HP');
    expect(summary(legacy('Vampiric Touch')).value).toContain('傷害的一半 治療');
  });
  it('舊卡缺少 DC 與命中時依施法屬性補算，分開套用裝備加值', () => {
    const c = { ...cleric, spellAttack: 0, spellDc: 0, equipment: [Equipment.parse({
      name: '法器', equipped: true, effects: [
        { kind: 'attackBonus', scope: 'spell', value: 1 }, { kind: 'spellDcBonus', value: 2 },
      ],
    })] };
    expect(summary(legacy('Ice Knife'), c).meta).toBe('命中 +6 · 敏捷 DC 15');
    expect(summary(legacy('Spiritual Weapon'), c).value).toBe('1d8+3 力場');
    expect(summary({ ...legacy('Healing Word'), spellAbility: 'CHA' }, c).value).toBe('2d4-1 治療');
    expect(summary(legacy('Contact Other Plane'), c).meta).toBe('智力 DC 15');
    expect(c.spellDc).toBe(0);
  });
  it('升級採用當下的等級，不把官方數值套給同名自創法術或不同版本', () => {
    const flame = legacy('Sacred Flame');
    expect(summary(flame, { ...cleric, level: 17 }).value).toBe('4d8 光耀');
    expect(summary({ ...flame, homebrewId: 'my', damage: '2d4' })).toEqual({ value: '2d4', meta: '' });
    expect(spellCombat({ ...flame, rulesSource: { source: 'old', edition: '2014' } })).toBeUndefined();
    expect(summary({ ...legacy("Hunter's Mark"), nameEn: "Hunter’s Mark" }).value).toContain('1d6');
  });
});

it('依條文排除舊版殘留的豁免標籤，不把屬性檢定當成豁免', () => {
  expect(summary(legacy('Earthquake')).meta).toBe('敏捷 DC 13');
  expect(summary(legacy('Symbol')).meta).toBe('體質／感知 DC 13');
  expect(summary(legacy('Maze')).meta).toBe('智力檢定 DC 20');
});

it('強效施法只加在相符職業的傷害戲法，重複呈現不疊加', () => {
  const c = { ...cleric, level: 7, progression: Progression.parse({ selections: { 'blessed-strikes': ['Potent Spellcasting'] } }) };
  const flame = legacy('Sacred Flame');
  expect(summary(flame, c).value).toBe('2d8+3 光耀');
  expect(summary(flame, c).value).toBe('2d8+3 光耀');
  expect(summary(legacy('Fire Bolt'), c).value).toBe('2d10 火焰');
});
