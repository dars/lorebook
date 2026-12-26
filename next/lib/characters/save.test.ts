import { createClient } from '@supabase/supabase-js';
import { beforeEach, expect, it, vi } from 'vitest';
import { createCharacter } from '@/lib/creation/actions';
import { Character } from '@/lib/domain/character';
import { flushCharacterChanges } from '@/lib/state/sync';
import { useCharacterStore } from '@/lib/state/character-store';
import { updateCharacter } from './actions';

const select = vi.hoisted(() => vi.fn());
vi.mock('./current', () => ({ setCurrentCharacterId: select }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: () => client }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => client }));

// 讓 Supabase SDK 實際組出請求，在 HTTP 邊界模擬複合主鍵與更新條件。
const rows = new Map<string, Character>();
const methods: string[] = [];
let deleted = false;
const client = createClient('https://test.invalid', 'test', {
  global: { fetch: async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? 'GET';
    methods.push(method);
    const body = JSON.parse(String(init?.body ?? '{}'));
    if (method === 'POST') {
      const key = body.user_id + '/' + body.id;
      if (rows.has(key)) return Response.json({ code: '23505', message: 'duplicate' }, { status: 409 });
      rows.set(key, body.data);
      return new Response(null, { status: 201 });
    }
    const q = url.searchParams;
    const key = q.get('user_id')?.slice(3) + '/' + q.get('id')?.slice(3);
    const row = rows.get(key);
    if (!row || (deleted && q.get('deleted_at') === 'is.null')) return Response.json([]);
    if (method === 'PATCH') rows.set(key, body.data);
    return Response.json([{ id: row.id }]);
  } },
});
vi.spyOn(client.auth, 'getUser').mockResolvedValue({ data: { user: { id: 'owner' } }, error: null } as Awaited<ReturnType<typeof client.auth.getUser>>);
const card = Character.parse({ id: 'original', name: '測試', level: 1,
  abilityScores: Object.fromEntries(['str','dex','con','int_','wis','cha'].map(k => [k, { score: 10, modifier: 0 }])) });

beforeEach(() => {
  rows.clear();
  methods.length = 0;
  deleted = false;
  useCharacterStore.getState().clear();
  select.mockReset();
});

it('寫入後回應中斷，重送同一份草稿不覆蓋原角色，也容許另建同名角色', async () => {
  select.mockRejectedValueOnce(new Error('offline'));
  await expect(createCharacter(card)).rejects.toThrow('offline');
  rows.set('owner/original', { ...card, name: '後續編輯' });
  expect(await createCharacter(card)).toEqual({ error: null });
  expect(select).toHaveBeenLastCalledWith(card.id);
  expect(rows.size).toBe(1);
  expect(rows.get('owner/original')?.name).toBe('後續編輯');
  await createCharacter({ ...card, id: 'another' });
  expect(rows.size).toBe(2);
});

it('連續編輯與重送相同升級都只更新原卡', async () => {
  rows.set('owner/original', card);
  useCharacterStore.getState().load(card);
  for (const name of ['第一次', '第二次']) {
    useCharacterStore.getState().update(c => ({ ...c, name }));
    expect(await flushCharacterChanges()).toBeNull();
    expect(rows.get('owner/original')?.name).toBe(name);
  }
  const upgraded = { ...card, level: 2 };
  for (let i = 0; i < 2; i++) expect(await updateCharacter(upgraded)).toEqual({ error: null });
  expect(methods).toEqual(['PATCH', 'PATCH', 'PATCH', 'PATCH']);
  expect(rows.size).toBe(1);
  expect(rows.get('owner/original')?.level).toBe(2);
});

it.each([true, false])('原卡已刪除或不屬於目前帳號時保留編輯，禁止另建（已刪除 %s）', async removed => {
  deleted = removed;
  rows.set(removed ? 'owner/original' : 'other/original', card);
  useCharacterStore.getState().load(card);
  useCharacterStore.getState().update(c => ({ ...c, name: '改名' }));
  expect(await flushCharacterChanges()).toBeTruthy();
  expect(useCharacterStore.getState().dirty).toBe(true);
  expect((await updateCharacter({ ...card, level: 2 })).error).toBeTruthy();
  expect(methods).toEqual(['PATCH', 'PATCH']);
  expect([...rows.values()]).toEqual([card]);
  if (removed) {
    expect((await createCharacter(card)).error).toBeTruthy();
    expect(select).not.toHaveBeenCalled();
  }
});
