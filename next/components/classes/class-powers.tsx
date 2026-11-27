'use client';
import { useState } from 'react';
import type { Character } from '@/lib/domain/character';
import { useCharacterStore } from '@/lib/state/character-store';
export function ClassPowers({ c }: { c: Character }) {
  const [message, setMessage] = useState(''); const def = c.customClass; if (!def) return null;
  return <div className="space-y-2">{def.features.filter(f => f.level <= c.level && f.resourceId).map(f => {
    const key = `custom-class-resource:${def.id}:${f.resourceId}`, r = c.resources.find(r => r.nameEn === key);
    return <details key={f.id} className="rounded-card border border-border bg-surface-1 p-3"><summary className="min-h-11 cursor-pointer text-gold">{f.name} · {r?.current ?? 0}/{r?.max ?? 0}</summary><p className="whitespace-pre-wrap text-text-secondary">{f.description}</p><button className="min-h-11 text-gold" disabled={!r || r.current < 1} onClick={() => { try { useCharacterStore.getState().update(current => { if (current.id !== c.id || current.customClass?.id !== def.id) throw Error('角色已切換，請重新開啟。'); const resource = current.resources.find(r => r.nameEn === key); if (!resource || resource.current < 1) throw Error('剩餘次數不足。'); return { ...current, resources: current.resources.map(r => r === resource ? { ...r, current: r.current - 1 } : r) }; }); setMessage(`已使用${f.name}，消耗 1 次${r?.name}。`); } catch (e) { setMessage((e as Error).message); } }}>使用 · 消耗 1 次{r?.name}</button></details>;
  })}{message && <p role="status" className="text-gold">{message}</p>}</div>;
}
