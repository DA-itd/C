import { useCallback, useRef, useState } from 'react';
import { Header } from './components/Header.tsx';
import { TopInfo } from './components/TopInfo.tsx';
import { Services } from './components/Services.tsx';
import { ThreeCanvas } from './components/ThreeCanvas.tsx';
import { Footer } from './components/Footer.tsx';
import { towerSound } from './utils/towerSound.ts';
import { SERVICES } from './data/services.ts';

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedId;

  // Un servicio con un solo acceso abre su sistema directamente (nueva pestaña).
  // Uno con varios accesos (Tutorías) se selecciona y muestra sus opciones;
  // tocarlo de nuevo, o tocar el vacío de la escena, lo deselecciona.
  const handleSelect = useCallback((id: string | null) => {
    const service = SERVICES.find((s) => s.id === id);
    if (service && service.links.length === 1) {
      towerSound.select(service.id);
      window.open(service.links[0].url, '_blank', 'noopener,noreferrer');
      return;
    }
    const next = id === null || id === selectedRef.current ? null : id;
    if (next) towerSound.select(next);
    setSelectedId(next);
  }, []);

  return (
    <>
      <div className="watermark" aria-hidden="true" />
      <Header />
      <div className="top-strip">
        <TopInfo />
      </div>
      <main className="wrap">
        <Services selectedId={selectedId} onSelect={handleSelect} />
        <ThreeCanvas selectedId={selectedId} onSelect={handleSelect} />
      </main>
      <Footer />
    </>
  );
}
