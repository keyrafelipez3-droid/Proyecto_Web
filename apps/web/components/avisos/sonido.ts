'use client';

/**
 * Sonido de los avisos, hecho con Web Audio (sin archivos de audio).
 * Los navegadores no dejan sonar nada hasta que la persona toca la página una vez:
 * desbloquearSonido() prepara el audio en el primer toque o tecla.
 */
let ctx: AudioContext | null = null;

function contexto() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  return ctx;
}

export function desbloquearSonido() {
  const alTocar = () => {
    void contexto()?.resume();
    window.removeEventListener('pointerdown', alTocar);
    window.removeEventListener('keydown', alTocar);
  };
  window.addEventListener('pointerdown', alTocar);
  window.addEventListener('keydown', alTocar);
  return () => {
    window.removeEventListener('pointerdown', alTocar);
    window.removeEventListener('keydown', alTocar);
  };
}

/** "normal": dos notas suaves. "urgente": tres notas más agudas. */
export function sonar(tipo: 'normal' | 'urgente' = 'normal') {
  const c = contexto();
  if (!c) return;
  if (c.state === 'suspended') void c.resume();
  const notas = tipo === 'urgente' ? [880, 1175, 880] : [660, 990];
  const t0 = c.currentTime + 0.02;
  notas.forEach((f, i) => {
    const osc = c.createOscillator();
    const vol = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = f;
    const inicio = t0 + i * 0.16;
    vol.gain.setValueAtTime(0.0001, inicio);
    vol.gain.exponentialRampToValueAtTime(0.18, inicio + 0.02);
    vol.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.32);
    osc.connect(vol).connect(c.destination);
    osc.start(inicio);
    osc.stop(inicio + 0.35);
  });
}
