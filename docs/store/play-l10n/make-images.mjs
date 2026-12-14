// Google Play 用の 15 言語のストア画像を作る。
// 1. ゲーム（www/ をアプリと同じ表示にしたもの）をその言語で動かして、5 つの場面を撮る
// 2. 上に captions.json のキャプションを入れたスクリーンショット（1920×1080）と、
//    Google Play に登録済みのタイトルを入れたフィーチャー グラフィック（1024×500）を作り、
//    play-publisher が読む fastlane/metadata/android/<言語>/images/ に書き出す
//
// 実行：npm run build && node docs/store/play-l10n/make-images.mjs [言語…]
// 必要なもの：Playwright（Chromium）と Noto フォント（fonts-noto-core / fonts-noto-cjk）。
// Chromium の場所を指定するときは環境変数 PW_CHROMIUM に入れる
import { chromium } from 'playwright';
import fs from 'fs';

const here = new URL('./', import.meta.url).pathname;
const repo = new URL('../../../', import.meta.url).pathname;
const game = 'file://' + repo + 'www/index.html';
const fl = repo + 'fastlane/metadata/android/';
const data = JSON.parse(fs.readFileSync(here + 'captions.json', 'utf8'));
const only = process.argv.slice(2);

const b = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// タイトルは「：」「:」で 2 行に分け、各行は途中で改行しない（フランス語の「 :」の前の空白も同じ行に残す）
const titleHtml = s => {
  const m = s.match(/^(.*?[：:])\s*(.+)$/);
  if (!m) return '<div>' + esc(s) + '</div>';
  return [m[1], m[2]].map(l => '<div class="ln">' + esc(l) + '</div>').join('');
};

// ---------------------------------------------------------------- 1. ゲームの場面を撮る
async function shootGame(lang) {
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
  // アプリ（Capacitor）と同じ表示にする。広告は出さない
  await ctx.addInitScript(() => {
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { App: { addListener() {}, exitApp() {} }, Share: { share: async () => {} } } };
  });
  const shots = {};
  const page = async store => {
    const p = await ctx.newPage();
    await p.goto(game);
    await p.evaluate(([lang, store]) => { localStorage.clear(); localStorage.setItem('cuke-lang', lang); for (const [k, v] of Object.entries(store)) localStorage.setItem(k, v); }, [lang, store]);
    await p.reload(); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById('mute').style.visibility = 'hidden'; });
    return p;
  };
  const start = async p => { await p.click('#startBtn'); await p.waitForTimeout(3300); };
  const prog = { 'cuke-best': '12850', 'cuke-best-eggplant': '11420', 'cuke-best-carrot': '9310' };
  // 1 タイトル
  { const p = await page(prog); shots[1] = await p.screenshot(); await p.close(); }
  // 2 きゅうり（連打）
  { const p = await page({ ...prog, 'cuke-veg': 'cucumber' }); await start(p);
    const t0 = Date.now(); while (Date.now() - t0 < 9500) { await p.mouse.click(480, 270); await p.waitForTimeout(70); }
    await p.mouse.click(480, 270); await p.waitForTimeout(120); shots[2] = await p.screenshot(); await p.close(); }
  // 3 茄子（短い長押し）
  { const p = await page({ ...prog, 'cuke-veg': 'eggplant' }); await start(p);
    const t0 = Date.now(); while (Date.now() - t0 < 9000) { await p.mouse.move(480, 270); await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(60); }
    await p.mouse.down(); await p.waitForTimeout(160); await p.mouse.up(); await p.waitForTimeout(110); shots[3] = await p.screenshot(); await p.close(); }
  // 4 大根（1 秒の長押しの途中）
  { const p = await page({ ...prog, 'cuke-best-burdock': '8020', 'cuke-veg': 'daikon' }); await start(p);
    for (let i = 0; i < 4; i++) { await p.mouse.move(480, 270); await p.mouse.down(); await p.waitForTimeout(1050); await p.mouse.up(); await p.waitForTimeout(90); }
    await p.mouse.down(); await p.waitForTimeout(650); shots[4] = await p.screenshot(); await p.mouse.up(); await p.close(); }
  // 5 結果（次の野菜に挑戦できるようになった画面）
  { const p = await page({ 'cuke-veg': 'cucumber' }); await start(p);
    const t0 = Date.now(); while (!(await p.isVisible('#result')) && Date.now() - t0 < 40000) { await p.mouse.click(480, 270); await p.waitForTimeout(65); }
    await p.waitForTimeout(1200); shots[5] = await p.screenshot(); await p.close(); }
  await ctx.close();
  return shots;
}

// ---------------------------------------------------------------- 2. キャプションとタイトルを入れる
async function compose(loc, d, shots) {
  const dir = d.rtl ? 'rtl' : 'ltr';
  const font = `"${d.font}", "Noto Sans", sans-serif`;
  const dest = fl + loc + '/images/';
  fs.mkdirSync(dest + 'phoneScreenshots', { recursive: true });
  const p = await b.newPage();
  await p.setViewportSize({ width: 1920, height: 1080 });
  for (let i = 0; i < 5; i++) {
    const img = shots[i + 1].toString('base64');
    await p.setContent(`<html lang="${loc}" dir="${dir}"><style>
      body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#23561a;font-family:${font}}
      .cap{height:190px;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:0 60px;box-sizing:border-box;
        color:#fff;font-weight:700;font-size:76px;line-height:1.15;text-align:center}
      .shot{display:block;margin:0 auto;height:860px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
    </style><div class="cap" id="cap">${esc(d.captions[i])}</div><img class="shot" src="data:image/png;base64,${img}"></html>`);
    // まず 1 行に収まる大きさまで小さくし、それでも入らなければ 2 行にする
    await p.evaluate(async () => { await document.fonts.ready; const c = document.getElementById('cap'); let fs = 76; while (c.scrollHeight > 110 && fs > 52) { fs -= 2; c.style.fontSize = fs + 'px'; } while (c.scrollHeight > 190 && fs > 40) { fs -= 2; c.style.fontSize = fs + 'px'; } });
    await p.screenshot({ path: dest + 'phoneScreenshots/' + (i + 1) + '.png' });
  }
  // フィーチャー グラフィック：きゅうりの場面の右上に、Google Play に登録済みのタイトル
  await p.setViewportSize({ width: 1024, height: 500 });
  const bg = shots[2].toString('base64');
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
  await p.close();
}

for (const [loc, d] of Object.entries(data)) {
  if (only.length && !only.includes(loc)) continue;
  const shots = await shootGame(d.game);
  await compose(loc, d, shots);
  console.log('done', loc);
}
await b.close();
