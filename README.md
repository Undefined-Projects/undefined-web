# Undefined · sitio web

Sitio de **undefinedclub.org** hecho con **Next.js 15** (React 19, TypeScript) y un panel de contenido **Keystatic** para editar noticias, eventos, proyectos, equipo y aliados sin tocar código.

- Inicio con malla de fichas (se abren al pasar el cursor en escritorio y al tocarlas en el celular) y carrusel automático de destacados.
- Transición 3D entre secciones: un carrusel de páginas en escritorio y un giro de cubo en el celular. Se desactiva sola si el visitante tiene activado "reducir movimiento".
- 8 secciones con su propia página, más páginas de detalle para cada noticia y cada proyecto.
- Estilo terminal CRT (el mismo lenguaje de undefinedclub.org/hackmethon): fósforo magenta, rotulación pixel (Silkscreen), IBM Plex Mono/Sans, paneles de mainframe con teclas PF, barra de menú y barra de estado. Los tokens de color están al inicio de `app/globals.css`.
- Totalmente responsivo, con fuentes servidas desde el propio sitio (next/font) y formularios de contacto y boletín.

Todo el contenido actual son **marcadores entre corchetes** (`[Titular de la noticia]`, `[Lugar]`…). Se reemplazan desde el panel.

---

## 1. Correrlo en tu computadora

Necesitas [Node.js 20 o superior](https://nodejs.org).

```bash
npm install
npm run dev
```

- Sitio: http://localhost:3000
- Panel de contenido: http://localhost:3000/keystatic

En local, lo que guardes en el panel se escribe directamente en la carpeta `content/`.

## 2. Editar el contenido (panel /keystatic)

> Los **eventos** (HackMeThon, concursos y talleres) ya no se editan aquí: se crean y administran en **/admin** (ver *Cuentas y eventos*).

| En el panel | Dónde aparece |
|---|---|
| **Noticias** | Página Noticias, ficha 06 y página de cada nota. Marca una como *destacada* para que salga en grande. |
| **Proyectos** | Nuestro trabajo, ficha 04 y página de cada proyecto. *Caso destacado* lo muestra en grande. |
| **Comunicados** | Lista con PDF descargable en Noticias. |
| **Equipo / Aliados** | Sus páginas y las fichas 07 y 08. Usa *Orden* para acomodarlos. |
| **Sitio y contacto** | Tagline, manifiesto, correo, WhatsApp, redes y ciudad. |
| **Quiénes somos / Misión y visión / Textos de las secciones** | Textos de esas páginas, valores, cifras de impacto, formatos de evento, etc. |

Las fotos se suben desde el panel y se guardan en `public/images/`. Mientras una entrada no tenga foto, se muestra un degradado de marcador.

## Cuentas y eventos (Supabase)

Login, registro, eventos (HackMeThon, concursos y talleres), equipos, resultados y constancias viven en **Supabase** (Postgres + Auth + Storage). Noticias, proyectos y textos siguen en Keystatic.

**En local** (necesitas Docker y la [CLI de Supabase](https://supabase.com/docs/guides/cli)):

```bash
supabase start          # levanta la base en los puertos 553xx (API: http://127.0.0.1:55321, Studio: http://127.0.0.1:55323)
npm run dev
npm run admin -- <usuario|correo>   # da permisos de organizador a una cuenta ya registrada
supabase db reset       # borra todo y recarga supabase/seed.sql (datos de muestra)
npm run demo            # datos de prueba: ~30 cuentas @demo.local, organiza@demo.local (organizador), un taller y un concurso finalizados (`npm run demo -- --borrar` los quita)
npm run fotos -- <slug> <carpeta>  # sube una carpeta de fotos a la galería del resumen (las ajusta a tamaño web)
npm run db:types        # regenera lib/supabase/types.ts después de cambiar el esquema
```

Copia las llaves que imprime `supabase start` a `.env.local` (ver `.env.example`).

| Página | Qué hace |
|---|---|
| `/registro`, `/entrar`, `/cuenta` | Cuenta, datos personales (privados), perfil público, editor de avatar 16×16 e historial |
| `/eventos` | Próximos y pasados de todos los tipos (sale de la base de datos) |
| `/hackmethon` | **HackMeThon 3 · Below Surface**: landing con el fondo animado del juego (la página entera es una inmersión hasta el lecho de la Fosa 09). Fecha, sede, cupo y estado salen del evento `hackmethon-3` en /admin |
| `/hackmethon/registro` | Registro del HackMeThon 3: cuenta de Undefined → inscripción individual (responsiva) → elegir un equipo de la lista y escribir su clave, o fundar uno y compartir la clave. Equipos de exactamente 3 |
| `/hackmethon2` | Página del HackMeThon 2 (antes en /hackmethon), todas las ediciones y la tabla histórica |
| `/apiwars/registro` | Registro de APIs Wars: cuenta de Undefined → datos completos → con el evento en *Próxima* dice "el registro abre pronto"; con *Inscripciones* manda al registro por equipos de `/eventos/minecraft-apis-wars`; después, "registro cerrado" |
| `/apiwars` | **Minecraft APIs Wars**: taller de AWS y APIs (AWS UACH) y, acto seguido, el concurso (Undefined). La página entera es una excavación: un bot cava hasta el bedrock con el scroll y un medidor muestra la coordenada Y. Fecha, sede, cupo, tamaño de equipo y estado salen del evento `minecraft-apis-wars` en /admin |
| `/lovecraftianmystery` | **A Lovecraftian Mystery**: búsqueda de ciberseguridad y acertijos con temática de H. P. Lovecraft, todo noviembre de 2027. Fase I virtual y abierta a todos (cuenta regresiva a la primera pista, el 1 de noviembre); los 8 mejores van a la final presencial. El fondo es un cielo morado en pixel art: con el scroll se abre un ojo, emerge R'lyeh y baja un medidor de cordura. Sede, modalidad y estado salen del evento `a-lovecraftian-mystery` en /admin |
| `/lovecraftianmystery/registro` | Registro de A Lovecraftian Mystery: cuenta de Undefined → datos completos → con el evento en *Próxima* dice "el registro abre pronto"; con *Inscripciones* manda al registro general de `/eventos/a-lovecraftian-mystery`; después, "registro cerrado" |
| `/eventos/<slug>` | Antes: info e inscripción (los HackMeThon mandan a /hackmethon). **Después (estado Finalizado): resumen** con cifras, podio, crónica, galería y resultados |
| `/hackers/<usuario>` | Perfil público con sus ediciones y lugares |
| `/comunidad` | Mundo 2D: cada persona es una bolita con su @usuario; las líneas unen a quienes hicieron equipo. Cada quien decide si aparece desde su cuenta |
| `/admin` | Organizadores: crear eventos, abrir/cerrar inscripciones, imagen, fases y avances, puntos, asistencia y CSV de participantes |
| `/constancias/<folio>` · `/verificar/<folio>` | Constancia PDF (solo quien asistió) y su verificación pública |

**Datos personales** (nombre completo, nacimiento, CURP, CP, teléfono, correo, género, ocupación y datos escolares) viven en una tabla aparte que solo ven la persona y los organizadores; son obligatorios para inscribirse. Falta redactar el aviso de privacidad real en `/privacidad`.

**HackMeThon 3 · Below Surface:** la edición se crea con la migración `20261211000000_hackmethon3.sql` en estado *Próxima* (equipos de 3). Para abrir el registro, en /admin cambia el estado a *Inscripciones* y captura fecha, sede y cupo. El flujo usa la tabla `sin_equipo` como "inscritos sin equipo" y las funciones `fundar_equipo`, `unirse_por_lista` y `dejar_equipo`. Código de la página: `app/(site)/hackmethon/` (estilos en `hm3.css`), `components/hm3/` (el fondo WebGL sale del juego HackMeThon_3) y `lib/hm3.ts`; capturas en `public/hackmethon-3/`.

**Minecraft APIs Wars:** el evento se crea con la migración `20261215000000_apiwars.sql` (tipo concurso, por equipos, calificación por puntos) en estado *Próxima*; mientras tanto `/eventos/minecraft-apis-wars` redirige a `/apiwars`. Para abrir el registro, en /admin captura fecha, sede, cupo y tamaño de equipo (min/máx) y cambia el estado a *Inscripciones*: los botones de /apiwars llevan siempre a `/apiwars/registro`, que entonces manda al registro general en `/eventos/minecraft-apis-wars`. Código: `app/(site)/apiwars/` (usa `hm3.css` y agrega `apiwars.css`), `components/apiwars/` (el mundo de bloques en canvas, la terminal y el bot) y `lib/apiwars.ts`; logos en `public/apiwars/` e ilustración del carrusel generada con `scripts/apiwars-pixel.py`.

**A Lovecraftian Mystery:** el evento se crea con la migración `20261216000000_lovecraft.sql` (tipo concurso, calificación por puntos, del 1 al 30 de noviembre de 2027) en estado *Próxima*, con modalidad individual de manera provisional (cámbiala en /admin si se juega por equipos); mientras tanto `/eventos/a-lovecraftian-mystery` redirige a `/lovecraftianmystery`. Para abrir el registro, en /admin captura sede y cupo y cambia el estado a *Inscripciones*: los botones de la página llevan siempre a `/lovecraftianmystery/registro`, que entonces manda al registro general. Código: `app/(site)/lovecraftianmystery/` (estilos propios en `lovecraft.css`, todo dentro de `.alm`), `components/lovecraft/` (el fondo en canvas con el medidor de cordura, la cuenta regresiva, el cifrado, la ficha y las fuentes) y `lib/lovecraft.ts`; reutiliza la terminal de APIs Wars. Ilustración del carrusel generada con `scripts/lovecraft-pixel.py`.

**Hack My Business (HMB):** 3 talleres de ciberseguridad y un mini concurso. El evento se crea con la migración `20261217000000_hackmybusiness.sql` (tipo taller, calificación por puntos para el mini concurso, modalidad individual provisional) en estado *Próxima*, sin fechas; mientras tanto `/eventos/hack-my-business` redirige a `/hackmybusiness`. Para abrir el registro, en /admin captura fechas, sede y cupo y cambia el estado a *Inscripciones*: los botones de la página llevan siempre a `/hackmybusiness/registro`, que entonces manda al registro general. Código: `app/(site)/hackmybusiness/` (estilos propios en `hmb.css`, todo dentro de `.hmb`), `components/hmb/` (la calle de negocios en canvas con el medidor de seguridad, la ficha y las fuentes) y `lib/hmb.ts`; reutiliza la terminal de APIs Wars. El logo oficial (horizontal: la tiendita + "HACK MY BUSINESS") y la ilustración del carrusel se generan con `scripts/hmb-pixel.py`.

**Hardware Labs (HWL):** serie de talleres de hardware; cada taller es un evento propio (tipo taller, solo asistencia) con su página en `/hardwarelabs/<taller>` y su registro en `/hardwarelabs/<taller>/registro`. La lista de la serie (clave, slug, número, si ya tiene página) está en `lib/hwl-talleres.ts`: de ahí salen las redirecciones de `/eventos/<slug>`, `rutaEdicion`, el middleware y las revalidaciones. Estilos compartidos en `app/(site)/hardwarelabs/hwl.css` (todo dentro de `.hwl`); componentes compartidos en `components/hwl/` (ficha, registro, franja de la serie, fuentes) y un fondo propio por taller. Logo Matraz, ilustraciones del carrusel e íconos del kit se generan con `scripts/hwl-pixel.py`. Talleres con página: **01 · ESP32 para principiantes** (`/hardwarelabs/esp32`, migración `20261218000000_hwl_esp32.sql`, fondo `components/hwl/Placa.tsx`: una placa que se energiza con el scroll y un medidor de arranque); **02 · Mi Primer IoT** (`/hardwarelabs/mi-primer-iot`, migración `20261219000000_hwl_iot.sql`, fondo `components/hwl/Red.tsx`: una ciudad cuyos sensores se conectan y mandan datos a una nube, con medidor de nodos en línea). **03 · Computer Vision** (`/hardwarelabs/computer-vision`, migración `20261220000000_hwl_vision.sql`, fondo `components/hwl/Linea.tsx`: la línea de inspección de Undefined Labs, con un modelo que se "entrena" con el scroll y un medidor de precisión). **The Making Of A Screen** (escena 01 de la serie The Making Of, todavía sin número de taller: `/hardwarelabs/the-making-of-a-screen`, migración `20261221000000_hwl_screen.sql`, fondo `components/hwl/Pantalla.tsx`: un muro de LEDs que se suelda fila por fila y enciende con el scroll, con medidor de ensamble; su logo es la claqueta `public/hwl/makingof-screen.webp`). **The Making Of A Printer** (escena 02: `/hardwarelabs/the-making-of-a-printer`, migración `20261222000000_hwl_printer.sql`, fondo `components/hwl/Impresora.tsx`: una impresora que imprime una hoja con el scroll, con medidor de impresión; logo `public/hwl/makingof-printer.webp`). El registro de todos los talleres es `components/hwl/PaginaRegistro.tsx`; los logos de quienes organizan (undefined_events × Startup Chihuahua) están en `components/hwl/Organizan.tsx`.

**Avatares:** pixel art de 16×16 con una paleta fija de 15 colores + transparente (`lib/avatar.ts`). Se guardan como 256 caracteres hex en `perfiles.avatar`; no cambies el orden de la paleta o los avatares guardados cambiarán de color.

**Contenido de un evento:** la columna `eventos.contenido` (JSON) guarda historia, sistemas, puestos, quirófano, protocolo, preguntas, responsiva y el `resumen` posterior. Se edita en /admin; ejemplo completo en `supabase/contenido/hackmethon-2.json`. Las fotos del resumen se suben en /admin (galería).

**Tipos de evento:** cada evento tiene `tipo` (hackmethon · concurso · taller), `modalidad` (equipos · individual) y `calificacion` (fases + tiempo · puntos · solo asistencia). Al crear uno en /admin se proponen valores según el tipo y se pueden cambiar. Los puntos del ranking global y por serie se ajustan en `lib/puntos.ts`.

**Reglas del HackMeThon:** equipos de 3 a 5; una persona, un equipo por edición. Gana quien complete más fases; en empate, quien llegó antes a su última fase (tiempo desde el arranque). Las horas se capturan en hora de Chihuahua. El esquema y las reglas de seguridad están en `supabase/migrations/`.

## 3. Publicarlo (Vercel, gratis)

1. Sube esta carpeta a un repositorio nuevo en GitHub.
2. En [vercel.com](https://vercel.com) → *Add New Project* → elige el repositorio → *Deploy*. No hay que configurar nada más para que el sitio funcione.
3. Conecta tu dominio en *Project → Settings → Domains* (`undefinedclub.org` y `www.undefinedclub.org`) y sigue las instrucciones de DNS que te da Vercel.

### Activar el panel en producción

En producción el panel guarda los cambios como commits en GitHub, y Vercel vuelve a publicar solo (tarda 1–2 min).

1. En Vercel → *Settings → Environment Variables* agrega:
   - `NEXT_PUBLIC_KEYSTATIC_STORAGE` = `github`
   - `NEXT_PUBLIC_KEYSTATIC_GITHUB_REPO` = `tu-usuario/tu-repo`
2. Vuelve a publicar y entra a `https://tu-dominio/keystatic`. Keystatic te guiará para crear una GitHub App; al terminar te dará `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET` y `KEYSTATIC_SECRET`. Agrégalas también en Vercel y publica otra vez.
3. Quien vaya a editar necesita acceso de escritura al repositorio en GitHub.

Guía oficial: https://keystatic.com/docs/github-mode

## 4. Formularios (contacto y boletín)

Funcionan desde el inicio, pero **sin configuración solo registran el mensaje en los logs del servidor**. Para recibirlos por correo:

1. Crea una cuenta en [resend.com](https://resend.com) y verifica tu dominio.
2. Agrega en Vercel: `RESEND_API_KEY`, `CONTACT_TO` (quién recibe) y `CONTACT_FROM` (remitente con tu dominio).

Si prefieres guardar los suscriptores en una base de datos o una herramienta de correo (Mailchimp, Brevo…), el lugar para cambiarlo es `app/api/boletin/route.ts`.

## 5. Estructura

```
app/
  (site)/            páginas públicas (inicio y 8 secciones)
  keystatic/         panel de contenido
  api/               contacto, boletín y API del panel
  globals.css        todos los estilos (colores en :root)
  fonts/             Figtree y JetBrains Mono (licencia OFL)
components/
  Stage.tsx          transición 3D entre secciones
  HeroCarousel.tsx   carrusel de la ficha grande
  Tile.tsx           fichas de inicio (hover / acordeón)
  Brand.tsx          logo, pictogramas a lápiz, fondo líquido, grano
content/             contenido editable (lo escribe el panel)
keystatic.config.ts  qué campos tiene cada tipo de contenido
lib/sections.ts      orden, números, títulos y fondos de las secciones
scripts/seed.mjs     regenera el contenido de ejemplo (¡borra /content!)
```

- **Color de acento:** `--accent` en `app/globals.css`.
- **Segundos del carrusel:** prop `intervalo` de `<HeroCarousel>` en `app/(site)/page.tsx` (10 por defecto).
- **Logo:** `LogoMark` en `components/Brand.tsx` es una reproducción vectorial. Si tienes el SVG oficial, reemplaza su contenido.

## Comandos

```bash
npm run dev     # desarrollo
npm run build   # compilar para producción
npm start       # servir la versión compilada
npm run lint    # revisar tipos de TypeScript
```
