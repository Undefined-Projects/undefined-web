import type { Metadata } from 'next';
import '../../hwl.css';
import { Placa } from '@/components/hwl/Placa';
import { PaginaRegistroHWL } from '@/components/hwl/PaginaRegistro';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · ESP32 para principiantes · Hardware Labs',
  description: 'Aparta tu lugar en el Taller 01 de Hardware Labs con tu cuenta de Undefined.',
};

/** /hardwarelabs/esp32/registro — cuenta de Undefined y luego inscripción (ver components/hwl/Registro). */
export default function Page() {
  return <PaginaRegistroHWL clave="esp32" fondo={<Placa fijo={0.6} />} />;
}
