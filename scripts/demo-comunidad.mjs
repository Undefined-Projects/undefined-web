// Llena la base LOCAL con datos de demostración (todo marcado con "demo"):
//   npm run demo             → ~30 cuentas @demo.local (contraseña demo12345),
//                              un taller y un mini concurso de prueba ya finalizados, y organiza@demo.local (organizador)
//   npm run demo -- --borrar → borra todo lo de demostración
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(url ?? '')) { console.error('Solo para la base local.'); process.exit(1); }
const db = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const ok = ({ error }, que) => { if (error) { console.error(que, error.message); process.exit(1); } };

// ── Limpieza ──
const { data: { users } } = await db.auth.admin.listUsers({ perPage: 1000 });
const demo = users.filter((u) => u.email?.endsWith('@demo.local'));
for (const u of demo) await db.auth.admin.deleteUser(u.id);
await db.from('equipos').delete().like('nombre', '%(demo)');
await db.from('eventos').delete().like('slug', 'demo-%');
if (process.argv.includes('--borrar')) { console.log(`Borradas ${demo.length} cuentas y los eventos de demostración.`); process.exit(0); }

// Avatar 16×16 simétrico al azar (mismo formato que lib/avatar.ts).
const avatar = () => {
  const r = (n) => Math.floor(Math.random() * n);
  const cs = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  const a = cs[r(cs.length)], b = cs[r(cs.length)];
  const px = Array(256).fill(0);
  for (let y = 2; y < 14; y++) for (let x = 2; x < 8; x++) {
    const v = Math.random(), c = v < 0.45 ? a : v < 0.58 ? b : 0;
    px[y * 16 + x] = c; px[y * 16 + 15 - x] = c;
  }
  const ey = 5 + r(3), ex = 4 + r(2);
  for (const x of [ex, 15 - ex]) { px[ey * 16 + x] = 2; px[(ey + 1) * 16 + x] = 1; }
  return px.map((c) => c.toString(16)).join('');
};

// ── Cuentas ──
const nombres = ['pixel', 'nullptr', 'kernel', 'byte', 'lambda', 'quark', 'neon', 'vector', 'cache', 'cobalt', 'delta', 'echo',
  'fractal', 'glitch', 'hexa', 'ion', 'jolt', 'karma', 'lumen', 'mango', 'nova', 'orbit', 'proto', 'quill', 'rust', 'sigma',
  'tango', 'umbra', 'volt', 'wasm'];
const ids = [];
for (const n of nombres) {
  const { data, error } = await db.auth.admin.createUser({
    email: `${n}@demo.local`, password: 'demo12345', email_confirm: true, user_metadata: { nombre: n[0].toUpperCase() + n.slice(1), usuario: n },
  });
  if (error) { console.error(n, error.message); continue; }
  ids.push(data.user.id);
  if (ids.length % 3) await db.from('perfiles').update({ avatar: avatar() }).eq('id', data.user.id);
}
const { data: org } = await db.auth.admin.createUser({
  email: 'organiza@demo.local', password: 'demo12345', email_confirm: true, user_metadata: { nombre: 'Organiza Demo', usuario: 'organiza' },
});
ok(await db.from('perfiles').update({ es_admin: true }).eq('id', org.user.id), 'admin');

// (El HackMeThon 2.0 ya tiene sus equipos reales: no se le agregan de prueba.)

// ── Taller de prueba (finalizado, con asistencia) ──
const { data: taller } = await db.from('eventos').insert({
  slug: 'demo-taller-git', tipo: 'taller', numero: 900, nombre: 'Taller de Git (demo)', descripcion: 'Taller de demostración.',
  sede: '[Sede]', inicia_en: '2026-10-10T17:00:00-06:00', estado: 'finalizada', modalidad: 'individual', calificacion: 'asistencia', equipo_min: 1, equipo_max: 1,
}).select('id').single();
for (const [i, pid] of ids.slice(0, 14).entries()) {
  const { data: eq } = await db.from('equipos').insert({ evento_id: taller.id, nombre: `@${nombres[i]}` }).select('id').single();
  ok(await db.from('miembros').insert({ equipo_id: eq.id, evento_id: taller.id, perfil_id: pid, capitan: true, asistio: i < 11, asistencia_en: i < 11 ? '2026-10-10T19:00:00-06:00' : null }), 'taller');
}

// ── Mini concurso de prueba (finalizado, por puntos) ──
const { data: conc } = await db.from('eventos').insert({
  slug: 'demo-concurso-1', tipo: 'concurso', numero: 900, nombre: 'Mini concurso de algoritmos (demo)', descripcion: 'Concurso de demostración.',
  sede: '[Sede]', inicia_en: '2026-11-07T16:00:00-06:00', estado: 'finalizada', modalidad: 'individual', calificacion: 'puntos', equipo_min: 1, equipo_max: 1,
}).select('id').single();
for (const [i, pid] of ids.slice(8, 20).entries()) {
  const { data: eq } = await db.from('equipos').insert({ evento_id: conc.id, nombre: `@${nombres[i + 8]}`, puntos: Math.round(Math.random() * 1000) / 10 }).select('id').single();
  ok(await db.from('miembros').insert({ equipo_id: eq.id, evento_id: conc.id, perfil_id: pid, capitan: true, asistio: true, asistencia_en: '2026-11-07T18:00:00-06:00' }), 'concurso');
}

console.log(`Listo: ${ids.length} cuentas demo + organiza@demo.local (organizador) · contraseña demo12345.`);
console.log('Un taller y un mini concurso de prueba finalizados.');
