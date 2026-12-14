// Google Play 用の 15 言語のストア画像を作る（captions.json のキャプション・タイトルと、docs/store/ の日英のスクリーンショットから）
// 実行：node docs/store/play-l10n/make-images.mjs（Playwright と Noto フォント（fonts-noto-core / fonts-noto-cjk）が必要）
import { chromium } from 'playwright';
import fs from 'fs';
const root = new URL('../', import.meta.url).pathname; // docs/store/
const out = root + 'play-l10n/';
// 画像は play-publisher が読む fastlane の置き場所に書き出す
const fl = new URL('../../../fastlane/metadata/android/', import.meta.url).pathname;
const data = JSON.parse(fs.readFileSync(out + 'captions.json', 'utf8'));
const shots = ['1-title', '2-cucumber', '3-eggplant', '4-daikon', '5-result'];
const b64 = f => fs.readFileSync(f).toString('base64');
const b = await chromium.launch({});
const p = await b.newPage();
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
// タイトルは「：」「:」の後ろで改行できるようにする（単語の途中では改行しない）
// タイトルは「：」「:」で 2 行に分け、各行は途中で改行しない（フランス語の「 :」の前の空白も同じ行に残す）
const titleHtml = s => { const m = s.match(/^(.*?[：:])\s*(.+)$/); if (!m) return '<div>' + esc(s) + '</div>'; return [m[1], m[2]].map(l => '<div class="ln">' + esc(l) + '</div>').join(''); };
for (const [loc, d] of Object.entries(data)) {
  const dest = fl + loc + '/images/';
  fs.mkdirSync(dest + 'phoneScreenshots', { recursive: true });
  const dir = d.rtl ? 'rtl' : 'ltr';
  const font = `"${d.font}", "Noto Sans", sans-serif`;
  // スクリーンショット：上にキャプションの帯、下にゲーム画面
  await p.setViewportSize({ width: 1920, height: 1080 });
  for (let i = 0; i < 5; i++) {
    const img = b64(root + d.shots + '-' + shots[i] + '.png');
    await p.setContent(`<html lang="${loc}" dir="${dir}"><style>
      body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#23561a;font-family:${font}}
      .cap{height:190px;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:0 60px;box-sizing:border-box;
        color:#fff;font-weight:700;font-size:76px;line-height:1.15;text-align:center}
      .shot{display:block;margin:0 auto;height:860px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
    </style><div class="cap" id="cap">${esc(d.captions[i])}</div><img class="shot" src="data:image/png;base64,${img}"></html>`);
    await p.evaluate(async () => { await document.fonts.ready; const c = document.getElementById('cap'); let fs = 76; while (c.scrollHeight > 110 && fs > 52) { fs -= 2; c.style.fontSize = fs + 'px'; } while (c.scrollHeight > 190 && fs > 40) { fs -= 2; c.style.fontSize = fs + 'px'; } });
    await p.screenshot({ path: dest + 'phoneScreenshots/' + (i + 1) + '.png' });
  }
  // フィーチャーグラフィック：ゲーム画面の右上に、Google Play に登録済みのタイトル
  await p.setViewportSize({ width: 1024, height: 500 });
  const bg = b64(root + d.shots + '-2-cucumber.png');
  await p.setContent(`<html lang="${loc}" dir="${dir}"><style>
    body{margin:0;width:1024px;height:500px;overflow:hidden;font-family:${font}}
    .bg{position:absolute;inset:0;background:url(data:image/png;base64,${bg}) -18px -96px/1060px auto no-repeat}
    .veil{position:absolute;inset:0;background:radial-gradient(ellipse 620px 210px at 100% 0,rgba(250,246,234,.94) 55%,rgba(250,246,234,0) 100%)}
    .t{position:absolute;right:36px;top:28px;width:540px;text-align:right;color:#23561a;font-weight:800;font-size:52px;line-height:1.2;
       text-shadow:0 3px 0 #fff,0 0 12px #fff}
    .ln{white-space:nowrap}
  </style><div class="bg"></div><div class="veil"></div><div class="t" id="t" dir="${dir}">${titleHtml(d.title)}</div></html>`);
  await p.evaluate(async () => { await document.fonts.ready; const t = document.getElementById('t'); let fs = 56; t.style.fontSize = fs + 'px'; const wide = () => [...t.children].some(l => l.scrollWidth > t.clientWidth + 1); while ((wide() || t.scrollHeight > 150) && fs > 26) { fs -= 2; t.style.fontSize = fs + 'px'; } });
  await p.screenshot({ path: dest + 'featureGraphic.png' });
  console.log('done', loc);
}
await b.close();
