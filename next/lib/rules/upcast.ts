import { matchingCustomSpell, type SpellCombat } from '@/lib/catalog/spell-combat';
import type { Character, Spell } from '@/lib/domain/character';
import { damageNames, effectText, spellNumbers } from './spell-summary';

// 改編自 Wizards of the Coast LLC 的 System Reference Document 5.2.1 (CC BY 4.0)
// https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf
// https://creativecommons.org/licenses/by/4.0/
type Stats = ReturnType<typeof spellNumbers>;
type Rule = {
  // 對應最低環 effects 的順序，未列出的效果維持原值。
  dice?: number[];
  describe?: (level: number, delta: number, stats: Stats) => string;
};
const dice = (...steps: number[]): Rule => ({ dice: steps });
const targets = (base: number): Rule => ({ describe: (_, d) => `至多 ${base + d} 個目標` });
const dominate: Rule = {
  describe: (_, d) => `專注至多 ${['1 分鐘', '10 分鐘', '1 小時', '8 小時'][Math.min(d, 3)]}`,
};
const hitText = ({ hit, ability }: Stats) => ability || hit ? `命中 ${hit >= 0 ? '+' : ''}${hit}` : '法術攻擊';
const objectBonus = (mod?: number) => mod === undefined ? '+3＋施法調整值' : `${mod >= -3 ? '+' : ''}${3 + mod}`;

const rules: Record<string, Rule> = {
  "Animal Friendship": targets(1),
  "Bane": targets(3),
  "Bless": targets(3),
  "Burning Hands": dice(1),
  "Charm Person": targets(1),
  "Chromatic Orb": { dice: [1], describe: l => `最多跳躍 ${l} 次` },
  "Command": targets(1),
  "Create or Destroy Water": { describe: l => `水量 ${10 * l} 加侖或立方體邊長 ${30 + 5 * (l - 1)} 呎` },
  "Cure Wounds": dice(2),
  "Dissonant Whispers": dice(1),
  "Divine Smite": dice(1),
  "Ensnaring Strike": dice(1),
  "False Life": { describe: (_, d) => `2d4+${4 + 5 * d} 臨時 HP` },
  "Fog Cloud": { describe: l => `半徑 ${20 * l} 呎` },
  "Guiding Bolt": dice(1),
  "Healing Word": dice(2),
  "Hellish Rebuke": dice(1),
  "Heroism": targets(1),
  "Hex": { describe: l => `專注至多 ${l >= 5 ? 24 : l >= 3 ? 8 : l === 2 ? 4 : 1} 小時` },
  "Hideous Laughter": targets(1),
  "Hunter's Mark": { describe: l => `專注至多 ${l >= 5 ? 24 : l >= 3 ? 8 : 1} 小時` },
  "Ice Knife": dice(0, 1),
  "Inflict Wounds": dice(1),
  "Jump": targets(1),
  "Longstrider": targets(1),
  "Magic Missile": { describe: (_, d) => `${3 + d} 發 · 每發 1d4+1 力場` },
  "Ray of Sickness": dice(1),
  "Searing Smite": dice(1),
  "Thunderwave": dice(1),
  "Acid Arrow": dice(1, 1),
  "Aid": { describe: (_, d) => `每個目標目前 HP 與上限各 +${5 + 5 * d}` },
  "Animal Messenger": { describe: (_, d) => `持續 ${24 + 48 * d} 小時` },
  "Blindness/Deafness": targets(1),
  "Dragon's Breath": dice(1),
  "Enhance Ability": targets(1),
  "Find Steed": { describe: (l, _, s) => `AC ${10 + l} · HP ${5 + 10 * l}${l >= 4 ? ' · 飛行 60 呎' : ''} · ${hitText(s)} · 1d8+${l} · 天界坐騎治療 2d8+${l}` },
  "Flame Blade": dice(1),
  "Flaming Sphere": dice(1),
  "Heat Metal": dice(1),
  "Hold Person": targets(1),
  "Invisibility": targets(1),
  "Magic Weapon": { describe: l => `武器命中與傷害 +${l >= 6 ? 3 : l >= 3 ? 2 : 1}` },
  "Mind Spike": dice(1),
  "Moonbeam": dice(1),
  "Prayer of Healing": dice(1),
  "Scorching Ray": { describe: (_, d) => `${3 + d} 道 · 每道 2d6 火焰` },
  "Shatter": dice(1),
  "Shining Smite": dice(1),
  "Spider Climb": targets(1),
  "Spiritual Weapon": dice(1),
  "Animate Dead": { describe: (_, d) => `創造 ${1 + 2 * d} 或維持控制 ${4 + 2 * d} 個不死生物` },
  "Bestow Curse": { describe: l => l < 5 ? `專注至多 ${l === 3 ? 1 : 10} 分鐘` : `無需專注 · ${l === 9 ? '直到解除' : l >= 7 ? '24 小時' : '8 小時'}` },
  "Call Lightning": dice(1),
  "Conjure Animals": dice(1),
  "Dispel Magic": { describe: l => `自動解除 ${l} 環以下法術（含） · 更高環檢定 DC 10＋法術環級` },
  "Fireball": dice(1),
  "Fly": targets(1),
  "Gaseous Form": targets(1),
  "Glyph of Warding": { dice: [1], describe: l => `可儲存最高 ${l} 環法術` },
  "Lightning Bolt": dice(1),
  "Magic Circle": { describe: (_, d) => `持續 ${1 + d} 小時` },
  "Major Image": { describe: l => l === 3 ? '專注至多 10 分鐘' : '無需專注 · 直到解除' },
  "Mass Healing Word": dice(1),
  "Spirit Guardians": dice(1),
  "Vampiric Touch": dice(1),
  "Banishment": targets(1),
  "Blight": dice(1),
  "Charm Monster": targets(1),
  "Confusion": { describe: (_, d) => `半徑 ${10 + 5 * d} 呎` },
  "Conjure Minor Elementals": dice(1),
  "Conjure Woodland Beings": dice(1),
  "Dominate Beast": dominate,
  "Freedom of Movement": targets(1),
  "Giant Insect": { describe: (l, d, s) => `AC ${11 + l} · HP ${30 + 10 * d} · ${hitText(s)} · ${Math.floor(l / 2)} 次攻擊 · 1d6+${3 + l} 穿刺＋1d4 毒素 · 蜘蛛蛛網 1d10+${3 + l} 鈍擊` },
  "Ice Storm": dice(1),
  "Phantasmal Killer": dice(1),
  "Private Sanctum": { describe: (_, d) => `最大邊長 ${100 * (1 + d)} 呎` },
  "Vitriolic Sphere": dice(2),
  "Wall of Fire": dice(1),
  "Animate Objects": { describe: (_, d, s) => `${hitText(s)} · 力場傷害 · 中型以下 ${1 + d}d4+3 · 大型 ${2 + d}d6${objectBonus(s.modifier)} · 巨型 ${2 + d}d12${objectBonus(s.modifier)}` },
  "Arcane Hand": dice(2, 2),
  "Cloudkill": dice(1),
  "Cone of Cold": dice(1),
  "Conjure Elemental": dice(1, 1),
  "Creation": { describe: (_, d) => `最大邊長 ${5 * (1 + d)} 呎` },
  "Dominate Person": dominate,
  "Flame Strike": dice(1, 1),
  "Geas": { describe: l => l === 9 ? '直到魔法解除' : `持續 ${l >= 7 ? 365 : 30} 天` },
  "Hold Monster": targets(1),
  "Insect Plague": dice(1),
  "Mass Cure Wounds": dice(1),
  "Modify Memory": { describe: (_, d) => `可修改的記憶：${['過去 24 小時', '過去 7 天', '過去 30 天', '過去 365 天', '任意時間'][d]}` },
  "Planar Binding": { describe: (_, d) => `持續 ${['24 小時', '10 天', '30 天', '180 天', '366 天'][d]}` },
  "Summon Dragon": { describe: (l, d, s) => `AC ${14 + l} · HP ${50 + 10 * d} · ${hitText(s)} · 撕裂 ${Math.floor(l / 2)} 次，每次 1d6+${4 + l} 穿刺 · 吐息 2d6（敏捷 DC ${s.dc}）` },
  "Chain Lightning": { describe: (_, d) => `分出 ${3 + d} 道閃電 · 共至多 ${4 + d} 個目標` },
  "Circle of Death": dice(2),
  "Conjure Fey": dice(1),
  "Create Undead": { describe: (_, d) => ['3 隻食屍鬼', '4 隻食屍鬼', '5 隻食屍鬼或 2 隻妖鬼／屍妖', '6 隻食屍鬼、3 隻妖鬼／屍妖或 2 隻木乃伊'][d] },
  "Disintegrate": dice(3),
  "Freezing Sphere": dice(1),
  "Globe of Invulnerability": { describe: l => `阻擋低於 ${l} 環的法術` },
  "Heal": { describe: (_, d) => `${70 + 10 * d} HP 治療` },
  "Mass Suggestion": { describe: (_, d) => `持續 ${['24 小時', '10 天', '30 天', '366 天'][d]}` },
  "Wall of Ice": dice(2, 1),
  "Wall of Thorns": dice(1, 1),
  "Conjure Celestial": dice(1, 1),
  "Delayed Blast Fireball": dice(1),
  "Etherealness": { describe: (_, d) => d ? `至多 ${3 * d} 個目標（含自己）` : '僅限自己' },
  "Dominate Monster": { describe: l => `專注至多 ${l === 8 ? 1 : 8} 小時` },
};

const cleanRoll = (s: string) => s.toLowerCase().replace(/\s/g, '').replaceAll('＋', '+').replaceAll('−', '-');
const rolls = (s: string) => (s.match(/\d+\s*d\s*\d+(?:\s*[+＋−-]\s*\d+)?/gi) ?? []).map(cleanRoll);

// 只讀取角色當初選用的快照。舊資料的骰式常只出現在說明裡，升環段落須分開看。
export function customPreviewRow(spell: Spell) {
  const row = matchingCustomSpell(spell);
  if (!row) return;
  const rule = rules[row.nameEn];
  if (!rule) return;
  const effects = row.effects ?? [];
  const primary = effects[0];
  const damage = cleanRoll(spell.damage);
  if (damage && damage !== cleanRoll(primary?.roll ?? '')) return;
  const type = spell.damageType.trim().toLowerCase();
  const types = primary?.kind === 'heal' ? ['healing'] : primary?.types ?? [];
  if (type && !types.some(t => type === t || type === damageNames[t])) return;

  const [base, ...higher] = spell.description.split(/升環|更高環|使用更高|At Higher Levels|Using a Higher-Level/i);
  const damageTypes = effects.flatMap(e => e.types ?? []);
  for (const [key, label] of Object.entries(damageNames)) {
    if (key === 'healing' || damageTypes.includes(key)) continue;
    if (base.includes(label + '傷害') || base.toLowerCase().includes(key + ' damage')) return;
  }
  const baseRolls = effects.flatMap(e => rolls(e.roll));
  if (rolls(base).some(r => !baseRolls.includes(r))) return;
  const upgrade = [...higher, spell.upgrade].join(' ').trim();
  if (upgrade) {
    if (/不能升環|不可升環|無法升環|沒有額外效果|不增加|每[二兩2]環/.test(spell.upgrade + ' ' + spell.description)) return;
    if (/(Scorching Ray|Magic Missile)/.test(row.nameEn) && /[二兩三四五2-9]\s*[道發枚]/.test(upgrade)) return;
    const increments = rule.dice?.flatMap((step, i) => {
      const sides = effects[i]?.roll.match(/d(\d+)/)?.[1];
      return step && sides ? [step + 'd' + sides] : [];
    }) ?? [];
    if (rolls(upgrade).some(r => !increments.includes(r))) return;
  }
  return row;
}

export function previewSlots(c: Character, row?: SpellCombat) {
  if (!row || !rules[row.nameEn]) return [];
  return c.spellSlots.filter(s => s.total > 0 && s.level >= row.level && s.level <= 9)
    .sort((a, b) => a.level - b.level);
}

export function previewAt(c: Character, spell: Spell, row: SpellCombat, level: number) {
  const rule = rules[row.nameEn];
  if (!rule || level < row.level || level > 9 || !Number.isInteger(level)) return;
  const stats = spellNumbers(c, spell);
  const delta = level - row.level;
  const changes: string[] = [];
  const effects = rule.dice && row.effects?.map((effect, index) => {
    const extra = (rule.dice?.[index] ?? 0) * delta;
    const roll = effect.roll.replace(/^(\d+)d(\d+)/, (_, count, sides) => {
      if (extra) changes.push(`${count}d${sides} ＋ ${extra}d${sides}`);
      return `${Number(count) + extra}d${sides}`;
    });
    return effectText({ ...effect, roll }, stats.modifier);
  });
  const mod = rule.dice && row.effects?.some(e => e.modifier) ? stats.modifier : undefined;
  const bonus = mod === undefined ? '' : ` · 施法調整值 ${mod >= 0 ? '+' : ''}${mod}`;
  return {
    value: [...(effects ?? []), rule.describe?.(level, delta, stats)].filter(Boolean).join(' · '),
    breakdown: changes.length ? `基礎骰 ＋ 升環骰：${changes.join(' · ')}${bonus}` : '',
  };
}
