import { expect, it } from 'vitest';
import { Spell } from '../domain/character';
import { cantripDisplay } from './cantrip-damage';

const flame = Spell.parse({
  name: '聖焰', nameEn: 'Sacred Flame', level: 0,
  description: '目標必須成功通過一次敏捷豁免檢定，否則受到 1d8 光耀傷害。目標在此豁免中不受半掩蔽與四分之三掩蔽的增益。',
});

it.each([[1, 1], [4, 1], [5, 2], [10, 2], [11, 3], [16, 3], [17, 4], [20, 4]])(
  '聖焰 %i 級卡面與內文同步，保留豁免和掩蔽說明',
  (level, count) => {
    const roll = `${count}d8`;
    expect(cantripDisplay(flame, level)).toEqual({
      damage: roll, description: flame.description.replace('1d8', roll),
    });
    expect(flame.description).toContain('1d8');
  },
);

it('只替換完整傷害骰，保留其他骰和升級表', () => {
  const bolt = Spell.parse({
    name: '火焰箭', nameEn: 'Fire Bolt', level: 0,
    description: '擲 1d20，命中時受到1d10火焰傷害。\n每次增加 1d10（5級 2d10、11級 3d10、17級 4d10）。',
  });
  expect(cantripDisplay(bolt, 11).description).toBe('擲 1d20，命中時受到3d10火焰傷害。\n每次增加 1d10（5級 2d10、11級 3d10、17級 4d10）。');
  const burst = { ...flame, nameEn: 'Sorcerous Burst', description: '造成 1d8 傷害。擲出 8 時再擲 1d8。' };
  expect(cantripDisplay(burst, 5).description).toBe('造成 2d8 傷害。擲出 8 時再擲 1d8。');
});

it('魔能爆每道獨立攻擊，多道可分配目標', () => {
  const blast = Spell.parse({ name: '魔能爆', nameEn: 'Eldritch Blast', level: 0, description: '射出一道射線。' });
  expect(cantripDisplay(blast, 1).description).not.toContain('不同目標');
  const display = cantripDisplay(blast, 5);
  expect(display.damage).toBe('2 道 × 1d10');
  expect(display.description).toContain('射出 2 道射線');
  expect(display.description).toContain('不同目標');
  expect(display.description).toContain('命中時造成 1d10 力場傷害');
  expect(blast.description).toBe('射出一道射線。');
});

it('同名自創法術、有環法術與非成長戲法保留原文', () => {
  for (const spell of [{ ...flame, homebrewId: 'own' }, { ...flame, level: 1 }, { ...flame, nameEn: 'Other' }]) {
    expect(cantripDisplay(spell, 20)).toEqual({ damage: spell.damage, description: spell.description });
  }
});
