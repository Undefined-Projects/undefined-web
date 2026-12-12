import { IM_Fell_English, Spectral, Special_Elite } from 'next/font/google';
import localFont from 'next/font/local';

// Fuentes de A Lovecraftian Mystery: titulares de imprenta de los años veinte, máquina de escribir para
// los expedientes, Spectral para leer y la VT323 del HackMeThon 3 (servida desde el sitio) para la terminal.
const fell = IM_Fell_English({ weight: '400', style: ['normal', 'italic'], subsets: ['latin'], variable: '--alm-fell', display: 'swap' });
const maquina = Special_Elite({ weight: '400', subsets: ['latin'], variable: '--alm-maq', display: 'swap' });
const texto = Spectral({ weight: ['400', '600'], style: ['normal', 'italic'], subsets: ['latin'], variable: '--alm-txt', display: 'swap' });
const vt = localFont({ src: '../../app/fonts/hm3/vt323-latin-400-normal.woff2', variable: '--alm-vt', display: 'swap' });

export const fuentesALM = [fell.variable, maquina.variable, texto.variable, vt.variable].join(' ');
