# Uso: python3 scripts/escultura-robot.py <imagen del robot> public/mundo3d/robot.png
# Escultura del robot del HackMeThon 2.0 para el 3D World: recorta la cabeza del robot de la imagen, la pixelea
# (44 px de ancho), quita el fondo, y le agrega un poste metálico y un pedestal de piedra. Salida: PNG 48×114 con alfa.
import sys
from PIL import Image, ImageFilter
import numpy as np
from collections import deque
src=Image.open(sys.argv[1]).convert('RGB').filter(ImageFilter.GaussianBlur(3))
X0,X1,Y0,Y1=240,1296,520,2380
w=44; h=round(w*(Y1-Y0)/(X1-X0))
a=np.asarray(src.crop((X0,Y0,X1,Y1)).resize((w,h),Image.LANCZOS)).astype(float)
lum=a@[.3,.59,.11]; m=lum>55
def bfs(start, ok):
    seen=np.zeros_like(m,bool); q=deque(start); comp=[]
    while q:
        y,x=q.popleft()
        if 0<=y<h and 0<=x<w and not seen[y,x] and ok(y,x):
            seen[y,x]=1; comp.append((y,x)); q.extend([(y+1,x),(y-1,x),(y,x+1),(y,x-1)])
    return seen, comp
borde=[(0,x) for x in range(w)]+[(h-1,x) for x in range(w)]+[(y,0) for y in range(h)]+[(y,w-1) for y in range(h)]
fuera,_=bfs(borde, lambda y,x: not m[y,x]); m=~fuera
vis=np.zeros_like(m,bool)
for y in range(h):
    for x in range(w):
        if m[y,x] and not vis[y,x]:
            s,c=bfs([(y,x)], lambda j,i: m[j,i]); vis|=s
            if len(c)<8:
                for j,i in c: m[j,i]=False
# un poco más de contraste y saturación (de lejos, con bruma, se lava)
a=np.clip((a-a.mean(-1,keepdims=True))*1.25+a.mean(-1,keepdims=True),0,255)
a=np.clip((a-128)*1.1+128,0,255).astype('uint8')
TOP=2; W,H=48,h+TOP+34; out=np.zeros((H,W,4),'uint8'); ox=2
for y in range(h):
    for x in range(w):
        if m[y,x]: out[y+TOP,ox+x]=[*a[y,x],255]
hx=lambda s:[int(s[i:i+2],16) for i in (1,3,5)]
metal,brillo,osc=hx('#1e1828'),hx('#fa39ba'),hx('#0e0a14')
pied,piedC,piedO=hx('#3a3248'),hx('#5a4f6a'),hx('#221c2e')
cx=24; base=H-18
for y in range(38+TOP,base):
    for x in range(cx-3,cx+3):
        if out[y,x,3]==0: out[y,x]=[*(brillo if x==cx-3 else osc if x==cx+2 else metal),255]
for y in range(base,H-1):
    for x in range(6,42):
        c=piedC if y<base+3 else pied
        if y==H-9: c=brillo
        if y>=H-4: c=piedO
        if x in (6,41) and y>=base+3: c=piedO
        out[y,x]=[*c,255]
    if y<base+3:
        for x in range(4,44): out[y,x]=[*piedC,255]
al=out[...,3]>0; p=np.pad(al,1); cont=p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
for y,x in zip(*np.where(cont&~al)): out[y,x]=[10,7,12,255]
Image.fromarray(out,'RGBA').save(sys.argv[2]); print('ok',W,H)
