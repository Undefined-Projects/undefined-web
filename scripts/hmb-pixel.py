"""Pixel art de Hack My Business: la tiendita auditada (carrusel de inicio) y el logo horizontal.

Misma paleta, tramado Bayer y escala (×4) que las ilustraciones del HackMeThon, APIs Wars y Lovecraft
(public/images/eventos/). La escena es la misma de la historia de Instagram de los talleres de
ciberseguridad: un candado abierto sobre un escudo, la tienda "Tu negocio" de ladrillo y la lluvia binaria.
Uso: python3 scripts/hmb-pixel.py  →  public/images/eventos/hmb-tienda.webp y
public/hmb/hmb-logo-horizontal.webp (el logo oficial: la tiendita + HACK MY BUSINESS)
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
            if y < 116:          # no invadir el título ni el subtítulo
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
        'X': '101101010101101', 'Y': '101101010010010', '0': '111101101101111', '1': '010110010010111',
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


def ilus_ciber():
    LX, LY = 135, 178
    # lluvia binaria en columnas
    r = random.Random(3)
    for col in (8, 20, 32, 236, 248, 260):
        y = r.randint(112, 140)
        while y < 250:
            c = VERDE if r.random() < 0.7 else MAT2
            if y > 220:
                c = MAT2
            mini_texto(col, y, r.choice('01'), c)
            y += 7
    halo(LX, LY, 86, VIOLETA, 0.24, MAG)

    # escudo detrás del candado
    def escudo():
        for y in range(LY - 56, LY + 50):
            v = (y - (LY - 56)) / 106
            hw = 52 if v < 0.45 else 52 * math.sqrt(max(0, 1 - ((v - 0.45) / 0.55) ** 2))
            for x in range(round(LX - hw), round(LX + hw) + 1):
                e = hw - abs(x - LX)
                if e < 3:
                    pon(x, y, AZUL if x < LX else MARINO)
                elif trama(x, y, 0.25):
                    pon(x, y, MORADO2)
        linea(LX - 50, LY - 56, LX + 50, LY - 56, CLARO)
    capa(escudo, contorno=None)

    def candado():
        for a in range(180, 361):
            t = math.radians(a)
            for rr in range(20, 28):
                x = LX + 12 + rr * math.cos(t)
                y = LY - 26 + rr * math.sin(t) * 1.15 - (a - 180) * 0.07
                c = CLARO if rr < 22 and a < 260 else (BLANCO if rr < 24 else (PARPADO if rr < 26 else MORADO))
                pon(x, y, c)
        for y in range(LY - 26, LY - 14):
            for x in range(LX - 15, LX - 7):
                pon(x, y, PARPADO if x < LX - 11 else MORADO)
        volumen(LX - 36, LY - 16, LX + 36, LY + 40, ROSA, MAG, MORADO2, borde_luz=CLARO)
        for y in range(LY - 6, LY + 34, 8):
            linea(LX - 30, y, LX + 30, y, MAG)
            linea(LX - 30, y + 1, LX + 30, y + 1, ROSA) if y < LY + 30 else None
        for (x, y) in ((LX - 32, LY - 12), (LX + 30, LY - 12), (LX - 32, LY + 36), (LX + 30, LY + 36)):
            tornillo(x, y, CLARO)
        disco(LX, LY + 8, 7, NEGRO); arco(LX, LY + 8, 8, 200, 340, ROSA, 6)
        caja(LX - 3, LY + 10, LX + 3, LY + 26, NEGRO)
        pon(LX - 2, LY + 4, MAG)
    capa(candado)
    # llave ganzúa entrando
    capa(lambda: (linea(LX + 4, LY + 18, LX + 44, LY + 32, PARPADO, grosor=2), linea(LX + 4, LY + 18, LX + 44, LY + 32, BLANCO),
                  disco(LX + 50, LY + 34, 6, ORO), disco(LX + 50, LY + 34, 2, FONDO), pon(LX + 47, LY + 31, CLARO)))

    # tienda (el negocio)
    TX0, TX1, TY = 34, 236, 244

    def tienda():
        # muro de ladrillo
        for y in range(TY, 334):
            for x in range(TX0, TX1 + 1):
                fila = (y - TY) // 5
                junta = (y - TY) % 5 == 0 or (x + (fila % 2) * 6) % 12 == 0
                c = MORADO2 if junta else (MORADO if trama(x, y, 0.85) else MAG)
                u = (x - TX0) / (TX1 - TX0)
                if u > 0.88 and not junta:
                    c = MORADO if trama(x, y, 0.6) else MORADO2
                pon(x, y, c)
        # letrero
        volumen(TX0 + 40, TY - 30, TX1 - 40, TY - 16, MARINO, MORADO2, NEGRO, borde_luz=AZUL)
        texto(LX, TY - 28, 'TU NEGOCIO', CLARO, 8, centro=True)
        # toldo a rayas con festón
        for x in range(TX0 - 6, TX1 + 7):
            for y in range(TY - 14, TY + 1):
                c = ROSA if ((x - TX0) // 10) % 2 == 0 else CLARO
                if y < TY - 12:
                    c = MAG if c == ROSA else PARPADO
                pon(x, y, c)
        for x in range(TX0 - 6, TX1 + 7, 10):
            disco(x + 5, TY + 2, 3, ROSA if ((x - TX0) // 10) % 2 == 0 else CLARO)
        # vitrina con estantes y productos
        WX0, WX1, WY0, WY1 = 48, 144, 258, 314
        caja(WX0, WY0, WX1, WY1, MORADO3)
        borde(WX0, WY0, WX1, WY1, PARPADO); borde(WX0 - 1, WY0 - 1, WX1 + 1, WY1 + 1, MORADO2)
        rr = random.Random(6)
        for sy in (278, 298):
            linea(WX0 + 2, sy, WX1 - 2, sy, PARPADO)
            x = WX0 + 4
            while x < WX1 - 8:
                w_ = rr.randint(4, 8); h_ = rr.randint(5, 10)
                c = rr.choice((AZUL, ORO, VERDE, ROSA, VIOLETA))
                caja(x, sy - h_, x + w_, sy - 1, c); linea(x, sy - h_, x + w_, sy - h_, CLARO)
                x += w_ + 3
        texto((WX0 + WX1) // 2, 302, 'ABIERTO', ROSA, 8, True, centro=True)
        for y in range(WY0 + 2, WY1 - 2):                  # reflejo del vidrio
            x = WX0 + 6 + (y - WY0) // 2
            if x < WX1 - 2 and trama(x, y, 0.5):
                pon(x, y, CLARO)
        # puerta con vidrio y manija
        volumen(162, 262, 206, 334, MAG, MARINO, NEGRO)
        caja(168, 268, 200, 298, MORADO3); borde(168, 268, 200, 298, PARPADO)
        caja(196, 304, 198, 312, ORO)
        mini_texto(172, 280, 'PUSH', PARPADO)
        # cámara de seguridad
        caja(TX1 - 18, TY + 8, TX1 - 2, TY + 14, BLANCO); caja(TX1 - 22, TY + 9, TX1 - 18, TY + 13, PARPADO)
        caja(TX1 - 4, TY + 4, TX1 - 2, TY + 8, PARPADO)
        pon(TX1 - 21, TY + 11, ROJO)
    capa(tienda)
    halo(96, 305, 30, ROSA, 0.3)
    halo(TX1 - 21, TY + 11, 6, ROJO, 0.6)
    circuito([(TX0, 290), (16, 290), (16, 214), (LX - 36, 204)], VERDE)
    circuito([(TX1, 274), (254, 274), (254, 196), (LX + 36, 186)], VERDE)

    # alerta
    def alerta():
        for y in range(0, 20):
            for x in range(-y, y + 1):
                pon(222 + x * 0.6, 124 + y, ORO if y < 18 else NARANJA)
        caja(222, 131, 222, 138, NEGRO); pon(222, 141, NEGRO)
    capa(alerta)
    capa(lambda: (volumen(28, 122, 70, 146, MARINO, MORADO2, NEGRO, borde_luz=AZUL),
                  mini_texto(32, 127, 'PORT 22', VERDE), mini_texto(32, 135, 'OPEN', ROJO)))
    chispas(14, 112, 240, colores=(VIOLETA, CLARO), semilla=9)


LOGO = {
    'H': ['1100011', '1100011', '1100011', '1111111', '1111111', '1100011', '1100011', '1100011', '1100011'],
    'M': ['1100011', '1110111', '1111111', '1101011', '1100011', '1100011', '1100011', '1100011', '1100011'],
    'B': ['1111110', '1100011', '1100011', '1111110', '1111110', '1100011', '1100011', '1100011', '1111110'],
}


def logo_bitmap(x0, y0, letras, esc=4, sep=2, prof=5,
                frente=(CLARO, ROSA, MAG), fondo=(MAG, MORADO, MORADO2)):
    """Logotipo dibujado a mano en cuadrícula (cada celda = esc×esc px) con extrusión y degradado tramado."""
    on = set()
    x = x0
    for ch in letras:
        g = LOGO[ch]
        for j, fila in enumerate(g):
            for i, b in enumerate(fila):
                if b == '1':
                    for dy in range(esc):
                        for dx in range(esc):
                            on.add((x + i * esc + dx, y0 + j * esc + dy))
        x += (len(g[0]) + sep) * esc
    alto = 9 * esc
    for k in range(prof, 0, -1):
        c = fondo[min(len(fondo) - 1, (k - 1) * len(fondo) // prof)]
        for xx, yy in on:
            pon(xx + k, yy + k, c)
    for xx, yy in on:
        v = (yy - y0) / alto
        arriba = (xx, yy - 1) not in on
        izq = (xx - 1, yy) not in on
        if arriba or izq:
            c = frente[0]                      # filo de luz
        elif v < 0.3:
            c = frente[1] if trama(xx, yy, v / 0.3 * 0.8 + 0.2) else frente[0]
        elif v < 0.7:
            c = frente[1]
        else:
            c = frente[2] if trama(xx, yy, (v - 0.7) / 0.3 * 0.8 + 0.15) else frente[1]
        pon(xx, yy, c)
    return (x0, y0, x - sep * esc, y0 + alto)




# ── Logo horizontal (el elegido): la tiendita como isotipo y HACK MY BUSINESS al lado ──
FONDO_LETRERO = (20, 10, 40)


def letras(x0, y0, esc, colores, sep=2, prof=0, fondo=(MAG, MORADO, MORADO2), texto_=('H', 'M', 'B')):
    """Letras planas (sin degradado) del bitmap HMB; devuelve el ancho."""
    on = []
    x = x0
    for ch in texto_:
        g = LOGO[ch]
        for j, fila in enumerate(g):
            for i, b in enumerate(fila):
                if b == '1':
                    for dy in range(esc):
                        for dx in range(esc):
                            on.append((x + i * esc + dx, y0 + j * esc + dy))
        x += (len(g[0]) + sep) * esc
    for k in range(prof, 0, -1):
        for xx, yy in on:
            pon(xx + k, yy + k, fondo[min(len(fondo) - 1, (k - 1) * len(fondo) // max(1, prof))])
    for xx, yy in on:
        pon(xx, yy, colores(xx, yy) if callable(colores) else colores)
    return x - sep * esc - x0


def ancho_letras(esc, sep=2):
    return (7 * 3 + sep * 2) * esc


def toldo(x0, x1, y0, alto=14, c1=ROSA, c2=CLARO, sombra1=MAG, sombra2=PARPADO, raya=8):
    for x in range(x0, x1 + 1):
        par = ((x - x0) // raya) % 2 == 0
        for y in range(y0, y0 + alto):
            c = c1 if par else c2
            if y < y0 + 2:
                c = sombra1 if par else sombra2
            pon(x, y, c)
    for x in range(x0, x1, raya):
        par = ((x - x0) // raya) % 2 == 0
        disco(x + raya // 2, y0 + alto, raya // 2 - 1, c1 if par else c2)


def letrero(x0, y0, x1, y1, base=MARINO, cuerpo=FONDO_LETRERO, luz=AZUL):
    volumen(x0, y0, x1, y1, base, cuerpo, NEGRO, borde_luz=luz)
    for (x, y) in ((x0 + 2, y0 + 2), (x1 - 4, y0 + 2), (x0 + 2, y1 - 3), (x1 - 4, y1 - 3)):
        tornillo(x, y)


def dibujo_horizontal():
    """Logo horizontal (elegido): la tiendita como isotipo y HACK MY BUSINESS al lado. Lienzo 210×56."""
    # isotipo: mini tienda
    toldo(4, 50, 4, alto=8, raya=6)
    letrero(6, 16, 48, 48)
    w = ancho_letras(1, sep=1)
    letras(27 - w // 2, 24, 1, ROSA, sep=1)
    caja(14, 36, 40, 44, (14, 6, 24)); borde(14, 36, 40, 44, PARPADO)
    # logotipo en texto
    texto(58, 8, 'HACK MY', CLARO, 16, True, sombra=MAG)
    texto(58, 26, 'BUSINESS', ROSA, 16, True, sombra=MAG)
    mini_texto(60, 46, 'TALLERES DE CIBERSEGURIDAD', ORO)


def guardar(im, ruta):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    im.resize((im.width * ESCALA, im.height * ESCALA), Image.NEAREST).save(ruta, 'WEBP', lossless=True)
    print(ruta, im.size, '×', ESCALA)


if __name__ == '__main__':
    # ── Carrusel: la escena de la historia, recolocada en 320×330 con cielo nocturno arriba ──
    lienzo()
    OX, OY = 25, -6
    ilus_ciber()
    OX = OY = 0
    # luna creciente
    for y in range(22, 47):
        for x in range(258, 283):
            if math.hypot(x - 270, y - 34) <= 11 and math.hypot(x - 276, y - 30) > 10:
                pon(x, y, CLARO if math.hypot(x - 266, y - 38) > 6 else MENTA)
    estrellas(70, 0, 110, semilla=40)
    # banqueta
    for x in range(W):
        pon(x, 328, MARINO); pon(x, 329, MORADO2)
    guardar(img, RAIZ / 'public/images/eventos/hmb-tienda.webp')


    # ── Logo horizontal ──
    W, H = 210, 56
    lienzo()
    dibujo_horizontal()
    guardar(img.crop(img.getbbox()), RAIZ / 'public/hmb/hmb-logo-horizontal.webp')
