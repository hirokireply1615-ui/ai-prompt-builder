# AIキャラ制作プロンプトビルダー（ver2.58）

画像生成AI（Google Gemini / FLUX / Ideogram / NovelAI / SDXL / Midjourney / ChatGPT GPT Image）向けのキャラクター制作プロンプトビルダーです。  
**Vite + ローカルバンドル Tailwind CSS + 内蔵SVGアイコン** による完全クライアント完結のオフラインPWA構成です。

## ディレクトリ構成

- `index.html` … 画面レイアウト（2問スタート画面・上部1行ガイドバー・A11y対応モーダル・モバイルボトムシート）
- `src/styles.css` … Tailwind ディレクティブ＆カスタムスタイル（外部フォントCDN非依存）
- `src/app.js` … 薄いオーケストレーター（状態管理・共通 Undo/Redo・UIモジュール配線）
- `src/data/` … 辞書データ（56カテゴリ・699項目）・プリセット（16件）・ミニSVG生成ヘルパー
- `src/modules/` … 純粋ドメインロジック（12モジュール・DOM依存ゼロ）
  - `promptBuilder.js` / `storage.js` / `gacha.js` / `history.js` / `compatibility.js` / `colorHarmony.js` / `styleDna.js` / `negativePacks.js` / `reverseImport.js` / `searchHelper.js` / `guideCompanion.js` / `specCardExporter.js`
- `src/ui/` … 責務分離されたUIビュー（12モジュール）
  - `icons.js`（内蔵SVGアイコン）/ `domUtils.js` / `modalManager.js`（フォーカストラップ・Escape・popstate統合）/ `guideBar.js` / `chipsView.js`（差分レンダリング）/ `stepNavigation.js` / `previewPanel.js` / `toolsPanel.js` / `startScreen.js` / `recordsModal.js` / `presetsAndDictModal.js` / `styleDnaAndSpecCard.js`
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
