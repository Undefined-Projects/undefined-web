import type { Metadata } from 'next';
import '../../hwl.css';
import { Pantalla } from '@/components/hwl/Pantalla';
import { PaginaRegistroHWL } from '@/components/hwl/PaginaRegistro';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · The Making Of A Screen · Hardware Labs',
  description: 'Aparta tu lugar en The Making Of A Screen, de Hardware Labs, con tu cuenta de Undefined.',
};

/** /hardwarelabs/the-making-of-a-screen/registro — cuenta de Undefined y luego inscripción (ver components/hwl/Registro). */
export default function Page() {
  return <PaginaRegistroHWL clave="the-making-of-a-screen" fondo={<Pantalla fijo={0.9} />} />;
}
