import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Las fotos de eventos se suben por acciones de servidor (máx. 5 MB c/u): el límite por defecto (1 MB) no alcanza.
  experimental: { serverActions: { bodySizeLimit: '25mb' } },
  // Noticias desactivada por ahora: cualquier enlace viejo lleva al Instagram del club.
  // Para reactivarla, borra esto y quita `externo` de la sección 5 en lib/sections.ts.
  // Igual con /trabajo: borra sus dos reglas y regresa la sección 3 a '/trabajo' en lib/sections.ts.
  async redirects() {
    return [
      { source: '/noticias', destination: 'https://www.instagram.com/undefinedcuu/', permanent: false },
      { source: '/noticias/:slug*', destination: 'https://www.instagram.com/undefinedcuu/', permanent: false },
      // Rutas del sitio viejo del HackMeThon (GitHub Pages): el panel /hackmethon/admin.html se conserva en public/hackmethon.
      { source: '/hackmethon/index.html', destination: '/hackmethon', permanent: true },
      { source: '/hackmethon/registro.html', destination: '/hackmethon/registro', permanent: true },
      { source: '/hackmethon/privacidad.html', destination: '/privacidad', permanent: true },
      { source: '/index.html', destination: '/', permanent: true },
      // Misión y visión desactivada por ahora: su lugar es la Comunidad.
      { source: '/mision', destination: '/comunidad', permanent: false },
      // Nuestro trabajo desactivado por ahora: lleva al Undefined 3D World.
      { source: '/trabajo', destination: '/3d', permanent: false },
      { source: '/trabajo/:slug*', destination: '/3d', permanent: false },
    ];
  },
};

export default nextConfig;
