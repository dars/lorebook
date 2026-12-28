'use client';
import { spellName, spellText } from '@/lib/catalog/character-labels';
import { useState } from 'react';
import { customPreviewRow, previewAt, previewSlots } from '@/lib/rules/upcast';
import { spellCombat, type SpellCombat } from '@/lib/catalog/spell-combat';
import { spellSummary } from '@/lib/rules/spell-summary';
import { effectiveAbility } from '@/lib/rules/equipment-effects';

import {affinityMatches,affinity,innateActive} from '@/lib/rules/sorcerer';
import {RangerPowers} from '@/components/decision/ranger-powers';
import {isHuntersMark,markDie} from '@/lib/rules/ranger';
import {discipleHealingBonus} from '@/lib/rules/cleric';
import {wearingArmor} from '@/lib/rules/ac';
import {characterActions} from '@/lib/state/character-store';
import type {Character} from '@/lib/domain/character';
import {cantripDisplay} from '@/lib/rules/cantrip-damage';
import { EntryCard, damageClass } from '@/components/character/entry-card';
import type { Spell } from '@/lib/domain/character';
import { withGridSquares } from '@/lib/rules/range';

/**
 * 法術條目卡。**行動頁與角色卡的法術分頁共用同一個。**
 *
 * 原本只有行動頁用 `EntryCard`（徽章、中英雙名、射程、依傷害類型上色的骰子），
 * 法術分頁卻是裸的 `<details>` 清單——同一份資料在兩頁長得完全不一樣，而且
 * 好看的那個版本早就寫好了、只是沒被用到。
 *
 * 抽成共用元件而不是複製一份：這個 codebase 已經因為「同一個東西兩份實作」
 * 出過事（點格的方向在兩份 Pips 裡都反了）。
 */
export function SpellCard({
  spell,
  characterLevel = 1,
  character,
  interactive = true,
  combat = false,
  emphasize = false,
  borderless = false,
}: {
  spell: Spell;
  characterLevel?: number;
  character?: Character;
  interactive?: boolean;
  combat?: boolean;
  /** 金色強調徽章（已備法術、附贈／反應法術）。 */
  emphasize?: boolean;
  borderless?: boolean;
}) {
  const row = spellCombat(spell);
  const type = row?.effects?.[0]?.types;
  const affinitySpell = !spell.damageType && type?.length === 1 ? { ...spell, damageType: type[0] } : spell;
  const rangerMark=!!character&&character.classNameEn==='Ranger'&&isHuntersMark(spell);
  const text = spellText(spell);
  const display = cantripDisplay({ ...spell, description: text }, character?.level ?? characterLevel, character);
  const damage = rangerMark ? markDie(character!) : display.damage;
  const description = rangerMark && character!.level >= 20
    ? text.replaceAll('1d6', '1d10')
    : display.description;
  const lifeBonus=character&&!spell.homebrewId&&/^(?:Mass )?(?:Cure Wounds|Healing Word|Prayer of Healing|Heal)$/.test(row?.nameEn ?? spell.nameEn)?discipleHealingBonus(character,spell.level):0;
  const summary = character ? spellSummary(character, spell, damage, description) : null;
  const previewRow = row ?? customPreviewRow(spell);
  const slots = character ? previewSlots(character, previewRow) : [];
  const preview = character && previewRow && slots.length > 0 && (
    <SlotPreview key={previewRow.id} character={character} spell={spell} row={previewRow} slots={slots} life={lifeBonus > 0} />
  );
  const active = character?.concentrationSpell === spell.name;
  const concentrationAction = combat && interactive && character && spell.concentration && (
    <button type="button" className="mb-2 min-h-11 rounded-chip border border-gold-dim px-3 text-ui text-gold"
      onClick={() => characterActions.setConcentration(active ? null : spell.name)}>
      {active ? '結束專注' : character.concentrationSpell ? `改為專注此法術（結束「${character.concentrationSpell}」）` : '開始專注'}
    </button>
  );
  const range = spell.range ? withGridSquares(spell.range) : null;
  return (
    <> <EntryCard
      borderless={borderless}
      badge={spell.level === 0 ? '戲' : String(spell.level)}
      title={spellName(spell)}
      subtitle={[spell.nameEn, spell.homebrewId ? '自創法術' : '', spell.castingSources?.some(s=>s.free==='atWill')?'最低環隨意施放':''].filter(Boolean).join(' · ')}
      detail={summary && (range || (combat && spell.concentration)) && (
        <span className="mt-1 flex flex-wrap items-center gap-x-2 text-small text-text-secondary">
          {range && <span>→ {range}</span>}
          {combat && spell.concentration && (
            <span className={active ? 'rounded-chip bg-gold/10 px-1 text-gold' : 'text-gold-dim'}>
              {active ? '◆ 專注中' : '◇ 專注'}
            </span>
          )}
        </span>
      )}
      expandedAction={preview || concentrationAction ? <>{preview}{concentrationAction}</> : null}
      meta={summary ? summary.meta : range}
      metaArrow={!summary && !!range}
      value={summary ? summary.value : damage}
      valueClass={summary ? 'text-gold' : damageClass(spell.damageType)}
      description={[spell.homebrewId ? `施法：${spell.castingTime}${spell.concentration ? ' · 需要專注' : ''}` : '', description, lifeBonus?`生命門徒：使用 ${spell.level} 環法術位時，每個目標在施放回合額外恢復 ${lifeBonus} HP（加在基本治療量之外）。升環時為 2＋實際法術位環數；免費施放不適用。`:''].filter(Boolean).join('\n\n') || null}
      footnote={[spell.alwaysPrepared ? '始終準備 · 不占職業已備名額' : '', spell.castingSources?.length ? spell.castingSources.map(s=>`${s.title}${s.ability?` · ${s.ability}`:''}${s.free==='atWill'?' · 最低環無限施放':s.free?` · ${s.free==='short'?'短休或長休':'長休'}恢復一次免費施放`:''}`).join('；') : spell.spellAbility ? `施法屬性：${spell.spellAbility}` : '', spell.rulesSource ? `${spell.rulesSource.edition} · ${spell.rulesSource.source}` : '', spell.upgrade].filter(Boolean).join(' · ') || null}
      emphasizeBadge={emphasize}
    />
    {interactive&&rangerMark&&<div className="px-3 pb-2"><RangerPowers c={character!} kind="mark"/></div>}
    {character&&affinityMatches(character,affinitySpell)&&<p className="px-3 pb-2 text-small text-gold">元素親和：此法術一次{affinity(character)!.name}傷害擲骰＋{effectiveAbility(character, 'cha').modifier}（不重複加到每顆骰或每次命中）。</p>}
    {character&&innateActive(character)&&<p className="px-3 pb-2 text-small text-gold">天生術法：若作為術士法術施放，DC＋1、法術攻擊有優勢。</p>}
    {(spell.alwaysPrepared||lifeBonus>0)&&<div className="flex flex-wrap gap-2 px-3 pb-2 text-small text-gold">{spell.alwaysPrepared&&<span>始終準備 · 不占名額</span>}{lifeBonus>0&&<span>生命門徒：使用 {spell.level} 環法術位額外 +{lifeBonus} HP</span>}</div>}
    {interactive&&character&&!spell.homebrewId&&(spell.nameEn==='Mage Armor'||spell.name==='法師護甲')&&<div className="px-3 pb-2"><button type="button" aria-pressed={character.mageArmorActive} disabled={wearingArmor(character)} onClick={()=>characterActions.setMageArmor(!character.mageArmorActive)} className="min-h-11 text-small text-gold disabled:opacity-40">{character.mageArmorActive?'結束法師護甲':wearingArmor(character)?'著甲中無法啟用':'啟用法師護甲 · AC 13＋敏捷'}</button><p className="text-small text-text-secondary">記錄施放在自己身上的效果，持續 8 小時；{spell.castingSources?.some(s=>s.free==='atWill')?'最低環施放不消耗法術位。':'若使用法術位施放，請另行扣除。'}</p></div>}
    </>
  );
}

// 僅在卡片展開時掛載。收合即清除選擇，試算狀態不進角色存檔。
function SlotPreview({ character, spell, row, slots, life }: {
  character: Character;
  spell: Spell;
  row: SpellCombat;
  slots: Character['spellSlots'];
  life: boolean;
}) {
  const [selected, select] = useState(slots[0].level);
  const level = slots.some(s => s.level === selected) ? selected : slots[0].level;
  const result = previewAt(character, spell, row, level);
  if (!result) return null;
  return (
    <section aria-label="升環試算" className="mb-3 border-b border-border pb-3">
      <div className="flex flex-wrap items-center justify-between gap-1 text-small">
        <span className="font-semibold text-gold">升環試算{spell.homebrewId && ' · SRD 5.2'}</span>
        <span className="text-text-secondary">剩餘／總數 · 不扣法術位</span>
      </div>
      <div className="my-2 grid grid-cols-[repeat(auto-fit,minmax(3.25rem,1fr))] gap-1.5">
        {slots.map(slot => {
          const left = Math.max(0, slot.total - slot.used);
          const chosen = level === slot.level;
          return (
            <button key={slot.level} type="button" aria-pressed={chosen} onClick={() => select(slot.level)}
              className={`min-h-11 rounded-chip border py-1 text-ui tabular-nums ${chosen
                ? 'border-gold bg-gold/10 text-gold' : 'border-border bg-surface-1 text-text-primary hover:border-gold-dim'}`}>
              {slot.level} 環
              <span className={`block text-small ${left ? 'text-text-secondary' : 'text-text-light'}`}>{left}/{slot.total}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite" aria-atomic="true" className="break-words">
        <p className="font-semibold text-gold">{level} 環 · {result.value}</p>
        {result.breakdown && <p className="mt-1 text-small text-text-secondary">{result.breakdown}</p>}
        {life && <p className="mt-1 text-small text-text-secondary">生命門徒另加 +{discipleHealingBonus(character, level)} HP（使用法術位時）</p>}
      </div>
    </section>
  );
}
