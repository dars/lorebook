import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const script = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
const origin = 'https://lorebook.test';

// 直接執行瀏覽器會載入的腳本，避免測試另寫一套路由判斷。
function dispatch(path: string, mode: 'navigate' | 'cors', headers = {}) {
  type Handler = (event: { request: object; respondWith: (response: Promise<Response>) => void }) => void;
  const handlers = new Map<string, Handler>();
  const open = vi.fn(async () => ({ match: async () => new Response('舊快取') }));
  runInNewContext(script, {
    URL, Response, Headers,
    self: {
      location: new URL('/sw.js?v=test', origin),
      addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
      clients: { matchAll: async () => [] },
    },
    caches: { open },
    fetch: async () => { throw new Error('離線'); },
  });
  const request = { method: 'GET', url: origin + path, mode, headers: new Headers(headers) };
  const respondWith = vi.fn();
  handlers.get('fetch')!({ request, respondWith });
  return { open, respondWith };
}

describe.each(['/h/example', '/v/example'])('分享檢視 %s', (path) => {
  it.each([
    ['navigate', '?from=qr', {}],
    ['cors', '', { RSC: '1' }],
    ['cors', '?_rsc=test', {}],
  ] as const)('不攔截 %s %s，即使舊版已快取', (mode, query, headers) => {
    const { open, respondWith } = dispatch(path + query, mode, headers);
    expect(respondWith).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});

it.each(['/catalog/spells', '/catalog/items'])('%s 離線時仍可讀公開快取', async (path) => {
  const { open, respondWith } = dispatch(path, 'navigate');
  expect(open).toHaveBeenCalledWith('lorebook-public-test');
  const response: Response = await respondWith.mock.calls[0][0];
  expect(await response.text()).toBe('舊快取');
});
