import * as THREE from 'three';

const C = {
  piedra: 0xf1ede7,
  linea: 0xe4dfd8,
  hocico: 0xfdf1dc,
  pelaje: 0x2e1f16,
  pelaje2: 0x4a3729,
  naranja: 0xf39900,
  corazon: 0xc02126,
  hoja: 0x2f7d3a,
  hojaClara: 0x4f9a4a,
  madera: 0x9a6a45,
  carton: 0xc9965f,
  camino: 0x6b5a4c,
  blanco: 0xffffff,
  piel: 0xb9805a,
  metal: 0xb9b1a6,
};

export interface Escena {
  progreso(p: number): void;
  tamano(ancho: number, alto: number): void;
  activa(v: boolean): void;
  destruir(): void;
}

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (x: number) => {
  const t = limitar(x);
  return t * t * (3 - 2 * t);
};
const tramo = (s: number, desde: number, hasta: number) => suave((s - desde) / (hasta - desde));

const CAMARA = [
  { pos: v3(-21, 10, 25), mira: v3(-14, 1, 2) },
  { pos: v3(-9.5, 5.2, 8.2), mira: v3(-7.2, 0.9, 0) },
  { pos: v3(1.6, 4.6, 5.6), mira: v3(1.6, 1.6, -4.7) },
  { pos: v3(9.5, 10.5, 20.5), mira: v3(14.5, 3, 0) },
  { pos: v3(14.2, 4.8, 11.2), mira: v3(17.8, 1.1, 3.2) },
];

export function crearEscena(canvas: HTMLCanvasElement): Escena {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(0xfdf6ec, 38, 70);
  const camara = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  escena.add(new THREE.HemisphereLight(0xfff4e2, 0x7a6858, 2.1));
  const sol = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sol.position.set(-10, 24, 16);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 18, bottom: -18, near: 1, far: 80 });
  sol.shadow.bias = -0.0006;
  escena.add(sol);

  const materiales = new Map<number, THREE.MeshLambertMaterial>();
  const geometrias: THREE.BufferGeometry[] = [];
  const texturas: THREE.Texture[] = [];
  const rotulos: THREE.Material[] = [];
  const mat = (color: number) => {
    let m = materiales.get(color);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color });
      materiales.set(color, m);
    }
    return m;
  };
  const malla = (g: THREE.BufferGeometry, color: number | THREE.Material, padre: THREE.Object3D) => {
    geometrias.push(g);
    const m = new THREE.Mesh(g, typeof color === 'number' ? mat(color) : color);
    m.castShadow = true;
    m.receiveShadow = true;
    padre.add(m);
    return m;
  };
  const caja = (w: number, h: number, d: number, color: number, x: number, y: number, z: number, padre: THREE.Object3D = escena) => {
    const m = malla(new THREE.BoxGeometry(w, h, d), color, padre);
    m.position.set(x, y + h / 2, z);
    return m;
  };
  const rueda = (x: number, z: number, padre: THREE.Object3D) => {
    const m = malla(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 16), C.pelaje, padre);
    m.rotation.x = Math.PI / 2;
    m.position.set(x, 0.38, z);
  };

  caja(66, 0.9, 30, C.pelaje2, 0, -1.3, 0);
  caja(65.4, 0.5, 29.4, C.piedra, 0, -0.5, 0);
  caja(65.4, 0.03, 3.6, C.camino, 0, 0, 7.2);
  for (let x = -30; x < 32; x += 3) caja(1.4, 0.04, 0.16, C.hocico, x, 0, 7.2);

  caja(18, 0.06, 9, C.linea, -3, 0, -1.5);
  caja(18, 4.2, 0.3, C.hocico, -3, 0, -6);
  caja(18, 0.6, 0.36, C.naranja, -3, 3.4, -6);
  caja(0.3, 4.2, 9, C.hocico, -12, 0, -1.5);
  caja(0.3, 4.2, 9, C.hocico, 6, 0, -1.5);
  caja(3, 0.9, 0.3, C.hocico, -10.5, 0, 3);
  caja(9, 0.9, 0.3, C.hocico, -1.5, 0, 3);
  caja(18.6, 0.2, 0.5, C.pelaje2, -3, 4.2, -6);
  caja(0.5, 0.2, 9.4, C.pelaje2, -12, 4.2, -1.5);
  caja(0.5, 0.2, 9.4, C.pelaje2, 6, 4.2, -1.5);

  caja(2.1, 0.28, 2.1, C.pelaje2, -7.5, 0, 0);
  caja(1.9, 0.08, 1.9, C.metal, -7.5, 0.28, 0);
  caja(0.18, 1.6, 0.18, C.pelaje2, -6.3, 0, -0.85);
  const pantalla = caja(1.1, 0.62, 0.16, C.pelaje, -6.3, 1.5, -0.85);
  const rotulo = (texto: string, fondo: string, tinta: string, tam: number, ancho = 256) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = 128;
    const ctx = lienzo.getContext('2d');
    if (ctx) {
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, ancho, 128);
      ctx.fillStyle = tinta;
      ctx.font = `bold ${tam}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(texto, ancho / 2, 68);
    }
    const t = new THREE.CanvasTexture(lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    texturas.push(t);
    const m = new THREE.MeshBasicMaterial({ map: t });
    rotulos.push(m);
    return m;
  };
  const visor = malla(new THREE.PlaneGeometry(1, 0.5), rotulo('12,5 kg', '#2e1f16', '#f39900', 64), pantalla);
  visor.castShadow = false;
  visor.position.set(0, 0, 0.081);

  const SEMAFORO = [C.hoja, C.naranja, C.hoja, C.corazon, C.hoja, C.naranja];
  let n = 0;
  for (const ux of [-2.2, 1, 4.2]) {
    for (const px of [-1.35, 1.35]) caja(0.12, 3.4, 0.12, C.pelaje2, ux + px, 0, -5.2);
    for (const px of [-1.35, 1.35]) caja(0.12, 3.4, 0.12, C.pelaje2, ux + px, 0, -4.2);
    for (const nivel of [0.15, 1.2, 2.25]) {
      caja(2.8, 0.08, 1.1, C.madera, ux, nivel, -4.7);
      const huecos = ux === 1 && nivel === 1.2 ? [-0.75, 0.05] : [-0.75, 0.05, 0.8];
      for (const hx of huecos) {
        caja(0.72, 0.56, 0.7, C.carton, ux + hx, nivel + 0.08, -4.7);
        caja(0.3, 0.16, 0.02, SEMAFORO[n++ % SEMAFORO.length], ux + hx, nivel + 0.3, -4.34);
      }
    }
  }

  const arbol = (x: number, z: number, alto = 1) => {
    const g = new THREE.Group();
    caja(0.24, 0.8 * alto, 0.24, C.madera, 0, 0, 0, g);
    const copa = malla(new THREE.ConeGeometry(0.9 * alto, 2 * alto, 7), C.hoja, g);
    copa.position.y = 0.8 * alto + alto;
    const copa2 = malla(new THREE.ConeGeometry(0.7 * alto, 1.5 * alto, 7), C.hojaClara, g);
    copa2.position.y = 1.9 * alto + 0.4;
    g.position.set(x, 0, z);
    escena.add(g);
  };
  [
    [-30, -9, 1.2], [-27, -11, 0.9], [-18, -9, 1.1], [-15, 3, 0.8], [9, -9, 1.2], [11.5, -10, 0.9],
    [24, -8, 1.1], [27, -4, 1], [25, 4, 0.8], [-20, 2, 0.9], [8.5, 3.6, 0.7], [30, -10, 1.2],
  ].forEach(([x, z, a]) => arbol(x, z, a));

  caja(5, 2.6, 4, C.hocico, -24, 0, -3);
  caja(5.4, 0.2, 4.4, C.pelaje2, -24, 2.6, -3);
  for (let i = 0; i < 6; i++) {
    const tira = caja(0.86, 0.12, 1.4, i % 2 ? C.blanco : C.corazon, -26.15 + i * 0.86, 2.05, -0.4);
    tira.rotation.x = 0.35;
  }
  caja(1.2, 1.7, 0.05, C.pelaje2, -24, 0, -0.98);

  const vehiculo = (cabina: number) => {
    const g = new THREE.Group();
    caja(3.2, 0.45, 1.9, C.pelaje2, -0.3, 0.45, 0, g);
    caja(3.2, 0.5, 0.1, cabina, -0.3, 0.9, 0.9, g);
    caja(3.2, 0.5, 0.1, cabina, -0.3, 0.9, -0.9, g);
    caja(0.1, 0.5, 1.9, cabina, -1.85, 0.9, 0, g);
    caja(1.4, 1.5, 1.9, cabina, 2, 0.45, 0, g);
    caja(0.06, 0.6, 1.5, 0x9fc3d6, 2.72, 1.2, 0, g);
    rueda(1.9, 0.95, g);
    rueda(1.9, -0.95, g);
    rueda(-1.1, 0.95, g);
    rueda(-1.1, -0.95, g);
    escena.add(g);
    return g;
  };
  const camion = vehiculo(C.corazon);
  camion.position.set(-30, 0, 7.2);
  caja(0.7, 0.5, 0.6, C.hocico, -1.2, 0.9, 0.4, camion);
  const furgon = vehiculo(C.naranja);
  furgon.position.set(6, 0, 7.2);

  caja(6, 3, 5, C.hocico, 17, 0, -1.5);
  const techo = malla(new THREE.ConeGeometry(4.6, 2, 4), C.naranja, escena);
  techo.rotation.y = Math.PI / 4;
  techo.scale.set(1, 1, 0.85);
  techo.position.set(17, 4, -1.5);
  caja(1, 1.8, 0.06, C.pelaje2, 17, 0, 1.02);
  const letrero = caja(2.6, 0.62, 0.12, C.corazon, 17, 2.15, 1.06);
  const nombre = malla(new THREE.PlaneGeometry(2.5, 0.56), rotulo('Comedor', '#c02126', '#ffffff', 78, 576), letrero);
  nombre.castShadow = false;
  nombre.position.z = 0.061;
  caja(0.9, 0.8, 0.06, 0x9fc3d6, 15.3, 1.1, 1.02);
  caja(0.9, 0.8, 0.06, 0x9fc3d6, 18.7, 1.1, 1.02);

  caja(3.2, 0.12, 1.4, C.madera, 17.5, 0.8, 3.4);
  for (const [lx, lz] of [[-1.4, -0.55], [1.4, -0.55], [-1.4, 0.55], [1.4, 0.55]]) caja(0.12, 0.8, 0.12, C.pelaje2, 17.5 + lx, 0, 3.4 + lz);
  const persona = (x: number, z: number, color: number, alto = 1) => {
    const g = new THREE.Group();
    const cuerpo = malla(new THREE.CylinderGeometry(0.26 * alto, 0.32 * alto, 0.95 * alto, 12), color, g);
    cuerpo.position.y = 0.475 * alto;
    const cabeza = malla(new THREE.SphereGeometry(0.22 * alto, 16, 12), C.piel, g);
    cabeza.position.y = 0.95 * alto + 0.22 * alto;
    g.position.set(x, 0, z);
    escena.add(g);
    return g;
  };
  const gente = [
    persona(16.2, 2.2, C.hoja),
    persona(18.8, 2.2, C.corazon, 0.8),
    persona(19.6, 3.4, C.pelaje2),
    persona(16, 4.6, C.naranja, 0.75),
    persona(18.6, 4.6, 0x5a7fa8),
  ];

  const globo = new THREE.Group();
  caja(1.9, 1.2, 0.2, C.blanco, 0, 0, 0, globo);
  for (let i = 0; i < 3; i++) caja(i === 2 ? 0.8 : 1.3, 0.12, 0.05, i === 0 ? C.corazon : C.pelaje2, i === 2 ? -0.25 : 0, 0.25 + i * 0.28, 0.12, globo);
  const pico = malla(new THREE.ConeGeometry(0.22, 0.4, 4), C.blanco, globo);
  pico.rotation.z = Math.PI;
  pico.position.set(-0.4, -0.15, 0);
  globo.position.set(17, 6.2, -1.5);
  globo.scale.setScalar(0.001);
  escena.add(globo);

  const paquete = new THREE.Group();
  caja(0.72, 0.56, 0.7, C.carton, 0, 0, 0, paquete);
  caja(0.76, 0.1, 0.22, C.corazon, 0, 0.5, 0, paquete);
  caja(0.22, 0.58, 0.74, C.corazon, 0, 0, 0, paquete);
  const etiqueta = caja(0.32, 0.18, 0.02, C.hoja, 0, 0.22, 0.36, paquete);
  escena.add(paquete);

  const xCamion = (s: number) => THREE.MathUtils.lerp(-30, -9, tramo(s, 0, 0.6));
  const xFurgon = (s: number) => THREE.MathUtils.lerp(6, 22, tramo(s, 3.05, 3.7));
  const enCamion = (s: number) => v3(xCamion(s) - 0.3, 0.9, 7.2);
  const BALANZA = v3(-7.5, 0.36, 0);
  const ESTANTE = v3(1.8, 1.28, -4.7);
  const enFurgon = (s: number) => v3(xFurgon(s) - 0.3, 0.9, 7.2);
  const MESA = v3(17.5, 0.92, 3.4);
  const arco = (a: THREE.Vector3, b: THREE.Vector3, t: number, alto = 1.4) => {
    const p = a.clone().lerp(b, t);
    p.y += Math.sin(Math.PI * t) * alto;
    return p;
  };
  const posPaquete = (s: number) => {
    if (s < 0.72) return enCamion(s);
    if (s < 1) return arco(enCamion(s), BALANZA, tramo(s, 0.72, 1));
    if (s < 1.72) return BALANZA.clone();
    if (s < 2) return arco(BALANZA, ESTANTE, tramo(s, 1.72, 2), 1.8);
    if (s < 2.72) return ESTANTE.clone();
    if (s < 3.02) return arco(ESTANTE, enFurgon(s), tramo(s, 2.72, 3.02), 1.6);
    if (s < 3.72) return enFurgon(s);
    return arco(enFurgon(s), MESA, tramo(s, 3.72, 3.98), 1.6);
  };

  const pos = new THREE.Vector3();
  const mira = new THREE.Vector3();
  const desplazo = new THREE.Vector3();
  let aspecto = 1;
  const ubicarCamara = (s: number) => {
    const i = Math.min(3, Math.floor(s));
    const t = tramo(s - i, 0.55, 1);
    const a = CAMARA[i];
    const b = CAMARA[Math.min(4, i + 1)];
    pos.copy(a.pos).lerp(b.pos, t);
    mira.copy(a.mira).lerp(b.mira, t);
    const lejos = aspecto < 1.2 ? 1 + (1.2 - aspecto) * 1.1 : 1;
    desplazo.copy(pos).sub(mira).multiplyScalar(lejos);
    camara.position.copy(mira).add(desplazo);
    camara.lookAt(mira);
  };

  let objetivo = 0;
  let actual = 0;
  let activa = false;
  let cuadro = 0;
  const reloj = new THREE.Clock();

  const dibujar = () => {
    const tiempo = reloj.getElapsedTime();
    actual += (objetivo - actual) * 0.1;
    if (Math.abs(objetivo - actual) < 0.0005) actual = objetivo;
    const s = Math.min(4, actual * 4.5);

    camion.position.x = xCamion(s);
    furgon.position.x = xFurgon(s);
    paquete.position.copy(posPaquete(s));
    paquete.rotation.y = s > 0.72 && s < 1 ? Math.sin(tramo(s, 0.72, 1) * Math.PI) * 0.6 : 0;
    etiqueta.scale.setScalar(Math.max(0.001, tramo(s, 1.75, 2)));
    pantalla.scale.setScalar(0.8 + 0.2 * tramo(s, 0.95, 1.1));

    const g = tramo(s, 2.6, 2.95) * (1 - tramo(s, 3.6, 3.9));
    globo.scale.setScalar(Math.max(0.001, g));
    globo.position.y = 6.2 + Math.sin(tiempo * 2) * 0.12;
    globo.rotation.y = Math.sin(tiempo * 0.8) * 0.15;

    const fiesta = tramo(s, 3.85, 4);
    gente.forEach((p, k) => {
      p.position.y = fiesta * Math.max(0, Math.sin(tiempo * 4 + k * 1.3)) * 0.12;
    });

    ubicarCamara(s);
    renderer.render(escena, camara);
    cuadro = activa ? requestAnimationFrame(dibujar) : 0;
  };

  return {
    progreso(p) {
      objetivo = limitar(p);
    },
    tamano(ancho, alto) {
      if (!ancho || !alto) return;
      aspecto = ancho / alto;
      renderer.setSize(ancho, alto, false);
      camara.aspect = aspecto;
      camara.fov = aspecto < 1 ? 50 : 38;
      camara.updateProjectionMatrix();
      if (!activa) {
        ubicarCamara(Math.min(4, actual * 4.5));
        renderer.render(escena, camara);
      }
    },
    activa(v) {
      if (v === activa) return;
      activa = v;
      if (v && !cuadro) cuadro = requestAnimationFrame(dibujar);
      if (!v && cuadro) {
        cancelAnimationFrame(cuadro);
        cuadro = 0;
      }
    },
    destruir() {
      activa = false;
      if (cuadro) cancelAnimationFrame(cuadro);
      geometrias.forEach((g) => g.dispose());
      materiales.forEach((m) => m.dispose());
      texturas.forEach((t) => t.dispose());
      rotulos.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
