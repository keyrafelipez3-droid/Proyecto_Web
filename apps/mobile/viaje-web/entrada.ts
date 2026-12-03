import { crearEscena } from '../../web/components/viaje/escena';

type Puente = { postMessage(m: string): void };
const w = window as unknown as { ReactNativeWebView?: Puente; irA?: (p: number) => void };
const avisar = (m: string) => w.ReactNativeWebView?.postMessage(m);

try {
  const canvas = document.getElementById('lienzo') as HTMLCanvasElement;
  const escena = crearEscena(canvas);
  const medir = () => escena.tamano(canvas.clientWidth, canvas.clientHeight);
  medir();
  window.addEventListener('resize', medir);
  escena.activa(true);

  let actual = 0;
  let desde = 0;
  let hasta = 0;
  let inicio = 0;
  let cuadro = 0;
  const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const paso = (ahora: number) => {
    const duracion = Math.max(900, Math.abs(hasta - desde) * 4.5 * 2600);
    const k = Math.min(1, (ahora - inicio) / duracion);
    actual = desde + (hasta - desde) * suave(k);
    escena.progreso(actual);
    cuadro = k < 1 ? requestAnimationFrame(paso) : 0;
  };
  w.irA = (p: number) => {
    if (cuadro) cancelAnimationFrame(cuadro);
    desde = actual;
    hasta = p;
    inicio = performance.now();
    cuadro = requestAnimationFrame(paso);
  };
  document.addEventListener('visibilitychange', () => escena.activa(!document.hidden));
  avisar('lista');
} catch {
  avisar('sin3d');
}
