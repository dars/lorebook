# 牧師 2024 規則健檢與修正

日期：2026-11-29（Asia/Taipei）。範圍為單職牧師 1–20 級、內建生命領域、自訂子職授予、裝備效果、休息、角色載入與畫面／列印一致性。正式資料庫僅經匿名內容 API 與既有分享 RPC 讀取，沒有更新角色、執行 migration、commit、push 或部署。開始時工作目錄乾淨。

核心問題是自訂內容缺少可執行的授予與效果設定，以及部分角色特性未在建角／載入時補齊。一般準備數量表、法術位表、神聖火花成長、力量最低值的演算法原本已正確；不應為了讓單張卡符合條件式預期而改寫這些規則。

## 已確認問題與根因

| 優先度 | 確認結果 | 根因與修正 |
| --- | --- | --- |
| P0 | 自訂子職無法表達分級的始終準備法術 | `SubclassFeature` 原本只有文字與次數。新增 `spellGrants`，以完整法術快照、取得等級、施法屬性授予；重用現有 `alwaysPrepared` 與 `castingSources`。不用子職名稱硬編碼光明領域。 |
| P0 | 六個領域法術顯示自創且占名額 | 案例的六筆確實有 `homebrewId`，不是前端按牧師清單誤判。其資料沒有始終準備／領域來源。新子職編輯器可跨職業選取系統法術與自創收藏，明確授予後不占一般名額；舊自創版本不按同名自動替換。 |
| P0 | 1 級施法／神聖職責缺失，6／17 級出現通用佔位能力 | 內容庫有資料，但建角未補齊牧師特性，升級直接帶入 `Subclass Feature`；職業互斥分支也可能同時帶入。新增可重複執行的特性校正，補已達等級的 SRD 能力，只保留已選分支，去除通用佔位。ASI 紀錄不再次加屬性。 |
| P0 | 降級／換子職會留下舊特性、資源或固定法術 | 原同步主要新增。現在按來源撤回失效的內建特性、有來源鍵的自訂子職特性、子職資源及自動法術；法術重疊時保留其他授予與原手動狀態。 |
| P0 | 斗篷無法設定全豁免 +1 | 原 `EquipmentEffect` 沒有豁免效果，顯示只從屬性與熟練計算。新增 `saveBonus`，所有畫面／列印共用 `effectiveSavingThrow`。案例本身只填了 `acBonus:1`，也需要擁有者補設定。 |
| P0 | 護符無法設定法術 DC 加值 | 原本已有法術攻擊加值，沒有 DC 效果。新增 `spellDcBonus`，測試 +1／+2／+3 與穿戴、同調、生效條件。案例護符沒有任何效果設定。 |
| P1 | 裝備額外使用次數會與職業資源混在一起 | 新增物品內獨立 `resources`，可消耗、手動回復、長休回滿；短休不回復，卸下不回滿，不增加職業引導神力上限。 |
| P1 | 自訂子職不能在高等級改變原池的恢復方式 | 新增 `resourceUpgrades`。例如原池在 6 級改為短休回滿，保留已消耗次數，不另建第二池。編輯器與來源更新流程均可保存。 |
| P1 | 舊中文資源及同名來源可能混淆 | 共用職業資源查找排除帶子職／成長來源鍵的資源；舊中文名稱可辨識並補英文識別。神聖介入特殊冷卻不套到同名自訂資源。 |
| P1 | 畫面只顯示數量，列印漏掉來源／始終準備語意 | 新增共用準備數摘要，顯示一般數／上限、始終準備與戲法。列印尊重 `alwaysPrepared`，顯示授予來源、免費施放與新法術的規則來源。 |

## 原規則正確而保留的部分

牧師一般準備數原已使用 2024 的等級表，6 級為 10，不受 WIS 影響；1–20 級的 PB、戲法及每環法術位均由獨立期望值測試。引導神力的 2／6／18 級上限及短休 +1、長休全滿原已實作，這次補上來源隔離、舊資料校正與完整邊界測試。神聖火花 6 級為 1d8＋WIS，7／13／18 級增骰；灼燒不死用 WIS 骰數、至少 1d8，與驅散共用一次消耗。這些成長與準備機制符合 [2024 Basic Rules 牧師章節](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes#Cleric)。

力量護手原已使用 `abilityFloor`，取基礎力量與 19 的較大值，並連動力量技能、豁免、武器命中與傷害。此次保留演算法，增加停用、取消同調與高於 19 的回歸測試。

神聖職責的護甲／武器熟練、額外戲法與技能加值，祝福打擊 7／14 級分支，以及生命領域 3／6／17 級特性沿用既有規則機制；這次修正其取得、保留與撤回的流程。生命領域是資料庫中唯一的內建牧師子職。

## 指定案例的實際狀態

以下是經公開頁與唯讀 `get_shared_character` RPC 核對的必要摘要；報告與測試不保存角色 ID、分享 token、完整角色文件、使用者識別或憑證。

- 6 級牧師，侍僧，已選 Protector。法術新手清單為 Cleric、屬性 WIS，提供一個始終準備的一環法術與兩個額外戲法。
- 實際有 11 個環級法術：4 個一般牧師法術、6 個手填自創領域法術、1 個專長授予法術。這不是「10 個一般＋6 個領域＋1 個專長」的完整配置。
- 自訂子職快照只有兩個 3 級能力，沒有 6／17 級能力或領域法術表。守禦資源上限 4、剩餘 3、長休恢復；系統沒有足夠資料自行判定 6 級升級設定。
- 6 個戲法、法術位上限 4／3／3 正確；剩餘法術位由既有消耗另計。
- 基礎 STR 15，已裝備且同調的護手將有效 STR 設為 19；其他屬性與需求提供值相符。原資料中的靜態 AC 不是顯示權威；胸甲、盾、斗篷的衍生 AC 為 19，先攻 +2、被動察覺 14、速度 30 呎。
- 斗篷只填 AC +1，未填全豁免效果與同調要求。護符沒有效果、獨立次數或同調要求，稀有度／加值不能由名字推定。
- 因此原資料算出的豁免仍為 +4／+2／+2／+2／+7／+2，法術 DC 15、命中 +7。合成測試在明確啟用全豁免 +1、法術攻擊／DC +1 時，驗證需求中的 +5／+3／+3／+3／+8／+3、DC 16、命中 +8。

本機公開頁已驗證一般 10／10、始終準備 1、戲法 6；原資料保留，所以這個數字不會自動變成 17。新授予結構的合成測試驗證 10＋6＋1 與 4＋2，並驗證重疊來源不重複顯示、撤回其中來源不刪另一來源。

## 資料架構與遷移

內容庫由外部 `5etools/scripts/import_to_supabase.py` 匯入，依 `srd52` 過濾；本次唯讀檢查其程式與資料庫，沒有執行匯入。牧師資料來源為 XPHB，內建子職只有 Life Domain。需求列出的十個領域法術定義全都已存在於 `v_spells`，標記 XPHB／SRD；缺的是自訂子職對它們的授予關聯。

角色與使用者子職既有資料都存於 JSONB 文件。以下是可選欄位擴充，不新增 SQL schema，也不需要正式資料庫 migration：

| 模型 | 新增內容 | 相容處理 |
| --- | --- | --- |
| `Spell` | `rulesSource`、`subclassGrantBase` | 新內容庫快照記錄 2024、XPHB／SRD 範圍與 catalog ID。舊快照沒有來源時不假造版本；授予覆層保存原手動／其他來源的準備狀態。 |
| `SubclassFeature` | `spellGrants`、`resourceUpgrades` | 未設定就保持原語意；完整未來授予保存在角色快照，升級不依賴原收藏仍存在。 |
| `CharacterFeature` | `subclassFeatureKey`、`customClassFeatureKey` | 自訂子職／職業新授予記錄快照來源，支援補齊與撤回。未帶鍵的舊手填文字保留，完全相同者不重複授予，也不擅自認領。職業來源鍵於 12/01 複審補入。 |
| `EquipmentEffect` | `saveBonus`、`spellDcBonus` | 舊效果原樣保留；只有明確新增設定才生效。 |
| `Equipment` | `resources` | 使用次數跟著物品持久化，與職業資源隔離；無欄位的舊物品不變。 |

讀取時的校正可重複執行，且與主人端、公開端共用 `parseCharacter`。升級、補選、更新子職與本機 store 亦同步授予。修正不自動寫回資料庫，只有使用者後續正常儲存才保存新欄位。舊的同名自創法術與系統法術不合併；自創的描述與效果可能合法不同。

原本就沒有完整快照的內建領域法術，仍須經「成長選擇」取用內容庫，讀取路徑不會虛構全文。生命領域既有自動授予會在降級／換子職時撤回；仍由專長等來源授予的同一道法術保留。

## 規則來源與內容界線

執行規則以 [SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf) 與 2024 Basic Rules 交叉核對；來源頁及專案既有授權聲明使用 [SRD 的 CC-BY-4.0 授權](https://www.dndbeyond.com/srd)。[PHB 2024 官方勘誤 v1.0](https://media.dndbeyond.com/compendium-images/errata/PHB-24/PHB-2024_v1.pdf) 沒有改動本次牧師職業成長表。這不代表已證明所有第三方／使用者上傳內容都具有再散布權利。

[官方牧師差異說明](https://www.dndbeyond.com/posts/1767-2024-cleric-vs-2014-cleric-whats-new) 與 [Roll20 的 2024 Light Domain](https://roll20.net/compendium/dnd5e/Subclasses%3ALight%20Domain?expansion=32231) 用於核對使用者提出的疑點，不把其全文加入公開內容庫。Roll20 可讀段落確認 3 級兩項能力、6 級同池短休恢復與臨時 HP，以及 17 級 Corona 的魔法動作、一分鐘、60 呎明光加 30 呎微光、指定豁免劣勢和 WIS 次數／長休恢復。案例缺少後兩個等級的快照，故沒有以同名判斷補寫。

虔誠護符的版本、稀有度與同調資格未由案例明確記錄；可用新的通用效果與物品次數表達使用者要求的條件，但不新增未授權的官方物品定義，也不宣稱名稱相同就一定有 +1。

## 驗證

- 回歸測試涵蓋牧師 1–20 級、各環法術位、不同 WIS、3／5／7／9 級授予、專長與子職重疊、移除來源、反覆載入與序列化、互斥選擇、降級、裝備開關、物品獨立次數、5→6 級資源恢復、神聖火花門檻、引導神力共用與各休息模式。
- 畫面與列印經 React 實際渲染測試核對準備數、來源與豁免；本機分享頁以正式唯讀資料完成瀏覽器畫面檢查。登入後收藏編輯與完整互動列印對話框未以正式帳號操作。
- 首次驗證：全套 Vitest 73 個測試檔、1,317 項測試通過；`npx tsc --noEmit`、`npx eslint .`、`git diff --check` 與正式 `npm run build` 均通過。其餘職業原有測試一併執行。12/01 複審結果見下節。
- Build 初次受網路限制無法下載既有 Google Fonts；另一次命中先前沙箱失敗快取。將產物保留至暫存目錄並重新建置後通過。既有 middleware 淘汰提示仍存在，與這次規則修正無關。

## 尚有限制與後續操作

1. 本專案實作目前是單職、2024；多職業與 2014 雙版本仍不是可用功能。不能以角色總等級假裝牧師職業等級，亦不宣稱通過多職業驗收。本次沒有把未完成的雙版本提案當成既有實作。
2. 光明領域是使用者自訂快照。擁有者需在收藏補入其有權使用的能力內容、授予表及 6 級資源升級，再從角色設定預覽並更新子職。新工具提供機制，不散布非 SRD 的完整官方子職。
3. 原本手填的六個自創法術不會被無聲替換。確認與系統版本一致後，由擁有者移除角色上的重複手填項目，保留收藏原件，再將一般準備名額補足至 10。
4. 在物品編輯器明確設定斗篷的全豁免效果、護符的實際加值與長休獨立次數，以及正確的同調要求；物品限定職業與最多同調件數仍須人工確認。沒有按名字自動推定稀有度或資格。
5. 物品額外能力由物品次數控制項扣除，施加該能力的效果仍由玩家處理；不要同時按一般引導神力的消耗按鈕。黎明用手動回復，沒有世界時間排程。自訂能力的目標、距離、擲骰與臨時 HP 仍以描述／既有 HP 控制項處理。
6. 不在這次讀取校正中逆轉既有 ASI、HP 或手動改寫的總等級。降級測試驗證能力／授予／資源的撤回，不代表提供完整降級角色重建工具。
   未帶來源鍵的舊自訂子職文字無法可靠區分自動授予與玩家手填，因此換子職後仍保留，需由擁有者確認是否刪除。
7. 後續部署需另行授權。本次沒有改動正式資料；舊客戶端可能忽略新增 JSON 欄位，更新版本後應先用合成角色演練保存與重新載入。

## 主要修改檔案

模型與法術：`next/lib/domain/character.ts`、`next/lib/domain/spell.ts`、`next/lib/subclasses/types.ts`、`next/lib/creation/spell-from-catalog.ts`、`next/lib/rules/subclass-spells.ts`、`next/lib/rules/progression/{engine,groups,granted-spells}.ts`、`next/lib/spells/selection.ts`。

能力與資源：`next/lib/creation/build.ts`、`next/lib/rules/{cleric,cleric-features,class-resources,subclass-features,subclass-resources,level-up,update-subclass,equipment-effects,equipment-resources,spell-preparation}.ts`、`next/lib/state/character-store.ts`。

畫面：`next/components/subclasses/{subclass-editor,subclass-resource-fields,subclass-spell-grants}.tsx`、`next/components/character/editors/{item-editor,item-effect-fields,item-resource-fields}.tsx`、`next/components/character/{character-print-sheet,character-sheet-live,spell-card,update-subclass-dialog}.tsx`、`next/components/character/tabs/{abilities-tab,rest-tabs}.tsx`、`next/components/decision/{cleric-powers,decision-view}.tsx`、`next/components/level-up/level-up-view.tsx`、`next/components/spells/spell-picker.tsx`。

驗證：新增 `cleric-audit`、`cleric-lifecycle`、`cleric-resources`、`subclass-features`、`subclass-resource-upgrades`、`subclass-spells`、`equipment-resources`、`spell-preparation` 測試；更新建角、裝備、子職資源測試，並增加畫面／列印與編輯器渲染回歸測試。

## 2026-12-01 複審：舊角色資料保留

重新檢查 `parseCharacter`、角色 store、成長選擇、升級與子職更新的交互影響。發現並修正下列六類問題；這些是此次複審補充，不代表首次驗證已涵蓋。

| 優先度 | 可重現情境與影響 | 修正位置與行為 |
| --- | --- | --- |
| P1 | 自創職業的舊同步器依顯示來源整批刪除文字，會先刪掉玩家的職業／子職筆記，也讓新子職來源鍵失效。 | `next/lib/classes/rules.ts` 改用穩定的職業特性鍵，子職文字統一交給 `syncSubclassFeatures`。無鍵的舊文字保留，不自動認領；相同文字不重複新增。 |
| P1 | 子職先授予法術，後來附加其他來源時，`created:true` 覆層會將整個法術刪除再生成。邪術師載入時補上的祈喚來源也會丟失。 | `next/lib/rules/subclass-spells.ts` 撤回前先保留其他來源；移除子職後仍保留法術、另一來源的施法屬性與獨立免費施法消耗。 |
| P1 | 舊自動授予缺少地形、祈喚選擇或英文子職識別時，無法取得目前授予清單便被判定失效；未知或自創的 `automatic` 快照也可能被刪掉。 | `next/lib/rules/progression/granted-spells.ts` 僅撤回可辨識且確認不符的內建授予，保留缺少來源資訊的舊內容。保留候選只用於防止刪除，不新增法術；另修正撤回後主要施法屬性。 |
| P1 | 同名的手填資源排在真正職業池前面時，載入會選錯消耗紀錄，並把其餘同名池一起刪除。 | `next/lib/rules/class-resources.ts` 優先英文識別；`cleric.ts` 僅原位更新選定職業池，其他資源與順序保留。未取得能力時不憑中文名稱清除手填池。 |
| P1 | 收藏更新仍能配對同名能力，但新版移除次數設定時，已消耗資源會直接消失。 | `next/lib/rules/update-subclass.ts` 在無法承接消耗紀錄時阻擋更新並提示保留次數設定；原角色不變。 |
| P1 | 同名專長／手填資源會套用引導神力短休 +1，升級也可能被職業上限覆寫。 | `next/lib/rules/paladin.ts` 與 `level-up.ts` 按來源隔離恢復／成長，只有實際職業池套用職業規則。 |

新增 `next/lib/rules/legacy-load-review.test.ts`，以 12 項合成資料回歸測試涵蓋上述情境、JSON 往返、重複載入、降級、短休、升級，以及 store 有未同步編輯時拒絕舊伺服器快照覆蓋。既有物品次數、子職資源升級及多來源法術測試亦重跑。

複審驗證：全套 74 個測試檔、1,329 項測試通過；TypeScript、ESLint、`git diff --check` 與 `npm run build` 均通過。建置仍只有既有 middleware 命名淘汰提示。

相容取捨：未帶來源鍵的舊文字、來源資訊不足的法術保留給玩家確認，不能保證自動清掉所有過期的手填授予。新職業特性鍵是可選 JSON 欄位，不需要 SQL migration。複審沒有操作正式資料庫，也沒有 commit、push 或部署。
