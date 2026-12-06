import { useEffect, useState } from 'react';

interface Place { lat: number; lon: number; name: string }
interface Wx { temp: number; code: number }

// Ubicación por defecto (sin pedir permisos): el Instituto en Durango.
const DURANGO: Place = { lat: 24.0277, lon: -104.6532, name: 'Durango' };

function describe(code: number): string {
  if (code === 0) return 'Despejado';
  if (code <= 2) return 'Parcialmente nublado';
  if (code === 3) return 'Nublado';
  if (code === 45 || code === 48) return 'Niebla';
  if (code >= 51 && code <= 67) return 'Lluvia';
  if (code >= 71 && code <= 77) return 'Nieve';
  if (code >= 80 && code <= 82) return 'Chubascos';
  if (code >= 95) return 'Tormenta';
  return '';
}

export function TopInfo() {
  const [now, setNow] = useState(() => new Date());
  const [place, setPlace] = useState<Place>(DURANGO);
  const [wx, setWx] = useState<Wx | null>(null);

  // Hora del dispositivo, actualizada cada 10 s.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(id);
  }, []);

  // Cambia al clima de donde se abre la página (el navegador pide permiso).
  const locate = () => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setPlace({ lat: p.coords.latitude, lon: p.coords.longitude, name: 'Tu ubicación' }),
      () => {},
      { timeout: 8000 }
    );
  };

  // Si el permiso ya se concedió antes, usa la ubicación sin volver a preguntar.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((s) => { if (s.state === 'granted') locate(); })
      .catch(() => {});
  }, []);

  // Clima actual (Open-Meteo, sin clave), refrescado cada 15 min.
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,weather_code&timezone=auto`
      )
        .then((r) => r.json())
        .then((d) => {
          if (!cancelled && d.current) {
            setWx({ temp: Math.round(d.current.temperature_2m), code: d.current.weather_code });
          }
        })
        .catch(() => {});
    load();
    const id = setInterval(load, 15 * 60_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [place]);

  const mine = place.name === 'Tu ubicación';

  return (
    <div className="info">
      <div className="clock">{now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</div>
      {wx && (
        <button className="wx" onClick={locate} title={mine ? 'Clima de tu ubicación' : 'Clic para ver el clima de tu ubicación'}>
          {[`${wx.temp} °C`, describe(wx.code), place.name].filter(Boolean).join(' · ')}
        </button>
      )}
    </div>
  );
}
