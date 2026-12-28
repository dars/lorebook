import { skillLabel } from '@/lib/rules/skill-label';
import type { CustomClass } from '@/lib/classes/types';
import { CoinAmount } from '@/components/character/coins';
export function ClassBody({ value: c }: { value: CustomClass }) {
  return <div className="mt-4 space-y-4 text-text-primary"><p className="whitespace-pre-wrap">{c.description}</p><p>生命骰 d{c.hitDie} · 豁免 {c.saves.join('、')} · 技能選 {c.skillCount} 項</p><p>技能候選：{c.skillChoices.map(skillLabel).join('、')}</p><p>裝備與工具熟練：{c.proficiencies.join('、') || '未設定'}</p>
    <details className="rounded-card border border-border p-3"><summary className="min-h-11 cursor-pointer text-gold">1～20 級成長</summary><div className="overflow-x-auto"><table className="w-full text-small"><thead><tr><th>等級</th><th>戲法／法術</th><th>法術位（1～9 環）</th><th>攻擊次數</th><th>成長</th></tr></thead><tbody>{c.levels.map((l, i) => <tr key={i}><td>{i + 1}</td><td>{l.cantrips}／{l.spells}</td><td>{l.slots.join(' / ')}</td><td>{l.attacks}</td><td>{l.asi ? '能力值／專長' : ''}</td></tr>)}</tbody></table></div></details>
    <p>施法屬性：{c.spellAbility || '無'} · {c.spellMode === 'known' ? '已知法術' : '準備法術'}</p><details><summary className="min-h-11 cursor-pointer text-gold">隨附法術清單（{c.spellList.length}）</summary>{c.spellList.map(s => <p key={s.id}>{s.name} · {s.level} 環</p>)}</details>
    {c.features.map(f => <details key={f.id} className="rounded-card border border-border p-3"><summary className="min-h-11 cursor-pointer text-gold">{f.level} 級 · {f.name}</summary><p className="whitespace-pre-wrap">{f.description}</p>{f.resourceId && <p>共用資源：{c.resources.find(r => r.id === f.resourceId)?.name}</p>}</details>)}
    {c.resources.map(r => <p key={r.id}>{r.name}（{r.fromLevel} 級）：{r.formula === 'fixed' ? r.value : r.formula === 'proficiency' ? '熟練加值' : r.formula === 'spellcasting' ? `施法調整值，至少 ${r.minimum}` : r.values.join(' / ')} 次 · {r.recovery === 'short' ? '短休或長休' : '長休'}恢復</p>)}
    {c.choices.map(p => <details key={p.id}><summary className="min-h-11 text-gold">{p.name} · {p.level} 級</summary><p>各級學會：{p.counts.join(' / ')}</p><p>各級啟用：{p.activeCounts.join(' / ')}</p>{p.options.map(o => <div key={o.id}><strong>{o.name} · {o.level} 級</strong><p className="whitespace-pre-wrap">{o.description}</p></div>)}</details>)}
    {c.startingEquipment.map((k, i) => <div key={i}>{k.label} · <CoinAmount cp={k.gold * 100} /><p>{k.items.map(x => `${x.name} ×${x.quantity}`).join('、')}</p></div>)}
    {c.subclasses.map(s => <details key={s.id}><summary className="min-h-11 text-gold">隨附子職 · {s.name}</summary>{s.features.map((f, i) => <div key={i}><strong>{f.level} 級 · {f.name}</strong><p className="whitespace-pre-wrap">{f.description}</p></div>)}</details>)}
  </div>;
}
