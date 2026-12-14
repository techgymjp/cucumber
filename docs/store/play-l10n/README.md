# Google Play 用のストア画像（15 言語）

画像は play-publisher が読む fastlane の置き場所にあります。

- スクリーンショット：`fastlane/metadata/android/<言語>/images/phoneScreenshots/1.png` 〜 `5.png`（1920×1080、上にその言語のキャプション。番号が表示順）
- フィーチャー グラフィック：`fastlane/metadata/android/<言語>/images/featureGraphic.png`（1024×500、Google Play に登録済みのその言語のタイトル）
- 言語：ja-JP, en-US, es-419, pt-BR, de-DE, fr-FR, it-IT, ko-KR, zh-TW, id, ru-RU, vi, tr-TR, th, ar
- ゲーム画面：その言語のゲーム画面（ゲームは 15 言語に対応。アプリと同じ表示で撮る）
- キャプション・タイトル：`captions.json`。タイトルは 2026-12-14 に Google Play の公開ページから取得した各言語の登録済みタイトル
- 作り直すとき：`npm run build:app && node docs/store/play-l10n/make-images.mjs [言語…]`（Playwright と Noto フォント（fonts-noto-core / fonts-noto-cjk）が必要。Chromium の場所は環境変数 PW_CHROMIUM）。ゲームをその言語で動かして撮り、上の fastlane の場所に書き出します

アップロードと審査提出は play-publisher で行います（このリポジトリでは行わない）。掲載文（タイトル・説明文）はここでは管理していません。
