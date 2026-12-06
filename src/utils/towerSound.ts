/**
 * Sonidos sintetizados (Web Audio, sin archivos). Cada servicio tiene su propia voz.
 * Se desbloquea en cualquier clic, toque o tecla y usa envolvente sostenida para que se escuche con claridad.
 */
interface Voice { freq: number; type: OscillatorType; attack: number }

const VOICES: Record<string, Voice> = {
  tutorias: { freq: 523.25, type: 'triangle', attack: 0.015 }, // Do5, claro
  actualizacion: { freq: 659.25, type: 'triangle', attack: 0.015 }, // Mi5, brillante
  siape: { freq: 392, type: 'sine', attack: 0.025 } // Sol4, cálido
};

class TowerSound {
  enabled = true;
  private ctx: AudioContext | null = null;

  constructor() {
    if (typeof window === 'undefined') return;
    const onGesture = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
    window.addEventListener('click', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      // Desbloqueo silencioso inmediato compatible con Safari/Chrome/iFrames
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignorar si aún no hay gesto válido
      }
      void ctx.resume().catch(() => {});
    }
  }

  private scheduleNote(ctx: AudioContext, v: Voice, freq: number, dur: number, vol: number, delay = 0) {
    if (!this.enabled) return;
    const t = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = v.type;
    osc.frequency.setValueAtTime(freq, t);

    // Armónico suave una octava arriba para que destaque en bocinas de laptop y celular
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, t);
    harmGain.gain.setValueAtTime(0.22, t);

    // Envolvente con cuerpo (ataque -> sostén -> caída) para evitar que suene como un chasquido corto
    const peakTime = t + v.attack;
    const holdTime = t + Math.max(v.attack + 0.03, dur * 0.42);
    const endTime = t + dur;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, peakTime);
    gain.gain.linearRampToValueAtTime(vol * 0.65, holdTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    harmonic.start(t);
    osc.stop(endTime + 0.04);
    harmonic.stop(endTime + 0.04);
  }

  private tone(v: Voice, freq: number, dur: number, vol: number, delay = 0, fromGesture = false) {
    if (!this.enabled) return;
    const ctx = fromGesture ? this.getOrCreateContext() : this.ctx;
    if (!ctx) return;

    if (ctx.state === 'running') {
      this.scheduleNote(ctx, v, freq, dur, vol, delay);
    } else if (fromGesture) {
      void ctx.resume().catch(() => {});
      this.scheduleNote(ctx, v, freq, dur, vol, delay);
    }
  }

  hover(id: string) {
    const v = VOICES[id];
    if (v) this.tone(v, v.freq, 0.28, 0.22, 0, false);
  }

  select(id: string) {
    const v = VOICES[id];
    if (!v) return;
    this.tone(v, v.freq, 0.55, 0.28, 0, true);
    this.tone(v, v.freq * 1.5, 0.55, 0.2, 0.08, true);
  }

  ping() {
    this.tone(VOICES.tutorias, 587.33, 0.3, 0.24, 0, true);
    this.tone(VOICES.tutorias, 880, 0.35, 0.18, 0.07, true);
  }
}

export const towerSound = new TowerSound();
