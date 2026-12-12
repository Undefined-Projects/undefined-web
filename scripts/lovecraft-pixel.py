"""Pixel art de R'lyeh para la pantalla de A Lovecraftian Mystery en el carrusel de inicio.

Misma paleta y escala (×4) que las ilustraciones del HackMeThon 2 y 3 y de APIs Wars (public/images/eventos/).
Un ojo cósmico abierto sobre un mar nocturno, la ciudad hundida asomando con sus ángulos imposibles
y tentáculos que salen del agua. El cielo queda transparente para que se vea la pantalla del carrusel.
Uso: python3 scripts/lovecraft-pixel.py  →  public/images/eventos/lovecraft-rlyeh.webp
"""
import math
import random
from pathlib import Path

from PIL import Image

W, H, ESCALA = 320, 330, 4
random.seed(1890)

# Paleta del HackMeThon 2 (más los morados de la página del evento)
MAG, ROSA, CLARO = (163, 33, 152), (250, 57, 186), (255, 211, 238)
MARINO, AZUL, VERDE = (33, 73, 142), (79, 134, 238), (61, 220, 151)
VIOLETA, NEGRO, MENTA = (217, 70, 239), (26, 14, 32), (180, 245, 212)
MORADO, MORADO2, MORADO3 = (74, 34, 144), (47, 20, 80), (36, 16, 61)
PIEDRA, PIEDRA2 = (20, 10, 38), (42, 23, 68)
MAR, MAR2, MAR3 = (20, 10, 44), (15, 8, 36), (8, 4, 20)
IRIS = [(216, 255, 240), (157, 255, 217), (79, 209, 181), (31, 127, 116), (13, 59, 58)]
BLANCO, PARPADO = (233, 220, 255), (165, 138, 214)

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


HZ = 232  # horizonte
CX, CY, R = 160, 96, 70  # el ojo

# ── Cielo: halo tramado detrás del ojo y estrellas sueltas sobre transparente ──
for y in range(HZ):
    for x in range(W):
        a = 1 - math.hypot(x - CX, (y - CY) * 1.15) / (R * 1.9)
        if a > 0 and trama(x, y, a * 1.1):
            pon(x, y, VERDE if a > 0.55 and trama(x, y, 0.5) else (MORADO if a > 0.3 else MORADO2))
for _ in range(80):
    x, y = random.randrange(W), random.randrange(0, HZ - 30)
    if px[x, y][3] == 0:
        pon(x, y, random.choice([CLARO, CLARO, AZUL, ROSA]))
for x, y in [(30, 30), (288, 52), (252, 150), (44, 160)]:
    for dx, dy in [(0, -1), (0, 1), (-1, 0), (1, 0), (0, 0)]:
        pon(x + dx, y + dy, CLARO)

# ── El ojo ─────────────────────────────────────────────────────────────
ALTO = R * 0.62
IX, IY, IR = CX + 4, CY + 2, R * 0.52
for y in range(CY - R, CY + R + 1):
    for x in range(CX - R, CX + R + 1):
        dx, dy = x - CX, y - CY
        e = ALTO * (1 - (dx / R) ** 2)
        if abs(dy) > e:
            continue
        if abs(dy) > e - 1.6:
            pon(x, y, NEGRO)
            continue
        qx, qy = x - IX, y - IY
        r = math.hypot(qx, qy) / IR
        if r < 1:
            if (qx / (IR * 0.14)) ** 2 + (qy / (IR * 0.82)) ** 2 < 1:
                c = NEGRO
            else:
                c = IRIS[min(4, int(r * 4.6 + BAYER[y % 4][x % 4] / 16 * 0.7))]
            if abs(qx + IR * 0.42) < 2.5 and abs(qy + IR * 0.45) < 2.5:
                c = (255, 255, 255)
        else:
            c = PARPADO if abs(dy) > e - 4 - BAYER[y % 4][x % 4] / 8 else BLANCO
        pon(x, y, c)

# ── Ciudad hundida: monolitos inclinados con borde verde y ventanas ───
x = -6
while x < W:
    w = random.randint(12, 30)
    alto = random.randint(22, 46) if abs(x + w / 2 - CX) < 60 else random.randint(36, 92)
    sesgo = random.uniform(-0.45, 0.45) * w
    top = HZ - alto
    for y in range(top, HZ):
        f = (y - top) / max(1, alto)
        l, r = round(x + sesgo * (1 - f)), round(x + w + sesgo * 0.6 * (1 - f))
        for i in range(l, r):
            pon(i, y, PIEDRA2 if i == r - 1 else PIEDRA)
        pon(l, y, NEGRO)
        if y == top:
            for i in range(l, r):
                pon(i, y, (79, 209, 181))
        if alto > 50 and (y - top) % 9 == 5 and r - l > 6:
            pon((l + r) // 2, y, ROSA if random.random() < 0.4 else MENTA)
    x += int(w * random.uniform(0.8, 1.5))

# ── Tentáculos en bloques (sombra a la izquierda, luz a la derecha, ventosas rosas) ──
for bx, largo, fase in [(34, 120, 0.0), (82, 84, 1.7), (238, 104, 3.1), (290, 132, 4.4)]:
    for k in range(48):
        s = k / 47
        y = round(HZ - s * largo)
        x = round(bx + math.sin(fase + s * 4) * 12 * s)
        r = max(1, round((1 - s) * 7 + 1))
        rect(x - r, y - r, 2 * r, 2 * r, MORADO2)
        rect(x, y - r, r, 2 * r, (61, 26, 92))
        pon(x + r - 1, y - r, (107, 47, 168))
        if k % 3 == 1 and r > 1:
            pon(x - r + 1, y, ROSA)

# ── Mar en franjas tramadas, olas lila y el reflejo del ojo ────────────
for y in range(HZ, H):
    k = (y - HZ) / (H - HZ)
    for x in range(W):
        pon(x, y, [MAR, MAR2, MAR3, NEGRO][min(3, int(k * 3.4 + BAYER[y % 4][x % 4] / 16 * 0.9))])
rect(0, HZ, W, 1, (79, 209, 181))
for y in range(HZ + 3, H, 3):
    k = (y - HZ) / (H - HZ)
    for x in range(0, W, 9 + int(k * 6)):
        if math.sin(x * 0.07 + y * 1.3) > 0.55:
            rect(x, y, 3 + int(k * 5), 1, (201, 166, 255) if k < 0.4 else (107, 47, 168))
for j, y in enumerate(range(HZ + 4, min(H, HZ + 64), 4)):
    w = round(R * 1.1 * (1 - j / 17))
    if w > 0:
        rect(CX - w // 2 + round(math.sin(y) * 3), y, w, 1, (157, 255, 217))

salida = Path(__file__).resolve().parent.parent / 'public' / 'images' / 'eventos' / 'lovecraft-rlyeh.webp'
salida.parent.mkdir(parents=True, exist_ok=True)
img.resize((W * ESCALA, H * ESCALA), Image.NEAREST).save(salida, lossless=True)
print('listo:', salida)
