/** Logos de quienes organizan Hardware Labs: undefined_events × Startup Chihuahua (en blanco). */
export function Organizan({ firma = false }: { firma?: boolean }) {
  const [w1, w2, h] = firma ? [297, 200, 52] : [228, 154, 40];
  return (
    <div className={`hwl-org${firma ? ' hwl-org--firma' : ''}`}>
      {firma && <small>Organizan</small>}
      <div className="hwl-org-logos">
        <img src="/apiwars/undefined-events.webp" alt="undefined_events" width={w1} height={h} />
        <span className="hwl-org-con">
          <span aria-hidden="true">×</span>
          <img src="/aliados/startup-chihuahua-blanco.webp" alt="Startup Chihuahua" width={w2} height={h} />
        </span>
      </div>
    </div>
  );
}
