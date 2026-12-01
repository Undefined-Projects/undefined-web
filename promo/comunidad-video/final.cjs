// Imagen final del video: la historia de promo/comunidad con un espacio vacío para el enlace de Instagram
// (mismo lugar que en todo el video) en vez del botón con la URL.
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, '../comunidad/historia.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: `
    .key{display:none!important}
    #pasos{top:1400px!important}
    .slot-lbl{position:absolute;left:0;right:0;top:1594px;text-align:center;font:400 22px "Silkscreen";letter-spacing:4px;color:#ffd3ee;text-shadow:0 0 12px rgba(250,57,186,.8);z-index:6}
    .slot{position:absolute;left:126px;right:126px;top:1624px;height:136px;border:4px dashed #fa39ba;background:repeating-linear-gradient(-45deg,rgba(250,57,186,.10) 0 14px,transparent 14px 28px);box-shadow:0 0 30px rgba(250,57,186,.35);z-index:6}` });
  await p.evaluate(() => { const v = document.getElementById('vidrio'); v.insertAdjacentHTML('beforeend', '<p class="slot-lbl">▼ REGÍSTRATE AQUÍ ▼</p><div class="slot"></div>');
    document.querySelector('.lbl[style*="1396"]')?.style.setProperty('top', '1362px'); });
  const pasosFin = await p.evaluate(() => document.getElementById('pasos').getBoundingClientRect().bottom);
  console.log('pasos terminan en', Math.round(pasosFin), '(el espacio del enlace empieza en ~1630)');
  await p.screenshot({ path: path.join(__dirname, 'capas', 'final.png') });
  await b.close();
})();
