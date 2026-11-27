import { featEffectLabel } from './effects';
import type { Character } from '@/lib/domain/character';
import { type CustomFeat, featChoiceId } from './types';

/** 已取得的角色快照優先於收藏中的新版；刪除來源也不會讓舊選項失效。 */
export function choiceFeats(c: Character, library: CustomFeat[] = []): CustomFeat[] {
  const result = new Map(library.map(f => [f.id, f]));
  for (const f of c.features) if (f.homebrewFeat) result.set(f.homebrewFeat.id, f.homebrewFeat);
  return [...result.values()];
}
export function customFeatOptions(c: Character, library: CustomFeat[], category: CustomFeat['category']) {
  return choiceFeats(c, library).filter(f => f.category === category).map(f => ({
    id: featChoiceId(f.id), name: f.name, detail: `自創收藏 · ${[f.description,...f.effects.map(featEffectLabel)].filter(Boolean).join(' · ')}`, description: f.description,
  }));
}
