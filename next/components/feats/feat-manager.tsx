'use client';
import { FeatEffectsEditor } from './effects-editor';
import { featEffectLabel } from '@/lib/feats/effects';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { EditorSheet } from '@/components/ui/editor-sheet';
import { ParchmentCard } from '@/components/ui/decorations';
import { LibrarySectionHeader, LibraryNoResults } from '@/components/homebrew/library-section-header';
import { HomebrewItemMeta } from '@/components/homebrew/item-meta';
import { CustomFeat } from '@/lib/feats/types';
import { upsertCustomFeat, deleteCustomFeat } from '@/lib/feats/actions';
import { randomId } from '@/lib/creation/id';

const field = 'mt-1 min-h-11 w-full rounded-card border border-border bg-surface-2 px-3 py-2 text-text-primary';
export function FeatManager({ initial, category, extras, search = '' }: { initial: CustomFeat[]; category: CustomFeat['category']; extras: Record<string, ReactNode>; search?: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<CustomFeat | null>(null);
  const [deleting, setDeleting] = useState<CustomFeat | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const label = category === 'origin' ? '起源專長' : '戰鬥風格';
  const list = initial.filter(f => f.category === category);
  const visible = list.filter(f => `${f.name} ${f.nameEn}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  async function save() {
    if (!draft || busy) return;
    setBusy(true); setError('');
    try { const result = await upsertCustomFeat(draft); if (result.error) setError(result.error); else { setDraft(null); router.refresh(); } }
    catch { setError('連線失敗，草稿仍保留，請重試。'); } finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting || busy) return;
    setBusy(true); setError('');
    try { const result = await deleteCustomFeat(deleting.id); if (result.error) setError(result.error); else { setDeleting(null); router.refresh(); } }
    catch { setError('連線失敗，請重試。'); } finally { setBusy(false); }
  }
  return <section>
    <LibrarySectionHeader title={label} subtitle="收藏後可在建角與成長選擇中選用，也能分享給其他玩家。" count={list.length} onCreate={() => { setError(''); setDraft({ id: randomId(), name: '', nameEn: '', description: '', category, repeatable: false, effects: [] }); }} />
    {!list.length && <p className="py-4 text-text-secondary">尚未收藏{label}，從上方新增第一份創作。</p>}
    {!!list.length && !visible.length && <LibraryNoResults />}
    <div className="space-y-3">{visible.map(f => <ParchmentCard key={f.id} className="p-4">
      <div className="flex items-center gap-2"><h3 className="flex-1 text-body font-semibold text-gold">{f.name}</h3><button className="min-h-11 px-3 text-gold" onClick={() => { setError(''); setDraft(f); }}>編輯</button><button className="min-h-11 px-3 text-text-secondary" onClick={() => { setError(''); setDeleting(f); }}>刪除</button></div>
      <p className="whitespace-pre-wrap text-small text-text-secondary">{f.description}</p>
      <ul className="text-small text-gold">{f.effects.map((e, i) => <li key={i}>{featEffectLabel(e)}</li>)}</ul>
      {extras[f.id] ?? <HomebrewItemMeta kind="feat" id={f.id} sourceToken={null} sourceNote={null} edited={false} outdated={false} shareToken={null} />}
    </ParchmentCard>)}</div>
    <EditorSheet open={!!draft} title={`編寫${label}`} onClose={() => { if (!busy) setDraft(null); }} onSave={save} saveEnabled={!busy && !!draft && CustomFeat.safeParse(draft).success} saveLabel={busy ? '儲存中…' : '儲存'}>
      {draft && <fieldset disabled={busy} className="space-y-4 text-text-secondary">
        <p>這份創作會出現在收藏中。可在下方設定自動數值效果；其他敘述請自行執行。</p>
        <label className="block">名稱<input className={field} maxLength={120} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <label className="block">英文名稱（選填）<input className={field} maxLength={120} value={draft.nameEn} onChange={e => setDraft({ ...draft, nameEn: e.target.value })} /></label>
        <label className="block">效果與使用條件<textarea className={field} rows={6} maxLength={20000} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={draft.repeatable} onChange={e => setDraft({ ...draft, repeatable: e.target.checked })} />可重複取得</label>
        <FeatEffectsEditor value={draft.effects} onChange={effects => setDraft({ ...draft, effects })} />
        {error && <p role="alert" className="text-danger">{error}</p>}
      </fieldset>}
    </EditorSheet>
    <EditorSheet open={!!deleting} title={`刪除${label}`} onClose={() => { if (!busy) setDeleting(null); }} onSave={remove} saveEnabled={!busy} saveLabel="確認刪除" saveTone="danger">
      <p>刪除「{deleting?.name}」？分享連結將停用；既有角色與他人收藏的副本不受影響。</p>{error && <p role="alert" className="text-danger">{error}</p>}
    </EditorSheet>
  </section>;
}
