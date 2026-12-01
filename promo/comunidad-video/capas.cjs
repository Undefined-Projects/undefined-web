// Renderiza las capas PNG del video (fondo, marco del monitor, textos de cada escena y cierre).
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, 'capas.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  for (const c of ['fondo', 'marco', 't1', 't2', 't3', 't4', 't5', 'fin']) {
    await p.evaluate((c) => { document.body.dataset.capa = c; }, c);
    const fuera = await p.evaluate(() => [...document.querySelectorAll('.capa h1, .abajo, .chips span')].filter((e) => e.offsetParent && (e.getBoundingClientRect().right > 1040 || e.scrollWidth > e.clientWidth + 1)).map((e) => e.textContent.slice(0, 30)));
    if (fuera.length) console.log(c, 'se sale:', fuera);
    await p.screenshot({ path: path.join(__dirname, 'capas', `${c}.png`), omitBackground: c !== 'fondo' });
  }
  await b.close();
})();
