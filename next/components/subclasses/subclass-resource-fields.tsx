'use client';

import { LimitedUseFields } from '@/components/homebrew/limited-use-fields';
import type { SubclassFeature } from '@/lib/subclasses/types';
import { subclassLimitedUse } from '@/lib/rules/subclass-resources';

export function SubclassResourceFields({ feature: f, levels, classEn, onChange }: {
  feature: SubclassFeature;
  levels: number[];
  classEn: string;
  onChange: (patch: Partial<SubclassFeature>) => void;
}) {
  const upgrades = f.resourceUpgrades ?? [];
  const available = levels.filter(level => level > f.level && !upgrades.some(u => u.level === level));
  return <>
    <label className="flex min-h-11 flex-wrap items-center gap-2 text-small text-text-primary">使用次數
      <select aria-label={`${f.level} 級特性使用次數`} className="min-h-11 rounded-chip border border-border bg-surface-2 px-2"
        value={f.sharedResource ? 'channel' : f.limitedUse ? 'limited' : 'none'}
        onChange={e => onChange({
          limitedUse: e.target.value === 'limited' ? { uses: 1, recovery: 'long' } : undefined,
          sharedResource: e.target.value === 'channel' ? 'Channel Divinity' : undefined,
          resourceUpgrades: undefined,
        })}>
        <option value="none">無次數限制／僅說明</option>
        <option value="limited">獨立次數</option>
        {['Cleric', 'Paladin'].includes(classEn) && <option value="channel">共用引導神力</option>}
      </select>
    </label>
    {f.sharedResource && <p className="mt-2 text-small text-text-secondary">每次消耗 1 次職業的引導神力，與其他引導神力能力共用。上限隨職業等級增加，短休恢復 1 次，長休全部恢復。</p>}
    {f.limitedUse && <>
      <LimitedUseFields value={f.limitedUse} onChange={limitedUse => onChange({ limitedUse })} />
      <p className="mt-2 text-small text-text-secondary">{f.level} 級取得時加入角色卡資源，依設定在短休／長休回復。</p>
      {upgrades.map((upgrade, index) => <fieldset key={index} className="mt-3 rounded-card border border-border-2 p-2">
        <legend className="text-small text-gold">{upgrade.level} 級資源升級</legend>
        <div className="flex items-center gap-2">
          <label className="flex min-h-11 items-center gap-2 text-small text-text-primary">生效等級
            <select aria-label={`${f.name || '特性'}資源升級 ${index + 1} 生效等級`} value={upgrade.level}
              className="min-h-11 rounded-chip border border-border bg-surface-2 px-2"
              onChange={e => onChange({ resourceUpgrades: upgrades.map((u, i) => i === index ? { ...u, level: Number(e.target.value) } : u) })}>
              {levels.filter(level => level === upgrade.level || available.includes(level)).map(level => <option key={level} value={level}>{level} 級</option>)}
            </select>
          </label>
          <button type="button" className="ml-auto min-h-11 text-small text-gold" onClick={() => onChange({ resourceUpgrades: upgrades.filter((_, i) => i !== index) })}>移除資源升級</button>
        </div>
        <LimitedUseFields value={upgrade.limitedUse} onChange={limitedUse => onChange({ resourceUpgrades: upgrades.map((u, i) => i === index ? { ...u, limitedUse } : u) })} />
      </fieldset>)}
      {available.length > 0 && <button type="button" className="min-h-11 text-small text-gold"
        onClick={() => onChange({ resourceUpgrades: [...upgrades, { level: available[0], limitedUse: { ...subclassLimitedUse(f, available[0])! } }] })}>＋新增高等級資源設定</button>}
      <p className="mt-2 text-small text-text-secondary">高等級設定沿用同一資源池，保留已消耗次數。未設定的等級不會自動改變恢復時機。此處只設定次數與回復；臨時 HP 等效果請依說明自行登記。</p>
    </>}
  </>;
}
