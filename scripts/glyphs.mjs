// Renderiza los pictogramas a lápiz como WebP (blanco, 320px) en public/previews/.
// Las vistas previas del carrusel 3D usan estas imágenes en vez del filtro SVG en vivo, que es caro de pintar.
// Vuelve a correrlo si cambias los trazos o el filtro en lib/glyphs.ts (o el dibujo de <Glyph/>).
// Requiere Chromium e ImageMagick (magick). Uso: node scripts/glyphs.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { GLYPHS, PENCIL_FILTER } from '../lib/glyphs.ts';

const SIZE = 320; // las vistas previas se ven al ~40–60 % de escala, así que basta para pantallas 2x
const BIN = process.env.CHROMIUM ?? 'chromium';
const out = path.resolve('public/previews');
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(path.join(tmpdir(), 'glyphs-'));

const attrs = (o) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
const filter = `<filter id="uc-pencil" ${attrs(PENCIL_FILTER.attrs)}>${PENCIL_FILTER.steps.map(([tag, p]) => `<${tag} ${attrs(p)}/>`).join('')}</filter>`;

for (const [name, g] of Object.entries(GLYPHS)) {
  // Mismo dibujo que <Glyph/> en components/Brand.tsx
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 96 96" fill="#FFFFFF"><defs>${filter}</defs>
<g filter="url(#uc-pencil)">
<path d="${g.d}" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${g.d}" transform="translate(1.6 -1.2) rotate(0.8 48 48)" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
${g.dots.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}
</g></svg>`;
  const html = path.join(tmp, `${name}.html`);
  writeFileSync(html, `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
  const png = path.join(tmp, `${name}.png`);
  execFileSync(BIN, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
    `--window-size=${SIZE},${SIZE}`, `--user-data-dir=${path.join(tmp, 'profile')}`, `--screenshot=${png}`, `file://${html}`], { stdio: 'ignore' });
  execFileSync('magick', [png, '-quality', '82', '-define', 'webp:alpha-quality=90', path.join(out, `${name}.webp`)]);
  console.log(`public/previews/${name}.webp`);
}
rmSync(tmp, { recursive: true, force: true });
