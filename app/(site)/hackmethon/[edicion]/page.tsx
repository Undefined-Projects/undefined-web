import { permanentRedirect } from 'next/navigation';

/** Las ediciones ahora viven en /eventos/<slug>; esta ruta queda para enlaces viejos. */
export default async function Page({ params }: { params: Promise<{ edicion: string }> }) {
  permanentRedirect(`/eventos/${(await params).edicion}`);
}
