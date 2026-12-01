# Video de historia: Undefined 3D World → Comunidad

`historia-3d.mp4` · 1080×1920 · 31 s · H.264 (no se sube a git: se genera).

1. `node promo/comunidad-video/grabar.cjs` — graba las tomas reales del 3D World (necesita `npm run dev`; para mostrar
   la comunidad real, corre el servidor con las variables de Supabase de producción).
2. `node promo/comunidad-video/capas.cjs` — renderiza el marco y los textos (`capas.html`) a PNG.
3. Montaje con ffmpeg: las tomas van dentro del monitor (1000×625 en x=40, y=620), el marco encima y los textos
   de cada escena con fundido. Duraciones: linterna 5.5 s · faro 5 s · HackMeThon 5 s · puente 5.5 s · comunidad 5.5 s · cierre 4.5 s.
