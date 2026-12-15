import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/** Mantiene viva la sesión: refresca el token de Supabase en cada visita y lo guarda en cookies. */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // Solo donde hay sesión: cuentas, HackMeThon, registros de APIs Wars, Lovecraftian Mystery, Hack My Business y Hardware Labs, perfiles y admin.
  matcher: ['/entrar', '/registro', '/cuenta/:path*', '/hackmethon/:path*', '/hackmethon2', '/apiwars/registro', '/lovecraftianmystery/registro', '/hackmybusiness/registro', '/hardwarelabs/:taller/registro', '/hackers/:path*', '/admin/:path*', '/comunidad', '/eventos/:path+', '/constancias/:path*'],
};
