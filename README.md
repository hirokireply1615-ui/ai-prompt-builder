# AIキャラ制作プロンプトビルダー（ver2.35）

元々の単一HTMLファイルを **Vite 分割構成** に整理し、バグ修正・自由度アップ・Android / PWA 対応を加えたプロジェクトです。

## 構成

- `index.html` … 画面レイアウト（Android向けセーフエリア・ボトムシート・検索バー）
- `src/styles.css` … スタイル・Androidボトムシート・横スクロールタブ
- `src/app.js` … ロジック（プロンプト生成・検索・部分復元・Android戻るボタン対応）
- `src/data/defaultConfig.js` … 辞書データ・プリセット定義
- `src/data/svgHelpers.js` … チップ用ミニSVG生成ヘルパー
- `public/` … PWA用ファイル（`manifest.webmanifest`, `sw.js`, アイコン画像）

## ビルド方法

```bash
# 開発サーバー
npm run dev

# 通常ビルド（GitHub Pages / Android PWA 用） -> dist/
npm run build

# 単一HTMLビルド（ファイル1個で持ち運び用） -> dist-single/index.html
npm run build:single
```

## 主な変更点（ver2.34 → ver2.35）

- **バグ修正**
  - `pickRandomItem` の二重定義バグを解消（おまかせボタンが正常に動作＆拡張モードOFF時に成人向け項目が混入しない）
  - 「今のステップのみ表示」切り替え時のエラー（`applyStepUI` / `saveState` 未定義）を修正
  - Tailwind v3.4.17 で効いていなかったクラス（`shadow-xs`, `backdrop-blur-xs`, `py-0.2` 等）を修正
- **自由度アップ**
  - 全パーツ横断のキーワード検索バーを追加
  - チップ操作で消えない「自由追記ブロック（先頭/末尾）」を追加
  - アスペクト比のプロンプト末尾出力（Midjourney は `--ar 9:16` 等）に対応
  - 作成記録から「髪・顔だけ」「衣装・ポーズだけ」「背景・光だけ」を部分読み込み可能に
- **Android / PWA 対応**
  - 下部固定バーからワンタップで開くボトムシート型プレビュー
  - 下部固定バーに「前へ / 次へ」ステップ移動ボタンを追加
  - Android の「戻る」スワイプ・ボタンでモーダル／ボトムシートを閉じる対応
  - ジャンルタブの横スクロール化、セーフエリア（`env(safe-area-inset-bottom)`）・`dvh` 対応
  - 他アプリへの共有ボタン（Web Share API）
  - GitHub Pages などの HTTPS 環境に置くと「アプリをインストール」でホーム画面から全画面起動可能
