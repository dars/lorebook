'use client';
import { skillLabel } from '@/lib/rules/skill-label';
import type { FeatEffect } from '@/lib/feats/effects';
import { SKILLS } from '@/lib/creation/data';
const field = 'min-h-11 rounded-card border border-border bg-surface-2 p-2 text-text-primary';
export function FeatEffectsEditor({ value, onChange }: { value: FeatEffect[]; onChange: (v: FeatEffect[]) => void }) {
  const update = (i: number, e: FeatEffect) => onChange(value.map((old, j) => i === j ? e : old));
  const number = (label: string, n: number, change: (n: number) => void) => <label className="flex flex-col gap-1">{label}<input className={field} type="number" min={-20} max={20} value={n} onChange={e => change(Number(e.target.value))} /></label>;
  return <section className="space-y-3"><h3 className="text-gold">自動數值效果</h3><p className="text-small">設定的效果會套用到角色。未設定的文字敘述仍需自行執行；修改收藏不會改動既有角色快照。</p>
    {value.map((e, i) => <fieldset key={i} className="grid gap-2 rounded-card border border-border p-3 medium:grid-cols-2"><legend>效果 {i + 1}</legend>
      {e.kind === 'ac' && <><label>條件<select className={`${field} w-full`} value={e.condition} onChange={v => update(i, { ...e, condition: v.target.value as typeof e.condition })}><option value="always">常駐</option><option value="armored">著甲時</option><option value="unarmored">未著甲時</option><option value="shield">持盾時</option></select></label>{number('AC 加值', e.value, n => update(i, { ...e, value: n }))}</>}
      {e.kind === 'weapon' && <><label>適用攻擊<select className={`${field} w-full`} value={e.scope} onChange={v => update(i, { ...e, scope: v.target.value as typeof e.scope })}><option value="all">所有武器（不含徒手）</option><option value="melee">近戰武器</option><option value="ranged">遠程武器</option><option value="unarmed">徒手</option></select></label>{number('命中加值', e.attack, n => update(i, { ...e, attack: n }))}{number('傷害加值', e.damage, n => update(i, { ...e, damage: n }))}</>}
      {e.kind === 'skill' && <><label>技能<select className={`${field} w-full`} value={e.skill} onChange={v => update(i, { ...e, skill: v.target.value })}>{SKILLS.map(s => <option key={s.nameEn} value={s.nameEn}>{skillLabel(s.name)}</option>)}</select></label>{number('技能加值', e.value, n => update(i, { ...e, value: n }))}</>}
      <button type="button" className="min-h-11 text-danger" onClick={() => onChange(value.filter((_, j) => j !== i))}>移除效果 {i + 1}</button>
    </fieldset>)}
    {value.length < 30 && <div className="flex flex-wrap gap-3">{(['ac', 'weapon', 'skill'] as const).map(kind => <button type="button" key={kind} className={`${field} text-gold`} onClick={() => onChange([...value, kind === 'ac' ? { kind, value: 1, condition: 'always' } : kind === 'weapon' ? { kind, attack: 1, damage: 0, scope: 'all' } : { kind, skill: 'Perception', value: 1 }])}>＋{({ ac: 'AC', weapon: '攻擊', skill: '技能' })[kind]}</button>)}</div>}
  </section>;
}
