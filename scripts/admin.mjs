// Da (o quita) permisos de organizador a una cuenta.
//   npm run admin -- <usuario|correo>          → hace admin
//   npm run admin -- <usuario|correo> --quitar → quita admin
import { createClient } from '@supabase/supabase-js';

const [quien, flag] = process.argv.slice(2);
if (!quien) { console.error('Uso: npm run admin -- <usuario|correo> [--quitar]'); process.exit(1); }
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) { console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en .env.local'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
let id;
if (quien.includes('@') && !quien.startsWith('@')) {
  const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  id = data.users.find((u) => u.email?.toLowerCase() === quien.toLowerCase())?.id;
} else {
  const { data } = await db.from('perfiles').select('id').eq('usuario', quien.replace(/^@/, '').toLowerCase()).maybeSingle();
  id = data?.id;
}
if (!id) { console.error(`No encontré la cuenta "${quien}". ¿Ya se registró?`); process.exit(1); }
const es_admin = flag !== '--quitar';
const { data, error } = await db.from('perfiles').update({ es_admin }).eq('id', id).select('usuario').single();
if (error) throw error;
console.log(`@${data.usuario} ${es_admin ? 'ahora es organizador' : 'ya no es organizador'}.`);
