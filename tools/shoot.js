// Pictures of every slide (last step), or the PDF. Usage: node tools/shoot.js OUT_DIR | node tools/shoot.js slides.pdf
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const out = process.argv[2], b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => console.log(m.text()));
  await p.goto('file://' + path.resolve(__dirname, '../index.html') + '?print'); await p.evaluate(() => document.fonts.ready);
  if (out.endsWith('.pdf')) await p.pdf({ path: out, width: '1920px', height: '1080px', printBackground: true });
  else { let i = 0; for (const s of await p.$$('section')) await s.screenshot({ path: `${out}/${String(++i).padStart(2, '0')}.png` }); }
  await b.close();
})();
