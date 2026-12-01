/** Todas las horas del HackMeThon se capturan y muestran en hora de Chihuahua. */
export const TZ = 'America/Chihuahua';

const partes = (d: Date) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(d).map((p) => [p.type, p.value]),
  ) as Record<string, string>;

/** Minutos que hay que sumar a la hora de Chihuahua para obtener UTC en esa fecha. */
function offset(d: Date) {
  const p = partes(d);
  const comoUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return (d.getTime() - comoUTC) / 60_000;
}

/** ISO → valor para <input type="datetime-local"> ("2027-02-20T09:00"). */
export function aInput(iso: string | null | undefined) {
  if (!iso) return '';
  const p = partes(new Date(iso));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Valor de <input type="datetime-local"> en hora de Chihuahua → ISO (UTC). */
export function deInput(v: string | null | undefined) {
  if (!v || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const guess = new Date(`${v}:00Z`);
  return new Date(guess.getTime() + offset(guess) * 60_000).toISOString();
}

export const fechaHora = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('es-MX', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '—';

export const hora = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('es-MX', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '—';

export const fechaCorta = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('es-MX', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso)) : '';

/** ISO (UTC) → "2027-02-20" en hora de Chihuahua (para los bloques de fecha). */
export const diaLocal = (iso: string | null | undefined) => (iso ? aInput(iso).slice(0, 10) : null);
