'use client';
import { skillLabel } from '@/lib/rules/skill-label';
import { HomebrewItemMeta } from '@/components/homebrew/item-meta';
import { useRouter } from 'next/navigation';
import type { CustomFeat } from '@/lib/feats/types';
import type { CatalogItem } from '@/lib/catalog/types';
import { BackgroundEquipmentEditor } from './equipment-editor';
import { AdventureEmpty } from '@/components/ui/adventure-empty';

import { type ReactNode, useId, useState } from 'react';

import { LibrarySectionHeader, LibraryNoResults } from '@/components/homebrew/library-section-header';
import { ParchmentCard, SectionTitle } from '@/components/ui/decorations';
import { EditorSheet, FieldLabel } from '@/components/ui/editor-sheet';
import {
  deleteCustomBackground,
  upsertCustomBackground,
} from '@/lib/backgrounds/actions';
import {
  ABILITY_LABELS,
  type CustomBackground,
  NAME_MAX,
  ORIGIN_FEAT_CHOICES,
  isValid,
} from '@/lib/backgrounds/types';
import { SKILLS } from '@/lib/creation/data';
import { FEAT_DESC_MAX, FEAT_NAME_MAX } from '@/lib/domain/character';
import { newCharacterId } from '@/lib/creation/id';

/**
 * 自訂背景管理，對照 Flutter 端的 `CustomBackgroundEditPage`。
 *
 * 2024 的背景建構規則（恰 3 個能力候選、恰 2 個技能、1 個起源專長）明白寫在
 * 畫面上——那是規則書的限制，不是這個 App 自訂的，使用者該知道差別。
 *
 * 起源專長可選 SRD 清單或自行填寫。**模式由旗標決定而非名稱**：使用者自訂一個
 * 也叫「警覺」的專長時，那就是他的專長，不該被當成 SRD 的那個。
 */
const EMPTY: CustomBackground = {
  id: '',
  name: '',
  abilities: [],
  skills: [],
  originFeat: ORIGIN_FEAT_CHOICES[0],
  toolProficiency: '',
  originFeatCustom: false,
  originFeatDescription: '',
  description: '',
};

export function BackgroundManager({
  initial,
  feats = [],
  items = [],
  embedded,
  search = '',
  extras,
}: {
  initial: CustomBackground[];
  feats?: CustomFeat[];
  items?: CatalogItem[];
  embedded?: boolean;
  search?: string;
  /**
   * 每一項的附加列（來源備註、分享入口、更新提示），以 id 為鍵。
   *
   * 傳 ReactNode 而非 render function：這是 client 元件，而組裝那些附加列
   * 需要伺服器端才拿得到的來源與分享狀態——函式跨不過那條界線，元素可以。
   */
  extras?: Record<string, ReactNode>;
}) {
  const router = useRouter();
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<CustomBackground | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<CustomBackground | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uid = useId();

  const save = async () => {
    if (!editing || !isValid(editing)) return;
    let b = { ...editing, id: editing.id || newCharacterId() };
    const r = await upsertCustomBackground(b);
    if (r.error) return setError(r.error);
    b = r.background ?? b;
    setList((prev) => {
      const i = prev.findIndex((x) => x.id === b.id);
      if (i < 0) return [...prev, b];
      const next = [...prev];
      next[i] = b;
      return next;
    });
    setEditing(null);
    setError(null);
    router.refresh();
  };

  const remove = async (b: CustomBackground) => {
    const r = await deleteCustomBackground(b.id);
    if (r.error) return setError(r.error);
    setList((prev) => prev.filter((x) => x.id !== b.id));
    setConfirmDelete(null);
  };

  const set = <K extends keyof CustomBackground>(
    k: K,
    v: CustomBackground[K],
  ) => setEditing((e) => (e ? { ...e, [k]: v } : e));

  return (
    <Wrap embedded={embedded}>
      {embedded ? <LibrarySectionHeader title="背景" subtitle="收藏角色故事的起點與背景能力。" count={list.length} onCreate={() => setEditing({ ...EMPTY })} /> : (
      <SectionTitle en="CUSTOM BACKGROUNDS" cn="自訂背景" first={!embedded} />
      )}

      {embedded ? (
        <details className="mb-4 rounded-card border border-border-2 bg-surface-1 px-4 py-2.5">
          <summary className="min-h-11 cursor-pointer content-center text-small text-text-secondary">
            查看 2024 背景建構規則
          </summary>
          <BackgroundRules />
        </details>
      ) : (
        <ParchmentCard className="mb-4 px-4 py-3">
          <div className="text-ui font-semibold text-text-primary">2024 版的背景建構規則</div>
          <BackgroundRules />
        </ParchmentCard>
      )}

      {error && (
        <p role="alert" className="mb-3 text-ui text-danger">
          {error}
        </p>
      )}

      {list.length === 0 && (
        <AdventureEmpty title="尚未收藏背景" description="建立一個自訂背景，作為角色故事的起點。" />
      )}

      {list.length > 0 && !list.some(item => item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())) && <LibraryNoResults />}
      <div className="flex flex-col gap-3">
        {list.filter(item => item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())).map((b) => (
          <ParchmentCard key={b.id} className="px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 break-words text-body font-semibold text-text-primary">
                {b.name}
              </span>
              <button
                type="button"
                onClick={() => setEditing(b)}
                className="min-h-11 rounded-chip border border-border-2 px-3 text-small text-gold"
              >
                編輯
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(b)}
                className="min-h-11 rounded-chip px-2 text-small text-text-secondary hover:text-danger"
              >
                刪除
              </button>
            </div>
            <p className="mt-1 text-small text-text-secondary">
              {b.abilities.map((a) => ABILITY_LABELS[a] ?? a).join('、')}・
              {b.skills.map(skillLabel).join('、')}・{b.originFeat}
              {b.originFeatCustom && '（自訂）'}
              {b.toolProficiency && `・${b.toolProficiency}`}
            </p>
            {extras?.[b.id] ?? <HomebrewItemMeta kind="background" id={b.id} sourceToken={null} sourceNote={null} edited={false} outdated={false} shareToken={null} />}
          </ParchmentCard>
        ))}
      </div>

      {!embedded && (
      <button
        type="button"
        onClick={() => setEditing({ ...EMPTY })}
        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-card border border-gold bg-gold/10 text-body font-bold text-gold"
      >
        ＋ 新增自訂背景
      </button>
      )}

      <EditorSheet
        open={editing !== null}
        title={editing?.id ? '編輯自訂背景' : '新增自訂背景'}
        onClose={() => setEditing(null)}
        onSave={save}
        saveEnabled={editing ? isValid(editing) : false}
      >
        {editing && (
          <>
            <FieldLabel htmlFor={`${uid}-name`}>名稱</FieldLabel>
            <input
              id={`${uid}-name`}
              name="backgroundName"
              autoComplete="off"
              spellCheck={false}
              value={editing.name}
              onChange={(e) => set('name', e.target.value)}
              maxLength={NAME_MAX}
              placeholder="例：荒野嚮導"
              className="min-h-11 w-full rounded-chip border border-border bg-surface-2 px-3 text-body text-text-primary"
            />

            <div className="mt-4">
              <FieldLabel>能力值加值候選（選 3）</FieldLabel>
              <div className="grid grid-cols-3 gap-1.5">
                {Object.entries(ABILITY_LABELS).map(([code, label]) => {
                  const on = editing.abilities.includes(code);
                  const full = editing.abilities.length >= 3;
                  return (
                    <button
                      key={code}
                      type="button"
                      disabled={!on && full}
                      onClick={() =>
                        set(
                          'abilities',
                          on
                            ? editing.abilities.filter((a) => a !== code)
                            : [...editing.abilities, code],
                        )
                      }
                      className={`min-h-11 rounded-chip border text-small disabled:opacity-30 ${
                        on ? 'border-gold bg-gold/10 text-gold' : 'border-border-2 text-text-secondary'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <FieldLabel>技能熟練（選 2）</FieldLabel>
              <div className="grid grid-cols-3 gap-1.5">
                {SKILLS.map((s) => {
                  const on = editing.skills.includes(s.name);
                  const full = editing.skills.length >= 2;
                  return (
                    <button
                      key={s.name}
                      type="button"
                      disabled={!on && full}
                      onClick={() =>
                        set(
                          'skills',
                          on
                            ? editing.skills.filter((x) => x !== s.name)
                            : [...editing.skills, s.name],
                        )
                      }
                      className={`min-h-11 rounded-chip border text-small disabled:opacity-30 ${
                        on ? 'border-gold bg-gold/10 text-gold' : 'border-border-2 text-text-secondary'
                      }`}
                    >
                      {skillLabel(s.name)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <FieldLabel>起源專長</FieldLabel>
              <label className="mb-3 block text-small text-text-secondary">從收藏選用自創起源專長
                <select aria-label="收藏的起源專長" value={editing.customOriginFeat?.id ?? ''} className="mt-1 min-h-11 w-full rounded-chip border border-border bg-surface-2 px-3" onChange={e => { const f = feats.find(f => f.id === e.target.value && f.category === 'origin'); if (f) setEditing({ ...editing, customOriginFeat: { ...f }, originFeat: f.name, originFeatDescription: f.description, originFeatCustom: true }); }}>
                  <option value="">選擇收藏…</option>{feats.filter(f => f.category === 'origin').map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </label>
              <div className="mb-2 flex gap-2">
                {[false, true].map((custom) => (
                  <button
                    key={String(custom)}
                    type="button"
                    onClick={() => {
                      set('originFeatCustom', custom);
                      set('originFeat', custom ? '' : ORIGIN_FEAT_CHOICES[0]);
                      set('originFeatDescription', '');
                      set('customOriginFeat', undefined);
                    }}
                    className={`min-h-11 flex-1 rounded-card border text-ui ${
                      editing.originFeatCustom === custom
                        ? 'border-gold bg-gold/10 text-gold'
                        : 'border-border-2 text-text-secondary'
                    }`}
                  >
                    {custom ? '自行填寫' : '自 SRD 選擇'}
                  </button>
                ))}
              </div>

              {editing.originFeatCustom ? (
                <>
                  <input
                    aria-label="自訂起源專長名稱"
                    autoComplete="off"
                    spellCheck={false}
                    value={editing.originFeat}
                    onChange={(e) => setEditing({ ...editing, originFeat: e.target.value, customOriginFeat: undefined })}
                    maxLength={FEAT_NAME_MAX}
                    placeholder="專長名稱，例：荒野嚮導"
                    className="min-h-11 w-full rounded-chip border border-border bg-surface-2 px-3 text-body text-text-primary"
                  />
                  <textarea
                    aria-label="自訂起源專長說明"
                    value={editing.originFeatDescription}
                    onChange={(e) => setEditing({ ...editing, originFeatDescription: e.target.value, customOriginFeat: undefined })}
                    maxLength={FEAT_DESC_MAX}
                    rows={3}
                    placeholder="說明（選填）：這個專長做什麼…"
                    className="mt-2 w-full rounded-card border border-border bg-surface-2 p-3 text-ui text-text-primary"
                  />
                  <p className="mt-1 text-small text-text-secondary">
                    自行填寫的專長也會收進收藏，可獨立分享及選用。效果以文字記錄，數值請自行與 DM 確認。
                  </p>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {ORIGIN_FEAT_CHOICES.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => set('originFeat', f)}
                      className={`min-h-11 rounded-chip border text-small ${
                        editing.originFeat === f
                          ? 'border-gold bg-gold/10 text-gold'
                          : 'border-border-2 text-text-secondary'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <BackgroundEquipmentEditor value={editing.startingEquipment ?? []} items={items} onChange={startingEquipment => set('startingEquipment', startingEquipment)} />
            <div className="mt-4">
              <FieldLabel htmlFor={`${uid}-tool`}>工具熟練（選填）</FieldLabel>
              <input
                id={`${uid}-tool`}
                name="toolProficiency"
                autoComplete="off"
                spellCheck={false}
                value={editing.toolProficiency}
                onChange={(e) => set('toolProficiency', e.target.value)}
                maxLength={20}
                placeholder="例：盜賊工具"
                className="min-h-11 w-full rounded-chip border border-border bg-surface-2 px-3 text-body text-text-primary"
              />
            </div>
          </>
        )}
      </EditorSheet>

      <EditorSheet
        open={confirmDelete !== null}
        title="刪除自訂背景？"
        saveLabel="刪除"
        saveTone="danger"
        onClose={() => setConfirmDelete(null)}
        onSave={() => confirmDelete && remove(confirmDelete)}
      >
        <p className="text-ui leading-relaxed text-text-light">
          「{confirmDelete?.name}」將被刪除。
          <br />
          <span className="text-text-secondary">
            已用此背景建立的角色不受影響——背景在建角時已快照進角色卡。
          </span>
        </p>
      </EditorSheet>
    </Wrap>
  );
}

/** 獨立頁時自帶 <main> 與限寬；內嵌於收藏紀錄頁時只出內容。 */
function Wrap({
  embedded,
  children,
}: {
  embedded?: boolean;
  children: React.ReactNode;
}) {
  if (embedded) return <section className="min-w-0">{children}</section>;
  return (
    <main id="main-content" className="mx-auto w-full max-w-[700px] flex-1 px-4 pb-10">
      {children}
    </main>
  );
}

function BackgroundRules() {
  return (
    <>
      <ul className="mt-2 flex flex-col gap-1 text-small leading-relaxed text-text-secondary">
        <li>· 三個能力值加值候選（建角時分配 +2/+1 或三項各 +1）</li>
        <li>· 兩個固定技能熟練</li>
        <li>· 一個起源專長</li>
        <li>· 可選一項工具熟練</li>
      </ul>
      <p className="mt-2 text-small text-text-secondary">這是規則書的限制，不是這個 App 自訂的。</p>
    </>
  );
}
