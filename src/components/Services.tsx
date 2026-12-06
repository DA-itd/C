import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { SERVICES, hex } from '../data/services.ts';
import { towerSound } from '../utils/towerSound.ts';

interface Props {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const accent = (c: number) => ({ '--c': hex(c) }) as CSSProperties;

export function Services({ selectedId, onSelect }: Props) {
  const sel = SERVICES.find((s) => s.id === selectedId);
  const panelRef = useRef<HTMLDivElement>(null);

  // Al seleccionar un servicio con opciones, baja la página hasta mostrar su panel.
  useEffect(() => {
    if (!selectedId) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    panelRef.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' });
  }, [selectedId]);
  return (
    <section>
      <p className="itd-heading">INSTITUTO TECNOLÓGICO DE DURANGO</p>
      <h1 className="title">Desarrollo Académico</h1>
      <p className="lead">
        Acceso a los sistemas de tutorías, actualización docente y atención psicológica estudiantil del ITD.
      </p>
      <ul>
        {SERVICES.map((s) => (
          <li key={s.id}>
            <button
              className="svc"
              style={accent(s.color)}
              aria-pressed={s.links.length > 1 ? selectedId === s.id : undefined}
              title={s.links.length === 1 ? 'Abre el sistema en una pestaña nueva' : undefined}
              onMouseEnter={() => towerSound.hover(s.id)}
              onClick={() => onSelect(s.id)}
            >
              <i />
              <span>
                <strong>{s.title}</strong>
                <small>{s.subtitle}</small>
              </span>
              {s.links.length === 1 && <em className="go" aria-hidden="true">↗</em>}
            </button>
          </li>
        ))}
      </ul>
      <div ref={panelRef} className="panel" aria-live="polite" style={sel ? accent(sel.color) : undefined}>
        {sel ? (
          <>
            <h2>{sel.title}</h2>
            <p>{sel.description}</p>
            {sel.links.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target={l.url.startsWith('http') ? '_blank' : undefined}
                rel={l.url.startsWith('http') ? 'noopener noreferrer' : undefined}
              >
                {l.label}
                <span>{l.code}</span>
              </a>
            ))}
          </>
        ) : (
          <p>Selecciona Tutorías para ver sus accesos. Los demás servicios abren su sistema directamente.</p>
        )}
      </div>
    </section>
  );
}
