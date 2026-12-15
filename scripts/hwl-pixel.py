"""Pixel art de Hardware Labs para el sitio: logo Matraz, ilustraciones del carrusel e íconos del kit.

Misma paleta, tramado Bayer y escala (×4) que las ilustraciones de los demás eventos (public/images/eventos/).
Las escenas son las mismas de las historias de Instagram de cada taller.
Uso: python3 scripts/hwl-pixel.py  →  public/hwl/*.webp, public/hwl/kit/*.webp y public/images/eventos/hwl-*.webp
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
FUENTES = RAIZ / 'app/fonts/hm3'
W, H, ESCALA = 320, 330, 4

MAG, ROSA, CLARO = (163, 33, 152), (250, 57, 186), (255, 211, 238)
MARINO, AZUL, VERDE = (33, 73, 142), (79, 134, 238), (61, 220, 151)
VIOLETA, NEGRO, MENTA = (217, 70, 239), (26, 14, 32), (180, 245, 212)
MORADO, MORADO2 = (74, 34, 144), (47, 20, 80)
ORO, NARANJA = (248, 200, 48), (248, 136, 40)
FONDO = (10, 7, 12)
HALO_MIN_Y = 0

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

img = px = None


def lienzo():
    global img, px
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    px = img.load()


OX = OY = 0


def pon(x, y, c):
    x, y = round(x + OX), round(y + OY)
    if 0 <= x < W and 0 <= y < H:
        px[x, y] = c + (255,)


def vacio(x, y):
    x, y = round(x + OX), round(y + OY)
    return 0 <= x < W and 0 <= y < H and px[x, y][3] == 0


def trama(x, y, t):
    return BAYER[int(y) % 4][int(x) % 4] < t * 16


def mezcla(x, y, a, b, t):
    pon(x, y, b if trama(x, y, t) else a)


def linea(x0, y0, x1, y1, c, paso=1, grosor=1):
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(0, int(n) + 1, paso):
        x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
        for g in range(grosor):
            pon(x + (g if abs(y1 - y0) > abs(x1 - x0) else 0), y + (0 if abs(y1 - y0) > abs(x1 - x0) else g), c)


def caja(x0, y0, x1, y1, c):
    for y in range(round(y0), round(y1) + 1):
        for x in range(round(x0), round(x1) + 1):
            pon(x, y, c)


def borde(x0, y0, x1, y1, c):
    linea(x0, y0, x1, y0, c); linea(x0, y1, x1, y1, c)
    linea(x0, y0, x0, y1, c); linea(x1, y0, x1, y1, c)


def volumen(x0, y0, x1, y1, luz, base, sombra, borde_luz=None):
    """Caja con luz arriba-izquierda y sombra tramada a la derecha/abajo (como la vela del submarino)."""
    for y in range(round(y0), round(y1) + 1):
        for x in range(round(x0), round(x1) + 1):
            u = (x - x0) / max(1, x1 - x0)
            v = (y - y0) / max(1, y1 - y0)
            if v < 0.1:
                pon(x, y, luz)
            elif u < 0.12:
                mezcla(x, y, luz, base, u / 0.12)
            elif u > 0.82:
                mezcla(x, y, base, sombra, (u - 0.82) / 0.18 + 0.2)
            elif v > 0.82:
                mezcla(x, y, base, sombra, (v - 0.82) / 0.18)
            else:
                pon(x, y, base)
    if borde_luz:
        linea(x0 + 1, y0, x1, y0, borde_luz)


def cilindro_v(x0, x1, y0, y1, luz, base, sombra, filo=None):
    """Cuerpo vertical redondeado: filo de luz a la izquierda, sombra tramada a la derecha."""
    for x in range(round(x0), round(x1) + 1):
        u = (x - x0) / max(1, x1 - x0)
        for y in range(round(y0), round(y1) + 1):
            if u < 0.1:
                c = filo or luz
            elif u < 0.3:
                mezcla(x, y, luz, base, (u - 0.1) / 0.2)
                continue
            elif u < 0.7:
                c = base
            else:
                mezcla(x, y, base, sombra, (u - 0.7) / 0.3 + 0.15)
                continue
            pon(x, y, c)


def disco(cx, cy, r, c, rx=None):
    rx = rx or r
    for y in range(round(cy - r), round(cy + r) + 1):
        for x in range(round(cx - rx), round(cx + rx) + 1):
            if ((x - cx) / rx) ** 2 + ((y - cy) / r) ** 2 <= 1:
                pon(x, y, c)


def esfera(cx, cy, r, luz, base, sombra):
    for y in range(round(cy - r), round(cy + r) + 1):
        for x in range(round(cx - r), round(cx + r) + 1):
            d = math.hypot(x - cx, y - cy) / r
            if d > 1:
                continue
            l = math.hypot(x - (cx - r * 0.35), y - (cy - r * 0.35)) / r
            if l < 0.35:
                pon(x, y, luz)
            elif l < 0.6:
                mezcla(x, y, luz, base, (l - 0.35) / 0.25)
            elif d > 0.7:
                mezcla(x, y, base, sombra, (d - 0.7) / 0.3 + 0.2)
            else:
                pon(x, y, base)


def halo(cx, cy, r, c, fuerza=0.55, c2=None):
    """Resplandor tramado que se desvanece (solo sobre pixeles vacíos)."""
    for y in range(round(cy - r), round(cy + r) + 1):
        for x in range(round(cx - r), round(cx + r) + 1):
            d = math.hypot(x - cx, y - cy) / r
            if y < HALO_MIN_Y:   # no invadir el título ni el subtítulo
                continue
            if d < 1 and vacio(x, y) and trama(x, y, fuerza * (1 - d) ** 1.6):
                pon(x, y, c2 if (c2 and trama(x + 1, y, 0.5)) else c)


def arco(cx, cy, r, a0, a1, c, paso=2, hueco=None):
    for a in range(a0, a1 + 1, paso):
        if hueco and (a // hueco) % 3 == 0:
            continue
        t = math.radians(a)
        pon(cx + r * math.cos(t), cy + r * math.sin(t), c)


def nodo(x, y, c=VIOLETA, centro=CLARO):
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        pon(x + dx, y + dy, c)
    pon(x, y, centro)


def circuito(puntos, c=VERDE, nodos=True):
    """Pista de circuito con nodos en los quiebres, como en la ilustración del HM2."""
    for (x0, y0), (x1, y1) in zip(puntos, puntos[1:]):
        linea(x0, y0, x1, y1, c)
    if nodos:
        for x, y in puntos[1:-1]:
            nodo(x, y)
        nodo(*puntos[-1], ROSA, CLARO)


def estrellas(n, y0=0, y1=H, colores=(MAG, AZUL, CLARO, MAG), semilla=1):
    r = random.Random(semilla)
    for _ in range(n):
        x, y = r.randrange(W), r.randrange(y0, y1)
        if vacio(x, y) and vacio(x + 1, y) and vacio(x - 1, y):
            c = r.choice(colores)
            pon(x, y, c)
            if c == CLARO and r.random() < 0.25:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    pon(x + dx, y + dy, MAG)


# ------------------------------------------------------------------ texto
_fuentes = {}


def fuente(tam, negrita=False):
    k = (tam, negrita)
    if k not in _fuentes:
        _fuentes[k] = ImageFont.truetype(str(FUENTES / f"silkscreen-latin-{'700' if negrita else '400'}-normal.woff2"), tam)
    return _fuentes[k]


def ancho(s, tam=8, negrita=False):
    return round(ImageDraw.Draw(Image.new('L', (1, 1))).textlength(s, font=fuente(tam, negrita)))


def texto(x, y, s, c, tam=8, negrita=False, centro=False, sombra=None):
    if centro:
        x = x - ancho(s, tam, negrita) // 2
    m = Image.new('L', (W, H))
    ImageDraw.Draw(m).text((x, y), s, font=fuente(tam, negrita), fill=255)
    mp = m.load()
    bb = m.getbbox()
    if not bb:
        return
    for yy in range(bb[1], bb[3]):
        for xx in range(bb[0], bb[2]):
            if mp[xx, yy] > 127:
                if sombra:
                    pon(xx + 1, yy + 1, sombra)
    for yy in range(bb[1], bb[3]):
        for xx in range(bb[0], bb[2]):
            if mp[xx, yy] > 127:
                pon(xx, yy, c)


def mascara_texto(s, tam=8, negrita=False):
    """Pixeles encendidos del texto (para matrices de LEDs)."""
    w = ancho(s, tam, negrita) + 2
    m = Image.new('L', (w, tam + 4))
    ImageDraw.Draw(m).text((1, 0), s, font=fuente(tam, negrita), fill=255)
    bb = m.getbbox()
    m = m.crop(bb)
    return [(x, y) for y in range(m.height) for x in range(m.width) if m.getpixel((x, y)) > 127], m.size



from PIL import ImageChops, ImageFilter  # noqa: E402

# Colores extra tomados de las otras ilustraciones de eventos (Lovecraft / APIs Wars)
BLANCO, PARPADO, MORADO3 = (233, 220, 255), (165, 138, 214), (36, 16, 61)
MAT, MAT2 = (13, 59, 58), (31, 127, 116)
ROJO = (224, 64, 40)


# ------------------------------------------------------------ capas y detalle
def capa(dibujo, contorno=NEGRO):
    """Dibuja en una capa aparte y la compone con un contorno de 1 px (como los sprites del sitio)."""
    global img, px
    base, base_px = img, px
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    px = img.load()
    dibujo()
    hoja = img
    img, px = base, base_px
    if contorno:
        a = hoja.split()[3].point(lambda v: 255 if v else 0)
        dil = a.filter(ImageFilter.MaxFilter(3))
        borde_img = Image.new('RGBA', (W, H), contorno + (255,))
        borde_img.putalpha(ImageChops.subtract(dil, a))
        img.alpha_composite(borde_img)
    img.alpha_composite(hoja)


def fondo_taller(mesa_y=306, tubos=False):
    """Tablero perforado que se desvanece hacia los bordes + mesa de trabajo."""
    for y in range(114, mesa_y - 1, 5):
        for x in range(2, W, 5):
            d = math.hypot((x - 135) / 150, (y - 215) / 110)
            if trama(x, y, 0.95 - d * 0.75):
                pon(x, y, MORADO2)
    if tubos:
        for y0, c in ((128, MORADO), (136, MORADO2)):
            for x in range(W):
                if trama(x, y0, 0.9 - abs(x - 135) / 220):
                    linea(x, y0, x, y0 + 4, c)
            for x in range(20, W, 46):
                caja(x, y0 - 1, x + 3, y0 + 5, MORADO2)
    for x in range(W):
        pon(x, mesa_y, AZUL if trama(x, mesa_y, 0.85 - abs(x - 135) / 300) else MARINO)
        for y in range(mesa_y + 1, mesa_y + 5):
            mezcla(x, y, MARINO, MORADO2, (y - mesa_y) / 5)
        pon(x, mesa_y + 5, MORADO)
        for y in range(mesa_y + 6, 337):
            mezcla(x, y, MORADO2, NEGRO, (y - mesa_y - 6) / (337 - mesa_y - 6) * 1.1)
    for x in range(40, W, 90):                      # jaladeras de cajones
        caja(x, mesa_y + 12, x + 14, mesa_y + 13, MORADO)
        pon(x, mesa_y + 12, PARPADO)


def sombra(cx, y, rx, fuerza=0.6):
    for x in range(round(cx - rx), round(cx + rx) + 1):
        d = abs(x - cx) / rx
        for dy in range(0, 3):
            if trama(x, y + dy, fuerza * (1 - d) * (1 - dy / 3)):
                pon(x, y + dy, NEGRO)


def tornillo(x, y, c=PARPADO):
    pon(x, y, c); pon(x + 1, y, MORADO); pon(x, y + 1, MORADO); pon(x + 1, y + 1, MORADO2)


def smd(x, y, c=ORO, vertical=False):
    if vertical:
        pon(x, y, CLARO); pon(x, y + 1, c); pon(x, y + 2, CLARO)
    else:
        pon(x, y, CLARO); pon(x + 1, y, c); pon(x + 2, y, CLARO)


def chip(x0, y0, w, h, patas=True, marca=True):
    caja(x0, y0, x0 + w, y0 + h, NEGRO)
    linea(x0, y0, x0 + w, y0, MORADO)
    if marca:
        pon(x0 + 2, y0 + 2, PARPADO)
    if patas:
        for x in range(x0 + 1, x0 + w, 2):
            pon(x, y0 - 1, BLANCO); pon(x, y0 + h + 1, BLANCO)
        for y in range(y0 + 1, y0 + h, 2):
            pon(x0 - 1, y, BLANCO); pon(x0 + w + 1, y, BLANCO)


def mini_texto(x, y, s, c):
    """Fuente 3×5 para serigrafías diminutas."""
    F = {
        'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110',
        'E': '111100110100111', 'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101', 'J': '001001001101010', 'I': '111010010010111',
        'K': '101101110101101', 'L': '100100100100111', 'M': '101111111101101', 'N': '110101101101101',
        'O': '010101101101010', 'P': '110101110100100', 'R': '110101110101101', 'S': '011100010001110',
        'T': '111010010010010', 'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101',
        'X': '101101010101101', 'Y': '101101010010010', 'Z': '111001010100111', '0': '111101101101111', '1': '010110010010111',
        '2': '110001010100111', '3': '110001010001110', '4': '101101111001001', '5': '111100110001110',
        '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
        '%': '101001010100101', '.': '000000000000010', ':': '000010000010000', '-': '000000111000000',
        '>': '100010001010100', '/': '001001010100100', ' ': '0' * 15,
    }
    for ch in s.upper():
        m = F.get(ch, F[' '])
        for i, b in enumerate(m):
            if b == '1':
                pon(x + i % 3, y + i // 3, c)
        x += 4


def cable(puntos, c, luz=None, grosor=2):
    """Cable curvo (Catmull-Rom) con brillo en el canto superior."""
    pts = []
    P = [puntos[0]] + list(puntos) + [puntos[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(24):
            t = k / 24
            t2, t3 = t * t, t * t * t
            pts.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    pts.append(puntos[-1])
    for x, y in pts:
        for g in range(grosor):
            pon(x, y + g, c)
    if luz:
        for x, y in pts[::2]:
            pon(x, y, luz)


def chispas(n, y0, y1, colores=(CLARO, ROSA, VIOLETA), semilla=1):
    r = random.Random(semilla)
    for _ in range(n):
        x, y = r.randrange(6, W - 6), r.randrange(y0, y1)
        if not vacio(x, y):
            continue
        c = r.choice(colores)
        if r.random() < 0.2:
            for d in (1, 2):
                for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)):
                    pon(x + dx, y + dy, c if d == 1 else MAG)
        pon(x, y, CLARO if c != CLARO else ROSA)


def placa_esp32(X0, Y0, X1, Y1):
    for y in range(Y0, Y1 + 1):
        for x in range(X0, X1 + 1):
            v = (y - Y0) / (Y1 - Y0)
            mezcla(x, y, NEGRO, MORADO3, 0.55 if v < 0.85 else 0.2)
    linea(X0, Y0, X1, Y0, MARINO); linea(X0, Y0, X0, Y1, MARINO)
    for (hx, hy) in ((X0 + 4, Y0 + 4), (X1 - 4, Y0 + 4), (X0 + 4, Y1 - 4), (X1 - 4, Y1 - 4)):
        arco(hx, hy, 2, 0, 359, ORO, 30); pon(hx, hy, FONDO)
    # pistas tenues
    for k in range(8):
        y = Y0 + 16 + k * 4
        linea(X0 + 30, y, X0 + 60 + (k * 7) % 20, y, MORADO2)
        linea(X0 + 60 + (k * 7) % 20, y, X0 + 66 + (k * 7) % 20, y + 3, MORADO2)
    # headers con etiquetas
    n = 15
    for i in range(n):
        x = X0 + 12 + i * 8
        for yy, ly in ((Y0 + 2, Y0 + 9), (Y1 - 6, Y1 - 10)):
            caja(x, yy, x + 5, yy + 4, NEGRO); pon(x, yy, MORADO)
            caja(x + 2, yy + 1, x + 3, yy + 2, ORO); pon(x + 2, yy + 1, CLARO)
            pon(x + 2, ly, BLANCO if i % 2 else PARPADO); pon(x + 3, ly, PARPADO)
    # módulo WROOM: PCB azul con blindaje
    MX0, MX1, MY0, MY1 = X0 + 76, X1 - 4, Y0 + 13, Y1 - 13
    caja(MX0, MY0, MX1, MY1, MARINO)
    for y in range(MY0 + 2, MY1, 3):
        pon(MX0, y, ORO); pon(MX1 - 22, y, ORO) if False else None
    for x in range(MX0 + 2, MX1 - 22, 3):
        pon(x, MY1, ORO)
    volumen(MX0 + 2, MY0 + 2, MX1 - 22, MY1 - 3, BLANCO, PARPADO, MORADO, borde_luz=BLANCO)
    texto(MX0 + 6, MY0 + 6, 'ESP32', MORADO2, 8, True)
    mini_texto(MX0 + 6, MY0 + 17, 'WROOM-32', MORADO)
    for k, r in enumerate((3, 6)):                  # logo WiFi
        arco(MX1 - 32, MY1 - 8, r, 225, 315, MORADO, 15)
    pon(MX1 - 32, MY1 - 8, MORADO)
    mini_texto(MX0 + 6, MY1 - 10, 'FCC', MORADO)
    # antena serpenteante
    ax = MX1 - 19
    for k in range(4):
        x = ax + k * 4
        linea(x, MY0 + 3, x, MY1 - 3, ORO)
        yy = MY1 - 3 if k % 2 == 0 else MY0 + 3
        linea(x, yy, x + 4, yy, ORO)
    # USB, chip USB-serial, regulador, botones, LEDs, SMD
    volumen(X0 - 8, Y0 + 24, X0 + 6, Y0 + 40, BLANCO, PARPADO, MORADO)
    caja(X0 - 6, Y0 + 30, X0 + 2, Y0 + 34, NEGRO)
    chip(X0 + 30, Y0 + 26, 10, 10)
    mini_texto(X0 + 32, Y0 + 39, 'CP', PARPADO)
    caja(X0 + 50, Y0 + 18, X0 + 60, Y0 + 26, NEGRO); caja(X0 + 52, Y0 + 15, X0 + 58, Y0 + 17, PARPADO)
    for bx, by, lab in ((X0 + 14, Y0 + 16, 'EN'), (X0 + 14, Y1 - 22, 'IO0')):
        volumen(bx, by, bx + 8, by + 7, BLANCO, PARPADO, MORADO)
        disco(bx + 4, by + 3, 2, NEGRO)
        mini_texto(bx - 1, by + 9 if by < Y0 + 30 else by - 7, lab, PARPADO)
    for (lx, ly, c) in ((X0 + 46, Y0 + 40, ROJO), (X0 + 56, Y0 + 40, AZUL)):
        caja(lx, ly, lx + 2, ly + 1, c); halo(lx + 1, ly, 6, c, 0.5)
    r = random.Random(3)
    for _ in range(14):
        x, y = r.randint(X0 + 22, X0 + 70), r.randint(Y0 + 14, Y1 - 14)
        if px[x, y][:3] in (NEGRO, MORADO3, MORADO2):
            smd(x, y, r.choice((ORO, NARANJA, MORADO)), r.random() < 0.4)
    mini_texto(X0 + 20, Y1 - 16, 'DEVKIT V1', PARPADO)


def ilus_esp32():
    fondo_taller(306)
    # herramientas colgadas del tablero
    for x, l in ((20, 30), (32, 22), (250, 26)):
        linea(x, 120, x, 120 + l, MORADO); caja(x - 2, 120 + l, x + 2, 124 + l, MORADO)
    arco(244, 132, 8, 0, 359, MORADO, 2); arco(244, 132, 5, 0, 359, MORADO2, 3)

    # tercera mano (soporte con pinzas) sobre la mesa
    def soporte():
        volumen(104, 296, 166, 306, BLANCO, PARPADO, MORADO, borde_luz=BLANCO)
        cilindro_v(132, 137, 228, 296, BLANCO, PARPADO, MORADO)
        for (x0, y0, x1, y1) in ((134, 236, 52, 222), (134, 236, 216, 222)):
            linea(x0, y0, x1, y1, PARPADO, grosor=2); linea(x0, y0, x1, y1, BLANCO)
        for cx in (48, 220):
            caja(cx - 4, 218, cx + 4, 226, ROJO); linea(cx - 4, 218, cx + 4, 218, ROSA)
        # lupa
        linea(137, 236, 214, 160, PARPADO, grosor=2)
        for r in (19, 18):
            arco(222, 150, r, 0, 359, PARPADO if r == 19 else BLANCO, 1)
    capa(soporte)

    capa(lambda: placa_esp32(40, 162, 228, 232))

    # lente de la lupa (vidrio tramado sobre la esquina de la placa)
    for y in range(132, 169):
        for x in range(204, 241):
            if math.hypot(x - 222, y - 150) < 17:
                if trama(x, y, 0.18):
                    pon(x, y, MENTA)
                if math.hypot(x - 216, y - 144) < 5 and trama(x, y, 0.7):
                    pon(x, y, CLARO)

    # protoboard con LEDs y resistencias, del lado derecho
    def proto():
        volumen(162, 286, 262, 306, BLANCO, PARPADO, MORADO, borde_luz=BLANCO)
        for x in range(166, 260, 3):
            pon(x, 290, MORADO); pon(x, 300, MORADO)
        linea(166, 288, 258, 288, ROJO); linea(166, 303, 258, 303, AZUL)
        for i, (lx, c, c2) in enumerate(((180, ROSA, CLARO), (206, VERDE, MENTA), (232, AZUL, CLARO))):
            linea(lx - 2, 286, lx - 2, 276, PARPADO); linea(lx + 2, 286, lx + 2, 278, PARPADO)
            caja(lx - 4, 268, lx + 4, 275, c); disco(lx, 268, 4, c)
            pon(lx - 2, 266, c2); pon(lx - 2, 267, c2); pon(lx - 1, 265, c2)
            caja(lx - 5, 275, lx + 5, 276, c)
            # resistencia
            rx = lx + 9
            linea(rx, 286, rx, 281, PARPADO)
            caja(rx - 1, 274, rx + 1, 281, ORO)
            pon(rx, 276, ROJO); pon(rx, 278, MORADO2); pon(rx, 280, NARANJA)
            linea(rx, 274, rx, 270, PARPADO)
    capa(proto)
    for lx, c, c2 in ((180, ROSA, CLARO), (206, VERDE, MENTA), (232, AZUL, CLARO)):
        halo(lx, 270, 22, c, 0.5, c2)
    # cables de la placa a la protoboard
    cable([(140, 232), (150, 262), (176, 270), (186, 285)], ROJO, ROSA)
    cable([(156, 232), (172, 250), (200, 262), (212, 285)], VERDE, MENTA)
    cable([(172, 232), (196, 244), (226, 256), (238, 285)], AZUL, CLARO)

    # multímetro a la izquierda
    def multimetro():
        volumen(10, 236, 52, 304, ORO, NARANJA, ROJO, borde_luz=CLARO)
        caja(15, 242, 47, 256, MAT); borde(15, 242, 47, 256, NEGRO)
        mini_texto(19, 247, '3.30', VERDE); mini_texto(37, 247, 'V', MAT2)
        disco(31, 276, 10, NEGRO); disco(31, 276, 8, MORADO2)
        linea(31, 276, 36, 270, BLANCO); pon(31, 276, BLANCO)
        for a in range(0, 360, 45):
            pon(31 + 12 * math.cos(math.radians(a)), 276 + 12 * math.sin(math.radians(a)), NEGRO)
        for k, c in enumerate((NEGRO, ROJO)):
            disco(20 + k * 22, 297, 2, c)
    capa(multimetro)
    cable([(20, 297), (16, 312), (40, 320), (70, 316)], NEGRO, MORADO)
    cable([(42, 297), (60, 290), (70, 262), (52, 226)], ROJO, ROSA)
    caja(51, 218, 53, 226, BLANCO)
    # cable USB saliendo de la placa
    cable([(32, 194), (22, 200), (18, 230), (24, 260), (6, 290)], MAG, ROSA, 3)
    # carrete de estaño en la mesa
    capa(lambda: (cilindro_v(76, 92, 292, 305, BLANCO, PARPADO, MORADO), caja(80, 292, 88, 305, PARPADO), linea(84, 292, 98, 282, BLANCO)))
    sombra(135, 307, 40); sombra(212, 307, 52); sombra(31, 307, 24)
    chispas(26, 118, 160, semilla=32)




def ancho_m(s):
    return len(s) * 4 - 1


def p_matraz():
    nuevo(200, 64)
    # matraz Erlenmeyer con "líquido" de circuito
    cx = 26
    for y in range(6, 58):
        hw = 5 if y < 24 else 5 + (y - 24) * 0.62
        for x in range(round(cx - hw), round(cx + hw) + 1):
            borde_ = abs(x - cx) > hw - 1.5 or y == 57
            if borde_:
                pon(x, y, CLARO if x < cx else AZUL)
            elif y > 34:
                pon(x, y, ROSA if trama(x, y, 0.7) else MAG)
            elif y > 33:
                pon(x, y, CLARO)
    caja(cx - 7, 4, cx + 7, 6, PARPADO)
    # chip flotando y burbujas
    caja(cx - 6, 42, cx + 6, 50, NEGRO); linea(cx - 6, 42, cx + 6, 42, MORADO)
    for x in range(cx - 5, cx + 6, 2):
        pon(x, 41, BLANCO); pon(x, 51, BLANCO)
    for bx, by, r in ((cx - 3, 28, 1), (cx + 2, 20, 2), (cx - 1, 12, 1), (cx + 4, 36, 1)):
        arco(bx, by, r, 0, 359, CLARO, 30) if r > 1 else pon(bx, by, CLARO)
    texto(56, 6, 'HARDWARE', CLARO, 16, True, sombra=MAG)
    texto(56, 25, 'LABS', ROSA, 16, True, sombra=MAG)
    for i, c in enumerate((VERDE, AZUL, ORO)):
        caja(116 + i * 9, 30, 121 + i * 9, 35, c)
    mini_texto(58, 46, 'TALLERES DE HARDWARE', ORO)
    return 'Matraz (horizontal)', 'Laboratorio y electrónica en un ícono: un matraz con un chip burbujeando, y el nombre al lado. Mismo formato horizontal que elegiste para HMB.'


def ilus_iot():
    fondo_taller(306)
    # ventana con noche estrellada
    def ventana():
        caja(16, 120, 88, 186, MORADO3)
        for _ in range(1):
            pass
        borde(16, 120, 88, 186, PARPADO); borde(17, 121, 87, 185, MORADO)
        linea(52, 121, 52, 185, PARPADO); linea(17, 153, 87, 153, PARPADO)
        disco(32, 134, 6, CLARO); disco(35, 132, 6, MORADO3)
        r = random.Random(2)
        for _ in range(14):
            x, y = r.randint(19, 85), r.randint(123, 183)
            if px[x, y][:3] == MORADO3:
                pon(x, y, r.choice((CLARO, AZUL, VIOLETA)))
    capa(ventana)

    # nube con dashboard
    def nube():
        for cx, cy, r in ((168, 154, 18), (194, 142, 24), (222, 154, 17), (196, 162, 16)):
            disco(cx, cy, r, AZUL)
        for cx, cy, r in ((168, 154, 16), (194, 142, 22), (222, 154, 15), (196, 162, 14)):
            disco(cx, cy, r, MARINO)
        arco(194, 142, 23, 200, 330, CLARO)
        arco(168, 154, 17, 180, 260, CLARO)
        caja(168, 140, 222, 168, MORADO3); borde(168, 140, 222, 168, AZUL)
        for i, h in enumerate((8, 14, 10, 18, 12, 22)):
            caja(172 + i * 6, 166 - h, 175 + i * 6, 166, VERDE if i % 2 else MAT2)
            pon(172 + i * 6, 166 - h, MENTA)
        pts = [(172, 156), (180, 150), (188, 153), (196, 145), (204, 148), (212, 141), (220, 144)]
        for (a, b), (c_, d) in zip(pts, pts[1:]):
            linea(a, b, c_, d, ROSA)
        mini_texto(204, 157, '62%', CLARO)
    capa(nube)
    # notificación
    capa(lambda: (caja(226, 120, 258, 132, ROSA), linea(226, 120, 258, 120, CLARO), mini_texto(229, 124, 'REGAR', NEGRO), linea(232, 133, 228, 137, ROSA)))

    # ondas WiFi desde el nodo hacia la nube
    NX, NY = 196, 262
    for k, r in enumerate((12, 21, 30)):
        arco(NX, NY, r, 228, 312, (CLARO, AZUL, MAG)[k], 2)
    for y in range(176, 228, 6):
        caja(NX - 1 + (y // 6) % 2, y, NX + (y // 6) % 2, y + 1, VERDE)

    # nodo: ESP32 + sensor de temperatura + router
    def nodo_iot():
        volumen(168, 266, 224, 304, MARINO, MORADO3, NEGRO, borde_luz=AZUL)
        volumen(186, 272, 214, 294, BLANCO, PARPADO, MORADO, borde_luz=BLANCO)
        mini_texto(190, 277, 'ESP', MORADO)
        for i in range(12):
            pon(171 + i * 4, 269, ORO); pon(171 + i * 4, 301, ORO)
        linea(220, 266, 228, 236, BLANCO); caja(227, 233, 229, 236, ROSA)
        caja(172, 290, 175, 292, VERDE)
        # DHT (sensor azul con rejilla)
        volumen(230, 280, 250, 304, AZUL, MARINO, MORADO2, borde_luz=CLARO)
        for y in range(284, 298, 3):
            for x in range(233, 248, 3):
                pon(x, y, MORADO3)
        # router
        volumen(196, 236, 262, 250, MORADO, MORADO2, NEGRO) if False else None
    capa(nodo_iot)
    halo(174, 291, 7, VERDE, 0.6)

    # maceta, tierra y planta
    PX0, PX1, PY0, PY1 = 60, 128, 254, 304

    def maceta():
        for y in range(PY0, PY1 + 1):
            ins = (y - PY0) * 0.16
            for x in range(round(PX0 + ins), round(PX1 - ins) + 1):
                u = (x - PX0 - ins) / max(1, (PX1 - PX0 - 2 * ins))
                if y < PY0 + 8:
                    c = ROSA if y < PY0 + 2 else MAG
                    if u > 0.8:
                        mezcla(x, y, MAG, MORADO2, 0.5)
                        continue
                    pon(x, y, c)
                elif u < 0.15:
                    mezcla(x, y, ROSA, MAG, u / 0.15)
                elif u > 0.72:
                    mezcla(x, y, MAG, MORADO2, (u - 0.72) / 0.28 + 0.2)
                else:
                    pon(x, y, MAG)
        linea(PX0, PY0, PX1, PY0, CLARO)
        for y in range(PY0 + 2, PY0 + 6):
            for x in range(PX0 + 3, PX1 - 2):
                mezcla(x, y, MORADO2, NEGRO, 0.5)
        for x in range(PX0 + 8, PX1 - 8, 7):
            pon(x, PY0 + 3, MORADO)
        mini_texto(83, PY0 + 22, 'MI', CLARO)
        mini_texto(80, PY0 + 29, 'IOT', CLARO)
    capa(maceta)

    TX = 94

    def planta():
        for y in range(166, PY0 + 2):
            pon(TX + round(2 * math.sin(y / 9)), y, VERDE); pon(TX + 1 + round(2 * math.sin(y / 9)), y, MAT2)
        hojas = [(-1, 236, 26), (1, 226, 28), (-1, 210, 24), (1, 198, 24), (-1, 184, 20), (1, 176, 18), (-1, 170, 12)]
        for s, hy, L in hojas:
            bx = TX + round(2 * math.sin(hy / 9))
            for k in range(L):
                t = k / (L - 1)
                ancho_ = math.sin(t * math.pi) * (L / 4.2)
                x = bx + s * (1 + k)
                y = hy - t * 10 + (t ** 2) * 6
                for d in range(-round(ancho_), round(ancho_) + 1):
                    if d < -ancho_ * 0.35:
                        c = MENTA
                    elif d > ancho_ * 0.45:
                        c = MAT2 if trama(x, y + d, 0.5) else VERDE
                    else:
                        c = VERDE
                    pon(x, y + d, c)
                if k % 4 == 2:                  # nervadura
                    pon(x, y, MAT2)
        caja(TX - 1, 160, TX + 2, 166, VERDE); pon(TX, 159, MENTA)
    capa(planta)
    # sensor capacitivo en la tierra
    capa(lambda: (caja(110, 224, 116, 262, AZUL), linea(110, 224, 110, 262, CLARO), caja(111, 228, 115, 234, NEGRO),
                  mini_texto(111, 240, 'V', CLARO), caja(112, 250, 114, 262, MARINO)))
    cable([(113, 224), (126, 212), (150, 230), (172, 280)], ORO, None, 1)
    cable([(115, 224), (130, 216), (154, 236), (174, 284)], ROJO, None, 1)
    # gotas de agua
    for gx, gy in ((140, 176), (148, 190), (134, 196)):
        capa(lambda gx=gx, gy=gy: (disco(gx, gy, 3, AZUL), pon(gx, gy - 4, AZUL), pon(gx, gy - 5, AZUL), pon(gx - 1, gy - 1, CLARO)))
    halo(94, 206, 56, VERDE, 0.16, MENTA)
    sombra(94, 307, 38); sombra(196, 307, 34); sombra(240, 307, 14)
    chispas(18, 186, 230, colores=(VERDE, MENTA, CLARO), semilla=7)


def botella(cx, base, liquido=1.0):
    """Botella de perfil (22×56) con líquido rosa, menisco, etiqueta y tapa estriada."""
    alto, w = 56, 11
    top = base - alto
    nivel = top + 20 + (1 - liquido) * 28
    for y in range(top + 13, base + 1):
        hw = w if y > top + 22 else 4 + (w - 4) * (y - top - 13) / 9
        if y > base - 2:
            hw -= 1
        for x in range(round(cx - hw), round(cx + hw) + 1):
            u = (x - (cx - hw)) / max(1, 2 * hw)
            if y < nivel:
                c = AZUL if (u < 0.1 or u > 0.88) else (BLANCO if 0.16 < u < 0.24 else (MORADO3 if trama(x, y, 0.7) else NEGRO))
            elif abs(y - nivel) < 1:
                c = CLARO
            elif u < 0.1:
                c = CLARO
            elif 0.16 < u < 0.24:
                c = CLARO if trama(x, y, 0.6) else ROSA
            elif u > 0.8:
                c = MAG
            else:
                c = ROSA
            pon(x, y, c)
    caja(cx - w, base - 28, cx + w, base - 17, NEGRO)
    linea(cx - w, base - 26, cx + w, base - 26, ROSA)
    linea(cx - w, base - 19, cx + w, base - 19, AZUL)
    mini_texto(cx - 5, base - 24, 'UN', CLARO)
    caja(cx - 5, top + 3, cx + 5, top + 12, ROSA)
    linea(cx - 5, top + 3, cx + 5, top + 3, CLARO)
    for x in range(round(cx - 4), round(cx + 5), 2):
        linea(x, top + 5, x, top + 10, MAG)
    linea(cx - 6, top + 12, cx + 6, top + 12, MAG)


def ilus_vision():
    fondo_taller(318, tubos=True)
    BY = 282
    CX = 118

    # monitor de inferencia en brazo (derecha arriba)
    def monitor():
        linea(240, 112, 240, 128, PARPADO, grosor=2)
        volumen(190, 128, 262, 176, MARINO, MORADO2, NEGRO, borde_luz=AZUL)
        caja(194, 132, 258, 170, MORADO3)
        for i, (bx, ok) in enumerate(((204, True), (226, True), (248, False))):
            caja(bx - 4, 150, bx + 4, 166, ROSA if ok else NEGRO); caja(bx - 4, 156, bx + 4, 166, ROSA)
            caja(bx - 2, 146, bx + 2, 150, ROSA)
            borde(bx - 7, 143, bx + 7, 168, VERDE if ok else ROJO)
        mini_texto(196, 135, 'OK 98%', VERDE)
        mini_texto(232, 135, 'BAJO', ROJO)
    capa(monitor)

    # haz de la cámara
    for y in range(176, BY - 2):
        hw = 6 + (y - 176) * 0.4
        for x in range(round(CX - hw), round(CX + hw) + 1):
            d = (y - 176) / (BY - 176)
            if vacio(x, y) and trama(x, y, 0.36 - d * 0.2):
                pon(x, y, ROSA if trama(x + 1, y, 0.5) else MAG)

    def portico():
        for x in (84, 152):
            cilindro_v(x - 3, x + 3, 140, BY, BLANCO, PARPADO, MORADO, CLARO)
            caja(x - 5, BY - 4, x + 5, BY, MORADO)
        volumen(80, 136, 156, 144, CLARO, PARPADO, MORADO)
        for x in range(86, 152, 8):
            tornillo(x, 139)
        # cámara industrial
        volumen(CX - 14, 146, CX + 14, 168, AZUL, MARINO, MORADO2, borde_luz=CLARO)
        mini_texto(CX - 10, 151, 'CAM-01', CLARO)
        caja(CX - 7, 168, CX + 7, 172, NEGRO)
        for r, c in ((9, BLANCO), (8, PARPADO)):
            arco(CX, 176, r, 0, 180, c, 6)
        disco(CX, 174, 4, NEGRO); disco(CX, 174, 2, VERDE); pon(CX - 1, 173, MENTA)
        caja(CX + 10, 158, CX + 12, 160, ROJO)
    capa(portico)
    halo(CX, 178, 18, BLANCO, 0.4, MENTA)
    halo(CX + 11, 159, 5, ROJO, 0.6)
    cable([(CX + 14, 150), (170, 140), (196, 150)], NEGRO, MORADO)

    # cinta transportadora con patas y rodillos
    def cinta():
        volumen(2, BY, 268, BY + 10, PARPADO, MORADO, MORADO2, borde_luz=BLANCO)
        for x in range(2, 268, 6):
            pon(x, BY + 1, MORADO)
        for x in range(8, 268, 20):
            disco(x, BY + 6, 3, MORADO2); pon(x - 1, BY + 5, PARPADO)
        for x in (24, 134, 244):
            caja(x - 2, BY + 11, x + 2, 318, MORADO); linea(x - 2, BY + 11, x - 2, 318, PARPADO)
        # fotocelda
        caja(160, BY - 30, 164, BY - 20, ORO); caja(160, BY - 30, 164, BY - 29, CLARO)
    capa(cinta)
    for x in range(36, 160, 2):
        pon(x, BY - 25, VERDE if trama(x, BY - 25, 0.7) else MAT2)

    # botellas
    for x, liq in ((24, 1.0), (CX - 52, 1.0), (CX, 1.0), (CX + 52, 0.3)):
        capa(lambda x=x, liq=liq: botella(x, BY - 1, liq))

    # cajas de detección
    def caja_det(cx, c, etiqueta):
        x0, x1, y0, y1 = cx - 16, cx + 16, BY - 62, BY - 1
        for x in range(x0, x1 + 1):
            if x % 3 != 1:
                pon(x, y0, c); pon(x, y1, c)
        for y in range(y0, y1 + 1):
            if y % 3 != 1:
                pon(x0, y, c); pon(x1, y, c)
        for (ax, ay, dx, dy) in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):
            for k in range(4):
                pon(ax + dx * k, ay, c); pon(ax, ay + dy * k, c)
        tw = ancho(etiqueta)
        caja(x0, y0 - 11, x0 + tw + 3, y0 - 1, c)
        texto(x0 + 2, y0 - 10, etiqueta, NEGRO)
    caja_det(CX, VERDE, 'OK')
    caja_det(CX - 52, VERDE, 'OK')
    caja_det(CX + 52, ROJO, 'BAJO')

    # expulsor y contenedor de rechazo
    def expulsor():
        volumen(206, BY - 46, 226, BY - 30, ROJO, NARANJA, MAG, borde_luz=ORO)
        caja(226, BY - 40, 236, BY - 36, BLANCO)
        caja(236, BY - 44, 238, BY - 32, PARPADO)
        mini_texto(207, BY - 40, '!', CLARO)
    capa(expulsor)
    # botella expulsada cayendo
    capa(lambda: botella(252, BY - 6, 0.3))
    for y in range(BY - 60, BY - 40, 3):
        pon(262, y, VIOLETA); pon(242, y + 1, VIOLETA)
    chispas(12, 180, 230, semilla=5)


TINTA = (8, 6, 12)


def icono(obj, x, y, c=CLARO, c2=ROSA, fondo=NEGRO, s=1):
    """Ícono pequeño del objeto del curso (≈ 24×18 con s=1)."""
    if obj == 'SCREEN':
        caja(x, y, x + 24 * s, y + 15 * s, c)
        caja(x + 2 * s, y + 2 * s, x + 22 * s, y + 13 * s, fondo)
        for j in range(3):
            for i in range(6):
                if (i + j) % 2 == 0 or (j == 1):
                    caja(x + (4 + i * 3) * s, y + (4 + j * 3) * s, x + (5 + i * 3) * s, y + (5 + j * 3) * s, c2)
        caja(x + 10 * s, y + 16 * s, x + 14 * s, y + 18 * s, c)
        caja(x + 6 * s, y + 18 * s, x + 18 * s, y + 19 * s, c)
    else:
        caja(x + 6 * s, y, x + 18 * s, y + 6 * s, c)                    # hoja de entrada
        caja(x, y + 6 * s, x + 24 * s, y + 14 * s, c)                    # cuerpo
        caja(x + 2 * s, y + 8 * s, x + 22 * s, y + 9 * s, fondo)
        caja(x + 18 * s, y + 10 * s, x + 21 * s, y + 11 * s, c2)
        caja(x + 5 * s, y + 13 * s, x + 19 * s, y + 20 * s, c)           # hoja de salida
        for k in range(2):
            caja(x + 7 * s, y + (15 + k * 2) * s, x + 17 * s, y + (15 + k * 2) * s, c2)


def ancho_claqueta():
    return ancho('THE MAKING OF', 16, True) + 18


def dibujo_claqueta_compacta(obj, n):
    """Claqueta (elegida) en versión compacta para cabeceras: tan ancha como su texto, 86 de alto."""
    X0, X1 = 0, ancho_claqueta() - 1
    # palo superior abierto, con cantos y rayas diagonales
    for x in range(X0, X1 + 1):
        ytop = round(11 - (x - X0) * 9 / (X1 - X0))
        pon(x, ytop - 6, PARPADO)
        for t in range(1, 7):
            pon(x, ytop - 6 + t, BLANCO if ((x + (6 - t)) // 9) % 2 == 0 else MORADO2)
        pon(x, ytop + 1, PARPADO)
    # franja fija con rayas
    for x in range(X0, X1 + 1):
        for y in range(14, 23):
            pon(x, y, BLANCO if ((x - y) // 9) % 2 == 0 else TINTA)
    linea(X0, 14, X1, 14, PARPADO)
    disco(X0 + 5, 12, 2, PARPADO)
    # pizarra
    caja(X0, 23, X1, 85, TINTA)
    borde(X0, 23, X1, 85, MORADO)
    texto(X0 + 9, 26, 'THE MAKING OF', BLANCO, 16, True)
    linea(X0 + 5, 46, X1 - 5, 46, PARPADO)
    texto(X0 + 9, 49, 'A ' + obj, ROSA, 16, True)
    linea(X0 + 5, 69, X1 - 5, 69, PARPADO)
    mitad = (X0 + X1) // 2
    linea(mitad, 69, mitad, 85, PARPADO)
    for cx, (k, v) in ((X0 + 9, ('ESCENA', f'{n:02d}')), (mitad + 8, ('TOMA', '01'))):
        mini_texto(cx, 75, k, PARPADO)
        texto(cx + ancho_m(k) + 5, 72, v, CLARO, 8, True)


def ilus_screen():
    fondo_taller(306)
    PX0, PY0, PX1, PY1 = 12, 138, 258, 246
    halo(135, 192, 140, ROSA, 0.2, MAG)

    def panel():
        volumen(PX0, PY0, PX1, PY1, AZUL, MARINO, MORADO2, borde_luz=CLARO)
        caja(PX0 + 6, PY0 + 6, PX1 - 6, PY1 - 6, NEGRO)
        for (x, y) in ((PX0 + 2, PY0 + 2), (PX1 - 3, PY0 + 2), (PX0 + 2, PY1 - 3), (PX1 - 3, PY1 - 3)):
            tornillo(x, y)
        paso = 3
        cols, filas = (PX1 - PX0 - 14) // paso, (PY1 - PY0 - 14) // paso
        # fila 1: UNDEFINED rosa · fila 2: iconos y texto verde
        p1, (w1, h1) = mascara_texto('UNDEFINED', 8)
        p2, (w2, h2) = mascara_texto('HW LABS', 8)
        on = {}
        o1x, o1y = (cols - w1) // 2, 4
        for x, y in p1:
            on[(x + o1x, y + o1y)] = (ROSA, CLARO)
        o2x, o2y = (cols - w2) // 2 + 6, o1y + h1 + 7
        for x, y in p2:
            on[(x + o2x, y + o2y)] = (VERDE, MENTA)
        corazon = ['01010', '11111', '11111', '01110', '00100']
        for j, fila in enumerate(corazon):
            for i, b in enumerate(fila):
                if b == '1':
                    on[(o2x - 9 + i, o2y + 1 + j)] = (ROJO, ROSA)
                    on[(o2x + w2 + 3 + i, o2y + 1 + j)] = (AZUL, CLARO)
        for j in range(filas):
            for i in range(cols):
                x, y = PX0 + 8 + i * paso, PY0 + 8 + j * paso
                if (i, j) in on:
                    c, c2 = on[(i, j)]
                    caja(x, y, x + 1, y + 1, c); pon(x, y, c2)
                else:
                    pon(x, y, MORADO2 if (i + j) % 2 else MORADO3)
        # patas con abrazaderas
        for x in (60, 210):
            caja(x - 4, PY1 + 1, x + 4, PY1 + 6, PARPADO)
            linea(x, PY1 + 6, x - 4, 304, PARPADO, grosor=3); linea(x - 1, PY1 + 6, x - 5, 304, BLANCO)
            volumen(x - 16, 300, x + 10, 306, BLANCO, PARPADO, MORADO)
    capa(panel)

    # cable plano (ribbon) del panel al controlador
    for k, c in enumerate((PARPADO, BLANCO, PARPADO, ROJO, PARPADO, BLANCO)):
        cable([(150 + k, PY1), (152 + k, 262), (178 + k, 276), (190 + k, 284)], c, None, 1)

    def controlador():
        volumen(184, 280, 230, 304, MARINO, MORADO2, NEGRO, borde_luz=AZUL)
        for i in range(10):
            pon(187 + i * 4, 283, ORO)
        chip(198, 290, 12, 8)
        caja(218, 290, 226, 298, BLANCO); caja(220, 292, 224, 296, NEGRO)
        caja(188, 296, 190, 297, VERDE)
        # fuente de poder con rejilla
        volumen(234, 270, 266, 304, BLANCO, PARPADO, MORADO, borde_luz=BLANCO)
        for y in range(276, 300, 3):
            linea(238, y, 254, y, MORADO)
        caja(258, 276, 262, 280, VERDE)
        mini_texto(237, 296, '5V', MORADO2)
    capa(controlador)
    halo(189, 296, 7, VERDE, 0.6); halo(260, 278, 8, VERDE, 0.5)
    cable([(234, 290), (224, 312), (200, 318)], NEGRO, MORADO)

    # estación de soldadura con cautín y humo
    def estacion():
        volumen(10, 270, 58, 304, MARINO, MORADO2, NEGRO, borde_luz=AZUL)
        caja(16, 276, 46, 288, NEGRO)
        texto(18, 278, '350', NARANJA)
        disco(51, 282, 4, PARPADO); pon(50, 281, BLANCO)
        caja(16, 294, 22, 298, ROJO); caja(28, 294, 34, 298, AZUL)
        # soporte espiral
        for y in range(262, 300, 3):
            linea(64, y, 74, y - 2, PARPADO)
        volumen(60, 298, 80, 304, BLANCO, PARPADO, MORADO)
        # cautín
        linea(70, 262, 110, 236, MAG, grosor=4); linea(70, 262, 110, 236, ROSA)
        linea(110, 236, 122, 228, BLANCO, grosor=2)
        pon(124, 227, NARANJA); pon(125, 226, ORO)
    capa(estacion)
    halo(125, 226, 9, NARANJA, 0.6, ORO)
    cable([(58, 290), (66, 300), (60, 266), (70, 262)], NEGRO, MORADO)
    r = random.Random(4)
    for k in range(40):
        t = k / 39
        x = 127 + 9 * math.sin(t * 8) + r.uniform(-1.2, 1.2)
        y = 222 - t * 60
        if vacio(x, y):
            pon(x, y, CLARO if k % 3 else VIOLETA)
    # carretes de cable y pinzas
    for cx, c in ((142, ROJO), (160, AZUL)):
        capa(lambda cx=cx, c=c: (cilindro_v(cx - 7, cx + 7, 294, 305, c, c, MORADO2), linea(cx - 7, 294, cx + 7, 294, CLARO)))
    linea(96, 304, 126, 298, PARPADO); linea(96, 305, 126, 302, BLANCO)
    for x in (34, 135, 208, 250):
        sombra(x, 307, 20)
    chispas(14, 118, 136, semilla=12)


def dibujo_impresora(x0, y0, s, c, c2, nivel=0):
    """Dibujo a línea de una impresora (con su propia hoja) — usado en la hoja impresa."""
    w, h = 40 * s, 20 * s
    # bandeja de entrada
    linea(x0 + 8 * s, y0 + 2 * s, x0 + 12 * s, y0 - 8 * s, c)
    linea(x0 + 12 * s, y0 - 8 * s, x0 + 30 * s, y0 - 8 * s, c)
    linea(x0 + 30 * s, y0 - 8 * s, x0 + 32 * s, y0 + 2 * s, c)
    # cuerpo
    borde(x0, y0 + 2 * s, x0 + w, y0 + 2 * s + h, c)
    linea(x0 + 2 * s, y0 + 8 * s, x0 + w - 2 * s, y0 + 8 * s, c)
    caja(x0 + w - 8 * s, y0 + 4 * s, x0 + w - 3 * s, y0 + 6 * s, c2)
    pon(x0 + 3 * s, y0 + 5 * s, c2)
    # ranura y hoja saliendo
    hx0, hx1 = x0 + 8 * s, x0 + w - 8 * s
    linea(x0 + 6 * s, y0 + 14 * s, x0 + w - 6 * s, y0 + 14 * s, c)
    borde(hx0, y0 + 14 * s, hx1, y0 + 14 * s + 14 * s, c)
    if nivel == 0:
        # una impresora diminuta dentro de la hoja dibujada (y su hojita)
        ix, iy = (hx0 + hx1) // 2 - 9, y0 + 17 * s
        linea(ix + 4, iy + 3, ix + 6, iy, c2); linea(ix + 6, iy, ix + 12, iy, c2); linea(ix + 12, iy, ix + 14, iy + 3, c2)
        borde(ix, iy + 3, ix + 18, iy + 11, c2)
        pon(ix + 15, iy + 5, c)
        borde(ix + 5, iy + 9, ix + 13, iy + 16, c2)
        linea(ix + 7, iy + 12, ix + 11, iy + 12, c)
    else:
        for k in range(3):
            linea(hx0 + 2, y0 + 17 * s + k * 3, hx1 - 3, y0 + 17 * s + k * 3, c2, paso=2)


def ilus_printer():
    fondo_taller(306)
    # resma de papel y taza a los lados
    def resma():
        volumen(10, 266, 52, 304, BLANCO, PARPADO, MORADO, borde_luz=BLANCO)
        caja(10, 278, 52, 290, ROSA); linea(10, 278, 52, 278, CLARO)
        texto(16, 280, 'A4', CLARO, 8, True)
        for y in range(268, 276, 2):
            linea(12, y, 50, y, PARPADO)
    capa(resma)

    def taza():
        cilindro_v(226, 250, 280, 304, CLARO, ROSA, MAG, BLANCO)
        caja(226, 280, 250, 282, MORADO2)
        arco(252, 292, 6, 270, 450, ROSA, 2); arco(252, 292, 5, 270, 450, MAG, 3)
        mini_texto(234, 290, 'UND', BLANCO)
    capa(taza)
    for k in range(14):
        t = k / 13
        x = 238 + 4 * math.sin(t * 7)
        y = 276 - t * 22
        pon(x, y, CLARO if k % 2 else PARPADO)

    # impresora de oficina
    X0, X1 = 52, 218

    def bandeja_entrada():
        # soporte trasero inclinado
        for y in range(168, 204):
            ins = (204 - y) * 0.12
            linea(round(88 + ins), y, round(182 - ins), y, MORADO if y % 2 else MORADO2)
        # hojas en abanico (cantos claros)
        for k in range(5):
            y0 = 160 + k * 4
            ins = (204 - y0) * 0.12
            x0, x1 = round(90 + ins - k), round(180 - ins + k)
            linea(x0, y0, x1, y0, CLARO if k else BLANCO)
            for y in range(y0 + 1, y0 + 4):
                linea(x0, y, x1, y, BLANCO if k == 0 else PARPADO)
                if y == y0 + 3:
                    linea(x0, y, x1, y, MORADO)
        # guías laterales
        for gx in (86, 184):
            caja(gx - 2, 176, gx + 2, 204, PARPADO); linea(gx - 2, 176, gx - 2, 204, BLANCO)
        volumen(76, 198, 194, 206, PARPADO, MORADO, MORADO2)
    capa(bandeja_entrada)

    def cuerpo():
        # tapa del escáner
        volumen(X0, 202, X1, 214, BLANCO, PARPADO, MORADO, borde_luz=CLARO)
        linea(X0 + 4, 214, X1 - 4, 214, MORADO2)
        # cuerpo principal
        for y in range(215, 290):
            for x in range(X0, X1 + 1):
                u = (x - X0) / (X1 - X0)
                v = (y - 215) / 75
                if u < 0.04:
                    c = CLARO
                elif u > 0.93:
                    mezcla(x, y, PARPADO, MORADO, (u - 0.93) / 0.07 + 0.3)
                    continue
                elif v > 0.85:
                    mezcla(x, y, BLANCO, PARPADO, (v - 0.85) / 0.15 + 0.3)
                    continue
                else:
                    c = BLANCO if v < 0.55 else (BLANCO if trama(x, y, 0.85 - (v - 0.55)) else PARPADO)
                pon(x, y, c)
        # franja de marca
        caja(X0 + 6, 220, X0 + 60, 228, MORADO2)
        texto(X0 + 9, 220, 'UNDEF', ROSA, 8, True) if False else mini_texto(X0 + 9, 222, 'UNDEFINED', ROSA)
        # ventana de cartuchos
        caja(X0 + 70, 220, X0 + 120, 236, MORADO3); borde(X0 + 70, 220, X0 + 120, 236, MORADO)
        for i, c in enumerate((MAG, AZUL, ORO, NEGRO)):
            cx = X0 + 76 + i * 11
            caja(cx, 224, cx + 7, 234, c); linea(cx, 224, cx + 7, 224, CLARO if c != NEGRO else MORADO)
            pon(cx + 2, 228, BLANCO)
        for x in range(X0 + 72, X0 + 119, 3):
            if trama(x, 221, 0.5):
                pon(x, 221, CLARO)
        # panel de control
        caja(X1 - 46, 220, X1 - 8, 236, MORADO2); borde(X1 - 46, 220, X1 - 8, 236, MORADO)
        caja(X1 - 43, 223, X1 - 11, 229, MAT)
        mini_texto(X1 - 42, 224, 'PRINT', VERDE)
        for i, c in enumerate((VERDE, AZUL, ROSA)):
            disco(X1 - 40 + i * 9, 233, 1, c)
        caja(X1 - 6, 222, X1 - 4, 224, VERDE)
        # ranura de salida
        caja(X0 + 14, 246, X1 - 14, 251, NEGRO)
        linea(X0 + 14, 246, X1 - 14, 246, MORADO)
        linea(X0 + 14, 252, X1 - 14, 252, CLARO)
        # rejilla y tornillos
        for x in range(X0 + 10, X0 + 40, 3):
            linea(x, 274, x, 284, PARPADO)
        tornillo(X0 + 3, 282); tornillo(X1 - 5, 282)
        # bandeja de salida extendida
        volumen(X0 + 8, 290, X1 - 8, 296, PARPADO, MORADO, MORADO2, borde_luz=BLANCO)
        volumen(X0 + 30, 296, X1 - 30, 304, MORADO, MORADO2, NEGRO)
    capa(cuerpo)
    halo(X1 - 5, 223, 7, VERDE, 0.6)

    # hoja saliendo con el dibujo de una impresora
    HX0, HX1, HY0, HY1 = 80, 190, 249, 334

    def hoja():
        for y in range(HY0, HY1 + 1):
            for x in range(HX0, HX1 + 1):
                u = (x - HX0) / (HX1 - HX0)
                c = CLARO if u > 0.08 else BLANCO
                if u > 0.9:
                    c = BLANCO if trama(x, y, 0.5) else CLARO
                pon(x, y, c)
        # esquina doblada
        for k in range(6):
            linea(HX1 - 6 + k, HY1, HX1, HY1 - 6 + k, PARPADO)
        dibujo_impresora(HX0 + 15, HY0 + 26, 2, MARINO, ROSA)
        mini_texto(HX0 + 4, HY0 + 4, 'PRINT.PNG', PARPADO)
        mini_texto(HX1 - 20, HY0 + 4, '1/1', PARPADO)
    capa(hoja, contorno=MORADO)
    # línea de impresión recién salida y brillo del cabezal
    for x in range(HX0 + 2, HX1 - 1):
        if trama(x, HY0, 0.6):
            pon(x, HY0 + 1, ROSA)
    halo(135, 250, 40, ROSA, 0.25, MAG)
    # líneas de movimiento
    for x in (66, 70, 200, 204):
        linea(x, 258, x, 272, VIOLETA, paso=2)
    sombra(31, 307, 24); sombra(238, 307, 16)
    chispas(16, 118, 146, semilla=21)


def nuevo(w, h):
    global W, H
    W, H = w, h
    lienzo()


def guardar(im, ruta, recortar=True):
    if recortar:
        im = im.crop(im.getbbox())
    ruta.parent.mkdir(parents=True, exist_ok=True)
    im.resize((im.width * ESCALA, im.height * ESCALA), Image.NEAREST).save(ruta, 'WEBP', lossless=True)
    print(ruta, im.size, '×', ESCALA)


# ── Íconos del kit (16×16) ──
def ic_placa():
    caja(1, 4, 14, 11, MORADO2); linea(1, 4, 14, 4, MARINO)
    for x in range(2, 14, 2):
        pon(x, 5, ORO); pon(x, 10, ORO)
    caja(6, 6, 12, 9, CLARO); caja(6, 6, 12, 6, BLANCO)
    caja(0, 7, 1, 8, PARPADO)


def ic_proto():
    caja(1, 3, 14, 12, BLANCO); linea(1, 3, 14, 3, ROJO); linea(1, 12, 14, 12, AZUL)
    for y in (5, 6, 9, 10):
        for x in range(2, 14, 2):
            pon(x, y, MORADO)


def ic_led():
    for (x, c) in ((3, ROSA), (8, VERDE), (13, AZUL)):
        disco(x, 5, 2, c); caja(x - 2, 5, x + 2, 8, c); pon(x - 1, 4, CLARO)
        linea(x - 1, 9, x - 1, 14, PARPADO); linea(x + 1, 9, x + 1, 13, PARPADO)


def ic_resistencia():
    linea(0, 8, 15, 8, PARPADO)
    caja(4, 6, 11, 10, ORO); linea(4, 6, 11, 6, CLARO)
    for x, c in ((6, ROJO), (8, MORADO2), (10, NARANJA)):
        linea(x, 6, x, 10, c)


def ic_sensor():
    caja(2, 2, 13, 13, AZUL); linea(2, 2, 13, 2, CLARO)
    for y in range(4, 12, 2):
        for x in range(4, 12, 2):
            pon(x, y, MARINO)
    for x in (5, 8, 11):
        linea(x, 14, x, 15, ORO)


def ic_usb():
    puntos = [(1, 2), (4, 6), (6, 12), (11, 13), (14, 10)]
    for (a, b), (c, d) in zip(puntos, puntos[1:]):
        linea(a, b, c, d, MAG); linea(a + 1, b, c + 1, d, ROSA)
    caja(0, 0, 3, 3, PARPADO); caja(13, 8, 15, 11, PARPADO)


def ic_laptop():
    caja(2, 2, 13, 9, PARPADO); caja(3, 3, 12, 8, MORADO3)
    linea(4, 5, 8, 5, VERDE); linea(4, 7, 10, 7, ROSA)
    caja(0, 10, 15, 12, BLANCO); linea(0, 12, 15, 12, PARPADO)


def ic_humedad():
    caja(5, 0, 10, 10, AZUL); linea(5, 0, 10, 0, CLARO)
    for y in range(2, 9, 2):
        linea(6, y, 9, y, MARINO)
    caja(6, 11, 7, 15, ORO); caja(8, 11, 9, 15, ORO)
    disco(13, 4, 2, AZUL); pon(13, 1, AZUL); pon(12, 3, CLARO)


def ic_temperatura():
    caja(3, 2, 12, 13, AZUL); linea(3, 2, 12, 2, CLARO)
    for y in range(4, 12, 3):
        for x in range(5, 11, 3):
            caja(x, y, x + 1, y + 1, MARINO)
    for x in (5, 7, 9):
        linea(x, 14, x, 15, ORO)


def ic_wifi():
    caja(2, 10, 13, 14, MORADO2); linea(2, 10, 13, 10, MORADO)
    for x in (4, 6, 8):
        pon(x, 12, VERDE)
    linea(12, 10, 13, 6, PARPADO)
    for x, y in ((2, 5), (3, 4), (4, 3), (5, 2), (6, 2), (7, 2), (8, 2), (9, 2), (10, 3), (11, 4)):
        pon(x, y, MAG)
    for x, y in ((4, 6), (5, 5), (6, 5), (7, 5), (8, 5), (9, 6)):
        pon(x, y, AZUL)
    pon(6, 7, CLARO); pon(7, 7, CLARO)


def ic_camara():
    caja(2, 4, 13, 12, MARINO); linea(2, 4, 13, 4, AZUL)
    caja(5, 2, 9, 3, PARPADO)
    disco(8, 8, 3, NEGRO); disco(8, 8, 2, VERDE); pon(7, 7, MENTA)
    pon(12, 6, ROJO)


def ic_botella():
    caja(6, 1, 9, 3, ROSA); linea(6, 1, 9, 1, CLARO)
    caja(6, 4, 9, 5, PARPADO)
    caja(4, 6, 11, 15, ROSA); linea(4, 6, 4, 15, CLARO); linea(11, 6, 11, 15, MAG)
    caja(4, 9, 11, 11, NEGRO); linea(4, 9, 11, 9, ROSA)
    for x0 in (2, 13):
        for y in range(0, 16, 2):
            pon(x0, y, VERDE)


def ic_red():
    capas = [(1, (3, 11)), (7, (1, 7, 13)), (13, (4, 10))]
    for (xa, ya), (xb, yb) in zip(capas, capas[1:]):
        for y1 in ya:
            for y2 in yb:
                linea(xa + 1, y1, xb, y2, MORADO)
    for x, ys in capas:
        for y in ys:
            caja(x, y - 1, x + 1, y, VERDE if x == 13 else ROSA)


def ic_matriz():
    caja(0, 2, 15, 13, MARINO); linea(0, 2, 15, 2, AZUL)
    caja(1, 3, 14, 12, NEGRO)
    patron = ['0110110', '1111111', '1111111', '0111110', '0011100']
    for j, fila in enumerate(patron):
        for i, b in enumerate(fila):
            pon(2 + i * 2, 4 + j * 2 - (1 if j > 2 else 0), ROSA if b == '1' else MORADO2)


def ic_cautin():
    linea(1, 14, 9, 6, MAG); linea(2, 14, 10, 6, ROSA); linea(1, 13, 9, 5, MAG)
    linea(10, 5, 13, 2, BLANCO)
    pon(14, 1, NARANJA); pon(14, 0, ORO)
    for k, (x, y) in enumerate(((12, 0), (11, 1), (13, 3))):
        pon(x - 4, y + 1, CLARO if k % 2 else VIOLETA)


def ic_estano():
    for r in range(6, 2, -1):
        arco(8, 8, r, 0, 359, BLANCO if r % 2 else PARPADO, 8)
    disco(8, 8, 2, NEGRO)
    linea(13, 8, 15, 14, BLANCO)


def ic_fuente():
    caja(1, 3, 14, 13, BLANCO); linea(1, 3, 14, 3, CLARO); linea(14, 3, 14, 13, PARPADO)
    for y in range(5, 12, 2):
        linea(3, y, 9, y, MORADO)
    caja(11, 5, 12, 6, VERDE)
    pon(11, 10, ROJO); pon(12, 10, NEGRO)


def ic_cables():
    for k, c in enumerate((ROJO, VERDE, AZUL, ORO)):
        y0 = 2 + k * 3
        linea(0, y0, 6, y0, c); linea(6, y0, 10, y0 + 2, c); linea(10, y0 + 2, 15, y0 + 2, c)
        pon(0, y0, PARPADO); pon(15, y0 + 2, PARPADO)


def ic_impresora():
    caja(4, 1, 11, 5, BLANCO); linea(4, 1, 11, 1, CLARO)
    caja(0, 5, 15, 11, PARPADO); linea(0, 5, 15, 5, BLANCO)
    caja(2, 7, 13, 8, NEGRO)
    caja(12, 6, 13, 6, VERDE)
    caja(3, 10, 12, 15, BLANCO)
    linea(5, 12, 10, 12, ROSA); linea(5, 14, 9, 14, MARINO)


def ic_motor():
    caja(2, 3, 13, 14, MORADO2); linea(2, 3, 13, 3, MORADO)
    caja(4, 5, 11, 12, PARPADO); caja(5, 6, 10, 11, BLANCO)
    caja(7, 0, 8, 4, BLANCO)
    for (x, y) in ((3, 4), (12, 4), (3, 13), (12, 13)):
        pon(x, y, NEGRO)
    for k, c in enumerate((ROJO, AZUL, VERDE, NEGRO)):
        linea(14, 6 + k * 2, 15, 6 + k * 2, c)


def ic_cartucho():
    for k, c in enumerate((MAG, AZUL, ORO)):
        x = 1 + k * 5
        caja(x, 2, x + 3, 13, c); linea(x, 2, x + 3, 2, CLARO)
        caja(x + 1, 14, x + 2, 15, PARPADO)
        pon(x + 1, 6, BLANCO)


def ic_destornillador():
    linea(1, 14, 6, 9, MAG); linea(2, 14, 7, 9, ROSA); linea(1, 13, 6, 8, MAG); linea(2, 13, 7, 8, ROSA)
    linea(7, 8, 13, 2, PARPADO); linea(8, 8, 13, 3, BLANCO)
    pon(14, 1, BLANCO)


def ic_hojas():
    for k in range(3):
        caja(2 + k * 2, 1 + k * 2, 11 + k * 2, 13 + k * 2 - 2, BLANCO if k == 2 else PARPADO)
    for y in range(8, 14, 2):
        linea(8, y, 13, y, MORADO)


ICONOS = {'impresora': ic_impresora, 'motor': ic_motor, 'cartucho': ic_cartucho, 'destornillador': ic_destornillador, 'hojas': ic_hojas, 'matriz': ic_matriz, 'cautin': ic_cautin, 'estano': ic_estano, 'fuente': ic_fuente, 'cables': ic_cables, 'camara': ic_camara, 'botella': ic_botella, 'red': ic_red, 'humedad': ic_humedad, 'temperatura': ic_temperatura, 'wifi': ic_wifi, 'placa': ic_placa, 'protoboard': ic_proto, 'leds': ic_led, 'resistencias': ic_resistencia,
          'sensor': ic_sensor, 'usb': ic_usb, 'laptop': ic_laptop}


if __name__ == '__main__':
    # ── Logo Matraz (horizontal) ──
    p_matraz()
    guardar(img, RAIZ / 'public/hwl/hwl-logo-matraz.webp')

    # ── Carrusel: el banco de trabajo del ESP32 en 320×330 ──
    nuevo(320, 330)
    OX, OY = 0, -6
    fondo_taller(306)
    _fondo = fondo_taller
    fondo_taller = lambda *a, **k: None       # la escena ya tiene su fondo de ancho completo
    OX, OY = 25, -6
    ilus_esp32()
    fondo_taller = _fondo
    OX = OY = 0
    guardar(img, RAIZ / 'public/images/eventos/hwl-esp32.webp', recortar=False)

    # ── Carrusel: la planta conectada de Mi Primer IoT en 320×330 ──
    nuevo(320, 330)
    OX, OY = 0, -6
    fondo_taller(306)
    fondo_taller = lambda *a, **k: None
    OX, OY = 25, -6
    ilus_iot()
    fondo_taller = _fondo
    OX = OY = 0
    guardar(img, RAIZ / 'public/images/eventos/hwl-iot.webp', recortar=False)

    # ── Carrusel: la línea de inspección de Computer Vision en 320×330 ──
    nuevo(320, 330)
    OX, OY = 0, -6
    fondo_taller(318, tubos=True)
    fondo_taller = lambda *a, **k: None
    OX, OY = 25, -6
    ilus_vision()
    fondo_taller = _fondo
    OX = OY = 0
    guardar(img, RAIZ / 'public/images/eventos/hwl-vision.webp', recortar=False)

    # ── Carrusel: el panel de LEDs de The Making Of A Screen en 320×330 ──
    nuevo(320, 330)
    OX, OY = 0, -6
    fondo_taller(306)
    fondo_taller = lambda *a, **k: None
    OX, OY = 25, -6
    ilus_screen()
    fondo_taller = _fondo
    OX = OY = 0
    guardar(img, RAIZ / 'public/images/eventos/hwl-screen.webp', recortar=False)

    # ── Carrusel: la impresora de The Making Of A Printer en 320×330 ──
    nuevo(320, 330)
    OX, OY = 0, -6
    fondo_taller(306)
    fondo_taller = lambda *a, **k: None
    OX, OY = 25, -6
    ilus_printer()
    fondo_taller = _fondo
    OX = OY = 0
    guardar(img, RAIZ / 'public/images/eventos/hwl-printer.webp', recortar=False)

    # ── Claquetas de The Making Of (logo de la serie) ──
    for obj, n in (('SCREEN', 1), ('PRINTER', 2)):
        nuevo(ancho_claqueta(), 86)
        dibujo_claqueta_compacta(obj, n)
        guardar(img, RAIZ / f'public/hwl/makingof-{obj.lower()}.webp')

    # ── Íconos del kit ──
    for nombre, fn in ICONOS.items():
        nuevo(16, 16)
        fn()
        guardar(img, RAIZ / f'public/hwl/kit/{nombre}.webp', recortar=False)
