import 'server-only';
import { deflateSync } from 'node:zlib';

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function bloque(tipo: string, datos: Uint8Array) {
  const out = new Uint8Array(12 + datos.length), v = new DataView(out.buffer);
  v.setUint32(0, datos.length); out.set(Buffer.from(tipo, 'latin1'), 4); out.set(datos, 8);
  v.setUint32(8 + datos.length, crc32(out.subarray(4, 8 + datos.length)));
  return out;
}

/** PNG (RGBA) de pixeles Uint32 (como las texturas del 3D World), agrandado `escala` veces sin suavizar. */
export function png(px: Uint32Array, w: number, h: number, escala = 1): Buffer {
  const W = w * escala, H = h * escala, crudo = new Uint8Array((W * 4 + 1) * H);
  const src = new Uint8Array(px.buffer, px.byteOffset, px.byteLength);
  for (let y = 0; y < H; y++) {
    const fila = y * (W * 4 + 1), sy = ((y / escala) | 0) * w;
    for (let x = 0; x < W; x++) {
      const s = (sy + ((x / escala) | 0)) * 4, d = fila + 1 + x * 4;
      crudo[d] = src[s]; crudo[d + 1] = src[s + 1]; crudo[d + 2] = src[s + 2]; crudo[d + 3] = src[s + 3] ? 255 : 0;
    }
  }
  const ihdr = new Uint8Array(13), v = new DataView(ihdr.buffer);
  v.setUint32(0, W); v.setUint32(4, H); ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloque('IHDR', ihdr), bloque('IDAT', deflateSync(crudo)), bloque('IEND', new Uint8Array())]);
}
