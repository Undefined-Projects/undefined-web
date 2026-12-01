'use client';
import { useState, type KeyboardEvent } from 'react';

const MAX = 12;
const SUGERENCIAS = ['Desarrollo web', 'Videojuegos', 'Inteligencia artificial', 'Ciberseguridad', 'Robótica', 'Diseño', 'Ciencia de datos', 'Apps móviles', 'Hardware', 'Emprendimiento'];
const limpiar = (t: string) => t.replace(/[#,]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24);

/**
 * Intereses en formato de etiquetas: se escriben y se agregan con Enter o coma; se quitan con × o con Retroceso.
 * Se envían en el formulario como un campo oculto por etiqueta (name="intereses").
 */
export function CampoTags({ inicial = [] }: { inicial?: string[] }) {
  const [tags, setTags] = useState<string[]>(inicial);
  const [texto, setTexto] = useState('');
  const agregar = (t: string) => {
    const v = limpiar(t);
    if (v.length < 2 || tags.length >= MAX || tags.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    setTags((ts) => [...ts, v]);
  };
  const tecla = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); agregar(texto); setTexto(''); }
    else if (e.key === 'Backspace' && !texto && tags.length) setTags((ts) => ts.slice(0, -1));
  };
  const sugeridas = SUGERENCIAS.filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase())).slice(0, 6);
  return (
    <div className="field">
      <span>Intereses <small className="muted">({tags.length}/{MAX})</small></span>
      <div className="tags-campo" onClick={(e) => (e.currentTarget.querySelector('input') as HTMLInputElement | null)?.focus()}>
        {tags.map((t) => (
          <span key={t} className="tag">
            {t}
            <button type="button" aria-label={`Quitar ${t}`} onClick={() => setTags((ts) => ts.filter((x) => x !== t))}>×</button>
            <input type="hidden" name="intereses" value={t} />
          </span>
        ))}
        {tags.length < MAX && (
          <input value={texto} maxLength={24} onChange={(e) => setTexto(e.target.value)} onKeyDown={tecla}
            onBlur={() => { if (texto.trim()) { agregar(texto); setTexto(''); } }}
            placeholder={tags.length ? 'Agregar otro…' : 'Escribe y presiona Enter'} aria-label="Agregar interés" />
        )}
      </div>
      {sugeridas.length > 0 && tags.length < MAX && (
        <div className="tags-sugeridas">
          <small className="muted">Sugerencias:</small>
          {sugeridas.map((s) => <button key={s} type="button" className="tag tag--sugerida" onClick={() => agregar(s)}>+ {s}</button>)}
        </div>
      )}
    </div>
  );
}

/** Intereses de solo lectura (perfil público). */
export function ListaTags({ tags }: { tags: string[] }) {
  return <ul className="tags-lista">{tags.map((t) => <li key={t} className="tag">{t}</li>)}</ul>;
}
