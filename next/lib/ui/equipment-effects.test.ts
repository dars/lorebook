import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Character, Equipment } from '@/lib/domain/character';
import { InventoryTab, SpellsTab } from '@/components/character/tabs/rest-tabs';
import { AbilitiesTab } from '@/components/character/tabs/abilities-tab';
import { CharacterPrintSheet } from '@/components/character/character-print-sheet';
import { ItemEditor } from '@/components/character/editors/item-editor';

const fixture = () => Character.parse({ id: 'ui', name: '測試角色', proficiencyBonus: 2,
  abilityScores: Object.fromEntries(['str', 'dex', 'con', 'int_', 'wis', 'cha'].map(key => [key, { score: 14, modifier: 2, proficientSave: true }])),
  skills: [{ name: '運動', nameEn: 'Athletics', abilityType: 'STR', modifier: 4, proficient: true }],
  equipment: [Equipment.parse({ name: '食人魔力量護手', itemType: 'gear', equipped: true, requiresAttunement: true, attuned: true, effects: [{ kind: 'abilityFloor', ability: 'str', value: 19 }] })],
});

const printedAbility = (html: string, key: 'str' | 'dex') =>
  html.split(`data-print-ability="${key}"`)[1].split('data-print-ability=')[0];

describe('裝備效果呈現', () => {
  it('一般裝備有明確穿戴入口，唯讀版本只有狀態與效果', () => {
    const c = fixture();
    const html = renderToStaticMarkup(createElement(InventoryTab, { c, onToggleEquipped: () => {} }));
    expect(html).toContain('aria-label="卸下 食人魔力量護手"');
    expect(html).toContain('力量至少 19');
    expect(html).toContain('已同調');
    const readOnly = renderToStaticMarkup(createElement(InventoryTab, { c }));
    expect(readOnly).not.toContain('aria-label="卸下');
    expect(readOnly).toContain('力量至少 19');
  });
  it('屬性與列印均顯示有效數值、基礎值及來源', () => {
    const c = fixture();
    const html = renderToStaticMarkup(createElement(AbilitiesTab, { c }));
    expect(html).toContain('基礎 14');
    expect(html).toContain('食人魔力量護手');
    expect(html).toContain('+6');
    const printed = renderToStaticMarkup(createElement(CharacterPrintSheet, { c }));
    expect(printedAbility(printed, 'str')).toContain('屬性值 <b>19</b>');
    expect(printed).toContain('力量：基礎 14');
    expect(printed).toContain('力量至少 19');
    expect(printed).toContain('<td>+6</td>');
  });
  it('物品編輯只設定可裝備與同調，實際穿戴留在清單', () => {
    const initial = fixture().equipment[0];
    const render = () => renderToStaticMarkup(createElement(ItemEditor, { open: true, initial, onClose: () => {}, onSave: () => {} }));
    const html = render();
    expect(html).toContain('可裝備');
    expect(html).not.toContain('已裝備／穿戴');
    expect(html).toContain('需要同調');
    expect(html).toContain('效果 1 數值');
    initial.itemType = 'consumable';
    expect(render()).not.toContain('可裝備');
  });

  it('設定所有豁免後，屬性頁與列印顯示相同有效豁免；編輯器保留效果', () => {
    const c = fixture(); c.abilityScores.dex.proficientSave = false;
    c.equipment.push(Equipment.parse({ name: '自訂披風', equipped: true, effects: [{ kind: 'acBonus', value: 1 }, { kind: 'saveBonus', ability: 'all', value: 1 }] }));
    const html = renderToStaticMarkup(createElement(AbilitiesTab, { c }));
    expect(html).toMatch(/力量豁免<\/span><span[^>]*>\+7<\/span>/);
    expect(html).toMatch(/敏捷豁免<\/span><span[^>]*>\+3<\/span>/);
    const printed = renderToStaticMarkup(createElement(CharacterPrintSheet, { c }));
    expect(printedAbility(printed, 'str')).toContain('● 豁免 <b>+7</b>');
    expect(printedAbility(printed, 'dex')).toContain('○ 豁免 <b>+3</b>');
    expect(printed).toContain('所有豁免 +1');
    const editor = renderToStaticMarkup(createElement(ItemEditor, { open: true, initial: c.equipment[1], onClose: () => {}, onSave: () => {} }));
    expect(editor).toContain('value="saveBonus" selected=""');
    expect(editor).toContain('value="all" selected=""');
  });

  it.each([1, 2, 3])('設定法術命中與 DC +%i 後，法術頁與列印皆顯示加值', value => {
    const c = fixture(); c.spellcastingAbility = 'WIS'; c.spellAttack = 4; c.spellDc = 12;
    c.equipment = [Equipment.parse({ name: '自訂法器', equipped: true, effects: [{ kind: 'attackBonus', scope: 'spell', value }, { kind: 'spellDcBonus', value }] })];
    const html = renderToStaticMarkup(createElement(SpellsTab, { c }));
    expect(html).toMatch(new RegExp(`SAVE DC</span><span[^>]*>${12 + value}</span>`));
    expect(html).toMatch(new RegExp(`ATTACK</span><span[^>]*>\\+${4 + value}</span>`));
    const printed = renderToStaticMarkup(createElement(CharacterPrintSheet, { c }));
    expect(printed).toContain(`法術 DC ${12 + value} · 命中 +${4 + value}`);
  });

  it('裝備次數可編輯並獨立顯示，未同調時停用消耗，分享檢視沒有控制項', () => {
    const c = fixture(); c.equipment[0].resources = [{ name: '額外使用', current: 1, max: 1, recovery: 'long' }, { name: '黎明使用', current: 0, max: 1, recovery: 'manual' }];
    const render = () => renderToStaticMarkup(createElement(InventoryTab, { c, onAdjustEquipmentResource: () => {} }));
    expect(render()).toContain('額外使用 · 1 / 1');
    expect(render()).toContain('長休回復');
    expect(render()).toContain('手動回復（例如黎明）');
    expect(render()).toMatch(/aria-label="消耗 食人魔力量護手 額外使用" class=/);
    c.equipment[0].attuned = false;
    expect(render()).toMatch(/aria-label="消耗 食人魔力量護手 額外使用" disabled=""/);
    const readonly = renderToStaticMarkup(createElement(InventoryTab, { c }));
    expect(readonly).toContain('額外使用 · 1 / 1');
    expect(readonly).not.toContain('aria-label="消耗');
    expect(readonly).not.toContain('aria-label="回復');
    const editor = renderToStaticMarkup(createElement(ItemEditor, { open: true, initial: c.equipment[0], onClose: () => {}, onSave: () => {} }));
    expect(editor).toContain('裝備獨立次數');
    expect(editor).toContain('value="額外使用"');
    expect(editor).toContain('value="manual" selected=""');
    const printed = renderToStaticMarkup(createElement(CharacterPrintSheet, { c }));
    expect(printed).toContain('額外使用：起始 1 / 1 · 長休回復');
    expect(printed).toContain('黎明使用：起始 0 / 1 · 手動回復（例如黎明）');
  });
});


describe('普通物品裝備入口', () => {
  it('只替可裝備的物品顯示穿戴按鈕', () => {
    const c = fixture();
    c.equipment = [Equipment.parse({ name: '繩索', equippable: false }), Equipment.parse({ name: '護手', equippable: true })];
    const html = renderToStaticMarkup(createElement(InventoryTab, { c, onToggleEquipped: () => {} }));
    expect(html).not.toContain('aria-label="裝備 繩索"');
    expect(html).toContain('aria-label="裝備 護手"');
  });
});
