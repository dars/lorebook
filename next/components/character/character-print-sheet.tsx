import { creatureLabel, sizeLabel, subclassName, featureSource, featureName, spellName, spellText } from '@/lib/catalog/character-labels';
import { damageLabel } from '@/lib/rules/damage-labels';
import { featureDescription, propertyDetail, masteryDetail, weaponInfo } from '@/lib/rules/weapon-labels';
import { skillLabel } from '@/lib/rules/skill-label';
import { featEffectLabel } from '@/lib/feats/effects';
import { equipmentStats, EQUIPMENT_ABILITIES, abilityEquipmentSources, equipmentEffectLabel, effectiveSavingThrow } from '@/lib/rules/equipment-effects';
import {effectiveSpellDc} from '@/lib/rules/sorcerer';
import { featureSubtitle } from '@/lib/ui/feature-groups';
import {cantripDisplay} from '@/lib/rules/cantrip-damage';
import { movementFeet } from '@/lib/rules/barbarian';
import type { ReactNode } from 'react';

import { hitDiceRemaining, type Character, type Spell } from '@/lib/domain/character';
import { computeAc, featureArmorViolation } from '@/lib/rules/ac';
import { attackEntries, weaponMastery } from '@/lib/rules/attacks';
import { spellPreparationSummary } from '@/lib/rules/spell-preparation';
import { COIN_SPECS, CoinIcon } from './coins';
import { CharacterSessionTracker } from './character-session-tracker';
import { PrintFrame, PrintMarks, WriteLine } from './print-fields';
import { ClassIcon } from '@/components/ui/class-icon';
import styles from './character-print.module.css';

const ABILITIES = [
  ['str', '力量', 'STR'], ['dex', '敏捷', 'DEX'], ['con', '體質', 'CON'],
  ['int_', '智力', 'INT'], ['wis', '感知', 'WIS'], ['cha', '魅力', 'CHA'],
] as const;
const sign = (n: number) => n >= 0 ? `+${n}` : `${n}`;

/** 列印用連續文件：不受目前分頁、收合狀態、螢幕主題或視窗寬度影響。 */
export function CharacterPrintSheet({ c }: { c: Character }) {
  const ac = computeAc(c);
  const preparation = spellPreparationSummary(c);
  const spells = [...c.cantrips, ...c.spells].sort((a, b) => a.level - b.level);
  const caster = spells.length > 0 || c.spellSlots.length > 0 || !!c.spellcastingAbility || preparation.cap > 0;
  const stats: [string, ReactNode][] = [
    ['護甲等級 AC', <span key="ac">{ac.value} <WriteLine /></span>],
    [`目前 HP · 起始 ${c.currentHp}`, <span key="hp"><WriteLine /> / {equipmentStats(c).maxHp}</span>],
    [`臨時 HP · 起始 ${c.tempHp}`, <WriteLine key="temp" />], ['先攻加值', sign(equipmentStats(c).initiative)],
    ['速度', `${movementFeet(c)} 呎`], ['熟練加值', sign(c.proficiencyBonus)],
    ['被動察覺', `${equipmentStats(c).passivePerception}`], ['生命骰剩餘', `${hitDiceRemaining(c)} / ${c.level}（d${c.hitDieFaces}）`],
  ];

  return (
    <article data-character-print="" className={styles.document} aria-label="角色卡列印版">
      <div className={styles.identity} data-has-portrait={!!c.portraitUrl || undefined}>
      <div>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>LOREBOOK · 冒險者卷宗</p><h1>{c.name}</h1>{c.nameEn && <p>{c.nameEn}</p>}</div>
        <strong><ClassIcon name={c.className} className={styles.classEmblem} />{c.className} · {c.level} 級{c.subclass && <small>{subclassName(c)}</small>}</strong>
      </header>
      <dl className={styles.facts}>
        {[
          ['物種', c.species], ['背景', c.background], ['陣營', c.alignment],
          ['生物類型', creatureLabel(c.creatureType)], ['體型', sizeLabel(c.size)], ['信仰', c.deity],
        ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}
      </dl>
      </div>
      {c.portraitUrl && <figure className={styles.portrait}>
        {/* 使用原圖與既有取景；列印時不加深色遮罩，保留紙上的細節。 */}
        {/* eslint-disable-next-line @next/next/no-img-element -- 使用者的外部角色圖 */}
        <img
          data-print-portrait=""
          src={c.portraitUrl}
          alt={`${c.name}的角色圖`}
          width={360}
          height={450}
          loading="eager"
          style={{ objectPosition: `${c.portraitCenterX * 100}% ${c.portraitCenterY * 100}%`, scale: c.portraitScale }}
        />
      </figure>}
      </div>

      <Section title="戰鬥數值">
        <dl className={styles.stats}>{stats.map(([label, value], i) => <div key={label} className={styles.statBadge}>
          <PrintFrame shape={i === 0 ? 'shield' : 'cut'} />
          <dt>{label}</dt><dd>{value}</dd>
        </div>)}</dl>
        <p className={styles.meta}>護甲：{ac.label} · HP 上限 {equipmentStats(c).maxHp} · 空白欄可手寫更新，數值以匯出時為起始值。</p>
      </Section>

      <Section title="屬性與豁免">
        <div className={styles.abilities}>
          {ABILITIES.map(([key, cn, en]) => {
            const score = equipmentStats(c).abilityScores[key];
            return <div key={key} className={styles.abilityCard} data-print-ability={key}>
              <div className={styles.abilityBadge}>
                <PrintFrame shape="hex" />
                <h3>{cn}<small>{en}</small></h3>
                <div className={styles.abilityModifier}><small>調整值</small><strong>{sign(score.modifier)}</strong></div>
                <p className={styles.abilityScore}>屬性值 <b>{score.score}</b></p>
              </div>
              <p className={styles.abilitySave}>{score.proficientSave ? '●' : '○'} 豁免 <b>{sign(effectiveSavingThrow(c, key))}</b></p>
            </div>;
          })}
        </div>
        <p className={styles.meta}>● 表示熟練</p>
        {EQUIPMENT_ABILITIES.filter(([key]) => abilityEquipmentSources(c, key).length).map(([key, name]) => <p key={key} className={styles.meta}>{name}：基礎 {c.abilityScores[key].score} · {abilityEquipmentSources(c, key).join('、')}</p>)}
      </Section>

      <div className={styles.columns}>
        <Section title="技能">
          <table><colgroup><col style={{ width: '40%' }} /><col style={{ width: '18%' }} /><col style={{ width: '18%' }} /><col style={{ width: '24%' }} /></colgroup><thead><tr><th>技能</th><th>屬性</th><th>加值</th><th className={styles.handwriteCell}>調整後</th></tr></thead><tbody>
            {equipmentStats(c).skills.map((skill, i) => <tr key={i}><td>{skill.expertise ? '◆ ' : skill.proficient ? '● ' : ''}{skillLabel(skill.name)}</td><td>{skill.abilityType}</td><td>{sign(skill.modifier)}</td><td className={styles.handwriteCell} /></tr>)}
            {equipmentStats(c).skills.length === 0 && <tr><td colSpan={4}>尚無技能</td></tr>}
          </tbody></table>
        </Section>
        <div>
          <Section title="武器與攻擊">
            <table><colgroup><col style={{ width: '35%' }} /><col style={{ width: '15%' }} /><col style={{ width: '50%' }} /></colgroup><thead><tr><th>攻擊</th><th>命中</th><th>傷害</th></tr></thead><tbody>
              {attackEntries(c).map((attack, i) => <tr key={i}><td>{attack.name}</td><td>{attack.hitBonus === null ? '—' : sign(attack.hitBonus)}</td><td>{[attack.damage, damageLabel(attack.damageType)].filter(Boolean).join(' ') || '—'}</td></tr>)}
            </tbody></table>
          </Section>
          {caster && <Section title="施法數值"><p>{c.spellcastingAbility || '—'} · 法術 DC {effectiveSpellDc(c)} · 命中 {sign(equipmentStats(c).spellAttack)}</p></Section>}
          <Section title="戰鬥狀態" keepTogether>
            <div className={styles.quickRow}><span>先攻結果 <WriteLine /></span><span>英雄靈感 <PrintMarks count={1} label="英雄靈感" /></span></div>
            <p>死亡豁免</p>
            <div className={styles.quickRow}><span>成功 <PrintMarks count={3} label="死亡豁免成功" /></span><span>失敗 <PrintMarks count={3} label="死亡豁免失敗" /></span></div>
            <p className={styles.meta}>專注起始：{c.concentrationSpell || '無'} · 力竭起始：{c.exhaustionLevel}</p>
            <p>專注 <WriteLine wide />　力竭 <WriteLine /></p>
            <p className={styles.meta}>狀態起始：{c.conditions.join('、') || '無'}</p>
            <p>狀態／臨時效果 <WriteLine wide /></p>
          </Section>
        </div>
      </div>

      <CharacterSessionTracker c={c} />

      <div className={styles.referencePage}>
      <header className={styles.pageHeader}><h2>行囊與傳承</h2><span>{c.name} · {c.className} {c.level} 級</span></header>
      <Section title="語言與工具熟練"><p>語言：{c.languages.join('、') || '—'}</p><p>工具：{c.toolProficiencies.join('、') || '—'}</p></Section>
      <Section title="財富與裝備">
        <p className={styles.meta}>金錢與數量為起始值；空欄供記錄目前餘額、數量或裝備狀態。</p>
        <div className={styles.coins}>{COIN_SPECS.map(({ code, label }) => <div key={code}><small>{label}</small><span><CoinIcon code={code} /> {c.currency[code]}</span><div><WriteLine /></div></div>)}</div>
        <table className={styles.inventory}><colgroup><col style={{ width: '25%' }} /><col style={{ width: '8%' }} /><col style={{ width: '12%' }} /><col style={{ width: '15%' }} /><col style={{ width: '40%' }} /></colgroup><thead><tr><th>物品</th><th>起始<small>數量</small></th><th className={styles.handwriteCell}>目前數量</th><th>裝備狀態</th><th>說明</th></tr></thead><tbody>
          {c.equipment.map((item, i) => <tr key={i}><td>{item.name}{item.nameEn && <small>{item.nameEn}</small>}</td><td>{item.quantity}</td><td className={styles.handwriteCell} /><td>{[item.equipped && '已裝備', item.requiresAttunement && (item.attuned ? '已同調' : '待同調'), item.quest && '任務'].filter(Boolean).join('、') || '—'}<div><WriteLine /></div></td><td>{inventoryDescription(c, item)}</td></tr>)}
          {c.equipment.length === 0 && <tr><td colSpan={5}>沒有物品</td></tr>}
        </tbody></table>
        {c.equipment.flatMap((item, i) => (item.resources ?? []).map((resource, j) => <p key={`${i}-${j}`} className={styles.meta}>{item.name} · {resource.name}：起始 {resource.current} / {resource.max} · {resource.recovery === 'long' ? '長休回復' : '手動回復（例如黎明）'} · 目前 <WriteLine /></p>))}
      </Section>

      {c.features.length > 0 && <Section title="特性與專長" newPage>{c.features.map((feature, i) => <PrintEntry key={i} text={featureDescription(feature)}>
        <h3>{featureName(feature)}{feature.isCustom && '（自創）'}</h3>
        <p className={styles.meta}>{[featureSubtitle(feature), feature.isCustom ? feature.source : featureSource(c, feature.source), featureArmorViolation(c, feature)].filter(Boolean).join(' · ')}</p>
        <p>{featureDescription(feature)}</p>{feature.homebrewFeat?.effects.map((e,i)=><p key={i}>{featEffectLabel(e)}</p>)}
      </PrintEntry>)}</Section>}

      {caster && <Section title="施法與法術">
        <p>施法屬性：{c.spellcastingAbility || '—'} · 法術豁免 DC：{effectiveSpellDc(c)} · 法術命中：{sign(equipmentStats(c).spellAttack)}</p>
        <p className={styles.meta}>已準備 {preparation.total} 個：一般 {preparation.ordinary} / {preparation.cap} 個 ＋ 始終準備 {preparation.alwaysPrepared} 個（不占一般名額）；戲法 {preparation.cantrips} 個（另計）</p>
        {c.spellSlots.length > 0 && <p className={styles.slots}>法術位（剩餘／上限）：{c.spellSlots.map((s) => `${s.level} 環 ${Math.max(0, s.total - s.used)} / ${s.total}`).join('　')}</p>}
        {spells.map((spell, i) => <PrintSpell key={i} spell={{...spell, ...cantripDisplay(spell, c.level, c)}} />)}
      </Section>}

      {(c.backstory || c.personalityTags.length > 0 || Object.values(c.personality).some(Boolean)) && <Section title="背景故事與性格" newPage>
        {c.backstory && <PrintEntry text={c.backstory}><h3>背景故事</h3><p>{c.backstory}</p></PrintEntry>}
        {c.personalityTags.length > 0 && <p>性格標籤：{c.personalityTags.join('、')}</p>}
        {([['特質', c.personality.traits], ['理念', c.personality.ideals], ['羈絆', c.personality.bonds], ['缺陷', c.personality.flaws]] as const).filter(([, v]) => v).map(([label, value]) => <PrintEntry key={label} text={value}><h3>{label}</h3><p>{value}</p></PrintEntry>)}
      </Section>}
      </div>
    </article>
  );
}

function Section({ title, children, newPage = false, keepTogether = false }: { title: string; children: ReactNode; newPage?: boolean; keepTogether?: boolean }) {
  return <section className={`${styles.section} ${newPage ? styles.sectionPage : ''} ${keepTogether ? styles.keepTogether : ''}`}><h2>{title}</h2>{children}</section>;
}

function PrintEntry({ text, children }: { text: string; children: ReactNode }) {
  // 短條目一起換頁；可能超過紙高的自由文字則提早允許續頁，避免整頁留白。
  const continuable = text.length > 500 || text.split('\n').length > 15;
  return <div className={styles.entry} data-continuable={continuable || undefined}>{children}</div>;
}

function PrintSpell({ spell }: { spell: Spell }) {
  const prepared = spell.prepared || spell.alwaysPrepared;
  const sourceFootnote = spell.castingSources?.length
    ? spell.castingSources.map(source => `${source.title}${source.ability ? ` · ${source.ability}` : ''}${source.free === 'atWill' ? ' · 最低環無限施放' : source.free ? ` · ${source.free === 'short' ? '短休或長休' : '長休'}恢復一次免費施放` : ''}`).join('；')
    : spell.spellAbility ? `施法屬性：${spell.spellAbility}` : '';
  return <PrintEntry text={[spellText(spell), spell.upgrade].join('\n')}>
    <h3>{spell.level === 0 ? '戲法' : `${spell.level} 環`} · {spellName(spell)}{spell.level > 0 && !prepared && '（未準備）'}</h3>
    {spell.level > 0 && (spell.alwaysPrepared
      ? <p className={styles.meta}>始終準備 · 不占職業已備名額</p>
      : <p className={styles.meta}>準備狀態 <PrintMarks count={1} label={`${spellName(spell)}準備狀態`} />　起始：{prepared ? '已準備' : '未準備'}</p>)}
    <p className={styles.meta}>{[spell.nameEn, spell.castingTime, spell.range, spell.concentration && '專注', spell.damage, damageLabel(spell.damageType)].filter(Boolean).join(' · ')}</p>
    {spellText(spell) && <p>{spellText(spell)}</p>}
    {spell.upgrade && <p>升環／升級：{spell.upgrade}</p>}
    {sourceFootnote && <p className={styles.meta}>來源：{sourceFootnote}</p>}
    {spell.rulesSource && <p className={styles.meta}>規則來源：{spell.rulesSource.edition} · {spell.rulesSource.source}</p>}
  </PrintEntry>;
}

function inventoryDescription(c: Character, item: Character['equipment'][number]) {
  const info = item.itemType === 'weapon' ? weaponInfo(item) : undefined;
  const learned = info && weaponMastery(c, info.nameEn).mastery;
  const mastery = learned || info?.mastery;
  return [
    item.type, item.damage, damageLabel(info?.damageType || item.damageType),
    ...(info?.properties ?? item.properties).map(propertyDetail),
    mastery && (learned ? '已精通 · ' : '精通（須習得） · ') + masteryDetail(mastery),
    ...(item.effects ?? []).map(equipmentEffectLabel), item.description,
  ].filter(Boolean).join(' · ') || '—';
}
