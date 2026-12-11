/** Cifras en dígitos pixel que alternan rosa y azul (la coma va aparte). */
export function Digitos({ texto, className = '' }: { texto: string; className?: string }) {
  return (
    <span className={`hm3-digitos ${className}`} aria-label={texto}>
      {[...texto].map((ch, i) => <i key={i} aria-hidden="true" className={ch === ',' || ch === '.' ? 'sep' : undefined}>{ch}</i>)}
    </span>
  );
}
