// Imagen final del video: la historia de promo/comunidad con un espacio vacío para el enlace de Instagram
// (mismo lugar que en todo el video) en vez del botón con la URL.
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, '../comunidad/historia.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  // Sin el botón de la URL: ahí va el placeholder (capas/slot.png, la misma capa que usa el video).
  await p.addStyleTag({ content: '.key{display:none!important} #pasos{top:1370px!important}' });
  await p.evaluate(() => { document.querySelector('.lbl[style*="1396"]')?.style.setProperty('top', '1332px'); });
  const pasosFin = await p.evaluate(() => document.getElementById('pasos').getBoundingClientRect().bottom);
  console.log('pasos terminan en', Math.round(pasosFin), '(la etiqueta del enlace empieza en 1594)');
  await p.screenshot({ path: path.join(__dirname, 'capas', 'final.png') });
  await b.close();
})();
