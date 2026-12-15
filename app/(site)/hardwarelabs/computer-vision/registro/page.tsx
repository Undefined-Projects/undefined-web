import type { Metadata } from 'next';
import '../../hwl.css';
import { Linea } from '@/components/hwl/Linea';
import { PaginaRegistroHWL } from '@/components/hwl/PaginaRegistro';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · Computer Vision · Hardware Labs',
  description: 'Aparta tu lugar en el Taller 03 de Hardware Labs con tu cuenta de Undefined.',
};

/** /hardwarelabs/computer-vision/registro — cuenta de Undefined y luego inscripción (ver components/hwl/Registro). */
export default function Page() {
  return <PaginaRegistroHWL clave="computer-vision" fondo={<Linea fijo={0.6} />} />;
}
