import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as clonarConEsqueleto } from 'three/examples/jsm/utils/SkeletonUtils.js';

const C = {
  base: 0x5a3b28,
  baseClara: 0x7a5136,
  pasto: 0x8dbb5e,
  pastoOscuro: 0x6fa14a,
  vereda: 0xe9e2d6,
  asfalto: 0x3b3431,
  linea: 0xf4efe6,
  piso: 0xefe9df,
  muro: 0xfbf3e4,
  muroCanto: 0x5a3b28,
  pelaje: 0x2e1f16,
  pelaje2: 0x4a3729,
  naranja: 0xf39900,
  naranjaOscuro: 0xd27d00,
  corazon: 0xc02126,
  hoja: 0x3f8f3f,
  hoja2: 0x5aa84a,
  hoja3: 0x2f7d3a,
  madera: 0x8a5a3a,
  maderaClara: 0xb98558,
  carton: 0xd2a26d,
  cartonOscuro: 0xb98a57,
  blanco: 0xffffff,
  vidrio: 0x7fa6bd,
  metal: 0xc9c3ba,
  terracota: 0xd98a5f,
  piel: [0xc68a5c, 0x9a6440, 0xe0b08a, 0x7a4b2e],
  pelo: [0x2a1b12, 0x3d2a1c, 0x14100c],
  ropa: [0x3f8f3f, 0xc02126, 0x5a7fa8, 0xf39900, 0x8a5a3a, 0x6b4f8a, 0xe0c45a],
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
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const tramo = (s: number, desde: number, hasta: number) => suave((s - desde) / (hasta - desde));

const DIRECCION = v3(1, 1.18, 1.42).normalize();
const CAMARA = [
  { mira: v3(-1, -1.5, 0.5), lejos: 96 },
  { mira: v3(-12, 1, -1.5), lejos: 24 },
  { mira: v3(-12.2, 1.6, -8), lejos: 22 },
  { mira: v3(4, 1.5, -1), lejos: 40 },
  { mira: v3(9.5, 0.8, -2.2), lejos: 19 },
];

export function crearEscena(canvas: HTMLCanvasElement): Escena {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const movil = window.innerWidth < 760;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = new RoomEnvironment();
  let mapaAmbiente = pmrem.fromScene(ambiente, 0.04).texture;
  escena.environment = mapaAmbiente;
  escena.environmentIntensity = 0.6;
  /* Luz de cielo real (HDRI de parque, Poly Haven, CC0): reflejos y sombras más creíbles */
  let vivo = true;
  new EXRLoader()
    .loadAsync('/3d/park.exr')
    .then((hdri) => {
      if (!vivo) return hdri.dispose();
      hdri.mapping = THREE.EquirectangularReflectionMapping;
      const anterior = mapaAmbiente;
      mapaAmbiente = pmrem.fromEquirectangular(hdri).texture;
      hdri.dispose();
      escena.environment = mapaAmbiente;
      escena.environmentIntensity = 0.75;
      anterior.dispose();
    })
    .catch(() => undefined);

  const camara = new THREE.PerspectiveCamera(24, 1, 1, 300);

  escena.add(new THREE.HemisphereLight(0xfff6e8, 0x8a6f58, 0.8));
  const sol = new THREE.DirectionalLight(0xffe2b8, 2.7);
  sol.position.set(-18, 34, 22);
  sol.castShadow = true;
  sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 1, far: 100 });
  sol.shadow.radius = movil ? 7 : 10;
  sol.shadow.blurSamples = movil ? 12 : 20;
  sol.shadow.bias = -0.0004;
  escena.add(sol);
  const relleno = new THREE.DirectionalLight(0xd6e4ff, 0.5);
  relleno.position.set(20, 12, -10);
  escena.add(relleno);

  /* Grano fino para que las superficies no se vean de plástico */
  const lienzoGrano = document.createElement('canvas');
  lienzoGrano.width = lienzoGrano.height = 128;
  const cg = lienzoGrano.getContext('2d');
  if (cg) {
    const img = cg.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 110 + Math.random() * 40;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    cg.putImageData(img, 0, 0);
  }
  const grano = new THREE.CanvasTexture(lienzoGrano);
  grano.wrapS = grano.wrapT = THREE.RepeatWrapping;
  grano.repeat.set(3, 3);

  const materiales = new Map<string, THREE.Material>();
  const geometrias = new Map<string, THREE.BufferGeometry>();
  const texturas: THREE.Texture[] = [];
  const mat = (color: number, extra: { plano?: boolean; brillo?: number; emisivo?: boolean } = {}) => {
    const clave = `${color}-${extra.plano ? 1 : 0}-${extra.brillo ?? 0}-${extra.emisivo ? 1 : 0}`;
    let m = materiales.get(clave);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color,
        roughness: extra.brillo ? 1 - extra.brillo : 0.62,
        bumpMap: extra.plano || extra.emisivo ? null : grano,
        bumpScale: 0.6,
        metalness: 0,
        flatShading: !!extra.plano,
        emissive: extra.emisivo ? color : 0x000000,
        emissiveIntensity: extra.emisivo ? 1.4 : 0,
      });
      materiales.set(clave, m);
    }
    return m;
  };
  const geo = <T extends THREE.BufferGeometry>(clave: string, crear: () => T) => {
    let g = geometrias.get(clave);
    if (!g) {
      g = crear();
      geometrias.set(clave, g);
    }
    return g as T;
  };
  const poner = (g: THREE.BufferGeometry, m: THREE.Material, padre: THREE.Object3D, sombra = true) => {
    const malla = new THREE.Mesh(g, m);
    malla.castShadow = sombra;
    malla.receiveShadow = true;
    padre.add(malla);
    return malla;
  };
  const bloque = (
    w: number, h: number, d: number, color: number | THREE.Material,
    x: number, y: number, z: number, padre: THREE.Object3D = escena, r = Math.min(0.3, w / 3, h / 3, d / 3),
  ) => {
    const g = geo(`b${w}|${h}|${d}|${r}`, () => (r > 0.005 ? new RoundedBoxGeometry(w, h, d, 6, r) : new THREE.BoxGeometry(w, h, d)));
    const m = poner(g, typeof color === 'number' ? mat(color) : color, padre);
    m.position.set(x, y + h / 2, z);
    return m;
  };
  const cilindro = (ra: number, rb: number, h: number, color: number, x: number, y: number, z: number, padre: THREE.Object3D = escena, lados = 24) => {
    const m = poner(geo(`c${ra}|${rb}|${h}|${lados}`, () => new THREE.CylinderGeometry(ra, rb, h, lados)), mat(color), padre);
    m.position.set(x, y + h / 2, z);
    return m;
  };
  const esfera = (r: number, color: number | THREE.Material, x: number, y: number, z: number, padre: THREE.Object3D = escena) => {
    const m = poner(geo(`e${r}`, () => new THREE.SphereGeometry(r, 28, 20)), typeof color === 'number' ? mat(color) : color, padre);
    m.position.set(x, y, z);
    return m;
  };
  const rotulo = (texto: string, fondo: string, tinta: string, tam: number, ancho = 256) => {
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho * 2;
    lienzo.height = 256;
    const ctx = lienzo.getContext('2d');
    if (ctx) {
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, lienzo.width, 256);
      ctx.fillStyle = tinta;
      ctx.font = `700 ${tam * 2}px "Archivo", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(texto, ancho, 136);
    }
    const t = new THREE.CanvasTexture(lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    texturas.push(t);
    const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
    materiales.set(`rotulo-${texto}`, m);
    return m;
  };
  const placa = (w: number, h: number, material: THREE.Material, padre: THREE.Object3D, z: number) => {
    const m = poner(geo(`p${w}|${h}`, () => new THREE.PlaneGeometry(w, h)), material, padre, false);
    m.position.z = z;
    return m;
  };

  const lienzoSombra = document.createElement('canvas');
  lienzoSombra.width = lienzoSombra.height = 128;
  const cs = lienzoSombra.getContext('2d');
  if (cs) {
    const grad = cs.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(46,31,22,0.55)');
    grad.addColorStop(0.45, 'rgba(46,31,22,0.28)');
    grad.addColorStop(1, 'rgba(46,31,22,0)');
    cs.fillStyle = grad;
    cs.fillRect(0, 0, 128, 128);
  }
  const texSombra = new THREE.CanvasTexture(lienzoSombra);
  texturas.push(texSombra);
  const matSombra = new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false, toneMapped: false });
  materiales.set('sombra-suave', matSombra);
  const sombraSuave = (w: number, d: number, x: number, z: number, padre: THREE.Object3D = escena, y = 0.075, fuerza = 1) => {
    const m = new THREE.Mesh(geo('plano-sombra', () => new THREE.PlaneGeometry(1, 1)), fuerza === 1 ? matSombra : matSombra.clone());
    if (fuerza !== 1) {
      (m.material as THREE.MeshBasicMaterial).opacity = fuerza;
      materiales.set(`sombra-${materiales.size}`, m.material as THREE.Material);
    }
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, d, 1);
    m.position.set(x, y, z);
    m.renderOrder = 1;
    padre.add(m);
    return m;
  };

  /* Base del diorama, como una isla de esquinas redondas */
  const isla = (w: number, d: number, r: number, alto: number, color: number, y: number, bisel: number) => {
    const forma = new THREE.Shape();
    const x0 = -w / 2;
    const z0 = -d / 2;
    forma.moveTo(x0 + r, z0);
    forma.lineTo(x0 + w - r, z0);
    forma.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + r);
    forma.lineTo(x0 + w, z0 + d - r);
    forma.quadraticCurveTo(x0 + w, z0 + d, x0 + w - r, z0 + d);
    forma.lineTo(x0 + r, z0 + d);
    forma.quadraticCurveTo(x0, z0 + d, x0, z0 + d - r);
    forma.lineTo(x0, z0 + r);
    forma.quadraticCurveTo(x0, z0, x0 + r, z0);
    const g = geo(`isla${w}|${d}|${r}|${alto}`, () => {
      const e = new THREE.ExtrudeGeometry(forma, { depth: alto, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 4, curveSegments: 18 });
      e.rotateX(Math.PI / 2);
      return e;
    });
    const m = poner(g, mat(color), escena);
    m.position.y = y;
    return m;
  };
  isla(45.4, 25.4, 3, 1.4, C.base, -0.3, 0.22);
  isla(45.2, 25.2, 2.9, 0.1, C.pasto, -0.04, 0.06);
  bloque(42, 0.06, 5.2, C.asfalto, 0, 0, 8.3, escena, 0.02);
  for (let x = -19.2; x < 20; x += 3.2) bloque(1.6, 0.02, 0.18, C.linea, x, 0.06, 8.3, escena, 0.005);
  bloque(42, 0.14, 1.6, C.vereda, 0, 0, 4.9, escena, 0.06);
  bloque(40, 0.14, 1, C.vereda, 0, 0, 11.4, escena, 0.06);

  /* Árboles y arbustos */
  const copa = (r: number) =>
    geo(`copa${r}`, () => {
      const g = new THREE.SphereGeometry(r, 28, 20);
      g.scale(1, 0.78, 1);
      return g;
    });
  const pino = (x: number, z: number, a = 1) => {
    const g = new THREE.Group();
    cilindro(0.13, 0.19, 0.9, C.madera, 0, 0, 0, g, 14);
    const tonos = [C.hoja3, C.hoja, C.hoja2];
    [1.35, 1.05, 0.72].forEach((r, i) => {
      const cono = poner(
        geo(`pinoR${r}`, () => {
          const perfil = [new THREE.Vector2(0, 0), new THREE.Vector2(r, 0.05), new THREE.Vector2(r * 0.92, 0.22), new THREE.Vector2(r * 0.18, 1.35), new THREE.Vector2(0, 1.45)];
          return new THREE.LatheGeometry(perfil, 28);
        }),
        mat(tonos[i]),
        g,
      );
      cono.position.y = 0.85 + i * 0.78;
    });
    g.scale.setScalar(a);
    g.position.set(x, 0, z);
    escena.add(g);
    sombraSuave(3.4 * a, 3.4 * a, x, z);
  };
  const arbol = (x: number, z: number, a = 1) => {
    const g = new THREE.Group();
    cilindro(0.14, 0.2, 1.3, C.madera, 0, 0, 0, g, 14);
    [[0, 1.9, 0, 1, C.hoja], [0.55, 1.6, 0.3, 0.7, C.hoja2], [-0.5, 1.7, -0.2, 0.75, C.hoja3], [0.1, 2.45, -0.1, 0.62, C.hoja2]].forEach(([px, py, pz, r, c]) => {
      const b = poner(copa(r), mat(c), g);
      b.position.set(px, py, pz);
    });
    g.scale.setScalar(a);
    g.position.set(x, 0, z);
    escena.add(g);
    sombraSuave(3.2 * a, 3.2 * a, x, z);
  };
  const arbusto = (x: number, z: number, a = 1, color = C.hoja2) => {
    const g = new THREE.Group();
    [[0, 0.32, 0, 0.55], [0.42, 0.24, 0.12, 0.38], [-0.38, 0.22, -0.08, 0.4]].forEach(([px, py, pz, r]) => {
      const b = poner(copa(r), mat(color), g);
      b.position.set(px, py, pz);
    });
    g.scale.setScalar(a);
    g.position.set(x, 0.06, z);
    escena.add(g);
    sombraSuave(2 * a, 1.6 * a, x, z);
  };
  [
    [-21, -10, 1.05], [-21.3, -4, 1], [21, -10, 1], [21.2, 2.4, 1.1], [-0.4, -11, 0.85],
  ].forEach(([x, z, a]) => pino(x, z, a));
  [
    [-21.3, 2.4, 0.95], [21.2, -3.6, 0.9], [0.5, 2.3, 0.7],
  ].forEach(([x, z, a]) => arbol(x, z, a));
  [
    [-19, 3.6, 0.8], [-17.6, 3.7, 0.6], [-2, 3.7, 0.7], [2.4, 3.6, 0.8], [19.4, 3.6, 0.7], [12, 3.7, 0.6, C.hoja],
    [-21.5, 6.2, 0.7], [21.4, 6, 0.8, C.hoja],
  ].forEach(([x, z, a, c]) => arbusto(x, z, a, c ?? C.hoja2));

  /* Almacén del banco, con corte para ver adentro */
  sombraSuave(22, 17, -11, -3.4, escena, 0.06);
  sombraSuave(23, 17, 10.5, -3.4, escena, 0.06);
  bloque(18.4, 0.12, 13.4, C.piso, -11, 0, -3.5, escena, 0.06);
  sombraSuave(18, 2.2, -11, -9.4, escena, 0.19, 0.8);
  sombraSuave(2.2, 13, -19.4, -3.5, escena, 0.19, 0.7);
  bloque(18.4, 4.4, 0.45, C.muro, -11, 0, -10.2);
  bloque(0.45, 4.4, 13.4, C.muro, -20.2, 0, -3.5);
  bloque(0.45, 4.4, 13.4, C.muro, -1.8, 0, -3.5);
  bloque(18.4, 0.3, 0.2, C.naranja, -11, 3.35, -9.9, escena, 0.03);
  bloque(18.9, 0.22, 0.6, C.muroCanto, -11, 4.4, -10.2, escena, 0.06);
  bloque(0.6, 0.22, 13.9, C.muroCanto, -20.2, 4.4, -3.5, escena, 0.06);
  bloque(0.6, 0.22, 13.9, C.muroCanto, -1.8, 4.4, -3.5, escena, 0.06);
  bloque(4.6, 1.1, 0.45, C.muro, -17.9, 0, 3);
  bloque(7.2, 1.1, 0.45, C.muro, -5.4, 0, 3);
  bloque(4.8, 0.18, 0.6, C.muroCanto, -17.9, 1.1, 3, escena, 0.05);
  bloque(7.4, 0.18, 0.6, C.muroCanto, -5.4, 1.1, 3, escena, 0.05);
  const letreroBab = bloque(5, 0.85, 0.16, C.corazon, -11, 3.42, -9.85, escena, 0.06);
  placa(4.8, 0.76, rotulo('Banco de Alimentos', '#c02126', '#ffffff', 30, 300), letreroBab, 0.081);

  /* Balanza */
  bloque(2.2, 0.26, 2.2, C.pelaje2, -12, 0.12, -1.5, escena, 0.08);
  bloque(2, 0.08, 2, C.metal, -12, 0.38, -1.5, escena, 0.03);
  cilindro(0.08, 0.08, 1.7, C.pelaje2, -10.8, 0.12, -2.4, escena, 10);
  const pantalla = bloque(1.2, 0.7, 0.18, C.pelaje, -10.8, 1.7, -2.4, escena, 0.06);
  placa(1.05, 0.55, rotulo('12,5 kg', '#2e1f16', '#f39900', 64), pantalla, 0.091);

  /* Estantes con lotes y su semáforo */
  const SEMAFORO = [C.hoja, C.naranja, C.hoja, C.corazon, C.hoja, C.hoja, C.naranja, C.hoja];
  let n = 0;
  const caja = (x: number, y: number, z: number, etiqueta: number, padre: THREE.Object3D = escena, ancho = 0.74) => {
    bloque(ancho, 0.56, 0.68, n % 3 === 1 ? C.cartonOscuro : C.carton, x, y, z, padre, 0.14);
    bloque(ancho + 0.02, 0.05, 0.12, C.cartonOscuro, x, y + 0.5, z, padre, 0.02);
    bloque(0.28, 0.16, 0.02, etiqueta, x, y + 0.26, z + 0.345, padre, 0.01);
  };
  const SLOT_LIBRE = { x: -12.5, y: 1.33, z: -8.9 };
  for (const ux of [-18, -15.25, -12.5, -9.75, -7]) {
    for (const px of [-1.2, 1.2]) for (const pz of [-9.4, -8.4]) bloque(0.1, 3, 0.1, C.madera, ux + px, 0.12, pz, escena, 0.03);
    for (const nivel of [0.3, 1.25, 2.2]) {
      bloque(2.5, 0.08, 1.1, C.maderaClara, ux, nivel, -8.9, escena, 0.02);
      const huecos = ux === -12.5 && nivel === 1.25 ? [-0.8, 0] : [-0.8, 0, 0.8];
      for (const hx of huecos) {
        if ((n + ux) % 5 === 0 && nivel === 2.2) {
          const saco = poner(geo('saco', () => new THREE.CapsuleGeometry(0.28, 0.4, 4, 10)), mat(0xeadfc8), escena);
          saco.rotation.z = Math.PI / 2;
          saco.scale.set(1, 1, 0.8);
          saco.position.set(ux + hx, nivel + 0.36, -8.9);
          n++;
        } else caja(ux + hx, nivel + 0.08, -8.9, SEMAFORO[n++ % SEMAFORO.length]);
      }
    }
  }

  /* Tarimas y montacargas */
  const tarima = (x: number, z: number, cajas: number) => {
    bloque(1.6, 0.16, 1.4, C.maderaClara, x, 0.12, z, escena, 0.03);
    sombraSuave(2.4, 2.2, x, z, escena, 0.19, 0.9);
    for (let i = 0; i < cajas; i++) caja(x - 0.4 + (i % 2) * 0.8, 0.28 + Math.floor(i / 2) * 0.58, z, C.hoja);
  };
  tarima(-17.5, 0.6, 4);
  tarima(-15.6, 0.6, 3);
  tarima(-4.4, -6.5, 2);
  const montacargas = new THREE.Group();
  bloque(1.4, 0.7, 1, C.naranja, 0, 0.25, 0, montacargas, 0.3);
  bloque(0.9, 0.06, 0.9, C.pelaje, -0.1, 1.5, 0, montacargas, 0.02);
  for (const z of [-0.38, 0.38]) bloque(0.06, 1.2, 0.06, C.pelaje, 0.22, 0.95, z, montacargas, 0.01);
  for (const z of [-0.38, 0.38]) bloque(0.06, 1.6, 0.08, C.pelaje2, 0.78, 0.1, z, montacargas, 0.01);
  for (const z of [-0.25, 0.25]) bloque(0.9, 0.05, 0.12, C.metal, 1.2, 0.12, z, montacargas, 0.01);
  bloque(0.35, 0.4, 0.6, C.pelaje2, -0.35, 0.95, 0, montacargas, 0.08);
  for (const [x, z] of [[-0.45, 0.52], [0.45, 0.52], [-0.45, -0.52], [0.45, -0.52]]) {
    const r = cilindro(0.24, 0.24, 0.16, C.pelaje, 0, 0, 0, montacargas, 14);
    r.rotation.x = Math.PI / 2;
    r.position.set(x, 0.24, z);
  }
  sombraSuave(2.6, 2, 0.2, 0, montacargas, 0.01);
  montacargas.position.set(-6.5, 0.12, -0.5);
  montacargas.rotation.y = -0.6;
  escena.add(montacargas);

  /* Personas: trabajadores y comensales modelados y animados en Blender (public/3d/trabajador.glb) */
  type Accion = 'Quieto' | 'Caminar' | 'Cargar' | 'Comer' | 'Celebrar';
  interface Persona {
    grupo: THREE.Group;
    i: number;
    alto: number;
    sentada: boolean;
    chaleco: boolean;
    cocina: boolean;
    accion: Accion;
    mezclador?: THREE.AnimationMixer;
    acciones?: Partial<Record<Accion, THREE.AnimationAction>>;
    actual?: Accion;
  }
  const personas: Persona[] = [];
  const persona = (
    x: number, z: number, i: number,
    opciones: { alto?: number; sentada?: boolean; chaleco?: boolean; giro?: number; cocina?: boolean; accion?: Accion } = {},
  ) => {
    const { alto = 1, sentada = false, chaleco = false, giro = 0, cocina = false } = opciones;
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    /* El modelo mira hacia +Z; el resto de la escena asume +X como frente */
    g.rotation.y = giro + Math.PI / 2;
    if (!sentada) sombraSuave(0.9, 0.9, 0, 0, g, 0.01, 0.9);
    escena.add(g);
    personas.push({ grupo: g, i, alto, sentada, chaleco, cocina, accion: opciones.accion ?? (sentada ? 'Comer' : 'Quieto') });
    return g;
  };
  const vestir = (p: Persona, modelo: THREE.Object3D) => {
    const piel = C.piel[p.i % C.piel.length];
    const camisa = p.cocina ? 0xf6f2ea : C.ropa[p.i % C.ropa.length];
    const pantalon = [0x2d3a4f, 0x4a3729, 0x3b4a3a, 0x24242a][p.i % 4];
    modelo.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      const base = m.material as THREE.MeshStandardMaterial;
      const nombre = base.name;
      if (nombre === 'casco') m.visible = p.chaleco;
      if (nombre === 'chaleco' || nombre === 'reflectivo') m.visible = p.chaleco || p.cocina;
      const color: Record<string, number> = { piel, camisa, pantalon, cabello: C.pelo[p.i % C.pelo.length] };
      if (p.cocina && nombre === 'chaleco') color.chaleco = 0xffffff;
      if (p.cocina && nombre === 'reflectivo') color.reflectivo = 0xffffff;
      if (color[nombre] !== undefined) {
        const clave = `persona-${nombre}-${color[nombre]}`;
        let nuevo = materiales.get(clave) as THREE.MeshStandardMaterial | undefined;
        if (!nuevo) {
          nuevo = base.clone();
          nuevo.color.setHex(color[nombre]);
          materiales.set(clave, nuevo);
        }
        m.material = nuevo;
      } else materiales.set(`persona-${nombre}`, base);
    });
  };
  new GLTFLoader()
    .loadAsync('/3d/trabajador.glb')
    .then((gltf) => {
      if (!vivo) return;
      const clips = Object.fromEntries(gltf.animations.map((c) => [c.name, c])) as Record<string, THREE.AnimationClip>;
      personas.forEach((p, k) => {
        const modelo = clonarConEsqueleto(gltf.scene);
        modelo.scale.setScalar(0.86 * p.alto);
        vestir(p, modelo);
        p.grupo.add(modelo);
        p.mezclador = new THREE.AnimationMixer(modelo);
        p.acciones = {};
        for (const nombre of ['Quieto', 'Caminar', 'Cargar', 'Comer', 'Celebrar'] as Accion[]) {
          if (clips[nombre]) p.acciones[nombre] = p.mezclador.clipAction(clips[nombre]);
        }
        const a = p.acciones[p.accion];
        if (a) {
          a.play();
          a.time = (k * 0.37) % a.getClip().duration;
          p.actual = p.accion;
        }
      });
      if (!activa) renderer.render(escena, camara);
    })
    .catch(() => undefined);
  const cambiarAccion = (p: Persona, nueva: Accion) => {
    if (!p.acciones || p.actual === nueva) return;
    const desde = p.actual ? p.acciones[p.actual] : undefined;
    const hacia = p.acciones[nueva];
    if (!hacia) return;
    hacia.reset().play();
    if (desde) hacia.crossFadeFrom(desde, 0.35, false);
    p.actual = nueva;
  };
  persona(-13.6, -0.6, 2, { chaleco: true, giro: 0.6 });
  /* Un trabajador que lleva cajas de la tarima al estante, de ida y vuelta */
  const cargador = persona(-16, -4, 3, { chaleco: true, accion: 'Cargar' });
  const cajaCargada = new THREE.Group();
  caja(0, 0, 0, C.hoja, cajaCargada, 0.6);
  cajaCargada.scale.setScalar(0.62);
  cajaCargada.position.set(0, 0.74, 0.34);
  cargador.add(cajaCargada);
  persona(-9.2, -7, 5, { chaleco: true, giro: Math.PI });
  persona(-16.6, 2, 0, { chaleco: true, giro: -0.4 });

  /* Comedor con techo a dos aguas y cocina */
  bloque(19.4, 0.12, 13.4, C.terracota, 10.5, 0, -3.5, escena, 0.06);
  sombraSuave(19, 2.2, 10.5, -9.4, escena, 0.19, 0.8);
  sombraSuave(2.2, 13, 19.4, -3.5, escena, 0.19, 0.7);
  bloque(19.4, 3.4, 0.45, C.muro, 10.5, 0, -10.2);
  bloque(0.45, 3.4, 13.4, C.muro, 20.2, 0, -3.5);
  bloque(0.45, 3.4, 13.4, C.muro, 0.8, 0, -3.5);
  bloque(7, 1.1, 0.45, C.muro, 4.3, 0, 3);
  bloque(9, 1.1, 0.45, C.muro, 15.7, 0, 3);
  bloque(7.2, 0.18, 0.6, C.muroCanto, 4.3, 1.1, 3, escena, 0.05);
  bloque(9.2, 0.18, 0.6, C.muroCanto, 15.7, 1.1, 3, escena, 0.05);
  for (const [x, w] of [[4.3, 7], [15.7, 9]]) bloque(w - 0.6, 0.5, 0.06, C.vidrio, x, 1.28, 3, escena, 0.02);
  for (const lado of [-1, 1]) {
    const agua = bloque(20.4, 0.24, 4, C.naranja, 10.5, 0, 0, escena, 0.06);
    agua.position.set(10.5, 4.25 + 0.6, -7.6 + lado * 1.85);
    agua.rotation.x = lado * 0.48;
    for (let i = -9.3; i <= 9.4; i += 1.55) {
      const teja = poner(geo('teja', () => new THREE.CapsuleGeometry(0.07, 3.8, 4, 10)), mat(C.naranjaOscuro), agua);
      teja.rotation.x = Math.PI / 2;
      teja.position.set(i, 0.14, 0);
    }
  }
  bloque(20.6, 0.3, 0.35, C.muroCanto, 10.5, 5.55, -7.6, escena, 0.08);
  bloque(10, 0.95, 1.2, C.muro, 8, 0.12, -9.2, escena, 0.06);
  bloque(10.2, 0.08, 1.3, C.metal, 8, 1.07, -9.2, escena, 0.03);
  for (const x of [4.5, 6.5, 8.5, 10.5]) cilindro(0.32, 0.28, 0.42, 0x8f8f8f, x, 1.15, -9.2, escena, 16);
  bloque(3, 0.12, 0.5, C.madera, 15, 2, -9.85, escena, 0.03);
  for (const x of [14, 15, 16]) cilindro(0.18, 0.18, 0.4, C.maderaClara, x, 2.12, -9.85, escena, 12);
  const letrero = bloque(4.2, 0.9, 0.16, C.corazon, 10.5, 1.65, 3.2, escena, 0.06);
  placa(4, 0.8, rotulo('Comedor', '#c02126', '#ffffff', 64, 300), letrero, 0.081);
  cilindro(0.08, 0.08, 1.6, C.pelaje2, 8.6, 0.12, 3.2, escena, 8);
  cilindro(0.08, 0.08, 1.6, C.pelaje2, 12.4, 0.12, 3.2, escena, 8);

  const MESAS = [
    { x: 5, z: -4.5 },
    { x: 10.5, z: -4.5 },
    { x: 16, z: -4.5 },
    { x: 9.5, z: -1.2 },
  ];
  let k = 3;
  MESAS.forEach((m, j) => {
    bloque(3.4, 0.1, 1.3, C.maderaClara, m.x, 0.95, m.z, escena, 0.04);
    sombraSuave(4.6, 3.6, m.x, m.z, escena, 0.19, 0.85);
    for (const [lx, lz] of [[-1.5, -0.5], [1.5, -0.5], [-1.5, 0.5], [1.5, 0.5]]) bloque(0.1, 0.83, 0.1, C.madera, m.x + lx, 0.12, m.z + lz, escena, 0.02);
    for (const lz of [-1, 1]) bloque(3.2, 0.1, 0.45, C.madera, m.x, 0.5, m.z + lz, escena, 0.03);
    const sentados = j === 3 ? [-1.1, 1.1] : [-1.1, 0, 1.1];
    for (const lz of [-1, 1]) {
      for (const sx of sentados) {
        if (j === 3 && lz === 1) continue;
        persona(m.x + sx, m.z + lz * 1.05, k++, { sentada: true, alto: k % 4 === 0 ? 0.78 : 1, giro: lz > 0 ? Math.PI / 2 : -Math.PI / 2 });
        cilindro(0.2, 0.16, 0.05, C.blanco, m.x + sx, 1.05, m.z + lz * 0.35, escena, 16);
      }
    }
  });
  const gente = [
    persona(7.6, 0.4, 1, { giro: 2.2 }),
    persona(12.4, 0.2, 6, { alto: 0.75, giro: 0.6 }),
    persona(9.2, -8, 4, { giro: Math.PI / 2, cocina: true }),
  ];

  /* Guirnalda de luces */
  const curva = new THREE.CatmullRomCurve3([v3(1, 3, 3.6), v3(5.5, 2.4, 3.8), v3(10.5, 3, 3.7), v3(15.5, 2.4, 3.8), v3(20, 3, 3.6)]);
  const cable = poner(geo('cable', () => new THREE.TubeGeometry(curva, 60, 0.02, 4, false)), mat(C.pelaje), escena, false);
  cable.castShadow = false;
  for (let i = 1; i < 24; i++) {
    const p = curva.getPoint(i / 24);
    esfera(0.08, mat(0xffd27a, { emisivo: true }), p.x, p.y - 0.1, p.z, escena).castShadow = false;
  }

  /* Vehículos */
  const vehiculo = (cabina: number, carga: number | null) => {
    const g = new THREE.Group();
    bloque(4.6, 0.3, 1.8, C.pelaje, -0.1, 0.42, 0, g, 0.14);
    bloque(1.5, 1.45, 1.9, cabina, 1.65, 0.6, 0, g, 0.48);
    bloque(0.08, 0.6, 1.5, C.vidrio, 2.38, 1.3, 0, g, 0.02);
    for (const z of [-0.96, 0.96]) bloque(0.8, 0.5, 0.04, C.vidrio, 1.7, 1.3, z, g, 0.01);
    for (const z of [-0.65, 0.65]) esfera(0.1, mat(0xffe7a3, { emisivo: true }), 2.42, 0.9, z, g);
    if (carga !== null) {
      bloque(2.9, 1.9, 2, carga, -0.75, 0.62, 0, g, 0.4);
      bloque(2.86, 0.3, 2.04, C.corazon, -0.75, 1.5, 0, g, 0.14);
    } else {
      bloque(2.9, 0.12, 1.9, C.pelaje2, -0.75, 0.72, 0, g, 0.04);
      for (const z of [-0.92, 0.92]) bloque(2.9, 0.5, 0.08, cabina, -0.75, 0.84, z, g, 0.03);
      bloque(0.08, 0.5, 1.9, cabina, -2.16, 0.84, 0, g, 0.03);
    }
    sombraSuave(6, 3.2, 0, 0, g, 0.03);
    for (const [x, z] of [[1.55, 0.92], [1.55, -0.92], [-1.25, 0.92], [-1.25, -0.92]]) {
      const llanta = cilindro(0.42, 0.42, 0.32, C.pelaje, 0, 0, 0, g, 28);
      llanta.rotation.x = Math.PI / 2;
      llanta.position.set(x, 0.42, z);
      const tapa = cilindro(0.2, 0.2, 0.34, C.metal, 0, 0, 0, g, 16);
      tapa.rotation.x = Math.PI / 2;
      tapa.position.set(x, 0.42, z);
    }
    escena.add(g);
    return g;
  };
  const camion = vehiculo(C.corazon, C.blanco);
  camion.position.set(-30, 0.06, 7.2);
  const furgon = vehiculo(C.naranja, null);
  furgon.position.set(-3.5, 0.06, 9.4);

  /* Globo del pedido */
  const globo = new THREE.Group();
  bloque(2.2, 1.4, 0.24, C.blanco, 0, 0, 0, globo, 0.12);
  [0.95, 0.95, 0.6].forEach((w, i) => bloque(w, 0.13, 0.05, i === 0 ? C.corazon : C.pelaje2, -0.4 + w / 2 - 0.1, 0.32 + i * 0.3, 0.13, globo, 0.03));
  for (let i = 0; i < 3; i++) bloque(0.18, 0.18, 0.05, C.hoja, 0.65, 0.3 + i * 0.3, 0.13, globo, 0.04);
  const pico = poner(geo('pico', () => new THREE.ConeGeometry(0.25, 0.45, 24)), mat(C.blanco), globo);
  pico.rotation.z = Math.PI;
  pico.position.set(-0.5, -0.15, 0);
  globo.position.set(10.5, 7.5, -4);
  globo.scale.setScalar(0.001);
  escena.add(globo);

  /* La caja que hace el viaje */
  const paquete = new THREE.Group();
  bloque(0.8, 0.6, 0.72, C.carton, 0, 0, 0, paquete, 0.16);
  bloque(0.82, 0.62, 0.2, C.corazon, 0, 0, 0, paquete, 0.09);
  bloque(0.2, 0.62, 0.74, C.corazon, 0, 0, 0, paquete, 0.09);
  const etiqueta = bloque(0.28, 0.16, 0.02, C.hoja, 0.24, 0.24, 0.37, paquete, 0.01);
  escena.add(paquete);
  const brillo = new THREE.PointLight(0xffc46b, 0, 3.5, 2);
  brillo.position.y = 1.2;
  paquete.add(brillo);

  const xCamion = (s: number) => THREE.MathUtils.lerp(-30, -11, tramo(s, 0, 0.62));
  const xFurgon = (s: number) => THREE.MathUtils.lerp(-3.5, 8.2, tramo(s, 3.05, 3.7));
  const enCamion = (s: number) => v3(xCamion(s) - 2.5, 0.62, 7.2);
  const BALANZA = v3(-12, 0.46, -1.5);
  const ESTANTE = v3(SLOT_LIBRE.x + 0.8, SLOT_LIBRE.y, SLOT_LIBRE.z);
  const enFurgon = (s: number) => v3(xFurgon(s) - 0.75, 0.84, 9.4);
  const MESA = v3(9.5, 1.05, -1.2);
  const arco = (a: THREE.Vector3, b: THREE.Vector3, t: number, alto = 1.6) => {
    const p = a.clone().lerp(b, t);
    p.y += Math.sin(Math.PI * t) * alto;
    return p;
  };
  const posPaquete = (s: number) => {
    if (s < 0.7) return enCamion(s);
    if (s < 1) return arco(enCamion(s), BALANZA, tramo(s, 0.7, 1), 1.2);
    if (s < 1.7) return BALANZA.clone();
    if (s < 2) return arco(BALANZA, ESTANTE, tramo(s, 1.7, 2), 2);
    if (s < 2.7) return ESTANTE.clone();
    if (s < 3.02) return arco(ESTANTE, enFurgon(s), tramo(s, 2.7, 3.02), 2.6);
    if (s < 3.72) return enFurgon(s);
    return arco(enFurgon(s), MESA, tramo(s, 3.72, 3.98), 2.4);
  };

  const mira = new THREE.Vector3();
  let aspecto = 1;
  const ubicarCamara = (s: number) => {
    const i = Math.min(3, Math.floor(s));
    const t = tramo(s - i, 0.5, 1);
    const a = CAMARA[i];
    const b = CAMARA[Math.min(4, i + 1)];
    mira.copy(a.mira).lerp(b.mira, t);
    let lejos = THREE.MathUtils.lerp(a.lejos, b.lejos, t);
    if (aspecto < 1.35) lejos *= 1 + (1.35 - aspecto) * 1.05;
    camara.position.copy(mira).addScaledVector(DIRECCION, lejos);
    camara.lookAt(mira);
  };

  let objetivo = 0;
  let actual = 0;
  let activa = false;
  let cuadro = 0;
  const reloj = new THREE.Clock();

  let ultimo = 0;
  const dibujar = () => {
    const tiempo = reloj.getElapsedTime();
    const delta = Math.min(0.05, tiempo - ultimo);
    ultimo = tiempo;
    for (const p of personas) p.mezclador?.update(delta);
    /* El cargador va y vuelve entre la tarima y los estantes */
    {
      const ciclo = (tiempo / 9) % 1;
      const ida = ciclo < 0.5;
      const t = suave(ida ? ciclo * 2 : (1 - ciclo) * 2);
      cargador.position.z = THREE.MathUtils.lerp(0.4, -6.9, t);
      const meta = ida ? Math.PI : 0;
      cargador.rotation.y += (meta - cargador.rotation.y) * 0.12;
      cajaCargada.visible = ida;
      const pc = personas.find((x) => x.grupo === cargador);
      if (pc) cambiarAccion(pc, ida ? 'Cargar' : 'Caminar');
    }
    actual += (objetivo - actual) * 0.08;
    if (Math.abs(objetivo - actual) < 0.0004) actual = objetivo;
    const s = Math.min(4, actual * 4.5);

    camion.position.x = xCamion(s);
    furgon.position.x = xFurgon(s);
    paquete.position.copy(posPaquete(s));
    paquete.scale.setScalar(Math.max(0.001, tramo(s, 0.6, 0.72)));
    const vuelo = (a: number, b: number) => Math.sin(tramo(s, a, b) * Math.PI);
    paquete.rotation.y = vuelo(0.7, 1) * 0.8 + vuelo(1.7, 2) * -0.6 + vuelo(2.7, 3.02) * 0.7 + vuelo(3.72, 3.98) * -0.5;
    etiqueta.scale.setScalar(Math.max(0.001, tramo(s, 1.72, 2)));
    pantalla.scale.setScalar(0.85 + 0.15 * tramo(s, 0.95, 1.1));
    brillo.intensity = 6 * Math.max(vuelo(0.7, 1), vuelo(1.7, 2), vuelo(2.7, 3.02), vuelo(3.72, 3.98));

    const g = tramo(s, 2.55, 2.9) * (1 - tramo(s, 3.65, 3.95));
    globo.scale.setScalar(Math.max(0.001, g));
    globo.position.y = 7.5 + Math.sin(tiempo * 2) * 0.15;
    globo.rotation.y = Math.sin(tiempo * 0.8) * 0.12;

    const fiesta = tramo(s, 3.85, 4);
    gente.forEach((g) => {
      const p = personas.find((x) => x.grupo === g);
      if (p && !p.cocina) cambiarAccion(p, fiesta > 0.5 ? 'Celebrar' : 'Quieto');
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
      camara.fov = aspecto < 1 ? 30 : 24;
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
      vivo = false;
      activa = false;
      grano.dispose();
      if (cuadro) cancelAnimationFrame(cuadro);
      geometrias.forEach((g) => g.dispose());
      materiales.forEach((m) => m.dispose());
      texturas.forEach((t) => t.dispose());
      mapaAmbiente.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
