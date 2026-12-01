"""Banda sonora sintetizada del video (sin samples ni archivos externos): lluvia, truenos, pad, latido, barridos y golpe final.
Uso: python3 sonido.py salida.wav  (48 kHz, estéreo, 16 bits)."""
import sys, wave, numpy as np
SR = 48000; DUR = 50.0; N = int(SR * DUR)
rng = np.random.default_rng(20261201)
t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)

def fft_filtro(x, lo=None, hi=None, pendiente=1.0):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if hi: g *= 1 / (1 + (f / hi) ** (2 * pendiente))
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** (2 * pendiente))
    return np.fft.irfft(X * g, len(x))
def poner(sig, ini, gan=1.0, pan=0.0):
    i = int(ini * SR); j = min(N, i + len(sig)); s = sig[: j - i] * gan
    L[i:j] += s * np.sqrt((1 - pan) / 2) * 1.414; R[i:j] += s * np.sqrt((1 + pan) / 2) * 1.414
def env(n, a, d, forma=1.0):
    e = np.ones(n); na = max(1, int(a * SR)); nd = max(1, int(d * SR))
    e[:na] = np.linspace(0, 1, na); e[-nd:] *= np.linspace(1, 0, nd) ** forma; return e

# Escenas (deben coincidir con el montaje)
CORTES = [3.0, 7.5, 11.5, 16.0, 20.5, 25.0, 29.0, 33.5, 38.0, 42.5]
RAYOS = [3.0, 16.0, 29.0]

# ── Lluvia: ruido filtrado en estéreo, constante con un poco de vaivén
for canal in (L, R):
    lluvia = fft_filtro(rng.standard_normal(N), lo=400, hi=6000) * 0.05
    gotas = (rng.random(N) < 0.0009) * rng.standard_normal(N) * 0.5
    canal += lluvia * (0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * t)) + fft_filtro(gotas, lo=1500, hi=9000) * 0.25
L[: int(3 * SR)] *= np.linspace(0, 1, int(3 * SR)); R[: int(3 * SR)] *= np.linspace(0, 1, int(3 * SR))

# ── Pad de sintetizador: sierra suave (armónicos 1/n), voces desafinadas; acordes que suben de tensión
def sierra(freq, n, armonicos=12, desaf=0.0):
    x = np.zeros(n); tt = np.arange(n) / SR
    for k in range(1, armonicos + 1):
        x += np.sin(2 * np.pi * freq * k * (1 + desaf) * tt + k) / k * (0.85 ** k)
    return x
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
ACORDES = [(3.0, 16.0, [45, 52, 57, 60], 0.05), (16.0, 29.0, [41, 48, 53, 57], 0.07), (29.0, 33.5, [48, 55, 60, 64], 0.09),
           (33.5, 38.0, [43, 50, 55, 59, 62], 0.11), (38.0, 42.5, [41, 48, 53, 57, 60], 0.12), (42.5, 50.0, [45, 52, 57, 60, 64, 69], 0.15)]
for ini, fin, notas, vol in ACORDES:
    n = int((fin - ini + 1.2) * SR)
    for i, m in enumerate(notas):
        for d, pan in ((-0.004, -0.6), (0.004, 0.6)):
            v = sierra(nota(m), n, desaf=d) * env(n, 1.0 if ini > 3 else 2.5, 1.2) * vol / len(notas)
            v = fft_filtro(v, hi=900 + 120 * (ini / 5))
            poner(v, ini, 1.0, pan)
# bajo sub
for ini, fin, notas, vol in ACORDES:
    n = int((fin - ini + 0.5) * SR); poner(np.sin(2 * np.pi * nota(notas[0] - 12) * np.arange(n) / SR) * env(n, 0.4, 0.5) * vol * 0.7, ini)

# ── Latido de máquina (la "anatomía"): lub-dub desde la isla del HackMeThon; se acelera hacia el final
def bombo(f0=110, f1=42, dur=0.45, gan=1.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    fase = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-tt * 28)) / SR
    return np.sin(fase) * np.exp(-tt * 7) * (1 - np.exp(-tt * 400)) * gan  # ataque suave: sin chasquido
def golpeseco(dur=0.05, gan=0.10):
    n = int(dur * SR); return fft_filtro(rng.standard_normal(n), lo=5000) * np.exp(-np.arange(n) / SR * 60) * gan
tiempo = 16.0
while tiempo < 42.4:
    bpm = 92 if tiempo < 29 else 104 if tiempo < 38 else 118
    beat = 60 / bpm; fuerza = 0.32 if tiempo < 29 else 0.4
    poner(bombo(gan=fuerza), tiempo); poner(bombo(f0=90, gan=fuerza * 0.55), tiempo + beat * 0.32)
    if tiempo >= 29:
        for k in range(4): poner(golpeseco(), tiempo + k * beat / 4, 1.0 if k % 2 else 0.5, pan=(-0.4 if k % 2 else 0.4))
    tiempo += beat

# ── Truenos sincronizados con los relámpagos: golpe + rugido grave largo
for r in RAYOS:
    n = int(4.5 * SR); tt = np.arange(n) / SR
    crack = fft_filtro(rng.standard_normal(n), lo=200, hi=4000) * np.exp(-tt * 9) * 0.9
    rugido = fft_filtro(rng.standard_normal(n), hi=140, pendiente=2) * (np.exp(-tt * 0.9) * (1 + 0.4 * np.sin(2 * np.pi * 1.7 * tt))) * 1.4
    poner(fft_filtro(crack, hi=2500) * 0.6 + rugido, r, 0.55, pan=0.15)

# ── Barridos (whoosh) antes de cada corte y fallas digitales en el corte
for c in CORTES:
    n = int(0.6 * SR); tt = np.arange(n) / SR
    w = fft_filtro(rng.standard_normal(n), lo=300, hi=5000) * np.sin(np.pi * tt / 0.6) ** 2 * 0.22
    poner(w, c - 0.45, pan=-0.5 + (c % 2) * 0.5)
    for k in range(3):  # tartamudeo digital
        m = int(0.03 * SR); poner(np.sin(2 * np.pi * (900 + 400 * k) * np.arange(m) / SR) * np.hanning(m) * 0.03, c + k * 0.04, pan=0.3 * (k - 1))

# ── Arranque de la terminal (0–3 s): pitidos de tecla y uno de "listo"
for k in range(16):
    m = int(0.022 * SR); poner(np.sin(2 * np.pi * (1500 + 90 * (k % 4)) * np.arange(m) / SR) * np.hanning(m) * 0.05, 0.35 + k * 0.13)
m = int(0.25 * SR); poner(np.sin(2 * np.pi * 880 * np.arange(m) / SR) * env(m, 0.005, 0.2) * 0.12, 2.55)

# ── Subida antes del final y golpe grande al llegar a la invitación
n = int(3.5 * SR); tt = np.arange(n) / SR
subida = fft_filtro(rng.standard_normal(n), lo=600, hi=7000) * (tt / 3.5) ** 3 * 0.16 + np.sin(2 * np.pi * np.cumsum(200 + 900 * (tt / 3.5) ** 2) / SR) * (tt / 3.5) ** 2 * 0.06
poner(subida, 42.5 - 3.5)
poner(bombo(f0=140, f1=38, dur=3.0, gan=0.55), 42.5)
n = int(3 * SR); poner(fft_filtro(rng.standard_normal(n), lo=2500) * np.exp(-np.arange(n) / SR * 2.2) * 0.14, 42.5, pan=0.2)
poner(fft_filtro(rng.standard_normal(n), lo=2500) * np.exp(-np.arange(n) / SR * 2.2) * 0.14, 42.52, pan=-0.2)

# ── Reverberación (convolución con una cola de ruido que decae) y mezcla final
ir_n = int(2.6 * SR); ir_t = np.arange(ir_n) / SR
for canal in (L, R):
    ir = rng.standard_normal(ir_n) * np.exp(-ir_t * 2.4); ir = fft_filtro(ir, hi=5000); ir /= np.sqrt(np.sum(ir ** 2))
    largo = N + ir_n; c = np.fft.irfft(np.fft.rfft(canal, largo) * np.fft.rfft(ir, largo), largo)[:N]
    canal += c * 0.2
fade = int(2.5 * SR); L[-fade:] *= np.linspace(1, 0, fade) ** 1.5; R[-fade:] *= np.linspace(1, 0, fade) ** 1.5
mezcla = np.stack([L, R], 1)
mezcla = fft_filtro(mezcla[:, 0], lo=28)[:, None] * [1, 0] + fft_filtro(mezcla[:, 1], lo=28)[:, None] * [0, 1]  # quita el subgrave que satura bocinas
mezcla *= 0.5 / np.max(np.abs(mezcla))  # mucho margen: el volumen final lo ajusta loudnorm en montar.py
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mezcla * 32767).astype('<i2').tobytes())
print('ok', DUR, 's')
