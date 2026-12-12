"""Pixel art de la mina para la pantalla de Minecraft APIs Wars en el carrusel de inicio.

Misma paleta y escala (×4) que las ilustraciones del HackMeThon 2 y 3 (public/images/eventos/).
Un corte del terreno: pasto, tierra, piedra y deepslate en bloques, con el túnel que cava el bot
de un equipo (EQUIPO-07) hasta una veta de diamante junto a la lava.
Uso: python3 scripts/apiwars-pixel.py  →  public/images/eventos/apiwars-mina.webp
"""
import random
from pathlib import Path

from PIL import Image

W, H, ESCALA = 320, 330, 4
B = 10  # lado de un bloque
random.seed(27)

# Paleta del HackMeThon 2
MAG, ROSA, CLARO = (163, 33, 152), (250, 57, 186), (255, 211, 238)
MARINO, AZUL, VERDE = (33, 73, 142), (79, 134, 238), (61, 220, 151)
VIOLETA, NEGRO, MENTA = (217, 70, 239), (26, 14, 32), (180, 245, 212)
# Tonos intermedios (mezclas de la misma paleta) para tierra, piedra y lava
TIERRA, TIERRA2 = (92, 44, 60), (66, 30, 48)
PIEDRA, PIEDRA2, PIEDRA3 = (58, 52, 92), (46, 40, 76), (36, 30, 60)
HONDO, HONDO2 = (34, 26, 56), (26, 20, 44)
ORO, LAVA, LAVA2 = (255, 204, 51), (255, 138, 40), (226, 70, 40)
MADERA = (120, 72, 52)

img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
px = img.load()
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def pon(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        px[x, y] = c + (255,)


def trama(x, y, t):
    return BAYER[y % 4][x % 4] < t * 16


def rect(x, y, w, h, c):
    for j in range(h):
        for i in range(w):
            pon(x + i, y + j, c)


# ── Cielo: estrellas sueltas sobre transparente ──────────────────────
for _ in range(70):
    x, y = random.randrange(W), random.randrange(0, 110)
    pon(x, y, random.choice([CLARO, CLARO, AZUL, ROSA]))
for x, y in [(40, 22), (250, 40), (180, 14)]:
    for dx, dy in [(0, -1), (0, 1), (-1, 0), (1, 0), (0, 0)]:
        pon(x + dx, y + dy, CLARO)

# ── Terreno por bloques ──────────────────────────────────────────────
COLS, FILAS = W // B, H // B
SUP = [12 if c < 6 else 11 if c < 14 else 12 if c < 22 else 11 for c in range(COLS)]  # fila del pasto
TUNEL = 21  # columna del túnel
BOT_FILA = 23  # fila donde están los pies del bot
mapa = {}
for c in range(COLS):
    for f in range(FILAS):
        s = SUP[c]
        if f < s:
            continue
        if f == s:
            t = 'pasto'
        elif f < s + 3:
            t = 'tierra'
        elif f < 22:
            t = 'piedra'
        else:
            t = 'hondo'
        r = random.random()
        if t in ('piedra', 'hondo'):
            if r < 0.05:
                t = 'carbon'
            elif f > 19 and r < 0.09:
                t = 'oro'
        mapa[c, f] = t
# Cueva con lava abajo a la izquierda y una veta de diamantes junto al túnel
for c in range(8, 16):
    for f in range(26, 30):
        if (c, f) in mapa and not (f == 26 and c in (8, 15)):
            mapa[c, f] = 'lava' if f >= 28 else 'cueva'
for c, f in [(TUNEL + 2, 23), (TUNEL + 2, 24), (TUNEL + 3, 24), (TUNEL - 1, 24), (TUNEL, 25), (TUNEL + 1, 25)]:
    mapa[c, f] = 'diamante'
for c, f in [(TUNEL - 1, 17), (TUNEL + 2, 19)]:
    mapa[c, f] = 'oro'
# Túnel cavado desde el pasto hasta los pies del bot
for f in range(SUP[TUNEL], BOT_FILA + 1):
    mapa[TUNEL, f] = mapa[TUNEL + 1, f] = 'tunel'
SUP[TUNEL + 1] = SUP[TUNEL]
# Fondo: deepslate oscuro hasta abajo
for c in range(COLS):
    mapa[c, FILAS] = 'hondo'

BASE = {'pasto': (TIERRA, TIERRA2), 'tierra': (TIERRA, TIERRA2), 'piedra': (PIEDRA, PIEDRA2), 'hondo': (HONDO, HONDO2),
        'carbon': (PIEDRA, PIEDRA2), 'oro': (PIEDRA2, PIEDRA3), 'diamante': (HONDO, HONDO2), 'cueva': (NEGRO, NEGRO),
        'tunel': (NEGRO, NEGRO), 'lava': (LAVA, LAVA2)}


def bloque(c, f, t):
    x0, y0 = c * B, f * B
    a, b = BASE[t]
    for j in range(B):
        for i in range(B):
            x, y = x0 + i, y0 + j
            col = b if trama(x, y, 0.35 + 0.25 * random.random()) else a
            if i == B - 1 or j == B - 1:
                col = LAVA2 if t == 'lava' else (PIEDRA3 if t in ('piedra', 'carbon', 'oro') else HONDO2 if t in ('hondo', 'diamante') else TIERRA2 if t in ('pasto', 'tierra') else col)
            if t == 'pasto' and (j < 2 or (j < 4 and random.random() < 0.45)):
                col = VERDE if (j == 0 or random.random() < 0.7) else MENTA
            if t == 'tunel':
                col = (34, 18, 44) if trama(x, y, 0.5) else NEGRO
            if t == 'cueva':
                col = (30, 18, 40) if trama(x, y, 0.3) else NEGRO
            if t == 'lava':
                col = ORO if random.random() < 0.18 else (LAVA if trama(x, y, 0.6) else LAVA2)
            pon(x, y, col)
    # Motas de mineral
    mota = {'carbon': NEGRO, 'oro': ORO, 'diamante': MENTA}.get(t)
    if mota:
        for _ in range(5 if t == 'diamante' else 6):
            i, j = random.randrange(1, B - 3), random.randrange(1, B - 3)
            rect(x0 + i, y0 + j, 2, 2, mota)
            if t == 'diamante':
                pon(x0 + i, y0 + j, CLARO)
                pon(x0 + i + 1, y0 + j + 1, AZUL)


for (c, f), t in sorted(mapa.items()):
    if f < FILAS:
        bloque(c, f, t)

# Árboles cuadrados sobre el pasto (tronco de 4 px, copa en bloques con esquinas recortadas)
HOJA, HOJA2 = (36, 150, 104), (24, 110, 80)
for c in (3, 16, 27):
    x0, base = c * B + 3, SUP[c] * B
    rect(x0, base - 24, 4, 24, MADERA)
    rect(x0 + 3, base - 24, 1, 24, (90, 52, 40))
    for j in range(20):
        for i in range(24):
            if (j < 5 or j > 14) and (i < 5 or i > 18):
                continue
            x, y = x0 - 10 + i, base - 40 + j
            col = VERDE if trama(x, y, 0.45) else HOJA
            if j == 19 or i == 23:
                col = HOJA2
            if random.random() < 0.06:
                continue
            pon(x, y, col)

# Escalera del túnel (lado derecho)
x_esc = TUNEL * B + 15
for y in range(SUP[TUNEL] * B, (BOT_FILA + 1) * B):
    pon(x_esc, y, MADERA)
    pon(x_esc + 2, y, MADERA)
    if y % 4 == 0:
        pon(x_esc + 1, y, MADERA)
# Antorchas rosas en la pared del túnel
for f in (15, 20):
    tx, ty = TUNEL * B - 2, f * B + 2
    rect(tx, ty + 2, 1, 4, MADERA)
    rect(tx - 1, ty, 2, 2, ROSA)
    pon(tx - 1, ty - 1, CLARO)
    for r, d in [(4, 0.35), (6, 0.15)]:
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if dx * dx + dy * dy <= r * r and trama(tx + dx, ty + dy, d) and px[tx + dx, ty + dy][:3] == NEGRO:
                    pon(tx + dx, ty + dy, MAG)

# ── El bot del EQUIPO-07 (8×16) con pico de diamante, picando el fondo del túnel ──
S = 2  # el bot va al doble para que se lea en el carrusel
bx, by = TUNEL * B + 1, (BOT_FILA + 1) * B - 16 * S
partes = [
    (4, 0, 1, 2, (139, 128, 184)), (3, 0, 2, 1, ROSA),
    (1, 2, 6, 6, (217, 210, 245)), (1, 7, 6, 1, (139, 128, 184)), (6, 2, 1, 6, (166, 155, 212)),
    (2, 4, 4, 2, ROSA), (4, 4, 1, 1, CLARO),
    (1, 8, 6, 5, (139, 128, 184)), (2, 9, 2, 2, AZUL), (6, 8, 1, 5, (108, 98, 160)),
    (1, 13, 2, 3, (74, 67, 99)), (5, 13, 2, 3, (74, 67, 99)),
    (7, 9, 2, 2, (166, 155, 212)),
]
partes += [(9, 10, 1, 6, MADERA), (7, 15, 5, 1, MENTA), (7, 14, 1, 1, VERDE), (11, 14, 1, 1, VERDE)]  # pico hacia abajo
for x, y, w, h, c in partes:
    rect(bx + x * S, by + y * S, w * S, h * S, c)
# Chispas del golpe
for dx, dy, c in [(-3, 33, CLARO), (24, 27, MENTA), (26, 32, CLARO), (-4, 28, MENTA), (25, 24, CLARO)]:
    pon(bx + dx, by + dy, c)
# Etiqueta del nombre: barra oscura sobre la cabeza con "texto" claro
rect(bx - 5, by - 9, 26, 6, NEGRO)
for i in range(0, 22, 3):
    rect(bx - 3 + i, by - 7, 2, 2, CLARO)

# Brillos de las vetas
for c, f in [(TUNEL + 2, 23), (TUNEL + 3, 24), (TUNEL - 1, 24)]:
    x, y = c * B + 4, f * B + 4
    for dx, dy in [(0, -2), (0, 2), (-2, 0), (2, 0), (0, 0)]:
        pon(x + dx, y + dy, CLARO)

salida = Path(__file__).resolve().parent.parent / 'public' / 'images' / 'eventos' / 'apiwars-mina.webp'
salida.parent.mkdir(parents=True, exist_ok=True)
img.resize((W * ESCALA, H * ESCALA), Image.NEAREST).save(salida, 'WEBP', lossless=True)
print(salida, img.size, '×', ESCALA)
