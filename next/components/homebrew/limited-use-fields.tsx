'use client';

import { Choices } from '@/components/ui/choice-chips';
import { USES_CHOICES, type LimitedUse } from '@/lib/homebrew/limited-use';

export function LimitedUseFields({ value, onChange }: {
  value: LimitedUse;
  onChange: (next: LimitedUse) => void;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-3">
      <div>
        <span className="text-small text-text-secondary">次數</span>
        <div className="mt-1">
          <Choices
            ariaLabel="次數"
            options={USES_CHOICES.map((uses) => ({
              key: uses,
              label: uses === 'spellcasting' ? '施法屬性調整值' : uses === 'proficiency' ? '熟練加值' : `${uses} 次`,
            }))}
            selected={value.uses}
            onSelect={(uses) => onChange({ ...value, uses })}
          />
        </div>
      </div>
      {value.uses === 'spellcasting' && <div className="space-y-2">
        <label className="flex min-h-11 items-center gap-2 text-small text-text-secondary">採用屬性
          <select aria-label="次數採用的施法屬性" className="min-h-11 rounded-chip border border-border bg-surface-2 px-2" value={value.ability ?? ''} onChange={e => onChange({ ...value, ability: (e.target.value || undefined) as LimitedUse['ability'] })}>
            <option value="">跟隨角色施法屬性</option><option value="INT">智力</option><option value="WIS">感知</option><option value="CHA">魅力</option>
          </select>
        </label>
        <Choices ariaLabel="最低次數" options={[{ key: 1, label: '至少 1 次' }, { key: 0, label: '可為 0 次' }]} selected={value.minimumUses ?? 1} onSelect={minimumUses => onChange({ ...value, minimumUses: minimumUses as 0 | 1 })} />
        <p className="text-small text-text-secondary">依能力原文設定。角色沒有施法屬性時，請指定智力、感知或魅力。</p>
      </div>}
      <div>
        <span className="text-small text-text-secondary">回復時機</span>
        <div className="mt-1">
          <Choices
            ariaLabel="回復時機"
            options={[
              { key: 'short' as const, label: '短休' },
              { key: 'long' as const, label: '長休' },
            ]}
            selected={value.recovery}
            onSelect={(recovery) => onChange({ ...value, recovery })}
          />
        </div>
      </div>
    </div>
  );
}
