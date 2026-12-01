import {INVOCATION_SPELLS} from '../warlock';
import {normalizeOrigins} from './origins';
import type { Character } from '@/lib/domain/character';
import { subclassSpellGrants } from '../subclass-spells';
/** 固定授予與名額分開。SRD 5.2.1 pp. 35, 40, 46, 54–56, 58, 70, 72, 76。 */
const SUBCLASS: Record<string, Record<number, string[]>> = {
    Cleric: { 3: ['Aid', 'Bless', 'Cure Wounds', 'Lesser Restoration'], 5: ['Mass Healing Word', 'Revivify'], 7: ['Aura of Life', 'Death Ward'], 9: ['Greater Restoration', 'Mass Cure Wounds'] },
    Paladin: { 3: ['Protection from Evil and Good', 'Shield of Faith'], 5: ['Aid', 'Zone of Truth'], 9: ['Beacon of Hope', 'Dispel Magic'], 13: ['Freedom of Movement', 'Guardian of Faith'], 17: ['Commune', 'Flame Strike'] },
    Sorcerer: { 3: ['Alter Self', 'Chromatic Orb', 'Command', 'Dragon’s Breath'], 5: ['Fear', 'Fly'], 7: ['Arcane Eye', 'Charm Monster'], 9: ['Legend Lore', 'Summon Dragon'] },
    Warlock: { 3: ['Burning Hands', 'Command', 'Scorching Ray', 'Suggestion'], 5: ['Fireball', 'Stinking Cloud'], 7: ['Fire Shield', 'Wall of Fire'], 9: ['Geas', 'Insect Plague'] },
};
export const LAND: Record<string, Record<number, string[]>> = {
    Arid: { 3: ['Blur', 'Burning Hands', 'Fire Bolt'], 5: ['Fireball'], 7: ['Blight'], 9: ['Wall of Stone'] },
    Polar: { 3: ['Fog Cloud', 'Hold Person', 'Ray of Frost'], 5: ['Sleet Storm'], 7: ['Ice Storm'], 9: ['Cone of Cold'] },
    Temperate: { 3: ['Misty Step', 'Shocking Grasp', 'Sleep'], 5: ['Lightning Bolt'], 7: ['Freedom of Movement'], 9: ['Tree Stride'] },
    Tropical: { 3: ['Acid Splash', 'Ray of Sickness', 'Web'], 5: ['Stinking Cloud'], 7: ['Polymorph'], 9: ['Insect Plague'] },
};
const normalize = (v: string) => v.replaceAll('’', "'").toLowerCase();
export const sameSpellName = (a: string, b: string) => normalize(a) === normalize(b);
const CLASS_SPELLS: Record<string, Record<number, string[]>> = {
    Paladin: { 2: ['Divine Smite'], 5: ['Find Steed'] }, Ranger: { 1: ['Hunter’s Mark'] },
    Bard: { 20: ['Power Word Heal', 'Power Word Kill'] }, Warlock: { 9: ['Contact Other Plane'] },
};
const INVOCATION_GRANTS: Record<string, string> = { ...Object.fromEntries(Object.entries(INVOCATION_SPELLS).map(([id, v]) => [id, v.spell])), 'Gift of the Depths': 'Water Breathing' };
const knownAutomaticNames = new Set([
    ...[...Object.values(SUBCLASS), ...Object.values(LAND), ...Object.values(CLASS_SPELLS)].flatMap(table => Object.values(table).flat()),
    ...Object.values(INVOCATION_GRANTS),
].map(normalize));
export function automaticSpellNames(c: Character, s: Record<string, string[]>): string[] {
    const out: string[] = [];
    const take = (table: Record<number, string[]> | undefined) => { for (const [l, names] of Object.entries(table ?? {}))
        if (c.level >= Number(l))
            out.push(...names); };
    const aliases: Record<string, string[]> = { Cleric: ['Life Domain'], Paladin: ['Oath of Devotion'], Sorcerer: ['Draconic Sorcery', 'Draconic Bloodline'], Warlock: ['Fiend Patron', 'The Fiend'], Druid: ['Circle of the Land'] };
    if (!c.customSubclass && (aliases[c.classNameEn] ?? []).includes(c.subclassEn))
        take(c.classNameEn === 'Druid' ? LAND[s.land?.[0]] : SUBCLASS[c.classNameEn]);
    take(CLASS_SPELLS[c.classNameEn]);
    const inv = s.invocations ?? [];
    for (const id of inv)
        if (INVOCATION_GRANTS[id])
            out.push(INVOCATION_GRANTS[id]);
    return [...new Set(out)];
}

/** 不查內容庫也能撤回失效的固定授予；缺少的定義留待成長選擇取得。 */
export function reconcileAutomaticSpells(c: Character): Character {
    const names = automaticSpellNames(c, c.progression?.selections ?? {});
    // 舊存檔可能只有顯示名稱或特性，缺少選擇快照不等於玩家撤回了授予。
    // 這些候選僅防止刪除，不在載入時新增任何法術。
    const keepTable = (table: Record<number, string[]> | undefined) => {
        for (const [level, spells] of Object.entries(table ?? {})) if (Number(level) <= c.level) names.push(...spells);
    };
    const unknownSubclass = !c.customSubclass && !c.subclassEn && !!c.subclass.trim();
    if (unknownSubclass) keepTable(SUBCLASS[c.classNameEn]);
    if (c.classNameEn === 'Druid' && !c.customSubclass && (c.subclassEn === 'Circle of the Land' || unknownSubclass) && !c.progression?.selections.land) {
        Object.values(LAND).forEach(keepTable);
    }
    if (c.classNameEn === 'Warlock' && !c.progression?.selections.invocations) {
        for (const f of c.features) if (!f.isCustom && INVOCATION_GRANTS[f.nameEn]) names.push(INVOCATION_GRANTS[f.nameEn]);
    }
    const reconcile = (spells: Character['spells']) => spells.flatMap(spell => {
        const managed = spell.progressionSource === 'automatic' || spell.castingSources?.some(s => s.source === 'automatic');
        if (!managed || spell.homebrewId || c.customClass || !knownAutomaticNames.has(normalize(spell.nameEn)) || names.some(name => sameSpellName(name, spell.nameEn))) return [spell];
        const sources = spell.castingSources?.filter(s => s.source !== 'automatic') ?? [];
        if (!sources.length) return [];
        return [{ ...spell, castingSources: sources,
            progressionSource: spell.progressionSource === 'automatic' ? sources[0].source : spell.progressionSource,
            spellAbility: spell.progressionSource === 'automatic' ? sources[0].ability : spell.spellAbility,
            alwaysPrepared: sources.some(s => s.source !== 'prepared' && s.source !== 'cantrips'),
        }];
    });
    return { ...c, spells: reconcile(c.spells), cantrips: reconcile(c.cantrips) };
}

/** 誓言等自動授予的法術不佔準備名額；移出一般清單，保留於自動授予清單。 */
export function normalizePreparedSelections(c:Character, s:Record<string,string[]>, spells:{id:string;eng_name:string|null;homebrew?:unknown}[]):Record<string,string[]> {
    s=normalizeOrigins(c,s);
    if(!s.prepared)return s;
    const names=automaticSpellNames(c,s);
    const extra = new Set(Object.entries(s).filter(([key]) => /^(spell-mastery-[12]|signature|lore-spells|arcanum-\d+|tome-rituals)$/.test(key) || key.endsWith('/spell')).flatMap(([, ids])=>ids));
    for (const grant of subclassSpellGrants(c)) {
        for (const option of spells) {
            const custom = option.homebrew as { homebrewId?: string } | undefined;
            if (grant.spell.homebrewId ? custom?.homebrewId === grant.spell.homebrewId : !custom && sameSpellName(grant.spell.nameEn || grant.spell.name, option.eng_name ?? '')) extra.add(option.id);
        }
    }
    const prepared=s.prepared.filter(id=>!extra.has(id)&&!names.some(n=>{const spell=spells.find(x=>x.id===id);return !spell?.homebrew&&sameSpellName(n,spell?.eng_name??'');}));
    return prepared.length===s.prepared.length?s:{...s,prepared};
}
