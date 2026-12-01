"""Monta historia-3d.mp4 (1080×1920, 50 s): intro de terminal, 9 tomas del 3D World dentro del monitor, textos por escena,
destellos y fallas en los cortes, imagen final con espacio para el enlace, y la banda sonora de sonido.py."""
import json, subprocess, os
D = os.path.dirname(os.path.abspath(__file__)); T = f'{D}/tomas'; C = f'{D}/capas'
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())
BOOT = 3.0
TOMAS = [('linterna', 4.5), ('balcon', 4.0), ('faro', 4.5), ('hackmethon', 4.5), ('robot', 4.5), ('podio', 4.0), ('futuro', 4.5), ('puente', 4.5), ('comunidad', 4.5)]
FIN = 7.5
cortes = [BOOT]; [cortes.append(cortes[-1] + d) for _, d in TOMAS]
TOTAL = cortes[-1] + FIN
RAYOS = [BOOT, cortes[3], cortes[6]]   # linterna, isla del HackMeThon, "esto apenas empieza"

ins, f = [], []
def entrada(*a): ins.extend(a); return len([x for x in ins if x == '-i']) - 1
# Tomas: se recorta el tramo grabado (empieza ~dur+0.6 s antes del final del archivo), con un ligero acercamiento
for k, (n, d) in enumerate(TOMAS):
    arch = f'{T}/{n}.webm'; g = json.load(open(f'{T}/{n}.json'))['dur']
    ini = max(0, dur(arch) - g - 0.6 + 0.25)
    i = entrada('-ss', f'{ini:.2f}', '-t', f'{d}', '-i', arch)
    f.append(f"[{i}:v]fps=30,setpts=PTS-STARTPTS,eq=brightness=0.03:contrast=1.12:saturation=1.25,"
             f"scale=w='trunc(1000*(1+0.07*t/{d})/2)*2':h=-2:eval=frame:flags=bicubic,crop=1000:625,setsar=1[s{k}]")
f.append(''.join(f'[s{k}]' for k in range(len(TOMAS))) + f'concat=n={len(TOMAS)}:v=1:a=0,tpad=start_duration={BOOT}:start_mode=add:color=black[mundo]')
# Capas fijas
fondo = entrada('-loop', '1', '-framerate', '30', '-t', f'{TOTAL}', '-i', f'{C}/fondo.png')
marco = entrada('-loop', '1', '-framerate', '30', '-t', f'{TOTAL}', '-i', f'{C}/marco.png')
f.append(f'[{fondo}:v]format=rgba[fo]'); f.append('[fo][mundo]overlay=40:620:eof_action=pass[a0]')
f.append(f'[{marco}:v]format=rgba[ma]'); f.append('[a0][ma]overlay=0:0[a1]')
# Intro de terminal (texto claro sobre negro: se suma con "lighten")
b = entrada('-ss', f"{dur(f'{T}/boot.webm') - json.load(open(f'{T}/boot.json'))['desdeElFinal']:.2f}", '-t', f'{BOOT}', '-i', f'{T}/boot.webm')
f.append(f'[{b}:v]fps=30,setpts=PTS-STARTPTS,format=rgba,tpad=stop_duration={TOTAL}:stop_mode=add:color=black@0[bo]')
f.append("[a1][bo]blend=all_mode=lighten:shortest=0,format=rgba[a2]")
prev = 'a2'
# Textos de cada escena: entran deslizándose hacia arriba y se desvanecen
for k in range(len(TOMAS)):
    a, z = cortes[k], cortes[k + 1]
    i = entrada('-loop', '1', '-framerate', '30', '-t', f'{TOTAL}', '-i', f'{C}/t{k+1}.png')
    f.append(f'[{i}:v]format=rgba,fade=t=in:st={a+0.05}:d=0.35:alpha=1,fade=t=out:st={z-0.3}:d=0.3:alpha=1[c{k}]')
    f.append(f"[{prev}][c{k}]overlay=x=0:y='if(lt(t,{a+0.05}),70,if(lt(t,{a+0.45}),70*pow(1-(t-{a+0.05})/0.4,3),0))':enable='between(t,{a},{z})'[b{k}]"); prev = f'b{k}'
# Imagen final (con espacio para el enlace): acercamiento lento
i = entrada('-loop', '1', '-framerate', '30', '-t', f'{FIN}', '-i', f'{C}/final.png')
f.append(f"[{i}:v]format=rgba,fade=t=in:st=0:d=0.25:alpha=1,setpts=PTS-STARTPTS+{cortes[-1]}/TB[fin]")
f.append(f'[{prev}][fin]overlay=0:0:eof_action=pass[b_fin]')
# El espacio para el enlace: una sola capa encima de todo, igual en el video y en la imagen final
sl = entrada('-loop', '1', '-framerate', '30', '-t', f'{TOTAL}', '-i', f'{C}/slot.png')
f.append(f'[{sl}:v]format=rgba[slot]'); f.append('[b_fin][slot]overlay=0:0[b_slot]'); prev = 'b_slot'
# Destellos blancos en los relámpagos y en la llegada del final
fl = '+'.join([f"between(t,{r-0.02},{r+0.4})*(1-(t-{r-0.02})/0.42)" for r in RAYOS + [cortes[-1]]])
f.append(f"[{prev}]format=yuv420p,eq=brightness='0.6*({fl})':contrast='1-0.3*({fl})':eval=frame[c_fl]")
# Fallas digitales (desfase RGB) en cada corte
gl = '+'.join([f'between(t,{c-0.07},{c+0.12})' for c in cortes])
f.append(f"[c_fl]rgbashift=rh=10:bh=-10:gv=4:enable='{gl}',format=yuv420p[out]")
au = entrada('-i', f'{T}/sonido.wav')
f.append(f'[{au}:a]loudnorm=I=-16:TP=-2:LRA=11,aresample=48000[aout]')
cmd = ['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(f), '-map', '[out]', '-map', '[aout]', '-t', f'{TOTAL}',
       '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', f'{D}/historia-3d.mp4']
subprocess.run(cmd, check=True)
print('listo', TOTAL, 's · cortes', [round(c, 1) for c in cortes])
