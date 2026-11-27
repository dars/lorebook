'use client';

import { useState } from 'react';
import type { Character } from '@/lib/domain/character';
import { useCharacterStore } from '@/lib/state/character-store';
import { spendSubclassFeature, subclassFeatureResource } from '@/lib/rules/subclass-resources';

export const subclassPowerFeatures = (c: Character) => c.customSubclass?.features.map((f, index) => ({ f, index }))
  .filter(({ f }) => f.level <= c.level && f.name.trim() && (f.sharedResource || f.classResourceId || f.limitedUse)) ?? [];

export function SubclassPowers({ c }: { c: Character }) {
  const [message, setMessage] = useState('');
  const subclass = c.customSubclass;
  const features = subclassPowerFeatures(c);
  if (!features.length) return null;
  const use = (index: number) => {
    try {
      useCharacterStore.getState().update(current => {
        if (current.id !== c.id || current.customSubclass?.id !== subclass?.id) throw new Error('角色或子職已切換，請重新開啟能力。');
        return spendSubclassFeature(current, index);
      });
      setMessage(`已使用${subclass!.features[index].name}，消耗 1 次。`);
    } catch (e) { setMessage((e as Error).message); }
  };
  return <div className="space-y-2">
    <p className="break-words text-small font-semibold text-gold-dim">{subclass?.name}</p>
    <p className="text-small text-text-secondary">動作時機依能力說明；這裡記錄使用次數，效果請依說明套用。</p>
    {features.map(({ f, index }) => {
      const resource = subclassFeatureResource(c, index);
      return <details key={index} className="rounded-card border border-border bg-surface-1 px-3">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 py-2 text-ui">
          <span className="flex-1 font-semibold text-text-primary">{f.name}</span>
          <span className="text-small text-text-secondary">{f.classResourceId ? `${resource?.name ?? ''} ` : f.sharedResource ? '引導神力 ' : ''}{resource?.current ?? 0}/{resource?.max ?? 0}</span>
        </summary>
        <p className="whitespace-pre-wrap pb-2 text-small leading-relaxed text-text-secondary">{f.description}</p>
        <button type="button" disabled={!resource || resource.current < 1} onClick={() => use(index)} className="mb-2 min-h-11 w-full rounded-chip border border-gold px-2 text-small text-gold disabled:opacity-40">使用 · 消耗 1 次{f.classResourceId ? resource?.name : f.sharedResource ? '引導神力' : ''}</button>
      </details>;
    })}
    {message && <p role="status" className="text-small text-gold">{message}</p>}
  </div>;
}
