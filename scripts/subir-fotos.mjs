// Sube una carpeta de fotos a la galería de un evento (resumen en /eventos/<slug>).
//   npm run fotos -- <slug> <carpeta>        ej. npm run fotos -- hackmethon-2 ~/Descargas/HackMeThon2
// - Acepta JPG, PNG, WebP, HEIC (iPhone) y RAW de cámara (NEF, DNG, CR2, CR3, ARW, RAF, ORF); busca en subcarpetas.
// - De los RAW usa el JPG a tamaño completo que la cámara guarda adentro (limpio y con su color). Revelar el RAW
//   aquí mismo daba ruido de color y líneas verticales; solo se revela si el archivo no trae ese JPG.
// - Las ajusta para web con ImageMagick: lado mayor de 2000 px, WebP de calidad 82, orientación corregida,
//   sin metadatos (se quita el GPS de la cámara).
// - Se ordenan por fecha de la foto (EXIF) o por nombre; la primera queda de portada.
// - No repite fotos que ya se subieron (compara por nombre de archivo).
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';

const [slug, carpetaArg] = process.argv.slice(2);
if (!slug || !carpetaArg) { console.error('Uso: npm run fotos -- <slug-del-evento> <carpeta-con-fotos>'); process.exit(1); }
const carpeta = path.resolve(carpetaArg.replace(/^~/, homedir()));
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const { data: ev } = await db.from('eventos').select('id').eq('slug', slug).maybeSingle();
if (!ev) { console.error(`No existe el evento "${slug}".`); process.exit(1); }

const archivos = [];
const recorrer = (d) => { for (const n of readdirSync(d)) { const p = path.join(d, n); if (statSync(p).isDirectory()) recorrer(p); else if (/\.(jpe?g|png|webp|heic|heif|nef|dng|cr2|cr3|arw|raf|orf)$/i.test(n)) archivos.push(p); } };
recorrer(carpeta);
if (!archivos.length) { console.error('No encontré fotos (JPG, PNG, WebP, HEIC o RAW) en esa carpeta.'); process.exit(1); }

// Fecha de toma (EXIF) para ordenar; si no hay, el nombre.
const fecha = (f) => { try { return execFileSync('magick', ['identify', '-format', '%[EXIF:DateTimeOriginal]', f], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };
const lista = archivos.map((f) => ({ f, t: fecha(f) || path.basename(f) })).sort((a, b) => a.t.localeCompare(b.t));

const { data: ya } = await db.from('evento_fotos').select('ruta, orden').eq('evento_id', ev.id);
const subidas = new Set((ya ?? []).map((x) => path.basename(x.ruta ?? '').replace(/\.webp$/, '')));
let orden = Math.max(-1, ...(ya ?? []).map((x) => x.orden)) + 1;
/**
 * JPG a tamaño completo que la cámara guarda dentro de un RAW tipo TIFF (NEF, DNG, ARW…):
 * se busca en los SubIFDs (tags 0x0201/0x0202) y en IFD0; la orientación viene en IFD0 (0x0112).
 */
function jpgDeCamara(archivo) {
  try {
    const b = readFileSync(archivo);
    const le = b.toString('latin1', 0, 2) === 'II';
    const u16 = (o) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o)), u32 = (o) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o));
    const leer = (off) => {
      const out = [];
      for (let k = 0, n = u16(off); k < n; k++) {
        const e = off + 2 + 12 * k, typ = u16(e + 2);
        out.push({ t: u16(e), cnt: u32(e + 4), v: typ === 3 ? u16(e + 8) : u32(e + 8) });
      }
      return out;
    };
    const ifd0 = leer(u32(4));
    let ori = 1; const candidatos = [];
    const revisar = (ents) => { const d = Object.fromEntries(ents.map((x) => [x.t, x.v])); if (d[0x201] && d[0x202]) candidatos.push([d[0x202], d[0x201]]); };
    revisar(ifd0);
    for (const x of ifd0) {
      if (x.t === 0x112) ori = x.v;
      if (x.t === 0x14a) for (let i = 0; i < x.cnt; i++) revisar(leer(x.cnt === 1 ? x.v : u32(x.v + 4 * i)));
    }
    if (!candidatos.length) return null;
    const [largo, ini] = candidatos.sort((a, c) => c[0] - a[0])[0];
    if (largo < 200_000 || b[ini] !== 0xff || b[ini + 1] !== 0xd8) return null; // miniatura o dato raro: mejor revelar
    return { datos: b.subarray(ini, ini + largo), ori };
  } catch { return null; }
}

const tmp = mkdtempSync(path.join(tmpdir(), 'fotos-'));
let n = 0, saltadas = 0;
for (const { f } of lista) {
  const base = path.basename(f).replace(/\.[^.]+$/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 80);
  if (subidas.has(base)) { saltadas++; continue; }
  const salida = path.join(tmp, `${base}.webp`);
  const raw = /\.(nef|dng|cr2|cr3|arw|raf|orf)$/i.test(f);
  const jpg = raw ? jpgDeCamara(f) : null;
  if (jpg) {
    const tmpJpg = path.join(tmp, `${base}.jpg`);
    writeFileSync(tmpJpg, jpg.datos);
    const giro = { 3: ['-rotate', '180'], 6: ['-rotate', '90'], 8: ['-rotate', '-90'] }[jpg.ori] ?? [];
    execFileSync('magick', [tmpJpg, ...giro, '-resize', '2000x2000>', '-strip', '-quality', '84', salida]);
  } else {
    execFileSync('magick', [f, '-auto-orient', '-resize', '2000x2000>', '-strip', '-quality', '82', salida]);
  }
  const ruta = `${slug}/galeria/${base}.webp`;
  const { error } = await db.storage.from('eventos').upload(ruta, readFileSync(salida), { contentType: 'image/webp', upsert: true });
  if (error) { console.error(`✗ ${path.basename(f)}: ${error.message}`); continue; }
  const url = db.storage.from('eventos').getPublicUrl(ruta).data.publicUrl;
  await db.from('evento_fotos').insert({ evento_id: ev.id, url, ruta, orden: orden++ });
  n++;
  process.stdout.write(`\r  ${n} / ${lista.length - saltadas} subidas…`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(`\nListo: ${n} fotos nuevas en /eventos/${slug}${saltadas ? ` (${saltadas} ya estaban)` : ''}. Pies de foto y orden: /admin/${slug}.`);
