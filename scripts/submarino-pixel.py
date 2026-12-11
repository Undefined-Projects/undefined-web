"""Pixel art del submarino FOSA-09 para la pantalla del HackMeThon 3 en el carrusel de inicio.

Misma paleta y escala (×4) que la ilustración del HackMeThon 2 (public/images/eventos/hackmethon-2-manos.webp).
Uso: python3 scripts/submarino-pixel.py  →  public/images/eventos/hackmethon-3-submarino.webp
"""
import math
import random
from pathlib import Path

from PIL import Image

W, H, ESCALA = 320, 190, 4
random.seed(9)

# Paleta del HackMeThon 2
MAG, ROSA, CLARO = (163, 33, 152), (250, 57, 186), (255, 211, 238)
MARINO, AZUL, VERDE = (33, 73, 142), (79, 134, 238), (61, 220, 151)
VIOLETA, NEGRO, MENTA = (217, 70, 239), (26, 14, 32), (180, 245, 212)

img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
px = img.load()
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def pon(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        px[x, y] = c + (255,)


def trama(x, y, t):
    """True con densidad t (0–1) en patrón Bayer 4×4."""
    return BAYER[y % 4][x % 4] < t * 16


def mezcla(x, y, a, b, t):
    pon(x, y, b if trama(x, y, t) else a)


def linea(x0, y0, x1, y1, c, paso=1):
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(0, n + 1, paso):
        pon(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), c)


def caja(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            pon(x, y, c)


# ── Haz del faro (detrás de todo): cono hacia abajo a la izquierda, tramado que se desvanece ──
FX, FY = 112, 78
for y in range(H):
    for x in range(W):
        dx, dy = FX - x, y - FY
        if dx <= 0:
            continue
        ang = math.atan2(dy, dx)
        if abs(ang - 0.32) < 0.2 - 0.0002 * dx:
            d = math.hypot(dx, dy)
            t = max(0.0, 0.42 - d / 260)
            if trama(x, y, t):
                pon(x, y, ROSA if trama(x + 1, y, 0.5) else MAG)

# ── Arcos de sonar (verde con nodos, como los circuitos del HM2) ──
SX, SY = 46, 136
for k, r in enumerate((22, 36, 52)):
    for a in range(95, 200, 2):
        if (a // 6 + k) % 3 == 0:
            continue
        t = math.radians(a)
        pon(round(SX + r * math.cos(t)), round(SY + r * math.sin(t)), VERDE)
    for a in (110 + 20 * k, 160 - 8 * k):
        t = math.radians(a)
        x, y = round(SX + r * math.cos(t)), round(SY + r * math.sin(t))
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            pon(x + dx, y + dy, VIOLETA)
        pon(x, y, CLARO)

# ── Casco ──
CY, R = 122, 24
X0, PROA, POPA, X1 = 24, 70, 226, 290


def radio(x):
    if x < X0 or x > X1:
        return 0
    if x < PROA:
        return R * math.sqrt(max(0.0, 1 - ((PROA - x) / (PROA - X0)) ** 2))
    if x <= POPA:
        return R
    return R - (R - 7) * ((x - POPA) / (X1 - POPA)) ** 1.3


for x in range(X0, X1 + 1):
    r = radio(x)
    for y in range(round(CY - r), round(CY + r) + 1):
        v = (y - CY) / r if r else 0          # −1 arriba · +1 abajo
        h = min(1.0, (x - X0) / 50)           # la proa recibe el faro: un poco más clara
        if v < -0.86:
            c = CLARO if trama(x, y, 0.55) else AZUL
        elif v < -0.5:
            c = AZUL
        elif v < -0.1:
            mezcla(x, y, AZUL, MARINO, 0.25 + 0.5 * (v + 0.5) / 0.4 + 0.2 * h)
            continue
        elif v < 0.55:
            c = MARINO
        else:
            mezcla(x, y, MARINO, NEGRO, (v - 0.55) / 0.45 + 0.1)
            continue
        pon(x, y, c)

# Borde de luz en la parte alta y reflejo rosa del faro en la proa
for x in range(X0, X1 + 1):
    r = radio(x)
    pon(x, round(CY - r), CLARO if x < 140 else AZUL)
for y in range(CY - 14, CY + 10):
    r = (y - CY)
    x = round(PROA - (PROA - X0) * math.sqrt(max(0, 1 - (r / R) ** 2)))
    pon(x, y, ROSA)
    if trama(x + 1, y, 0.5):
        pon(x + 1, y, MAG)

# Uniones de placas
for xs in range(78, 280, 26):
    r = radio(xs)
    for y in range(round(CY - r) + 2, round(CY + r) - 1):
        if y % 2 == 0:
            pon(xs, y, NEGRO if y > CY else MARINO)

# Fila de ojos de buey iluminados
for i, x in enumerate(range(64, 232, 9)):
    c = CLARO if i % 4 else ROSA
    caja(x, CY - 6, x + 1, CY - 5, c)
    pon(x + 2, CY - 5, MAG)

# Franja de línea de flotación
for x in range(X0 + 6, X1 - 10):
    r = radio(x)
    y = round(CY + r * 0.42)
    if (x // 3) % 2 == 0:
        pon(x, y, MAG)

# Escotilla de proa y peldaños
caja(52, CY + 2, 54, CY + 14, MARINO)
for y in range(CY + 3, CY + 14, 3):
    pon(53, y, CLARO)

# ── Cubierta y barandales ──
CUB = CY - R
for x in range(72, 222):
    pon(x, CUB - 1, MARINO)
for tramo in ((76, 106), (150, 214)):
    a, b = tramo
    for x in range(a, b + 1):
        pon(x, CUB - 7, ROSA)
        pon(x, CUB - 4, MAG if x % 2 else ROSA)
    for x in range(a, b + 1, 6):
        linea(x, CUB - 7, x, CUB - 1, ROSA)
for x in range(80, 222, 9):
    pon(x, CUB, CLARO)  # luces de navegación de la cubierta

# ── Vela (torre) ──
TX0, TX1, TTOP = 106, 150, CUB - 34
for y in range(TTOP, CUB):
    for x in range(TX0, TX1 + 1):
        # esquina superior redondeada al frente
        if y - TTOP < 6 and x - TX0 < 6 - (y - TTOP) and (x - TX0) + (y - TTOP) < 6:
            continue
        u = (x - TX0) / (TX1 - TX0)
        vv = (y - TTOP) / (CUB - TTOP)
        if vv < 0.12:
            c = ROSA
        elif u < 0.18:
            mezcla(x, y, ROSA, MAG, u / 0.18)
            continue
        elif u > 0.84:
            mezcla(x, y, MAG, MARINO, (u - 0.84) / 0.16 + 0.2)
            continue
        else:
            c = MAG
        if vv > 0.8:
            mezcla(x, y, c, MARINO, (vv - 0.8) / 0.2)
            continue
        pon(x, y, c)
for x in range(TX0 + 5, TX1 + 1):
    pon(x, TTOP, CLARO)
caja(TX0 + 14, TTOP - 3, TX1 - 6, TTOP - 1, MARINO)          # puente
for x in range(TX0 + 14, TX1 - 5):
    pon(x, TTOP - 3, AZUL)

# Ventanas del puente
for i in range(4):
    x = TX0 + 9 + i * 6
    caja(x, TTOP + 6, x + 3, TTOP + 8, CLARO if i != 2 else MENTA)
caja(TX1 - 8, TTOP + 6, TX1 - 6, TTOP + 8, ROSA)               # piloto rojo

# Número 09 (fuente 3×5 a doble tamaño)
DIG = {
    '0': ['111', '101', '101', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
}
ox = TX0 + 22
for d in '09':
    for fy, fila in enumerate(DIG[d]):
        for fx, b in enumerate(fila):
            if b == '1':
                caja(ox + fx * 2, TTOP + 13 + fy * 2, ox + fx * 2 + 1, TTOP + 14 + fy * 2, CLARO)
    ox += 9

# Escotilla en la vela
for y in range(TTOP + 15, CUB - 2):
    pon(TX0 + 10, y, MARINO)
    pon(TX0 + 16, y, MARINO)
for x in range(TX0 + 10, TX0 + 17):
    pon(x, TTOP + 15, MARINO)

# Timones de vela
for i in range(12):
    pon(TX0 - 2 - i, TTOP + 18 + i // 4, AZUL)
    pon(TX0 - 2 - i, TTOP + 19 + i // 4, MARINO)

# Faro
for dx in range(-2, 3):
    for dy in range(-2, 3):
        if dx * dx + dy * dy <= 5:
            pon(FX + dx, FY + dy, CLARO)
pon(FX - 3, FY, CLARO)
pon(FX + 3, FY, ROSA)

# ── Mástiles y periscopios ──
MASTILES = [(118, 26, 'bola'), (126, 34, None), (132, 22, 'barra'), (139, 30, None), (145, 40, 'radar')]
for x, alto, tope in MASTILES:
    linea(x, TTOP - 4, x, TTOP - 4 - alto, ROSA if x % 2 else CLARO)
    pon(x + 1, TTOP - 4 - alto // 2, MAG)
    yt = TTOP - 4 - alto
    if tope == 'bola':
        caja(x - 1, yt - 2, x + 1, yt, CLARO)
    elif tope == 'barra':
        linea(x - 4, yt, x + 4, yt, CLARO)
    elif tope == 'radar':
        linea(x - 3, yt + 2, x + 3, yt - 1, VERDE)
        pon(x, yt - 2, ROSA)
caja(124, TTOP - 14, 127, TTOP - 4, MARINO)                   # periscopio grueso
for y in range(TTOP - 14, TTOP - 4):
    pon(124, y, AZUL)

# ── Popa: timón vertical, planos y hélice ──
for i in range(26):
    y = CY - 6 - i
    xa = 262 + i // 3
    for x in range(xa, 276 + i // 2):
        pon(x, y, MAG if x < 270 + i // 2 else MARINO)
    pon(xa, y, ROSA)
for x in range(262, 285):
    pon(x, CY - 32, CLARO)
caja(282, CY - 35, 284, CY - 33, CLARO)                       # luz de popa
for i in range(14):
    y = CY + 6 + i
    for x in range(264 + i // 3, 275 + i // 3):
        pon(x, y, MAG if x == 264 + i // 3 else MARINO)
    pon(275 + i // 3, y, NEGRO)
for x in range(240, 262):
    pon(x, CY + 2, AZUL)
    pon(x, CY + 3, MARINO)
# Hélice
HX, HY = 294, CY
linea(X1, HY, HX, HY, AZUL)
for sentido, (c, borde) in ((-1, (ROSA, CLARO)), (1, (MAG, ROSA))):
    for k in range(1, 15):
        ancho = 3 if 3 < k < 12 else 2
        for j in range(ancho):
            pon(HX - 1 + j + (k // 5) * sentido, HY + sentido * k, borde if j == 0 else c)
caja(HX - 1, HY - 1, HX + 1, HY + 1, CLARO)

# ── Burbujas desde la hélice, subiendo ──
for k in range(16):
    t = k / 15
    bx = HX + 4 + t * 16 + random.uniform(-4, 4)
    by = HY - 6 - t * 120 + random.uniform(-3, 3)
    r = random.choice((1, 1, 2, 2, 3, 4))
    if r == 1:
        pon(round(bx), round(by), CLARO)
        continue
    for a in range(0, 360, 10):
        x = round(bx + r * math.cos(math.radians(a)))
        y = round(by + r * math.sin(math.radians(a)))
        pon(x, y, CLARO if a in range(180, 300) else AZUL)

# Nieve marina
for _ in range(70):
    x, y = random.randrange(W), random.randrange(H)
    if img.getpixel((x, y))[3] == 0:
        pon(x, y, random.choice((MAG, AZUL, CLARO, MAG)))

# ── Escena completa: más alta, como la del HM2, con el submarino al centro y el lecho abajo ──
ALTO, OFF = 330, 62
escena = Image.new('RGBA', (W, ALTO), (0, 0, 0, 0))
escena.paste(img, (0, OFF))
img, H = escena, ALTO
px = img.load()

# Más burbujas hasta arriba
for k in range(10):
    bx = 292 + random.uniform(-14, 10)
    by = OFF - 8 - k * 7 + random.uniform(-3, 3)
    r = random.choice((1, 1, 2, 3))
    if r == 1:
        pon(round(bx), round(by), CLARO)
        continue
    for a in range(0, 360, 12):
        x = round(bx + r * math.cos(math.radians(a)))
        y = round(by + r * math.sin(math.radians(a)))
        pon(x, y, CLARO if 180 <= a < 300 else AZUL)

# Lecho marino: rocas tramadas con borde iluminado
def lecho(x):
    return 290 + 9 * math.sin(x / 23) + 5 * math.sin(x / 7 + 1.3) - 14 * math.exp(-((x - 200) / 30) ** 2)


for x in range(W):
    top = round(lecho(x))
    for y in range(top, H):
        d = (y - top) / 34
        if y == top:
            pon(x, y, ROSA if 150 < x < 260 else MAG)
        elif d < 0.25:
            mezcla(x, y, MAG, MARINO, d / 0.25)
        else:
            mezcla(x, y, MARINO, NEGRO, min(1.0, d))

# Corales y algas
def coral(x0, y0, alto, c, punta):
    ramas = [(x0, y0, -math.pi / 2, alto)]
    while ramas:
        x, y, ang, l = ramas.pop()
        x1, y1 = x + math.cos(ang) * l, y + math.sin(ang) * l
        linea(round(x), round(y), round(x1), round(y1), c)
        if l > 5:
            ramas.append((x1, y1, ang - 0.55, l * 0.62))
            ramas.append((x1, y1, ang + 0.5, l * 0.6))
        else:
            pon(round(x1), round(y1), punta)


for x0, alto, c, punta in ((22, 22, ROSA, CLARO), (66, 15, MAG, ROSA), (238, 20, ROSA, CLARO), (300, 16, MAG, ROSA)):
    coral(x0, round(lecho(x0)), alto, c, punta)
for x0 in (40, 118, 128, 272, 312):
    base = round(lecho(x0))
    for y in range(base - 26 + (x0 % 9), base):
        pon(x0 + round(2 * math.sin((y + x0) / 4)), y, VERDE)
        if y % 5 == 0:
            pon(x0 + 1 + round(2 * math.sin((y + x0) / 4)), y, MENTA)

# Tesoro con su eco (los ecos del radar)
CX, CYT = 178, round(lecho(178)) - 4
caja(CX - 9, CYT - 7, CX + 9, CYT + 3, MAG)
caja(CX - 9, CYT - 9, CX + 9, CYT - 7, ROSA)
for x in range(CX - 9, CX + 10, 6):
    linea(x, CYT - 9, x, CYT + 3, MARINO)
caja(CX - 1, CYT - 6, CX + 1, CYT - 4, CLARO)
for r, paso in ((14, 4), (20, 6)):
    for a in range(200, 341, paso):
        pon(round(CX + r * math.cos(math.radians(a))), round(CYT - 3 + r * 0.6 * math.sin(math.radians(a))), VERDE)
for _ in range(14):
    x, y = CX + random.randint(-12, 12), CYT - random.randint(10, 22)
    if img.getpixel((x, y))[3] == 0:
        pon(x, y, CLARO if random.random() < 0.5 else MENTA)

# Nieve marina en la parte nueva
for _ in range(45):
    x, y = random.randrange(W), random.randrange(H)
    if img.getpixel((x, y))[3] == 0 and (y < OFF or y > OFF + 190):
        pon(x, y, random.choice((MAG, AZUL, CLARO, MAG)))

out = Path(__file__).resolve().parent.parent / 'public/images/eventos/hackmethon-3-submarino.webp'
img.resize((W * ESCALA, H * ESCALA), Image.NEAREST).save(out, 'WEBP', lossless=True)
print(out, img.size, '×', ESCALA)
