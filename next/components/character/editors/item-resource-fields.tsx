'use client';

import type { EquipmentResource } from '@/lib/domain/character';

const inputClass = 'mt-1 min-h-11 w-full rounded-chip border border-border bg-surface-2 px-3 text-body text-text-primary';

export function ItemResourceFields({ resources, onChange }: {
  resources: EquipmentResource[];
  onChange: (resources: EquipmentResource[]) => void;
}) {
  const update = (index: number, patch: Partial<EquipmentResource>) => onChange(resources.map((r, i) => i === index ? { ...r, ...patch } : r));
  return <section aria-label="裝備獨立次數" className="mt-5 border-t border-border/40 pt-4">
    <h3 className="text-body font-semibold text-text-primary">裝備獨立次數</h3>
    <p className="mt-1 text-small text-text-secondary">與職業資源分開計數。穿戴且符合同調條件才能消耗；卸下不會回滿。若有限定職業，請自行確認資格。</p>
    {resources.map((resource, i) => <fieldset key={i} className="mt-3 rounded-card border border-border p-3">
      <legend className="px-1 text-small text-text-secondary">資源 {i + 1}</legend>
      <label className="text-small text-text-secondary">名稱
        <input aria-label={`資源 ${i + 1} 名稱`} value={resource.name} maxLength={80} className={inputClass} onChange={e => update(i, { name: e.target.value })} />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(['current', 'max'] as const).map(key => <label key={key} className="text-small text-text-secondary">{key === 'current' ? '剩餘次數' : '次數上限'}
          <input aria-label={`資源 ${i + 1} ${key === 'current' ? '剩餘' : '上限'}`} type="number" min={key === 'current' ? 0 : 1} max={key === 'current' ? resource.max : 1000} value={Number.isNaN(resource[key]) ? '' : resource[key]} className={inputClass} onChange={e => update(i, { [key]: e.target.value === '' ? NaN : Number(e.target.value) })} />
        </label>)}
      </div>
      <label className="mt-3 block text-small text-text-secondary">回復方式
        <select aria-label={`資源 ${i + 1} 回復方式`} value={resource.recovery} className={inputClass} onChange={e => update(i, { recovery: e.target.value as EquipmentResource['recovery'] })}>
          <option value="long">長休回復</option><option value="manual">手動回復（例如黎明）</option>
        </select>
      </label>
      <button type="button" aria-label={`移除資源 ${i + 1}`} className="mt-2 min-h-11 px-3 text-small text-danger" onClick={() => onChange(resources.filter((_, j) => j !== i))}>移除</button>
    </fieldset>)}
    <button type="button" disabled={resources.length >= 12} className="mt-2 min-h-11 rounded-chip border border-border-2 px-3 text-small text-gold disabled:opacity-40" onClick={() => onChange([...resources, { name: '', current: 1, max: 1, recovery: 'long' }])}>＋ 新增獨立次數</button>
  </section>;
}
