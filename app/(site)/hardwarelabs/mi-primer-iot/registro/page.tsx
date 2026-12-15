import type { Metadata } from 'next';
import '../../hwl.css';
import { Red } from '@/components/hwl/Red';
import { PaginaRegistroHWL } from '@/components/hwl/PaginaRegistro';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · Mi Primer IoT · Hardware Labs',
  description: 'Aparta tu lugar en el Taller 02 de Hardware Labs con tu cuenta de Undefined.',
};

/** /hardwarelabs/mi-primer-iot/registro — cuenta de Undefined y luego inscripción (ver components/hwl/Registro). */
export default function Page() {
  return <PaginaRegistroHWL clave="mi-primer-iot" fondo={<Red fijo={0.6} />} />;
}
