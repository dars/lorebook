import { afterEach, expect, it, vi } from 'vitest';
import { isValidElement } from 'react';
import { CreateWizard } from '@/components/creation/create-wizard';
import { BACKGROUNDS, CLASSES, SPECIES } from '@/lib/creation/data';

const create = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
vi.mock('@/lib/creation/actions', () => ({ createCharacter: create }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

// Node 測試沒有 DOM，只執行精靈本身的 hooks，透過按鈕事件推進草稿。
let slots: unknown[] = [];
let index = 0;
function slot<T>(init: T) {
  const i = index++;
  if (!(i in slots)) slots[i] = typeof init === 'function' ? init() : init;
  return [slots[i], (value: T) => { slots[i] = value; }] as const;
}
vi.mock('react', async original => ({
  ...await original<typeof import('react')>(),
  useState: (init: unknown) => slot(init),
  useRef: (current: unknown) => slot({ current })[0],
  useEffect: (effect: () => void) => effect(),
  useSyncExternalStore: (_: unknown, read: () => unknown) => read(),
}));
type Button = { children: unknown; disabled?: boolean; onClick: () => Promise<void> };
function find(node: unknown, label: string): Button | undefined {
  if (Array.isArray(node)) return node.map(n => find(n, label)).find(Boolean);
  if (!isValidElement<Button>(node)) return;
  if (node.type === 'button' && node.props.children === label) return node.props;
  return find(node.props.children, label);
}
function button(label: string) {
  index = 0;
  const result = find(CreateWizard({ spells: [] }), label);
  expect(result).toBeDefined();
  expect(result?.disabled).toBeFalsy();
  return result!.onClick;
}
afterEach(() => vi.unstubAllGlobals());

it('恢復建角草稿後連點只送一次，斷線重開沿用原 ID，成功先清稿再導頁', async () => {
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', new EventTarget());
  let raw: string | null = JSON.stringify({
    characterId: 'draft-id', step: 6, name: '測試', alignment: '', choices: {}, deferChoices: true,
    speciesCn: SPECIES[0].cn, classCn: CLASSES[0].cn, bgCn: BACKGROUNDS[0].cn,
    base: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 }, bonusMode: '1/1/1',
    method: 'array', classSkills: [], speciesSkills: [], selCantrips: [], selSpells: [],
  });
  vi.stubGlobal('sessionStorage', {
    getItem: () => raw,
    setItem: (_: string, value: string) => { raw = value; },
    removeItem: () => { raw = null; },
  });
  create.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ error: null });
  replace.mockImplementation(() => expect(raw).toBeNull());
  await button('繼續填寫')();
  const send = button('建立角色');
  await Promise.all([send(), send()]);
  expect(create).toHaveBeenCalledTimes(1);
  expect(replace).not.toHaveBeenCalled();
  expect(JSON.parse(raw!).characterId).toBe('draft-id');
  slots = [];
  await button('繼續填寫')();
  await button('建立角色')();
  expect(create.mock.calls.map(([c]) => c.id)).toEqual(['draft-id', 'draft-id']);
  expect(replace).toHaveBeenCalledWith('/main/character');
  index = 0;
  CreateWizard({ spells: [] });
  expect(raw).toBeNull();
});
