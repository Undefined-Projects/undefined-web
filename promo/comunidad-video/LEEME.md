# Video de historia: Undefined 3D World → Comunidad

`historia-3d.mp4` · 1080×1920 · 50 s · H.264 + AAC (no se sube a git: se genera).

1. `node grabar.cjs` — graba las tomas reales del 3D World en `tomas/` (necesita `npm run dev`; para que salga
   la comunidad real, corre el servidor con `NEXT_PUBLIC_SUPABASE_*` de producción).
2. `node boot.cjs` — graba la intro de la terminal.
3. `node capas.cjs` y `node final.cjs` — renderizan el marco, los textos de cada escena y la imagen final (`capas/`).
4. `python3 sonido.py tomas/sonido.wav` — banda sonora sintetizada (lluvia, truenos, pad, latido, barridos, golpe final).
5. `python3 montar.py` — monta todo con ffmpeg.

El recuadro punteado de abajo ("REGÍSTRATE AQUÍ") es el lugar para el sticker de enlace de Instagram.
