import Link from 'next/link';
import { TALLERES_HWL, rutaTaller } from '@/lib/hwl-talleres';

/** Los talleres de Hardware Labs, con el actual resaltado. Solo enlaza los que ya tienen página. */
export function Serie({ actual }: { actual: string }) {
  return (
    <ol className="hwl-serie">
      {TALLERES_HWL.map((t) => {
        const contenido = (
          <>
            <span className="n">{t.numero ?? (t.serie ? 'MO' : '··')}</span>
            <span className="t">{t.serie && <small>{t.serie}</small>}{t.serie ? t.nombre.replace(`${t.serie} `, '') : t.nombre}</span>
            <span className="e">{t.clave === actual ? 'Estás aquí' : t.pagina ? 'Ver taller' : 'Próximamente'}</span>
          </>
        );
        return (
          <li key={t.clave} className={t.clave === actual ? 'actual' : t.pagina ? undefined : 'pronto'}>
            {t.pagina && t.clave !== actual ? <Link href={rutaTaller(t)}>{contenido}</Link> : <div>{contenido}</div>}
          </li>
        );
      })}
    </ol>
  );
}
