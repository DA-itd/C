import type { CSSProperties } from 'react';
import { SERVICES, hex } from '../data/services.ts';

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const accent = (c: number) => ({ '--c': hex(c) }) as CSSProperties;

export function Services({ selectedId, onSelect }: Props) {
  const sel = SERVICES.find((s) => s.id === selectedId);
  return (
    <section>
      <p className="eyebrow">Desarrollo Académico</p>
      <h1>Servicios académicos en un solo lugar</h1>
      <p className="lead">
        Acceso a los sistemas de tutorías, actualización docente y atención psicológica estudiantil del ITD.
      </p>
      <ul>
        {SERVICES.map((s) => (
          <li key={s.id}>
            <button className="svc" style={accent(s.color)} aria-pressed={selectedId === s.id} onClick={() => onSelect(s.id)}>
              <i />
              <span>
                <strong>{s.title}</strong>
                <small>{s.subtitle}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="panel" aria-live="polite" style={sel ? accent(sel.color) : undefined}>
        {sel ? (
          <>
            <h2>{sel.title}</h2>
            <p>{sel.description}</p>
            {sel.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">
                {l.label}
                <span>{l.code}</span>
              </a>
            ))}
          </>
        ) : (
          <p>Selecciona un servicio en la lista o en la escena para ver sus accesos.</p>
        )}
      </div>
    </section>
  );
}
