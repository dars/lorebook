import type { Character, Spell } from '@/lib/domain/character';
import { isOrdinaryPrepared, spellPreparationSummary } from '../spell-preparation';
import { stripSubclassSpells, syncSubclassSpells } from '../subclass-spells';
import { automaticSpellNames, sameSpellName } from './granted-spells';
import type { ChoiceCatalog, ChoiceGroup, Selections } from './groups';
import { spellFromCatalog } from '@/lib/creation/spell-from-catalog';
import { matchesChoiceSpell, spellFromChoice } from '@/lib/spells/choice-catalog';
import { spellKey } from '@/lib/spells/selection';

/** 補選草稿與儲存共用來源合併。只看選項 ID 會漏掉手動法術，直接相加又會重算多重授予。 */
export function choiceSpellLists(c: Character, groups: ChoiceGroup[], active: Selections, catalog: ChoiceCatalog) {
    const generatedSpells: Spell[] = [], book: Spell[] = [];
    const owned = [...c.spells, ...c.cantrips, ...(c.spellbook ?? [])];
    for (const g of groups) {
        if (g.kind !== 'spell' && g.kind !== 'book') continue;
        for (const id of active[g.id] ?? []) {
            const s = catalog.spells.find(option => option.id === id);
            // 編輯中可能暫時保有失效的選項；儲存前由 validateChoices 擋下。
            if (!s) continue;
            const snapshot: Spell = {
                ...spellFromChoice(s),
                ...owned.find(old => matchesChoiceSpell(old, s)),
                progressionSource: g.id,
                spellAbility: g.ability,
                alwaysPrepared: g.always,
                castingSources: g.kind === 'book' ? undefined : [{
                    source: g.id, title: g.title, ability: g.ability,
                    free: g.unlimited ? 'atWill' : g.recovery,
                }],
                prepared: g.kind !== 'book',
            };
            // 收藏候選可能取自子職已授予的角色快照；新來源必須取得獨立所有權。
            delete snapshot.subclassGrantBase;
            if (g.kind === 'book')
                book.push(snapshot);
            else
                generatedSpells.push(snapshot);
        }
    }
    for (const name of automaticSpellNames(c, active)) {
        const s = catalog.spells.find(s => !s.homebrew && sameSpellName(s.eng_name ?? '', name));
        if (!s)
            continue;
        generatedSpells.push({ ...spellFromCatalog(s), progressionSource: 'automatic', spellAbility: c.spellcastingAbility, alwaysPrepared: true, castingSources: [{ source: 'automatic', title: c.subclass || c.className, ability: c.spellcastingAbility }] });
    }
    const cantrips = generatedSpells.filter(s => s.level === 0);
    const spells = generatedSpells.filter(s => s.level > 0);
    return {
        cantrips: mergeSpells(c.cantrips, cantrips),
        spells: mergeSpells(c.spells, spells),
        spellbook: mergeSpells(c.spellbook ?? [], book),
    };
}

// 明確選入名額的舊法術採用既有快照；其餘手動／自創法術原樣保留。
function mergeSpells(previous: Spell[], generated: Spell[]) {
    const assigned = new Set(generated.map(spellKey));
    const retained = previous.filter(s => !s.progressionSource && !assigned.has(spellKey(s)));
    const result = new Map<string, Spell>();
    for (const spell of [...retained, ...generated]) {
        const key = spellKey(spell);
        const existing = result.get(key);
        if (!existing) {
            result.set(key, { ...spell });
            continue;
        }
        existing.alwaysPrepared ||= spell.alwaysPrepared;
        existing.prepared ||= spell.prepared;
        if (spell.castingSources) {
            const sources = existing.castingSources ?? [];
            existing.castingSources = [...sources, ...spell.castingSources.filter(s => !sources.some(old => old.source === s.source))];
        }
    }
    return [...result.values()];
}

export function previewPreparation(c: Character, groups: ChoiceGroup[], draft: Selections, catalog: ChoiceCatalog) {
    // 內容庫離線時無法從選項 ID 還原定義；仍可從角色快照讀出原本的準備數。
    let preview = c;
    if (!catalog.spellError) {
        const base = stripSubclassSpells(c);
        const lists = choiceSpellLists(base, groups, draft, catalog);
        const progression = base.progression && { ...base.progression, selections: draft };
        preview = syncSubclassSpells({ ...base, ...lists, progression });
    }
    const manual = preview.spells.filter(s => isOrdinaryPrepared(s) && !s.progressionSource);
    return { ...spellPreparationSummary(preview), manual };
}
