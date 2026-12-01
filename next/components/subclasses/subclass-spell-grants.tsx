'use client';

import { useState } from 'react';
import { fetchCatalogSpellOptions, fetchCustomSpells } from '@/lib/spells/actions';
import { spellFromCustom } from '@/lib/spells/types';
import type { Spell } from '@/lib/domain/spell';
import type { SubclassFeature } from '@/lib/subclasses/types';
import { spellKey } from '@/lib/spells/selection';

type Grants = NonNullable<SubclassFeature['spellGrants']>;
const field = 'min-h-11 rounded-chip border border-border bg-surface-2 px-2 text-small text-text-primary';

/** 選用系統法術不受母職業清單限制；子職本來就能授予跨職業法術。 */
export function SubclassSpellGrants({ value, level, onChange }: { value: Grants; level: number; onChange: (value: Grants) => void }) {
  const [options, setOptions] = useState<Spell[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  async function load() {
    setLoading(true); setError('');
    try {
      const results = await Promise.all([fetchCatalogSpellOptions('cantrips'), fetchCatalogSpellOptions('spells'), fetchCustomSpells()]);
      const failure = results.find(r => r.error);
      if (failure) setError(failure.error!);
      else setOptions(results.flatMap(r => 'options' in r ? r.options.map(o => o.spell) : r.spells.map(spellFromCustom)));
    } catch { setError('無法載入法術，請重試。'); }
    finally { setLoading(false); }
  }
  return <div className="mt-3 border-t border-border pt-2">
    <p className="text-small text-gold">授予法術 · 始終準備、不占一般名額</p>
    {value.map((grant, i) => <div key={i} className="mt-2 flex flex-wrap items-center gap-2 text-small">
      <span className="min-w-0 flex-1 break-words">{grant.spell.name} · {grant.spell.level === 0 ? '戲法' : `${grant.spell.level} 環`}{grant.spell.homebrewId ? ' · 自創法術' : ''}</span>
      <label>取得等級 <input aria-label={`${grant.spell.name}取得等級`} type="number" min={level} max={20} className={`${field} w-16`} value={grant.level} onChange={e => onChange(value.map((g, j) => i === j ? { ...g, level: Math.min(20, Math.max(level, Number(e.target.value))) } : g))} /></label>
      <select aria-label={`${grant.spell.name}施法屬性`} className={field} value={grant.ability ?? ''} onChange={e => onChange(value.map((g,j) => i === j ? { ...g, ability: (e.target.value || undefined) as typeof g.ability } : g))}>
        <option value="">職業施法屬性</option>{['INT','WIS','CHA'].map(a => <option key={a}>{a}</option>)}
      </select>
      <button type="button" aria-label={`移除授予${grant.spell.name}`} className="min-h-11 min-w-11 text-text-secondary" onClick={() => onChange(value.filter((_,j) => j !== i))}>×</button>
    </div>)}
    {!options && <button type="button" disabled={loading} className="min-h-11 text-small text-gold" onClick={load}>{loading ? '載入中…' : '＋ 選用法術（所有職業與自創收藏）'}</button>}
    {error && <p role="alert" className="text-small text-danger">{error}</p>}
    {options && <>
      <input type="search" aria-label="搜尋授予法術" placeholder="搜尋法術名稱…" className={`${field} mt-2 w-full`} value={query} onChange={e => setQuery(e.target.value)} />
      <div className="mt-1 max-h-52 overflow-y-auto">{options.filter(s => !value.some(g => spellKey(g.spell) === spellKey(s)) && `${s.name} ${s.nameEn}`.toLowerCase().includes(query.toLowerCase())).map(spell =>
        <button type="button" className="block min-h-11 w-full text-left text-small text-text-primary" key={spellKey(spell)} onClick={() => onChange([...value, { level, spell }])}>＋ {spell.name} · {spell.nameEn} · {spell.level === 0 ? '戲法' : `${spell.level} 環`}{spell.homebrewId ? ' · 自創收藏' : ''}</button>)}</div>
    </>}
  </div>;
}
