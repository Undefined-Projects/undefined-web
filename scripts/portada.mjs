// Pone la imagen (póster) de un evento: la ajusta para web y la sube.
//   npm run portada -- <slug> <archivo>     ej. npm run portada -- hackmethon-2 supabase/contenido/hackmethon-2-portada.webp
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
const [slug, archivo] = process.argv.slice(2);
if (!slug || !archivo) { console.error('Uso: npm run portada -- <slug> <archivo>'); process.exit(1); }
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const tmp = mkdtempSync(path.join(tmpdir(), 'portada-')), salida = path.join(tmp, 'p.webp');
execFileSync('magick', [path.resolve(archivo.replace(/^~/, homedir())), '-auto-orient', '-resize', '2000x2000>', '-strip', '-quality', '86', salida]);
const ruta = `${slug}/portada.webp`;
const { error } = await db.storage.from('eventos').upload(ruta, readFileSync(salida), { contentType: 'image/webp', upsert: true });
rmSync(tmp, { recursive: true, force: true });
if (error) { console.error(error.message); process.exit(1); }
const url = db.storage.from('eventos').getPublicUrl(ruta).data.publicUrl;
const { error: e2 } = await db.from('eventos').update({ imagen: url }).eq('slug', slug);
if (e2) { console.error(e2.message); process.exit(1); }
console.log(`Portada de ${slug} lista: ${url}`);
