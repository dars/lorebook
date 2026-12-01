'use client';

import { useEffect, useState } from 'react';
import type { Character } from '@/lib/domain/character';
import type { CustomSubclass } from '@/lib/subclasses/types';
import { fetchCustomSubclasses } from '@/lib/subclasses/actions';
import { updateSubclassFromLibrary } from '@/lib/rules/update-subclass';
import { useCharacterStore } from '@/lib/state/character-store';
import { EditorSheet } from '@/components/ui/editor-sheet';

export function UpdateSubclassFromLibrary({ c }: { c: Character }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  if (!c.customSubclass) return null;
  return <div className="mt-3 rounded-card border border-border p-3">
    <p className="font-semibold text-text-primary">從收藏更新</p>
    <p className="mt-1 text-small text-text-secondary">子職：{c.customSubclass.name}。預覽收藏中的最新能力與次數設定，再套用到這個角色。</p>
    <button type="button" onClick={() => { setMessage(''); setOpen(true); }} className="mt-2 min-h-11 rounded-card border border-gold px-4 text-gold">從收藏更新子職</button>
    {message && <p role="status" className="mt-2 text-small text-gold">{message}</p>}
    {open && <UpdateDialog key={c.id} c={c} onClose={() => setOpen(false)} onApplied={() => { setOpen(false); setMessage('已套用至角色，將依角色同步狀態保存。'); }} />}
  </div>;
}

function UpdateDialog({ c, onClose, onApplied }: { c: Character; onClose: () => void; onApplied: () => void }) {
  const [choices, setChoices] = useState<CustomSubclass[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    fetchCustomSubclasses(c.classNameEn).then(result => {
      if (cancelled) return;
      if (result.error) { setError('無法載入收藏，請關閉後重試。'); return; }
      setChoices(result.subclasses);
      setSelected(result.subclasses.find(s => s.id === c.customSubclass?.id)?.id ?? '');
    }).catch(() => { if (!cancelled) setError('連線失敗，請關閉後重試。'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [c.classNameEn, c.customSubclass?.id]);
  const target = choices.find(s => s.id === selected);
  let preview: Character | null = null, issue = '';
  if (target) {
    try { preview = updateSubclassFromLibrary(c, target); }
    catch (e) { issue = (e as Error).message; }
  }
  const unchanged = !!target && JSON.stringify(target) === JSON.stringify(c.customSubclass);
  const apply = () => {
    if (!target || !preview || unchanged) return;
    try {
      useCharacterStore.getState().update(current => {
        if (current.id !== c.id || JSON.stringify(current.customSubclass) !== JSON.stringify(c.customSubclass)) throw Error('角色或子職已變更，請關閉後重新預覽。');
        return updateSubclassFromLibrary(current, target);
      });
      onApplied();
    } catch (e) { setError((e as Error).message); }
  };
  return <EditorSheet open title="從收藏更新子職" onClose={onClose} onSave={apply} saveEnabled={!loading && !!preview && !unchanged} saveLabel="確認套用">
    <div className="space-y-4 text-text-secondary">
      <p>更新目前角色的子職副本，不會提升等級或重領裝備。既有共用資源保留，獨立資源依已消耗次數換算；新設的資源從滿額開始。未到等級的能力會留待升級取得。</p>
      {loading ? <p role="status">正在載入收藏…</p> : <label className="block">選擇收藏中的子職<select className="mt-2 min-h-11 w-full rounded-card border border-border bg-surface-2 px-3 text-text-primary" value={selected} onChange={e => { setSelected(e.target.value); setError(''); }}><option value="">請選擇同職業的自創子職</option>{choices.map(s => <option key={s.id} value={s.id}>{s.name}{s.id === c.customSubclass?.id ? '（原收藏）' : ''}</option>)}</select></label>}
      {!loading && !error && !choices.length && <p>找不到此職業的子職收藏。請先到收藏新增或收藏一份，再回來更新。</p>}
      {target && <>
        {target.id !== c.customSubclass?.id && <p className="text-gold">你選了另一份收藏，確認後會替換目前的子職副本。</p>}
        {unchanged && <p role="status">角色已使用這份收藏的最新內容。</p>}
        <div className="grid gap-3 sm:grid-cols-2"><Snapshot title="目前角色" value={c.customSubclass!} level={c.level} /><Snapshot title="更新後" value={target} level={c.level} /></div>
        {preview && <div><h3 className="mb-2 font-semibold text-gold">資源變更預覽（剩餘／上限）</h3><div className="grid gap-3 sm:grid-cols-2"><Resources c={c} label="更新前" /><Resources c={preview} label="更新後" /></div><p className="mt-2 text-small">新版移除的獨立資源會一併移除。若正在跑團，新設資源已經使用過，請套用後在「行動 → 資源」調整剩餘次數。</p><p className="mt-2 text-small">更新後始終準備法術：{preview.spells.filter(s => s.alwaysPrepared).map(s => s.name).join('、') || '無'}。其他來源與手動法術會保留。</p></div>}
      </>}
      {(issue || error) && <p role="alert" className="text-danger">{error || issue}</p>}
    </div>
  </EditorSheet>;
}
function Snapshot({ title, value, level }: { title: string; value: CustomSubclass; level: number }) {
  return <section className="min-w-0 rounded-card border border-border p-3"><h3 className="font-semibold text-gold">{title} · {value.name}</h3>{value.features.map((f, i) => <details key={i} className="mt-2 border-t border-border py-2"><summary className="min-h-11 cursor-pointer break-words">{f.level} 級 · {f.name}{f.level > level ? '（尚未取得）' : ''}</summary><p className="whitespace-pre-wrap break-words">{f.description}</p><p className="mt-2 text-small text-gold">{f.sharedResource ? '共用引導神力' : f.classResourceId ? '共用母職業資源' : f.limitedUse ? `${f.limitedUse.uses === 'spellcasting' ? `${f.limitedUse.ability ?? '施法屬性'}調整值（最低 ${f.limitedUse.minimumUses ?? 1}）` : f.limitedUse.uses === 'proficiency' ? '熟練加值' : f.limitedUse.uses} 次 · ${f.limitedUse.recovery === 'long' ? '長休' : '短休'}恢復` : '無使用次數設定'}</p></details>)}</section>;
}
function Resources({ c, label }: { c: Character; label: string }) {
  return <div className="rounded-card border border-border p-3"><p className="font-semibold">{label}</p>{c.resources.length ? c.resources.map((r,i) => <p key={i}>{r.name}：{r.current}／{r.max}</p>) : <p>無資源</p>}</div>;
}
