import type { Character, Spell } from '@/lib/domain/character';
import { spellKey } from '@/lib/spells/selection';
import { reconcileAutomaticSpells } from './progression/granted-spells';
import { syncSubclassFeatures } from './subclass-features';

const PREFIX = 'subclass-spell:';

export function subclassSpellGrants(c: Character) {
  if (!c.customSubclass || c.customSubclass.classEn !== c.classNameEn) return [];
  return c.customSubclass.features.flatMap((feature, index) => feature.level > c.level ? [] :
    (feature.spellGrants ?? []).filter(grant => grant.level <= c.level).map(grant => ({
      ...grant, source: `${PREFIX}${c.customSubclass!.id}/${index}`,
      title: `子職：${c.customSubclass!.name} · ${feature.name}`,
    })));
}

/** 重建前先撤回覆層；不刪除被其他來源或玩家手動保留的同一法術。 */
export function stripSubclassSpells(c: Character): Character {
  const strip = (spells: Spell[]) => spells.flatMap(spell => {
    const base = spell.subclassGrantBase;
    if (!base) return [spell];
    const sources = spell.castingSources?.filter(s => !s.source.startsWith(PREFIX));
    // 其他同步器可能在子職之後補上祈喚等來源；created 只代表當時沒有基底。
    if (base.created && !sources?.length) return [];
    const rest = { ...spell };
    delete rest.subclassGrantBase;
    if (base.created) return [{ ...rest, castingSources: sources,
      progressionSource: sources![0].source, spellAbility: sources![0].ability,
    }];
    return [{ ...rest, prepared: base.prepared, alwaysPrepared: base.alwaysPrepared,
      spellAbility: base.spellAbility,
      castingSources: sources }];
  });
  return { ...c, spells: strip(c.spells), cantrips: strip(c.cantrips) };
}

export function syncSubclassSpells(c: Character): Character {
  const result = reconcileAutomaticSpells(stripSubclassSpells(c));
  for (const grant of subclassSpellGrants(c)) {
    const list = grant.spell.level === 0 ? result.cantrips : result.spells;
    const index = list.findIndex(s => spellKey(s) === spellKey(grant.spell));
    const previous = index >= 0 ? list[index] : undefined;
    const spell = previous ?? grant.spell;
    const source = { source: grant.source, title: grant.title, ability: grant.ability ?? c.spellcastingAbility };
    const next: Spell = {
      ...spell, prepared: true, alwaysPrepared: true,
      spellAbility: spell.spellAbility ?? source.ability,
      progressionSource: previous?.progressionSource ?? (previous ? undefined : grant.source),
      subclassGrantBase: previous?.subclassGrantBase ?? {
        created: !previous, prepared: spell.prepared, alwaysPrepared: spell.alwaysPrepared, spellAbility: spell.spellAbility,
      },
      castingSources: [...(spell.castingSources ?? []).filter(s => s.source !== source.source), source],
    };
    if (index >= 0) list[index] = next;
    else list.push(next);
  }
  return syncSubclassFeatures(result);
}
