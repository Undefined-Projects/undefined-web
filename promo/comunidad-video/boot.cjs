// Graba la intro de la terminal (texto que aparece línea por línea) como video sobre negro.
const { chromium } = require('playwright-core');
const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: path.join(__dirname, 'tomas', 'boot-crudo'), size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage();
  await p.goto('file://' + path.resolve(__dirname, 'capas.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: 'html,body{background:#000!important}' });
  await p.waitForTimeout(800);
  const t0 = Date.now();
  await p.evaluate(() => { document.body.dataset.capa = 'boot'; });
  await p.waitForTimeout(3600);
  const v = p.video(); await ctx.close();
  fs.renameSync(await v.path(), path.join(__dirname, 'tomas', 'boot.webm'));
  fs.writeFileSync(path.join(__dirname, 'tomas', 'boot.json'), JSON.stringify({ desdeElFinal: (Date.now() - t0) / 1000 }));
  await b.close();
})();
