import type { Metadata } from 'next';
import '../../hwl.css';
import { Impresora } from '@/components/hwl/Impresora';
import { PaginaRegistroHWL } from '@/components/hwl/PaginaRegistro';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Registro · The Making Of A Printer · Hardware Labs',
  description: 'Aparta tu lugar en The Making Of A Printer, de Hardware Labs, con tu cuenta de Undefined.',
};

/** /hardwarelabs/the-making-of-a-printer/registro — cuenta de Undefined y luego inscripción (ver components/hwl/Registro). */
export default function Page() {
  return <PaginaRegistroHWL clave="the-making-of-a-printer" fondo={<Impresora fijo={1} />} />;
}
