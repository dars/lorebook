import type { Character, Equipment } from '@/lib/domain/character';
import { equipmentEffectActive } from './equipment-effects';

/** 手動回復可記錄黎明等事件；只有消耗次數需要穿戴且符合同調條件。 */
export function adjustEquipmentResource(c: Character, itemIndex: number, resourceIndex: number, delta: number): Character {
  const item = c.equipment[itemIndex];
  const resource = item?.resources?.[resourceIndex];
  if (!resource || !Number.isInteger(delta) || (delta < 0 && !equipmentEffectActive(item))) return c;
  const current = Math.max(0, Math.min(resource.max, resource.current + delta));
  if (current === resource.current) return c;
  return { ...c, equipment: c.equipment.map((entry, i) => i !== itemIndex ? entry : {
    ...entry, resources: entry.resources!.map((r, j) => j !== resourceIndex ? r : { ...r, current }),
  }) };
}

/** 回復留在物品內，不受職業同名資源的短休或成長規則影響。 */
export function recoverEquipmentResources(item: Equipment): Equipment {
  if (!item.resources?.some(r => r.recovery === 'long' && r.current < r.max)) return item;
  return { ...item, resources: item.resources.map(r => r.recovery === 'long' ? { ...r, current: r.max } : r) };
}
