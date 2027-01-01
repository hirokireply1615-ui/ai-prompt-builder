# AIキャラ制作プロンプトビルダー（ver2.62）

画像生成AI（Google Gemini / FLUX / Ideogram / NovelAI / SDXL / Midjourney / ChatGPT GPT Image）向けのキャラクター制作プロンプトビルダーです。  
**Vite + ローカルバンドル Tailwind CSS + 内蔵SVGアイコン** による完全クライアント完結のオフラインPWA構成です。

## ディレクトリ構成

- `index.html` … 画面レイアウト（2問スタート画面＋2人シーン起動・人数モード切替・かんたん/こだわり表示切替・上部1行ガイドバー・履歴展開・A11y対応モーダル・モバイルボトムシート）
- `src/styles.css` … Tailwind ディレクティブ＆カスタムスタイル（外部フォントCDN非依存）
- `src/app.js` … 薄いオーケストレーター（状態管理・共通 Undo/Redo・UIモジュール配線）
- `src/data/` … 辞書データ（56カテゴリ・731項目）・プリセット（20件）・ミニSVG生成ヘルパー
- `src/modules/` … 純粋ドメインロジック（16モジュール・DOM依存ゼロ）
  - `promptBuilder.js` / `duoScene.js` / `sdxlTagMap.js` / `actingDirector.js` / `viewerDistance.js` / `storage.js` / `gacha.js` / `history.js` / `compatibility.js` / `colorHarmony.js` / `styleDna.js` / `negativePacks.js` / `reverseImport.js` / `searchHelper.js` / `guideCompanion.js` / `specCardExporter.js`
- `src/ui/` … 責務分離されたUIビュー（13モジュール）
  - `icons.js`（内蔵SVGアイコン）/ `domUtils.js` / `modalManager.js`（フォーカストラップ・Escape・popstate統合）/ `guideBar.js`（直近5件履歴）/ `chipsView.js`（差分レンダリング・3層ポーズ表示・距離感3モード統合）/ `duoPanel.js`（2人シーンコンポーザー・NAI V4分割＆2枚参照コピー）/ `stepNavigation.js`（かんたん/こだわり切替・自動展開）/ `previewPanel.js`（簡潔/詳細切替・抽出状態表示・表情差分量産）/ `toolsPanel.js` / `startScreen.js` / `recordsModal.js`（配色スウォッチ＆2人スロット割当）/ `presetsAndDictModal.js` / `styleDnaAndSpecCard.js`
- `public/` … PWA資産（`manifest.webmanifest`, `sw.js`, アイコン画像, ガイドキャラ画像）
- `tests/` … Node.js 標準 `node --test` による自動テスト（単体＋整合性検証）

## ビルド・テスト

```bash
# 依存パッケージのインストール
npm install

# 自動テスト（単体テスト・データ整合性・HTML/JS参照・A11y・オフライン検証）
npm test

# 開発サーバー
npm run dev

# 通常ビルド（GitHub Pages / オフラインPWA用） -> dist/
npm run build

# 単一HTMLビルド（ファイル1個で持ち運び用） -> dist-single/index.html
npm run build:single
```

## 主な変更点（ver2.61 → ver2.62）

- **レビュー指摘の解消・品質改善**
  - `COMPACT_TAG_OVERRIDES` を大幅拡充（`gz1`・`cp4`/`cp9`/`cp12`/`cp13`/`cp14`・`wide_env`・`ex11`〜`ex18`・`ey1`〜`ey3`・`ln3`/`ln4`・`lt1`/`lt2`・`mm5`/`mm6`・`ps15`/`ps18`/`ps30`/`ps31`/`ps60`/`ps_ext2`）し、簡潔モードで重要表現が落ちる欠落を修正
  - `gender`（`gd1`/`gd2`/`gd3`）から固定 `solo` を分離し、1人モード出力時のみ `solo` を付与する設計へ整理（既存辞書マージ・逆引き `solo` スキップにも対応）
  - 手ふさがり定数（`HAND_BUSY_POSES_GENERAL` / `HANDS_FREE_PROPS`）を `compatibility.js` に一元化し、`gacha.js` での二重管理を解消
  - Step① `sheetMode` × `extractSteps` のサイレント無視を解消（Step①プリセット3件への `extractSteps` 付与、未設定時の自動切替、警告バナー＆「①のみに切替」ボタン、Lintヒント追加）
  - `toolsPanel.js` の個別Undoスナップショット3系統を共通 `historyManager` へ統合し、ヘッダーUndoボタンに件数ツールチップを追加
  - 自由入力欄の案内を「英語推奨・Gemini/GPTは日本語可」へ誠実化し、`gemini_flux` 時の日本語情報ヒント（`#prompt-lint-info`）を追加
  - ブロック④の「ひとこと演技コンボ」を `<details>` 折りたたみへ整理し、「保存した作成記録」カードに3色配色スウォッチを追加
- **2人シーン生成（案A：デュオ・シーンコンポーザー & 保存記録スロット）**
  - 純粋ドメインモジュール `src/modules/duoScene.js`（16モジュール体制）とUI `src/ui/duoPanel.js`（13UIモジュール体制）を新設
  - 「編集中のキャラ」や「作成記録」「内蔵パートナーテンプレート6種」「対比ランダム相棒」をキャラA（左）／キャラB（右）スロットにセットし、配置レイアウト6種・2人関係ポーズ12種（ロマン／日常／バディ／対峙）を直感的に組み合わせ可能
  - 2人人数タグ自動合成（`2girls` / `2boys` / `1girl, 1boy` 等）、属性混ざり防止アンカー（髪色・服色かぶり警告付き）、1人向けネガティブ語（`multiple people` 等）の自動除外、設定画2枚添付用チャット指示文、NovelAI V4 マルチキャラ分割コピー（全体ベース／キャラ1／キャラ2）、2人シーン専用プリセット2件（計20件）を追加

## 主な変更点（ver2.60 → ver2.61）

- **「観覧者との距離感」3モード統合（`viewerDistance.js` 新設・15モジュール体制）**
  - `candidGaze`・`gaze`・`composition`・`negativeSpace`・優先演出に散らばっていた観覧者との距離感を、**① 物語の1コマ（第三者視点）／② こちらに語りかける（親密・対話）／③ 主観視点 POV（没頭・距離近め）**の3モードとして統合
  - キャラ固定特徴・画風・衣装・背景を保ったまま、ブロック②／ブロック④どちらからでも1タップ切替が可能（手動確定済みの表情・ポーズは上書きせず、モード別クイック調整トレーで細部調整可）
  - 対話・POVモード時は `looking at viewer` に対する `candidGaze` 推奨Lint警告を自動抑止し、Style DNA の構図ロックも尊重
- **ロマンティック選択肢の大幅拡充（+24項目・計731項目）**
  - 表情+6（`ex19`–`ex24`：愛おしげな微笑み／ときめき・頬染め／甘えた上目遣い／うっとり・夢見心地／切なく潤む瞳／静かな幸せ）＋サブグループ分離
  - ポーズ+8（`ps55`–`ps62`：相合傘／花束を胸に抱える／胸元に手／頬に手／両手差し出し／ベンチの隣空け／近距離見上げ／手すりもたれ）＋専用「💕 ロマンティック」タブ＆手ふさがり・排他ルール整備
  - 背景+10（`bg51`–`bg60`：夕焼けの海辺／桜並木／満天の星空／イルミネーション／観覧車／薔薇庭園／夜景テラスカフェ／夏祭り花火／雨上がり街灯ベンチ／花畑バルコニー）＋専用「💕 ロマンティック」タブ＆ `STANDARD_BG_GENRE_MAP` 対応
  - 全24項目にミニSVG・解説・`SDXL_TAG_OVERRIDES` を完備し、ロマンティック演技コンボ2種（計10種）・ムード変換2種・表情シート `romantic6` / 差分 `romantic4`・プリセット2件（計18件）・日本語検索シノニムを追加

## 主な変更点（ver2.59 → ver2.60）

- **ポーズ3層構造化・重複整理・新規12ポーズ追加（案1）**
  - 重複していた旧ポーズ（`ps38`–`ps41`）を整理し、`LEGACY_POSE_MAP` で既存レコード・下書き・重み付けを新ID（`ps32`/`ps13`/`ps34`/`ps7`）へ自動移行
  - `ps42` にミニSVGを補完し、感情・演技の幅を広げる新規12ポーズ（`ps43`–`ps54`：足を組んで座る／体育座り／壁にもたれかかる／机に突っ伏す／跳躍／シーッ／口元を覆う／眼鏡を直す／手を差し出す／裾をつまむ／首をかしげる／前傾）をSVG＆解説付きで追加（計707項目）
  - ポーズを「①基本体勢（排他）」「②手・腕の仕草」「③身体の向き・ニュアンス」の3層に構造化し、`exclusiveGroups`・レイヤー単位折りたたみ・手ふさがり判定・ポーズ×フレーミング衝突ルールを整備
  - 全52ポーズ・全7漫符・全11モーションに SDXL / NovelAI 短タグオーバーライド（`SDXL_TAG_OVERRIDES` +70件）を補完
- **ひとこと演技コンボ＆表情シート/差分バッチ強化（案3）**
  - 純粋モジュール `src/modules/actingDirector.js` を新設（14モジュール体制）
  - ブロック④に8種の「ひとこと演技コンボ」（ワンタップ仮セット・確定/戻すバー付き、かんたん/こだわり両対応）を追加
  - ステップ①の `sm3`（立ち絵＋表情3種）/ `sm4`（表情集のみ最大6種）にカスタム表情選択と4種のプリセットを追加（`customSheetExpressions`）
  - 部分修正モードに「表情差分まとめて作成」を追加（プリセット4種・最大6種の個別ワンタップコピー＆一括コピー）

## 主な変更点（ver2.58 → ver2.59）

- **プロンプト生成エンジン刷新（案B）**
  - `sdxlTagMap.js` を新設し、11カテゴリ・181項目の SDXL / NovelAI 向け短タグオーバーライド＆`COMPACT_TAG_OVERRIDES`＋接頭辞ストリップフォールバックを実装
  - 既定を `promptDensity: 'compact'`（簡潔モード）にし、`compactTagPhrase`・スタイル層重複スキップ・ガチャ最適化により16プリセット＆ガチャ50回すべてで警告0・衝突0を達成（ガチャ平均 180語前後 → 約74語）
  - 衣装色×衣装の文法崩れ（`ivory wearing ...`）を修正（自然文は `wearing red ...` / `red attire`、SDXLは `red ...` / `red clothes`）
  - `buildPromptBlocksCore` にブロック `role` を付与し、4モデル完全ネイティブ出力（Gemini/FLUX文区切り・SDXL/NAIカンマタグ・Midjourneyスペース区切りフラグ・GPT Imageセクション見出し改行）を実装
  - `reverseImport.js` が GPT見出し・`Constraints:` / `Avoid:` 除外・Geminiピリオド文・Midjourney `--ar` / `--no`・SDXL短タグオーバーライド・簡潔オーバーライドに対応
  - `extendedMode` の `nsfw` 出力を明示的オプトイン（`emitNsfwTag: false` 初期値、未成年区分では引き続きブロック）へ変更
  - SDXL / Midjourney 選択時の自由入力日本語ヒント、SDXL時の本文比率テキスト自動省略、密度別の Lint しきい値（簡潔/詳細）を追加
- **UX引き算リデザイン（案C・UX刷新）**
  - **かんたん / こだわり（`ui-simple` / `pro`）表示切替**をステッパー横に追加（既定は「かんたん」、10個の高度 `<details>` を `pro-only` として隠蔽し、ワンタップで切替＆ `localStorage` 保存）
  - 初心者向け説明カードをスリムな1行 `#quickstart-bar` へ圧縮し、ステップバナー説明文も1行化
  - ステップ入場・切替時に主編集ブロックを自動展開（すべて閉じている場合のみ）
  - 抽出範囲に現在モードバッジと「ステップ切替に連動」トグル（`syncExtractWithStep`）を追加
  - ガイドバーに直近5件のメッセージ履歴リスト（`#guide-history-list`）を追加

## 主な変更点（ver2.57 → ver2.58）

- **品質止血・データ整合性修正（案A）**
  - 「ワンタップ共有バックアップ」JSON（`{ version, records }` 形式）と従来の配列形式の両方を復元可能に修正
  - スタート画面のモデル選択カードでアイコンとテキストの横並びレイアウトが崩れる回帰を修正
  - リセット漏れ（`btn-clear-char` 10項目 / `btn-clear-action` 2項目）およびプリセット読込時の前状態残存を修正
  - モバイル下部ステップボタン（`‹` / `›`）を上部タブと同じ `switchStep()` 処理へ統一
  - Midjourney `--no` / `--ar` のカンマ区切り崩れ、Gemini/GPT の `., ` 連続を解消（`formatPromptBlocksCore`）
  - Step①のみ抽出時の「服の色のみ選択」日本語レシピ表示、`baseQuality` の SDXL/NAI 限定明示
  - `st20`/`st21`・`cpal10`/`cpal11` 補完、`golden_offcenter` 自己Lint違反解消、プリセット余剰キー・衝突解消
  - 辞書JSONインポート＆読込時の SVG サニタイズをホワイトリスト方式へ強化
- **真のオフラインPWA・CI強化（案A）**
  - Tailwind Play CDN / unpkg Lucide CDN / Google Fonts 外部参照を廃止し、ビルド時バンドル＋内蔵SVGアイコンへ移行
  - `public/sw.js` を v258 に更新し、HTMLナビゲーションを Network-First 化＆同一オリジンのみキャッシュ
  - `.github/workflows/ci.yml`（PR自動検証）を追加し、`deploy.yml` にも `npm test` と `npm run build:single` を組み込み
- **UI分割・差分レンダリング・共通Undo/Redo・A11y基盤（案D）**
  - 肥大化していた `src/app.js` を 12 個の `src/ui/*` モジュールへ分割
  - 56カテゴリのチップ描画をシグネチャ比較による差分更新へ変更
  - 共通 Undo / Redo 履歴（ヘッダーボタン＆ `Ctrl+Z` / `Ctrl+Shift+Z`）を追加
  - 5つのモーダルに `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, フォーカストラップを実装
