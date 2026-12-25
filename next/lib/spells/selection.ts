import type { Character, Spell } from '@/lib/domain/character';
import { isOrdinaryPrepared, spellPreparationSummary } from '@/lib/rules/spell-preparation';

type SpellList = 'cantrips' | 'spells' | 'spellbook';
export const spellKey = (s: Spell) => s.homebrewId ? `custom:${s.homebrewId}` : `catalog:${s.nameEn || s.name}`;
export function selectionDelta(initial: Spell[], selected: Spell[]) {
  const before = new Set(initial.map(spellKey)), after = new Set(selected.map(spellKey));
  return { added: selected.filter(s => !before.has(spellKey(s))), removed: initial.filter(s => !after.has(spellKey(s))) };
}
/** 只合併本次增刪，保留面板開啟期間的其他更新與既有快照。 */
export function previewSpellSelection(c: Character, kind: SpellList, initial: Spell[], selected: Spell[]) {
  const { added, removed } = selectionDelta(initial, selected);
  const keys = new Set(removed.filter(s => !s.progressionSource && !s.subclassGrantBase).map(spellKey));
  const existing = new Set([...c.cantrips, ...c.spells].map(spellKey));
  const list = c[kind] ?? [];
  const additions = kind === 'spellbook'
    ? added.filter(s => !list.some(b => spellKey(b) === spellKey(s))).map(s => ({ ...s, prepared: false }))
    : added.filter(s => !existing.has(spellKey(s)));
  const character = {
    ...c,
    [kind]: [...list.filter(s => !keys.has(spellKey(s))), ...additions],
    concentrationSpell: kind !== 'spellbook' && list.some(s => keys.has(spellKey(s)) && s.name === c.concentrationSpell)
      ? null : c.concentrationSpell,
  };
  const preparation = kind === 'spells' ? spellPreparationSummary(character) : null;
  const full = !!preparation && preparation.cap > 0 && preparation.ordinary >= preparation.cap;
  const excess = preparation && preparation.cap > 0 ? Math.max(0, preparation.ordinary - preparation.cap) : 0;
  // 舊角色可以分次取消超額法術；儲存時以最新角色重新合併，避免並行新增超額。
  const blocked = excess > 0 && additions.some(isOrdinaryPrepared);
  return { character, preparation, full, excess, blocked, added, removed };
}

export function applySpellSelection(c: Character, kind: SpellList, initial: Spell[], selected: Spell[]): Character {
  const draft = previewSpellSelection(c, kind, initial, selected);
  return draft.blocked ? c : draft.character;
}
