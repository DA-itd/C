import { useCallback, useState } from 'react';
import { Header } from './components/Header.tsx';
import { Services } from './components/Services.tsx';
import { ThreeCanvas } from './components/ThreeCanvas.tsx';
import { Footer } from './components/Footer.tsx';

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Tocar el servicio ya seleccionado (o el vacío de la escena) lo deselecciona.
  const handleSelect = useCallback((id: string | null) => {
    setSelectedId((prev) => (id === null || id === prev ? null : id));
  }, []);

  return (
    <>
      <Header />
      <main className="wrap">
        <Services selectedId={selectedId} onSelect={handleSelect} />
        <ThreeCanvas selectedId={selectedId} onSelect={handleSelect} />
      </main>
      <Footer />
    </>
  );
}
