import { Equipment, type Character } from '@/lib/domain/character';
import type { CatalogItem } from '@/lib/catalog/types';
import { toEquipment } from '@/lib/items/from-catalog';
import { sameSpellName } from './granted-spells';

export function backgroundEquipmentOptions(c: Character) {
  return (c.backgroundEquipment ?? []).map((kit, i) => ({ id: String(i), name: kit.label,
    detail: kit.items.map(item => `${item.name} ×${item.quantity}`).join('、'), priceCp: kit.gold * 100 }));
}

/** 與職業物資分開記帳；補選、重新整理與休息都不能再次領取。 */
export function applyBackgroundEquipment(c: Character, selections: Record<string, string[]>, items: CatalogItem[]): Character {
  const selected = selections['background-equipment']?.[0];
  if (!selected || selected === 'already' || c.progression?.selections['background-equipment']?.length) return c;
  const kit = c.backgroundEquipment?.[Number(selected)];
  if (!kit) throw Error('找不到背景起始物資選項。');
  const equipment = kit.items.map(entry => {
    const choice = entry.nameEn === 'Holy Symbol' ? selections['background-holy-symbol']?.[0] : entry.nameEn === 'Gaming Set' ? selections['background-gaming-set']?.[0] : undefined;
    const nameEn = choice ?? entry.nameEn;
    if (['Holy Symbol', 'Gaming Set'].includes(entry.nameEn) && !choice) throw Error('請選擇背景的聖徽或遊戲組。');
    const item = items.find(i => entry.catalogId && !choice ? i.id === entry.catalogId : !!nameEn && sameSpellName(i.eng_name ?? '', nameEn));
    if ((entry.catalogId || nameEn) && !item) throw Error(`背景裝備「${entry.name}」暫時無法載入，請稍後再試。`);
    return { ...(item ? toEquipment(item) : Equipment.parse({ name: entry.name, source: 'custom' })), quantity: entry.quantity, priceCp: 0, equipped: false };
  });
  return { ...c, equipment: [...c.equipment, ...equipment], currency: { ...c.currency, gp: c.currency.gp + kit.gold } };
}
export function backgroundEquipmentIssue(c: Character, selections: Record<string, string[]>, items: CatalogItem[]) {
  try { applyBackgroundEquipment(c, selections, items); return null; }
  catch (e) { return (e as Error).message; }
}
