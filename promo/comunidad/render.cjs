// Genera historia.png (1080×1920) a partir de historia.html. Uso: node promo/comunidad/render.cjs
// Requiere playwright-core (npm i -D playwright-core) y Chromium en /usr/bin/chromium.
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, 'historia.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const fuera = await p.evaluate(() => [...document.querySelectorAll('h1,p,.t,.key b,#oia span')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > 1032).map((e) => e.textContent.slice(0, 30)));
  console.log('se salen:', fuera, 'fuentes:', await p.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))]));
  await p.screenshot({ path: path.join(__dirname, 'historia.png') });
  await b.close();
})();
