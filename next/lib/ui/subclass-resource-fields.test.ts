import { Children, createElement, isValidElement, type ReactNode, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SubclassResourceFields } from '@/components/subclasses/subclass-resource-fields';
import { SubclassEditor } from '@/components/subclasses/subclass-editor';
import { LimitedUseFields } from '@/components/homebrew/limited-use-fields';
import { CustomSubclass, type SubclassFeature } from '@/lib/subclasses/types';
import type { LimitedUse } from '@/lib/homebrew/limited-use';

const nodes = (tree: ReactNode): ReactElement<Record<string, unknown>>[] => Children.toArray(tree).flatMap(child =>
  isValidElement<Record<string, unknown>>(child) ? [child, ...nodes(child.props.children as ReactNode)] : [],
);
const feature = (): SubclassFeature => ({ level: 3, name: '使用者能力', description: '', limitedUse: { uses: 'spellcasting', ability: 'WIS', recovery: 'long' } });
const setup = () => {
  let value = feature();
  const tree = () => SubclassResourceFields({ feature: value, levels: [3, 6, 17], classEn: 'Cleric', onChange: patch => { value = { ...value, ...patch }; } });
  return { tree, value: () => value };
};
const click = (tree: ReactNode, text: string) => {
  const button = nodes(tree).find(node => node.type === 'button' && node.props.children === text);
  expect(button, text).toBeDefined();
  (button!.props.onClick as () => void)();
};

describe('自訂子職資源升級編輯器', () => {
  it('新增沿用原公式、編輯新恢復時機、移除設定；原能力保持不變', () => {
    const form = setup();
    click(form.tree(), '＋新增高等級資源設定');
    expect(form.value().resourceUpgrades).toEqual([{ level: 6, limitedUse: feature().limitedUse }]);
    const fields = nodes(form.tree()).filter(node => node.type === LimitedUseFields);
    (fields[1].props.onChange as (use: LimitedUse) => void)({ ...feature().limitedUse!, recovery: 'short' });
    expect(form.value().limitedUse?.recovery).toBe('long');
    expect(form.value().resourceUpgrades![0].limitedUse.recovery).toBe('short');
    click(form.tree(), '移除資源升級');
    expect(form.value().resourceUpgrades).toEqual([]);
  });

  it('只列出未使用的較高等級，變更等級與切換共用池不殘留升級設定', () => {
    const form = setup();
    click(form.tree(), '＋新增高等級資源設定');
    const select = nodes(form.tree()).find(node => node.type === 'select' && String(node.props['aria-label']).includes('生效等級'))!;
    expect(nodes(select).filter(node => node.type === 'option').map(node => node.props.value)).toEqual([6, 17]);
    (select.props.onChange as (event: { target: { value: string } }) => void)({ target: { value: '17' } });
    expect(form.value().resourceUpgrades![0].level).toBe(17);
    click(form.tree(), '＋新增高等級資源設定');
    expect(form.value().resourceUpgrades?.map(u => u.level)).toEqual([17, 6]);
    expect(renderToStaticMarkup(form.tree())).not.toContain('＋新增高等級資源設定');
    const mode = nodes(form.tree()).find(node => node.props['aria-label'] === '3 級特性使用次數')!;
    (mode.props.onChange as (event: { target: { value: string } }) => void)({ target: { value: 'channel' } });
    expect(form.value()).toMatchObject({ sharedResource: 'Channel Divinity' });
    expect(form.value().limitedUse).toBeUndefined();
    expect(form.value().resourceUpgrades).toBeUndefined();
    expect(renderToStaticMarkup(form.tree())).toContain('短休恢復 1 次');
  });

  it('整份表單可呈現保存後的升級設定，未提供設定不會預填', () => {
    const value = CustomSubclass.parse({ id: 'test', name: '使用者領域', classEn: 'Cleric', levels: [3, 6, 17], features: [feature()] });
    const render = () => renderToStaticMarkup(createElement(SubclassEditor, { value, onChange: () => {} }));
    expect(render()).not.toContain('6 級資源升級');
    value.features[0].resourceUpgrades = [{ level: 6, limitedUse: { ...feature().limitedUse!, recovery: 'short' } }];
    const html = render();
    expect(html).toContain('6 級資源升級');
    expect(html).toContain('沿用同一資源池，保留已消耗次數');
    expect(html).toContain('使用者能力資源升級 1 生效等級');
  });
});
