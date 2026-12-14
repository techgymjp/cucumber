# Google Play 用のストア画像（15 言語）

`<言語>/phone-1.png` 〜 `phone-5.png`（スクリーンショット 1920×1080、上にその言語のキャプション）と `<言語>/feature-graphic.png`（1024×500、Google Play に登録済みのその言語のタイトル）。

- 言語：ja-JP, en-US, es-419, pt-BR, de-DE, fr-FR, it-IT, ko-KR, zh-TW, id, ru-RU, vi, tr-TR, th, ar
- ゲーム画面：ja-JP は日本語版、それ以外は英語版（ゲームは日本語・英語のみ対応）
- キャプション・タイトル：`captions.json`。タイトルは 2026-12-14 に Google Play の公開ページから取得した各言語の登録済みタイトル
- 作り方：`make-images.mjs`
