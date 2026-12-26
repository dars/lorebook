# SRD 5.2 法術戰鬥數值盤點

本次比對正式站公開的 `v_spells` 中 339 筆 XPHB 法術，舊版為 `6e1f712`。舊版建立法術時將傷害與傷害類型留空，也未保存豁免屬性，因此戰鬥摘要靠說明文字推斷。新版使用[離線法術資料](../../next/lib/catalog/spell-combat.json)，以內容庫 ID、英文名或缺少英文時的中文名及環級辨識，排除同名自創法術。

以同一組範例數值測試所有法術，施法調整值 +3、熟練 +2、法術命中 +5、法術 DC 13，戲法採 1 級，其餘採最低環。這是數值測試，不代表同一角色能準備全部法術。表中的「—」表示沒有對應的戰鬥摘要，完整法術說明仍保留。額外條件、升環與需要選擇的武器或召喚物以實際使用情境為準。

- 48 筆原本沒有摘要，現在有數值或條件提示。
- 61 筆既有摘要補充或修正資訊。
- 102 筆摘要在本例中相同，改由結構化資料提供。
- 128 筆在本次範圍沒有獨立戰鬥摘要。

所有資料均以新建快照和移除來源 ID、傷害欄位的舊快照比對，並驗證行動頁和角色法術卡。原始標籤與條文不一致的兩筆依 2024 版條文校正。[地震術](https://www.dndbeyond.com/spells/2619160-earthquake)使用敏捷豁免，[徽記術](https://www.dndbeyond.com/spells/2619127-symbol)按效果使用體質或感知豁免。

## 新增摘要（48）

| 環級 | 名稱 | 英文名 | 舊版 | 新版 |
|---|---|---|---|---|
| 戲法 | 神導術 | Guidance | — | 技能檢定 +1d4 |
| 戲法 | 次級幻象 | Minor Illusion | — | 智力檢定 DC 13 |
| 戲法 | 提升抗力 | Resistance | — | 所受傷害 −1d4 |
| 1環 | 祝福術 | Bless | — | 攻擊與豁免 +1d4 |
| 1環 | 易容術 | Disguise Self | — | 智力檢定 DC 13 |
| 1環 | 神恩術 | Divine Favor | — | 額外 1d4 光耀 |
| 1環 | 神聖斬 | Divine Smite | — | 額外 2d8 光耀 · 對邪魔或不死再加 1d8 光耀 |
| 1環 | 摹造生命 | False Life | — | 2d4+4 臨時 HP |
| 1環 | 神莓術 | Goodberry | — | 每顆 1 治療 |
| 1環 | 英雄氣概 | Heroism | — | 每回合 3 臨時 HP |
| 1環 | 脆弱詛咒 | Hex | — | 額外 1d6 黯蝕 |
| 1環 | 獵人印記 | Hunter's Mark | — | 額外 1d6 力場 |
| 1環 | 法師護甲 | Mage Armor | — | 基礎 AC 13＋敏捷 |
| 1環 | 護盾術 | Shield | — | AC +5 |
| 1環 | 虔誠護盾 | Shield of Faith | — | AC +2 |
| 1環 | 無聲幻影 | Silent Image | — | 智力檢定 DC 13 |
| 2環 | 援助術 | Aid | — | HP 與上限 +5 |
| 2環 | 變造自身 | Alter Self | — | 徒手命中（施法屬性） · 天生武器 1d6+3 多種屬性 |
| 2環 | 尋獲坐騎 | Find Steed | — | 依召喚物資料卡 |
| 2環 | 魔化武器 | Magic Weapon | — | 武器命中與傷害 +1 |
| 2環 | 治癒祈禱 | Prayer of Healing | — | 2d8 治療 |
| 2環 | 閃耀斬 | Shining Smite | — | 額外 2d6 光耀 |
| 2環 | 守護聯結 | Warding Bond | — | AC 與豁免 +1 |
| 3環 | 強效幻影 | Major Image | — | 智力檢定 DC 13 |
| 3環 | 回生術 | Revivify | — | 復活 1 治療 |
| 4環 | 生命靈光 | Aura of Life | — | 0 HP 時 1 治療 |
| 4環 | 召喚次級元素生物 | Conjure Minor Elementals | — | 額外 2d8 多種屬性 |
| 4環 | 火焰護盾 | Fire Shield | — | 反擊 2d8 火焰／寒冷 |
| 4環 | 巨蟲術 | Giant Insect | — | 依召喚物資料卡 |
| 4環 | 幻景 | Hallucinatory Terrain | — | 智力檢定 DC 13 |
| 5環 | 活化物體 | Animate Objects | — | 依活化物體資料卡 |
| 5環 | 喚醒死者 | Raise Dead | — | 復活 1 治療 |
| 5環 | 巨龍召喚術 | Summon Dragon | — | 依召喚物資料卡 |
| 6環 | 禁制術 | Forbiddance | — | 5d10 黯蝕／光耀 |
| 6環 | 治癒術 | Heal | — | 70 治療 |
| 6環 | 英雄宴 | Heroes' Feast | — | HP 與上限 +2d10 |
| 6環 | 預置幻象 | Programmed Illusion | — | 智力檢定 DC 13 |
| 7環 | 跨入乙太界 | Etherealness | — | 遭排出 移動呎數 × 2 力場 |
| 7環 | 投射幻影 | Project Image | — | 智力檢定 DC 13 |
| 7環 | 再生術 | Regenerate | — | 4d8+15 治療 · 每回合 1 治療 |
| 7環 | 復活術 | Resurrection | — | 復活 全滿 治療 |
| 8環 | 動物化形 | Animal Shapes | — | 新形體 HP 臨時 HP |
| 8環 | 迷宮術 | Maze | — | 智力檢定 DC 20 |
| 9環 | 群體治癒術 | Mass Heal | — | 合計至多 700 治療 |
| 9環 | 律令治癒 | Power Word Heal | — | 全滿 治療 |
| 9環 | 形體變化 | Shapechange | — | 新形體 HP 臨時 HP |
| 9環 | 完全復活術 | True Resurrection | — | 復活 全滿 治療 |
| 9環 | 祈願術 | Wish | — | 治療選項 全滿 治療 · 反噬每環 1d10 黯蝕 |

## 補充或修正（61）

| 環級 | 名稱 | 英文名 | 舊版 | 新版 |
|---|---|---|---|---|
| 戲法 | 寒顫之觸 | Chill Touch | 命中 +5 · 1d10 死靈 | 命中 +5 · 1d10 黯蝕 |
| 戲法 | 魔能爆 | Eldritch Blast | 命中 +5 · 1 道 × 1d10 | 命中 +5 · 1 道 × 1d10 力場 |
| 戲法 | 橡棍術 | Shillelagh | 1d8 | 武器命中（施法屬性） · 武器 1d8+3 |
| 戲法 | 術法爆發 | Sorcerous Burst | 1d8 | 命中 +5 · 1d8 多種屬性 |
| 戲法 | 克敵機先 | True Strike | 武器傷害 | 武器命中（施法屬性） · 武器傷害 |
| 1環 | 災禍術 | Bane | 魅力 DC 13 | 魅力 DC 13 · 攻擊與豁免 −1d4 |
| 1環 | 幻色法球 | Chromatic Orb | 命中 +5 | 命中 +5 · 3d8 多種屬性 |
| 1環 | 誘捕打擊 | Ensnaring Strike | 力量 DC 13 · 1d6 穿刺 | 力量 DC 13 · 每回合 1d6 穿刺 |
| 1環 | 冰刃 | Ice Knife | 命中 +5 · 敏捷 DC 13 · 1d10 穿刺 | 命中 +5 · 敏捷 DC 13 · 命中 1d10 穿刺 · 爆炸 2d6 寒冷 |
| 1環 | 造成傷勢 | Inflict Wounds | 體質 DC 13 · 2d10 死靈 | 體質 DC 13 · 2d10 黯蝕 |
| 1環 | 魔法飛彈 | Magic Missile | 每發 1d4 + 1 力場 | 每發 1d4+1 力場 |
| 1環 | 熾炎斬 | Searing Smite | 體質 DC 13 · 1d6 火焰 | 體質 DC 13 · 命中及每回合 1d6 火焰 |
| 2環 | 強酸箭 | Acid Arrow | 命中 +5 · 4d4 強酸 | 命中 +5 · 命中 4d4 強酸 · 延遲 2d4 強酸 |
| 2環 | 龍息術 | Dragon's Breath | 敏捷 DC 13 | 敏捷 DC 13 · 3d6 多種屬性 |
| 2環 | 變巨/縮小術 | Enlarge/Reduce | 體質 DC 13 | 體質 DC 13 · 武器傷害 ±1d4 |
| 2環 | 火焰刀 | Flame Blade | 命中 +5 | 命中 +5 · 3d6+3 火焰 |
| 2環 | 衰弱射線 | Ray of Enfeeblement | 體質 DC 13 | 體質 DC 13 · 傷害 −1d8 |
| 2環 | 荊棘叢生 | Spike Growth | 2d4 穿刺 | 感知檢定 DC 13 · 每 5 呎 2d4 穿刺 |
| 2環 | 靈體武器 | Spiritual Weapon | 命中 +5 | 命中 +5 · 1d8+3 力場 |
| 2環 | 蛛網術 | Web | 敏捷 DC 13 · 2d4 火焰 | 敏捷 DC 13 · 燃燒時 2d4 火焰 |
| 3環 | 希望信標 | Beacon of Hope | 感知 DC 13 | 治療取最大值 |
| 3環 | 降咒 | Bestow Curse | 感知 DC 13 | 感知 DC 13 · 詛咒額外 1d8 黯蝕 |
| 3環 | 召雷術 | Call Lightning | 敏捷 DC 13 · 3d10 閃電 | 敏捷 DC 13 · 3d10 閃電 · 風暴額外 1d10 閃電 |
| 3環 | 守衛銘文 | Glyph of Warding | 敏捷 DC 13 | 敏捷 DC 13 · 爆炸 5d8 多種屬性 |
| 3環 | 融身入石 | Meld into Stone | 6d6 力場 | 遭排出 6d6 力場 · 完全毀壞 50 力場 |
| 3環 | 靈體守衛 | Spirit Guardians | 感知 DC 13 · 3d8 光耀 | 感知 DC 13 · 3d8 黯蝕／光耀 |
| 3環 | 吸血鬼之觸 | Vampiric Touch | 命中 +5 · 3d6 死靈 | 命中 +5 · 3d6 黯蝕 · 傷害的一半 治療 |
| 4環 | 枯萎術 | Blight | 體質 DC 13 · 8d8 死靈 | 體質 DC 13 · 8d8 黯蝕 |
| 4環 | 操控水體 | Control Water | 力量 DC 13 · 2d8 鈍擊 | 力量 DC 13 · 漩渦 2d8 鈍擊 |
| 4環 | 次元門 | Dimension Door | 4d6 力場 | 傳送失敗 4d6 力場 |
| 4環 | 虔誠守衛 | Guardian of Faith | 敏捷 DC 13 | 敏捷 DC 13 · 20 光耀 |
| 4環 | 冰風暴 | Ice Storm | 敏捷 DC 13 · 2d10 鈍擊 | 敏捷 DC 13 · 2d10 鈍擊 · 4d6 寒冷 |
| 4環 | 變形術 | Polymorph | 感知 DC 13 | 感知 DC 13 · 新形體 HP 臨時 HP |
| 4環 | 硫酸法球 | Vitriolic Sphere | 敏捷 DC 13 · 10d4 強酸 | 敏捷 DC 13 · 10d4 強酸 · 延遲 5d4 強酸 |
| 5環 | 奧法之掌 | Arcane Hand | 命中 +5 · 力量 DC 13 · 5d8 力場 | 命中 +5 · 敏捷／力量 DC 13 · 拳擊 5d8 力場 · 擠壓 4d6+3 鈍擊 |
| 5環 | 召喚元素生物 | Conjure Elemental | 敏捷 DC 13 | 敏捷 DC 13 · 8d8 多種屬性 · 後續 4d8 多種屬性 |
| 5環 | 異界探知 | Contact Other Plane | 智力 DC 13 · 6d6 心靈 | 智力 DC 15 · 自身 6d6 心靈 |
| 5環 | 疫病術 | Contagion | 體質 DC 13 · 11d8 死靈 | 體質 DC 13 · 11d8 黯蝕 |
| 5環 | 焰擊術 | Flame Strike | 敏捷 DC 13 · 5d6 火焰 | 敏捷 DC 13 · 5d6 火焰 · 5d6 光耀 |
| 5環 | 指使術 | Geas | 感知 DC 13 · 5d10 心靈 | 感知 DC 13 · 違令 5d10 心靈 |
| 6環 | 死亡之環 | Circle of Death | 體質 DC 13 · 8d8 死靈 | 體質 DC 13 · 8d8 黯蝕 |
| 6環 | 召喚精類生物 | Conjure Fey | 命中 +5 | 命中 +5 · 3d12+3 心靈 |
| 6環 | 解離術 | Disintegrate | 敏捷 DC 13 · 10d6 + 40 力場 | 敏捷 DC 13 · 10d6+40 力場 |
| 6環 | 傷害術 | Harm | 體質 DC 13 · 14d6 死靈 | 體質 DC 13 · 14d6 黯蝕 |
| 6環 | 冰牆術 | Wall of Ice | 敏捷 DC 13 · 10d6 寒冷 | 敏捷／體質 DC 13 · 冰牆 10d6 寒冷 · 寒氣 5d6 寒冷 |
| 6環 | 棘牆術 | Wall of Thorns | 敏捷 DC 13 · 7d8 穿刺 | 敏捷 DC 13 · 形成 7d8 穿刺 · 穿越 7d8 揮砍 |
| 7環 | 奧法之劍 | Arcane Sword | 命中 +5 | 命中 +5 · 4d12+3 力場 |
| 7環 | 召喚天界生物 | Conjure Celestial | 敏捷 DC 13 · 6d12 光耀 | 敏捷 DC 13 · 治癒模式 4d12+3 治療 · 傷害模式 6d12 光耀 |
| 7環 | 延遲爆裂火球 | Delayed Blast Fireball | 敏捷 DC 13 | 敏捷 DC 13 · 基礎 12d6 火焰 · 每回合增加 1d6 火焰 |
| 7環 | 死亡一指 | Finger of Death | 體質 DC 13 · 7d8 + 30 死靈 | 體質 DC 13 · 7d8+30 黯蝕 |
| 7環 | 虹光噴射 | Prismatic Spray | 敏捷 DC 13 | 敏捷／體質／感知 DC 13 · 依顏色 12d6 多種屬性 |
| 7環 | 徽記術 | Symbol | 體質 DC 13 · 10d10 死靈 | 體質／感知 DC 13 · 死亡印記 10d10 黯蝕 |
| 7環 | 傳送術 | Teleport | 3d10 力場 | 傳送事故 3d10 力場 |
| 8環 | 地震術 | Earthquake | 敏捷 DC 13 · 12d6 鈍擊 | 敏捷 DC 13 · 建築 50 鈍擊 · 倒塌 12d6 鈍擊 |
| 8環 | 海嘯術 | Tsunami | 力量 DC 13 · 6d10 鈍擊 | 力量 DC 13 · 起始 6d10 鈍擊 · 後續逐輪減 1d10 5d10 鈍擊 |
| 9環 | 流星爆 | Meteor Swarm | 敏捷 DC 13 · 20d6 火焰 | 敏捷 DC 13 · 20d6 火焰 · 20d6 鈍擊 |
| 9環 | 律令死亡 | Power Word Kill | 12d12 心靈 | 超過 100 HP 12d12 心靈 |
| 9環 | 虹光法牆 | Prismatic Wall | 體質 DC 13 | 體質／敏捷／感知 DC 13 · 依顏色 12d6 多種屬性 |
| 9環 | 復仇風暴 | Storm of Vengeance | 體質 DC 13 · 2d6 雷鳴 | 體質／敏捷 DC 13 · 第1輪 2d6 雷鳴 · 第2輪 4d6 強酸 · 第3輪 10d6 閃電 · 第4輪 2d6 鈍擊 · 第5–10輪 1d6 寒冷 |
| 9環 | 完全變形術 | True Polymorph | 感知 DC 13 | 感知 DC 13 · 新形體 HP 臨時 HP |
| 9環 | 怪影殺手 | Weird | 感知 DC 13 · 10d10 心靈 | 感知 DC 13 · 起始 10d10 心靈 · 後續 5d10 心靈 |

## 摘要相同（102）

| 環級 | 名稱 | 英文名 | 舊版 | 新版 |
|---|---|---|---|---|
| 戲法 | 酸液濺爆 | Acid Splash | 敏捷 DC 13 · 1d6 強酸 | 敏捷 DC 13 · 1d6 強酸 |
| 戲法 | 火焰箭 | Fire Bolt | 命中 +5 · 1d10 火焰 | 命中 +5 · 1d10 火焰 |
| 戲法 | 毒氣噴灑 | Poison Spray | 命中 +5 · 1d12 毒素 | 命中 +5 · 1d12 毒素 |
| 戲法 | 燃火術 | Produce Flame | 命中 +5 · 1d8 火焰 | 命中 +5 · 1d8 火焰 |
| 戲法 | 冷凍射線 | Ray of Frost | 命中 +5 · 1d8 寒冷 | 命中 +5 · 1d8 寒冷 |
| 戲法 | 聖焰 | Sacred Flame | 敏捷 DC 13 · 1d8 光耀 | 敏捷 DC 13 · 1d8 光耀 |
| 戲法 | 電爪 | Shocking Grasp | 命中 +5 · 1d8 閃電 | 命中 +5 · 1d8 閃電 |
| 戲法 | 星光縷 | Starry Wisp | 命中 +5 · 1d8 光耀 | 命中 +5 · 1d8 光耀 |
| 戲法 | 惡毒嘲笑 | Vicious Mockery | 感知 DC 13 · 1d6 心靈 | 感知 DC 13 · 1d6 心靈 |
| 1環 | 化獸為友 | Animal Friendship | 感知 DC 13 | 感知 DC 13 |
| 1環 | 燃燒之手 | Burning Hands | 敏捷 DC 13 · 3d6 火焰 | 敏捷 DC 13 · 3d6 火焰 |
| 1環 | 魅惑人類 | Charm Person | 感知 DC 13 | 感知 DC 13 |
| 1環 | 七彩噴射 | Color Spray | 體質 DC 13 | 體質 DC 13 |
| 1環 | 命令術 | Command | 感知 DC 13 | 感知 DC 13 |
| 1環 | 治療傷勢 | Cure Wounds | 2d8+3 治療 | 2d8+3 治療 |
| 1環 | 噪音暗語 | Dissonant Whispers | 感知 DC 13 · 3d6 心靈 | 感知 DC 13 · 3d6 心靈 |
| 1環 | 糾纏術 | Entangle | 力量 DC 13 | 力量 DC 13 |
| 1環 | 妖火術 | Faerie Fire | 敏捷 DC 13 | 敏捷 DC 13 |
| 1環 | 油膩術 | Grease | 敏捷 DC 13 | 敏捷 DC 13 |
| 1環 | 光導箭 | Guiding Bolt | 命中 +5 · 4d6 光耀 | 命中 +5 · 4d6 光耀 |
| 1環 | 治癒真言 | Healing Word | 2d4+3 治療 | 2d4+3 治療 |
| 1環 | 煉獄叱喝 | Hellish Rebuke | 敏捷 DC 13 · 2d10 火焰 | 敏捷 DC 13 · 2d10 火焰 |
| 1環 | 狂笑術 | Hideous Laughter | 感知 DC 13 | 感知 DC 13 |
| 1環 | 致病射線 | Ray of Sickness | 命中 +5 · 2d8 毒素 | 命中 +5 · 2d8 毒素 |
| 1環 | 聖域術 | Sanctuary | 感知 DC 13 | 感知 DC 13 |
| 1環 | 睡眠術 | Sleep | 感知 DC 13 | 感知 DC 13 |
| 1環 | 雷鳴波 | Thunderwave | 體質 DC 13 · 2d8 雷鳴 | 體質 DC 13 · 2d8 雷鳴 |
| 2環 | 動物信使 | Animal Messenger | 魅力 DC 13 | 魅力 DC 13 |
| 2環 | 目盲/耳聾術 | Blindness/Deafness | 體質 DC 13 | 體質 DC 13 |
| 2環 | 安定心神 | Calm Emotions | 魅力 DC 13 | 魅力 DC 13 |
| 2環 | 偵測思想 | Detect Thoughts | 感知 DC 13 | 感知 DC 13 |
| 2環 | 注目術 | Enthrall | 感知 DC 13 | 感知 DC 13 |
| 2環 | 熾焰法球 | Flaming Sphere | 敏捷 DC 13 · 2d6 火焰 | 敏捷 DC 13 · 2d6 火焰 |
| 2環 | 造風術 | Gust of Wind | 力量 DC 13 | 力量 DC 13 |
| 2環 | 灼熱金屬 | Heat Metal | 體質 DC 13 · 2d8 火焰 | 體質 DC 13 · 2d8 火焰 |
| 2環 | 人類定身術 | Hold Person | 感知 DC 13 | 感知 DC 13 |
| 2環 | 浮空術 | Levitate | 體質 DC 13 | 體質 DC 13 |
| 2環 | 心靈探針 | Mind Spike | 感知 DC 13 · 3d8 心靈 | 感知 DC 13 · 3d8 心靈 |
| 2環 | 月華之光 | Moonbeam | 體質 DC 13 · 2d10 光耀 | 體質 DC 13 · 2d10 光耀 |
| 2環 | 魅影之力 | Phantasmal Force | 智力 DC 13 · 2d8 心靈 | 智力 DC 13 · 2d8 心靈 |
| 2環 | 灼熱射線 | Scorching Ray | 命中 +5 · 每道 2d6 火焰 | 命中 +5 · 每道 2d6 火焰 |
| 2環 | 粉碎音波 | Shatter | 體質 DC 13 · 3d8 雷鳴 | 體質 DC 13 · 3d8 雷鳴 |
| 2環 | 暗示術 | Suggestion | 感知 DC 13 | 感知 DC 13 |
| 2環 | 誠實之域 | Zone of Truth | 魅力 DC 13 | 魅力 DC 13 |
| 3環 | 召喚動物 | Conjure Animals | 敏捷 DC 13 · 3d10 揮砍 | 敏捷 DC 13 · 3d10 揮砍 |
| 3環 | 反制法術 | Counterspell | 體質 DC 13 | 體質 DC 13 |
| 3環 | 恐懼術 | Fear | 感知 DC 13 | 感知 DC 13 |
| 3環 | 火球術 | Fireball | 敏捷 DC 13 · 8d6 火焰 | 敏捷 DC 13 · 8d6 火焰 |
| 3環 | 催眠圖紋 | Hypnotic Pattern | 感知 DC 13 | 感知 DC 13 |
| 3環 | 閃電束 | Lightning Bolt | 敏捷 DC 13 · 8d6 閃電 | 敏捷 DC 13 · 8d6 閃電 |
| 3環 | 防護法陣 | Magic Circle | 魅力 DC 13 | 魅力 DC 13 |
| 3環 | 群體治癒真言 | Mass Healing Word | 2d4+3 治療 | 2d4+3 治療 |
| 3環 | 雪雨暴 | Sleet Storm | 敏捷 DC 13 | 敏捷 DC 13 |
| 3環 | 緩速術 | Slow | 感知 DC 13 | 感知 DC 13 |
| 3環 | 臭雲術 | Stinking Cloud | 體質 DC 13 | 體質 DC 13 |
| 3環 | 風牆術 | Wind Wall | 力量 DC 13 · 4d8 鈍擊 | 力量 DC 13 · 4d8 鈍擊 |
| 4環 | 放逐術 | Banishment | 魅力 DC 13 | 魅力 DC 13 |
| 4環 | 黑觸手術 | Black Tentacles | 力量 DC 13 · 3d6 鈍擊 | 力量 DC 13 · 3d6 鈍擊 |
| 4環 | 魅惑怪物 | Charm Monster | 感知 DC 13 | 感知 DC 13 |
| 4環 | 強迫術 | Compulsion | 感知 DC 13 | 感知 DC 13 |
| 4環 | 困惑術 | Confusion | 感知 DC 13 | 感知 DC 13 |
| 4環 | 召喚林地之精 | Conjure Woodland Beings | 感知 DC 13 · 5d8 力場 | 感知 DC 13 · 5d8 力場 |
| 4環 | 支配野獸 | Dominate Beast | 感知 DC 13 | 感知 DC 13 |
| 4環 | 忠犬術 | Faithful Hound | 敏捷 DC 13 · 4d8 力場 | 敏捷 DC 13 · 4d8 力場 |
| 4環 | 魅影殺手 | Phantasmal Killer | 感知 DC 13 · 4d10 心靈 | 感知 DC 13 · 4d10 心靈 |
| 4環 | 魔封法球 | Resilient Sphere | 敏捷 DC 13 | 敏捷 DC 13 |
| 4環 | 火牆術 | Wall of Fire | 敏捷 DC 13 · 5d8 火焰 | 敏捷 DC 13 · 5d8 火焰 |
| 5環 | 死雲術 | Cloudkill | 體質 DC 13 · 5d8 毒素 | 體質 DC 13 · 5d8 毒素 |
| 5環 | 寒冰錐 | Cone of Cold | 體質 DC 13 · 8d8 寒冷 | 體質 DC 13 · 8d8 寒冷 |
| 5環 | 反制善惡 | Dispel Evil and Good | 魅力 DC 13 | 魅力 DC 13 |
| 5環 | 支配人類 | Dominate Person | 感知 DC 13 | 感知 DC 13 |
| 5環 | 託夢術 | Dream | 感知 DC 13 · 3d6 心靈 | 感知 DC 13 · 3d6 心靈 |
| 5環 | 怪物定身術 | Hold Monster | 感知 DC 13 | 感知 DC 13 |
| 5環 | 疫病蟲群 | Insect Plague | 體質 DC 13 · 4d10 穿刺 | 體質 DC 13 · 4d10 穿刺 |
| 5環 | 群體治療傷勢 | Mass Cure Wounds | 5d8+3 治療 | 5d8+3 治療 |
| 5環 | 修改記憶 | Modify Memory | 感知 DC 13 | 感知 DC 13 |
| 5環 | 異界誓縛 | Planar Binding | 魅力 DC 13 | 魅力 DC 13 |
| 5環 | 探知 | Scrying | 感知 DC 13 | 感知 DC 13 |
| 5環 | 偽裝術 | Seeming | 魅力 DC 13 | 魅力 DC 13 |
| 5環 | 心靈遙控 | Telekinesis | 力量 DC 13 | 力量 DC 13 |
| 5環 | 石牆術 | Wall of Stone | 敏捷 DC 13 | 敏捷 DC 13 |
| 6環 | 劍刃障壁 | Blade Barrier | 敏捷 DC 13 · 6d10 力場 | 敏捷 DC 13 · 6d10 力場 |
| 6環 | 連環閃電 | Chain Lightning | 敏捷 DC 13 · 10d8 閃電 | 敏捷 DC 13 · 10d8 閃電 |
| 6環 | 攝心目光 | Eyebite | 感知 DC 13 | 感知 DC 13 |
| 6環 | 石化術 | Flesh to Stone | 體質 DC 13 | 體質 DC 13 |
| 6環 | 冰凍法球 | Freezing Sphere | 體質 DC 13 · 10d6 寒冷 | 體質 DC 13 · 10d6 寒冷 |
| 6環 | 狂舞術 | Irresistible Dance | 感知 DC 13 | 感知 DC 13 |
| 6環 | 魔魂壺 | Magic Jar | 魅力 DC 13 | 魅力 DC 13 |
| 6環 | 群體暗示術 | Mass Suggestion | 感知 DC 13 | 感知 DC 13 |
| 6環 | 烈日光束 | Sunbeam | 體質 DC 13 · 6d8 光耀 | 體質 DC 13 · 6d8 光耀 |
| 7環 | 聖言術 | Divine Word | 魅力 DC 13 | 魅力 DC 13 |
| 7環 | 火焰風暴 | Fire Storm | 敏捷 DC 13 · 7d10 火焰 | 敏捷 DC 13 · 7d10 火焰 |
| 7環 | 力場監牢 | Forcecage | 魅力 DC 13 | 魅力 DC 13 |
| 7環 | 重力反轉 | Reverse Gravity | 敏捷 DC 13 | 敏捷 DC 13 |
| 8環 | 嫌惡/共感術 | Antipathy/Sympathy | 感知 DC 13 | 感知 DC 13 |
| 8環 | 惑亂術 | Befuddlement | 智力 DC 13 · 10d12 心靈 | 智力 DC 13 · 10d12 心靈 |
| 8環 | 支配怪物 | Dominate Monster | 感知 DC 13 | 感知 DC 13 |
| 8環 | 神聖靈光 | Holy Aura | 體質 DC 13 | 體質 DC 13 |
| 8環 | 焚雲術 | Incendiary Cloud | 敏捷 DC 13 · 10d8 火焰 | 敏捷 DC 13 · 10d8 火焰 |
| 8環 | 律令震懾 | Power Word Stun | 體質 DC 13 | 體質 DC 13 |
| 8環 | 陽炎爆 | Sunburst | 體質 DC 13 · 12d6 光耀 | 體質 DC 13 · 12d6 光耀 |
| 9環 | 禁錮術 | Imprisonment | 感知 DC 13 | 感知 DC 13 |

## 無獨立戰鬥摘要（128）

| 環級 | 名稱 | 英文名 | 舊版 | 新版 |
|---|---|---|---|---|
| 戲法 | 舞光術 | Dancing Lights | — | — |
| 戲法 | 德魯伊伎倆 | Druidcraft | — | — |
| 戲法 | 元素戲法 | Elementalism | — | — |
| 戲法 | 光亮術 | Light | — | — |
| 戲法 | 法師之手 | Mage Hand | — | — |
| 戲法 | 修復術 | Mending | — | — |
| 戲法 | 傳訊術 | Message | — | — |
| 戲法 | 魔法技倆 | Prestidigitation | — | — |
| 戲法 | 拯救瀕死 | Spare the Dying | — | — |
| 戲法 | 奇術 | Thaumaturgy | — | — |
| 1環 | 警報術 | Alarm | — | — |
| 1環 | 通曉語言 | Comprehend Languages | — | — |
| 1環 | 造水/枯水術 | Create or Destroy Water | — | — |
| 1環 | 偵測善惡 | Detect Evil and Good | — | — |
| 1環 | 偵測魔法 | Detect Magic | — | — |
| 1環 | 偵測毒素或疾病 | Detect Poison and Disease | — | — |
| 1環 | 腳底抹油 | Expeditious Retreat | — | — |
| 1環 | 羽落術 | Feather Fall | — | — |
| 1環 | 尋獲魔寵 | Find Familiar | — | — |
| 1環 | 浮碟術 | Floating Disk | — | — |
| 1環 | 雲霧術 | Fog Cloud | — | — |
| 1環 | 鑑定術 | Identify | — | — |
| 1環 | 迷幻手稿 | Illusory Script | — | — |
| 1環 | 跳躍術 | Jump | — | — |
| 1環 | 大步奔行 | Longstrider | — | — |
| 1環 | 防護善惡 | Protection from Evil and Good | — | — |
| 1環 | 淨化飲食 | Purify Food and Drink | — | — |
| 1環 | 動物交談術 | Speak with Animals | — | — |
| 1環 | 隱形僕役 | Unseen Servant | — | — |
| 2環 | 秘法鎖 | Arcane Lock | — | — |
| 2環 | 奧法師魔法靈光 | Arcanist's Magic Aura | — | — |
| 2環 | 卜筮 | Augury | — | — |
| 2環 | 樹膚術 | Barkskin | — | — |
| 2環 | 朦朧術 | Blur | — | — |
| 2環 | 不滅明焰 | Continual Flame | — | — |
| 2環 | 黑暗術 | Darkness | — | — |
| 2環 | 黑暗視覺 | Darkvision | — | — |
| 2環 | 強化屬性 | Enhance Ability | — | — |
| 2環 | 尋找陷阱 | Find Traps | — | — |
| 2環 | 遺體防腐 | Gentle Repose | — | — |
| 2環 | 隱形術 | Invisibility | — | — |
| 2環 | 敲擊術 | Knock | — | — |
| 2環 | 次級復原術 | Lesser Restoration | — | — |
| 2環 | 動植物定位術 | Locate Animals or Plants | — | — |
| 2環 | 物品定位術 | Locate Object | — | — |
| 2環 | 魔嘴術 | Magic Mouth | — | — |
| 2環 | 鏡影術 | Mirror Image | — | — |
| 2環 | 迷蹤步 | Misty Step | — | — |
| 2環 | 行蹤無跡 | Pass without Trace | — | — |
| 2環 | 防護毒素 | Protection from Poison | — | — |
| 2環 | 通天繩 | Rope Trick | — | — |
| 2環 | 識破隱形 | See Invisibility | — | — |
| 2環 | 沉默術 | Silence | — | — |
| 2環 | 蛛行術 | Spider Climb | — | — |
| 3環 | 活化死屍 | Animate Dead | — | — |
| 3環 | 閃現術 | Blink | — | — |
| 3環 | 銳眼術 | Clairvoyance | — | — |
| 3環 | 創造飲食 | Create Food and Water | — | — |
| 3環 | 晝明術 | Daylight | — | — |
| 3環 | 解除魔法 | Dispel Magic | — | — |
| 3環 | 飛行術 | Fly | — | — |
| 3環 | 氣化形體 | Gaseous Form | — | — |
| 3環 | 加速術 | Haste | — | — |
| 3環 | 迴避偵測 | Nondetection | — | — |
| 3環 | 魅影駒 | Phantom Steed | — | — |
| 3環 | 植物滋長 | Plant Growth | — | — |
| 3環 | 防護能量 | Protection from Energy | — | — |
| 3環 | 移除詛咒 | Remove Curse | — | — |
| 3環 | 短訊術 | Sending | — | — |
| 3環 | 死者交談術 | Speak with Dead | — | — |
| 3環 | 植物交談術 | Speak with Plants | — | — |
| 3環 | 小屋術 | Tiny Hut | — | — |
| 3環 | 巧舌術 | Tongues | — | — |
| 3環 | 水下呼吸 | Water Breathing | — | — |
| 3環 | 水面行走 | Water Walk | — | — |
| 4環 | 秘法眼 | Arcane Eye | — | — |
| 4環 | 防死護咒 | Death Ward | — | — |
| 4環 | 預言術 | Divination | — | — |
| 4環 | 鬼斧神工 | Fabricate | — | — |
| 4環 | 行動自如術 | Freedom of Movement | — | — |
| 4環 | 高等隱形術 | Greater Invisibility | — | — |
| 4環 | 生物定位術 | Locate Creature | — | — |
| 4環 | 私人密室 | Private Sanctum | — | — |
| 4環 | 秘藏箱 | Secret Chest | — | — |
| 4環 | 塑石術 | Stone Shape | — | — |
| 4環 | 石膚術 | Stoneskin | — | — |
| 5環 | 反活物護罩 | Antilife Shell | — | — |
| 5環 | 啟蒙術 | Awaken | — | — |
| 5環 | 通神術 | Commune | — | — |
| 5環 | 問道自然 | Commune with Nature | — | — |
| 5環 | 造物術 | Creation | — | — |
| 5環 | 高等復原術 | Greater Restoration | — | — |
| 5環 | 聖居 | Hallow | — | — |
| 5環 | 通曉傳奇 | Legend Lore | — | — |
| 5環 | 假象術 | Mislead | — | — |
| 5環 | 穿牆術 | Passwall | — | — |
| 5環 | 轉生術 | Reincarnate | — | — |
| 5環 | 心靈聯結 | Telepathic Bond | — | — |
| 5環 | 傳送法陣 | Teleportation Circle | — | — |
| 5環 | 樹躍術 | Tree Stride | — | — |
| 5環 | 力牆術 | Wall of Force | — | — |
| 6環 | 觸發術 | Contingency | — | — |
| 6環 | 創造不死生物 | Create Undead | — | — |
| 6環 | 尋找捷徑 | Find the Path | — | — |
| 6環 | 法術無效結界 | Globe of Invulnerability | — | — |
| 6環 | 銅牆鐵壁 | Guards and Wards | — | — |
| 6環 | 瞬間召喚 | Instant Summons | — | — |
| 6環 | 地動術 | Move Earth | — | — |
| 6環 | 異界盟友 | Planar Ally | — | — |
| 6環 | 植物遁走術 | Transport via Plants | — | — |
| 6環 | 真知術 | True Seeing | — | — |
| 6環 | 御風而行 | Wind Walk | — | — |
| 6環 | 回返真言 | Word of Recall | — | — |
| 7環 | 豪宅術 | Magnificent Mansion | — | — |
| 7環 | 海市蜃樓 | Mirage Arcane | — | — |
| 7環 | 異界傳送 | Plane Shift | — | — |
| 7環 | 隔離術 | Sequester | — | — |
| 7環 | 擬像術 | Simulacrum | — | — |
| 8環 | 反魔法結界 | Antimagic Field | — | — |
| 8環 | 克隆術 | Clone | — | — |
| 8環 | 操控天氣 | Control Weather | — | — |
| 8環 | 創造半位面 | Demiplane | — | — |
| 8環 | 花言巧語 | Glibness | — | — |
| 8環 | 心靈屏障 | Mind Blank | — | — |
| 9環 | 星界投影 | Astral Projection | — | — |
| 9環 | 預視術 | Foresight | — | — |
| 9環 | 異界之門 | Gate | — | — |
| 9環 | 時間停止 | Time Stop | — | — |
