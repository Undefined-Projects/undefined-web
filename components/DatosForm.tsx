'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ActionForm } from './ActionForm';
import { guardarDatos } from '@/lib/actions/cuenta';
import type { Database } from '@/lib/supabase/types';

type Datos = Database['public']['Tables']['datos_personales']['Row'];

const GENEROS = [['hombre', 'Hombre'], ['mujer', 'Mujer'], ['otro', 'Otro'], ['prefiero_no_decir', 'Prefiero no decir']] as const;
const OCUPACIONES = [['estudia', 'Estudio'], ['trabaja', 'Trabajo'], ['ambos', 'Ambos'], ['ninguna', 'Ninguna']] as const;

/** Datos personales privados. Los campos escolares solo aparecen si la persona estudia. */
export function DatosForm({ datos, nombre, correo }: { datos: Datos | null; nombre: string; correo: string }) {
  const [ocupacion, setOcupacion] = useState<string>(datos?.ocupacion ?? '');
  const [periodo, setPeriodo] = useState<string>(datos?.periodo_tipo ?? 'semestre');
  const [nac, setNac] = useState<string>(datos?.nacimiento ?? '');
  const menor = (() => { if (!/^\d{4}-\d{2}-\d{2}$/.test(nac)) return false; const n = new Date(nac + 'T00:00:00'); return new Date(n.getFullYear() + 18, n.getMonth(), n.getDate()) > new Date(); })();
  const estudia = ocupacion === 'estudia' || ocupacion === 'ambos';
  return (
    <ActionForm id="datos" action={guardarDatos} submit={datos ? 'Guardar datos' : 'Guardar y completar registro'}>
      <div className="form-head">
        <h2 className="form-title">Datos personales</h2>
        <span className="chip-privado">🔒 Privado · solo organizadores</span>
      </div>
      {!datos && <p className="form-aviso">Los necesitamos para inscribirte al HackMeThon. Nadie más los ve.</p>}

      <label className="field"><span>Nombre completo</span>
        <input name="nombre_completo" required maxLength={120} autoComplete="name" defaultValue={datos?.nombre_completo ?? nombre} placeholder="Nombre(s) y apellidos" />
      </label>
      <div className="form-row">
        <label className="field"><span>Fecha de nacimiento</span>
          <input name="nacimiento" type="date" required min="1920-01-01" max={new Date().toISOString().slice(0, 10)} autoComplete="bday" value={nac} onChange={(e) => setNac(e.target.value)} />
        </label>
        <label className="field"><span>CURP</span>
          <input name="curp" required minLength={18} maxLength={18} className="mono upper" autoComplete="off" spellCheck={false} defaultValue={datos?.curp ?? ''} placeholder="18 caracteres" />
        </label>
      </div>
      <div className="form-row">
        <label className="field"><span>Teléfono de contacto</span>
          <input name="telefono" type="tel" required inputMode="numeric" maxLength={16} autoComplete="tel-national" defaultValue={datos?.telefono ?? ''} placeholder="10 dígitos" />
        </label>
        <label className="field"><span>Código postal</span>
          <input name="codigo_postal" required inputMode="numeric" pattern="\d{5}" maxLength={5} autoComplete="postal-code" defaultValue={datos?.codigo_postal ?? ''} placeholder="31000" />
        </label>
      </div>
      <label className="field"><span>Correo de contacto</span>
        <input name="correo_contacto" type="email" required autoComplete="email" defaultValue={datos?.correo_contacto ?? correo} />
      </label>

      <fieldset className="opciones">
        <legend>Género</legend>
        {GENEROS.map(([v, l]) => (
          <label key={v} className="opcion"><input type="radio" name="genero" value={v} required defaultChecked={datos?.genero === v} /><span>{l}</span></label>
        ))}
      </fieldset>
      <fieldset className="opciones">
        <legend>¿Estudias o trabajas?</legend>
        {OCUPACIONES.map(([v, l]) => (
          <label key={v} className="opcion"><input type="radio" name="ocupacion" value={v} required checked={ocupacion === v} onChange={() => setOcupacion(v)} /><span>{l}</span></label>
        ))}
      </fieldset>

      {estudia && (
        <div className="form-escuela">
          <label className="field"><span>Escuela de procedencia</span>
            <input name="escuela" required maxLength={160} defaultValue={datos?.escuela ?? ''} placeholder="Ej. UACH, ITCH, UTCH…" />
          </label>
          <label className="field"><span>Carrera</span>
            <input name="carrera" maxLength={160} defaultValue={datos?.carrera ?? ''} placeholder="Si aplica" />
          </label>
          <div className="form-row">
            <label className="field"><span>Tu escuela va por</span>
              <select name="periodo_tipo" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
                <option value="semestre">Semestres</option>
                <option value="cuatrimestre">Cuatrimestres</option>
                <option value="trimestre">Trimestres</option>
              </select>
            </label>
            <label className="field"><span>¿En qué {periodo} vas?</span>
              <input name="periodo" type="number" min={1} max={20} defaultValue={datos?.periodo ?? ''} placeholder="Si aplica" />
            </label>
          </div>
        </div>
      )}

      {menor && (
        <label className="check check--aviso">
          <input type="checkbox" name="tutor" required defaultChecked={datos?.tutor_autoriza} />
          <span>Soy menor de 18 años: mi madre, padre o tutor conoce los eventos y autoriza mi participación y el uso de mis datos. Pueden pedir esa autorización por escrito.</span>
        </label>
      )}
      <label className="check">
        <input type="checkbox" name="privacidad" required defaultChecked={!!datos} />
        <span>Acepto el <Link href="/privacidad" target="_blank">aviso de privacidad</Link> y que Undefined use estos datos para organizar sus eventos.</span>
      </label>
    </ActionForm>
  );
}
