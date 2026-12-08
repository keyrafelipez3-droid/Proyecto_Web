import * as THREE from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/*
 * Canasta de alimentos en 3D para la portada.
 * Todo es de formas orgánicas (nada de cajas): canasta de mimbre con un aguayo, frutas, pan, leche y paltas.
 * Iluminación con un HDRI de estudio (Poly Haven, CC0) y paltas de las muestras glTF de Khronos (CC0).
 */

export interface EscenaCanasta {
  tamano(ancho: number, alto: number): void;
  activa(v: boolean): void;
  puntero(x: number, y: number): void;
  destruir(): void;
}

const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const salidaRebote = (t: number) => {
  const x = limitar(t);
  const c = 1.70158 * 0.55;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

/* Ruido de valor simple, suficiente para poros, granos y vetas */
function crearRuido(semilla = 1) {
  let s = semilla;
  const azar = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const tabla = Array.from({ length: 256 }, azar);
  const p = (i: number) => tabla[((i % 256) + 256) % 256];
  return (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const h = (a: number, b: number) => p(a + p(b) * 255);
    const a = h(xi, yi);
    const b = h(xi + 1, yi);
    const c = h(xi, yi + 1);
    const d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

export async function crearEscenaCanasta(canvas: HTMLCanvasElement, opciones: { quieta: boolean }): Promise<EscenaCanasta> {
  const movil = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camara.position.set(0, 2.5, 7.4);
  const mira = new THREE.Vector3(0, 0.75, 0);
  camara.lookAt(mira);

  const desechables: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T) => {
    desechables.push(x);
    return x;
  };

  /* Luz: HDRI de estudio + una luz principal cálida con sombra suave */
  const pmrem = guardar(new THREE.PMREMGenerator(renderer));
  const [hdri, palta] = await Promise.all([
    new EXRLoader().loadAsync('/3d/studio.exr').catch(() => null),
    new GLTFLoader().loadAsync('/3d/aguacate.glb').catch(() => null),
  ]);
  if (hdri) {
    hdri.mapping = THREE.EquirectangularReflectionMapping;
    escena.environment = guardar(pmrem.fromEquirectangular(hdri).texture);
    escena.environmentIntensity = 0.85;
    hdri.dispose();
  }
  escena.add(new THREE.HemisphereLight(0xfff3e0, 0x6b4a33, hdri ? 0.35 : 1.1));
  const sol = new THREE.DirectionalLight(0xffe6c4, 2.4);
  sol.position.set(-3.5, 6, 4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  sol.shadow.radius = 6;
  sol.shadow.bias = -0.0006;
  sol.shadow.normalBias = 0.02;
  escena.add(sol);
  const contra = new THREE.DirectionalLight(0xc9dcff, 0.9);
  contra.position.set(4, 3, -4);
  escena.add(contra);

  /* Texturas pintadas en canvas */
  const textura = (ancho: number, alto: number, pintar: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, color = true) => {
    const c = document.createElement('canvas');
    c.width = ancho;
    c.height = alto;
    const ctx = c.getContext('2d');
    if (ctx) pintar(ctx, ancho, alto);
    const t = guardar(new THREE.CanvasTexture(c));
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const ruido = crearRuido(7);
  const mapaRuido = (escala: number, contraste = 1) =>
    textura(
      256,
      256,
      (ctx, w, h) => {
        const img = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) {
            const n = ruido(x / escala, y / escala) * 0.6 + ruido(x / (escala / 3), y / (escala / 3)) * 0.4;
            const v = Math.round(limitar(0.5 + (n - 0.5) * contraste) * 255);
            const i = (y * w + x) * 4;
            img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
            img.data[i + 3] = 255;
          }
        ctx.putImageData(img, 0, 0);
      },
      false,
    );

  const mimbre = textura(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b98a52';
    ctx.fillRect(0, 0, w, h);
    const filas = 8;
    const cols = 16;
    const fh = h / filas;
    const cw = w / cols;
    for (let f = 0; f < filas; f++) {
      for (let k = 0; k < cols; k++) {
        const x = k * cw;
        const y = f * fh;
        const encima = (f + k) % 2 === 0;
        const g = ctx.createLinearGradient(x, y, x, y + fh);
        const base = encima ? [214, 170, 110] : [168, 122, 70];
        g.addColorStop(0, `rgb(${base.map((v) => v - 40).join(',')})`);
        g.addColorStop(0.5, `rgb(${base.join(',')})`);
        g.addColorStop(1, `rgb(${base.map((v) => v - 50).join(',')})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 2, cw - 2, fh - 4, fh / 2.2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(90,58,30,0.35)';
        ctx.lineWidth = 1;
        for (let l = 0; l < 3; l++) {
          ctx.beginPath();
          ctx.moveTo(x + 4, y + fh * (0.3 + l * 0.2));
          ctx.lineTo(x + cw - 4, y + fh * (0.3 + l * 0.2) + (Math.random() - 0.5) * 2);
          ctx.stroke();
        }
      }
    }
  });
  const mimbreRelieve = textura(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#333';
      ctx.fillRect(0, 0, w, h);
      const fh = h / 8;
      const cw = w / 16;
      for (let f = 0; f < 8; f++)
        for (let k = 0; k < 16; k++) {
          const g = ctx.createLinearGradient(0, f * fh, 0, f * fh + fh);
          g.addColorStop(0, '#444');
          g.addColorStop(0.5, (f + k) % 2 === 0 ? '#fff' : '#bbb');
          g.addColorStop(1, '#444');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(k * cw + 1, f * fh + 2, cw - 2, fh - 4, fh / 2.2);
          ctx.fill();
        }
    },
    false,
  );
  mimbre.repeat.set(5, 2);
  mimbreRelieve.repeat.set(5, 2);

  /* Aguayo: franjas andinas con rombos */
  const aguayo = textura(512, 512, (ctx, w, h) => {
    const franjas = [
      ['#c02126', 46], ['#f39900', 10], ['#2e6b3a', 14], ['#f39900', 6], ['#6b2f7a', 30], ['#e8d9b5', 6],
      ['#c02126', 22], ['#1f4f8a', 12], ['#f39900', 8], ['#c02126', 46], ['#2e6b3a', 10], ['#e85d8a', 18],
    ] as const;
    let y = 0;
    let i = 0;
    while (y < h) {
      const [color, alto] = franjas[i % franjas.length];
      ctx.fillStyle = color;
      ctx.fillRect(0, y, w, alto);
      if (alto >= 22) {
        ctx.fillStyle = i % 2 ? '#f6e7c4' : '#f39900';
        for (let x = 0; x < w; x += alto) {
          ctx.beginPath();
          ctx.moveTo(x + alto / 2, y + 3);
          ctx.lineTo(x + alto - 3, y + alto / 2);
          ctx.lineTo(x + alto / 2, y + alto - 3);
          ctx.lineTo(x + 3, y + alto / 2);
          ctx.closePath();
          ctx.fill();
        }
      }
      y += alto;
      i++;
    }
    const img = ctx.getImageData(0, 0, w, h);
    for (let k = 0; k < img.data.length; k += 4) {
      const hilo = ((k / 4) % w) % 2 === 0 ? -10 : 6;
      img.data[k] += hilo;
      img.data[k + 1] += hilo;
      img.data[k + 2] += hilo;
    }
    ctx.putImageData(img, 0, 0);
  });
  aguayo.repeat.set(3, 1.5);

  const poros = mapaRuido(2.2, 2.2);
  const grano = mapaRuido(6, 1.6);
  const vetas = textura(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffe08a');
    g.addColorStop(0.35, '#d62a1e');
    g.addColorStop(1, '#9e1414');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const x = Math.random() * w;
      ctx.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,200,90' : '120,10,10'},${0.12 + Math.random() * 0.2})`;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.1);
      ctx.bezierCurveTo(x + 6, h * 0.4, x - 6, h * 0.7, x + 3, h);
      ctx.stroke();
    }
  });

  /* Materiales */
  const M = {
    mimbre: guardar(new THREE.MeshStandardMaterial({ map: mimbre, bumpMap: mimbreRelieve, bumpScale: 2.2, roughness: 0.82, side: THREE.DoubleSide })),
    aguayo: guardar(
      new THREE.MeshPhysicalMaterial({ map: aguayo, roughness: 0.92, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffe2c0), side: THREE.DoubleSide }),
    ),
    manzana: guardar(new THREE.MeshPhysicalMaterial({ map: vetas, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.35, bumpMap: grano, bumpScale: 0.3 })),
    manzanaVerde: guardar(new THREE.MeshPhysicalMaterial({ color: 0x9cc94a, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.4, bumpMap: grano, bumpScale: 0.3 })),
    naranja: guardar(new THREE.MeshPhysicalMaterial({ color: 0xff8a1c, roughness: 0.55, bumpMap: poros, bumpScale: 1.4, sheen: 0.4, sheenColor: new THREE.Color(0xffc070) })),
    tomate: guardar(new THREE.MeshPhysicalMaterial({ color: 0xe0281b, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 })),
    hoja: guardar(new THREE.MeshStandardMaterial({ color: 0x3f8f3f, roughness: 0.55, side: THREE.DoubleSide })),
    tallo: guardar(new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.8 })),
    platano: guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, bumpMap: grano, bumpScale: 0.2 })),
    pan: guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, bumpMap: poros, bumpScale: 2.6 })),
    vidrio: guardar(
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transmission: movil ? 0 : 1, transparent: movil, opacity: movil ? 0.25 : 1, thickness: 0.15, ior: 1.5 }),
    ),
    leche: guardar(new THREE.MeshPhysicalMaterial({ color: 0xfbf8f1, roughness: 0.25, sheen: 0.3 })),
    tapa: guardar(new THREE.MeshPhysicalMaterial({ color: 0x2f7dd1, roughness: 0.3, clearcoat: 1 })),
    zanahoria: guardar(new THREE.MeshStandardMaterial({ color: 0xf07a1a, roughness: 0.6, bumpMap: grano, bumpScale: 0.8 })),
    sombra: guardar(new THREE.ShadowMaterial({ opacity: 0.13 })),
  };

  const sombras = (o: THREE.Object3D) => {
    o.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return o;
  };

  /* ---------- Piezas ---------- */
  const canasta = new THREE.Group();
  {
    const perfil = [
      [0, 0.02], [0.55, 0.02], [0.86, 0.06], [1.06, 0.2], [1.2, 0.45], [1.3, 0.72], [1.34, 0.86],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const cuerpo = new THREE.Mesh(guardar(new THREE.LatheGeometry(perfil, 72)), M.mimbre);
    canasta.add(cuerpo);
    const borde = new THREE.Mesh(guardar(new THREE.TorusGeometry(1.34, 0.075, 18, 96)), M.mimbre);
    borde.rotation.x = Math.PI / 2;
    borde.position.y = 0.86;
    canasta.add(borde);
    const base = new THREE.Mesh(guardar(new THREE.TorusGeometry(0.62, 0.06, 14, 64)), M.mimbre);
    base.rotation.x = Math.PI / 2;
    base.position.y = 0.04;
    canasta.add(base);
    const arco = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.3, 0.86, 0), new THREE.Vector3(-1.18, 1.75, 0), new THREE.Vector3(-0.55, 2.35, 0),
      new THREE.Vector3(0, 2.46, 0), new THREE.Vector3(0.55, 2.35, 0), new THREE.Vector3(1.18, 1.75, 0), new THREE.Vector3(1.3, 0.86, 0),
    ]);
    const asa = new THREE.Mesh(guardar(new THREE.TubeGeometry(arco, 80, 0.07, 14, false)), M.mimbre);
    canasta.add(asa);

    /* Aguayo: forra la canasta y cae por el borde con pliegues */
    const tela = [
      [0, 0.16], [0.6, 0.16], [0.95, 0.24], [1.15, 0.45], [1.26, 0.74], [1.33, 0.93], [1.42, 0.92], [1.47, 0.78], [1.5, 0.55], [1.52, 0.42],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const gTela = guardar(new THREE.LatheGeometry(tela, 120));
    const pos = gTela.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, z);
      if (r < 1.36) continue;
      /* Por fuera del borde la tela cae con pliegues: más larga por delante */
      const a = Math.atan2(z, x);
      const caida = limitar((0.93 - y) / 0.5);
      const frente = 0.55 + 0.45 * Math.cos(a - Math.PI / 2);
      const onda = (Math.sin(a * 11) * 0.6 + Math.sin(a * 5 + 1) * 0.4) * 0.06 * caida;
      const k = (r + onda) / r;
      pos.setXYZ(i, x * k, 0.93 - (0.93 - y) * frente, z * k);
    }
    gTela.computeVertexNormals();
    canasta.add(new THREE.Mesh(gTela, M.aguayo));
  }
  sombras(canasta);
  escena.add(canasta);

  const piso = new THREE.Mesh(guardar(new THREE.CircleGeometry(12, 48)), M.sombra);
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  escena.add(piso);

  /* Frutas y alimentos */
  const manzana = (verde = false) => {
    const g = guardar(new THREE.SphereGeometry(0.3, 48, 36));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i);
      let y = p.getY(i);
      let z = p.getZ(i);
      const r = Math.hypot(x, z);
      const ny = y / 0.3;
      const ancho = 1 + 0.12 * ny;
      x *= ancho;
      z *= ancho;
      y *= 0.88;
      y -= Math.sign(ny) * 0.09 * Math.exp(-(r * r) / 0.006);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    const grupo = new THREE.Group();
    grupo.add(new THREE.Mesh(g, verde ? M.manzanaVerde : M.manzana));
    const tallo = new THREE.Mesh(
      guardar(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.16, 0), new THREE.Vector3(0.01, 0.28, 0), new THREE.Vector3(0.06, 0.34, 0)), 8, 0.014, 6)),
      M.tallo,
    );
    grupo.add(tallo);
    const hoja = new THREE.Mesh(hojaGeo, M.hoja);
    hoja.scale.setScalar(0.55);
    hoja.position.set(0.05, 0.3, 0);
    hoja.rotation.set(0.3, 0.4, -0.9);
    grupo.add(hoja);
    return sombras(grupo);
  };
  const hojaGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.08, 0.06, 0.16, 0.12, 0.3, 0);
    s.bezierCurveTo(0.16, -0.12, 0.08, -0.06, 0, 0);
    const g = guardar(new THREE.ShapeGeometry(s, 12));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 0.3) * Math.PI) * 0.03 + Math.abs(p.getY(i)) * 0.25);
    g.computeVertexNormals();
    return g;
  })();
  const naranja = () => {
    const g = guardar(new THREE.SphereGeometry(0.29, 48, 36));
    g.scale(1, 0.94, 1);
    const m = new THREE.Mesh(g, M.naranja);
    const grupo = new THREE.Group();
    grupo.add(m);
    const ombligo = new THREE.Mesh(guardar(new THREE.SphereGeometry(0.03, 10, 8)), M.tallo);
    ombligo.position.y = 0.27;
    ombligo.scale.y = 0.4;
    grupo.add(ombligo);
    return sombras(grupo);
  };
  const tomate = () => {
    const g = guardar(new THREE.SphereGeometry(0.24, 48, 36));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const a = Math.atan2(z, x);
      const ny = y / 0.24;
      const k = 1 + 0.045 * Math.cos(a * 5) * (1 - Math.abs(ny));
      p.setXYZ(i, x * k, y * 0.78 - (ny > 0.9 ? 0.02 : 0), z * k);
    }
    g.computeVertexNormals();
    const grupo = new THREE.Group();
    grupo.add(new THREE.Mesh(g, M.tomate));
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Mesh(hojaGeo, M.hoja);
      s.scale.set(0.42, 0.42, 0.42);
      s.position.y = 0.18;
      s.rotation.set(-Math.PI / 2 + 0.25, 0, (i / 5) * Math.PI * 2);
      const pivote = new THREE.Group();
      pivote.rotation.y = (i / 5) * Math.PI * 2;
      s.rotation.set(-Math.PI / 2 + 0.3, 0, 0);
      pivote.add(s);
      grupo.add(pivote);
    }
    return sombras(grupo);
  };
  const platano = (curva: number) => {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.55, 0, 0), new THREE.Vector3(0, -curva, 0), new THREE.Vector3(0.55, 0.05, 0));
    const seg = 48;
    const rad = 5;
    const g = guardar(new THREE.TubeGeometry(c, seg, 0.095, rad, false));
    const p = g.attributes.position;
    const colores: number[] = [];
    const centro = new THREE.Vector3();
    const amarillo = new THREE.Color(0xf6d23b);
    const verdoso = new THREE.Color(0x9bb03a);
    const cafe = new THREE.Color(0x4a3220);
    const tmp = new THREE.Color();
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      c.getPointAt(t, centro);
      const grosor = Math.pow(Math.sin(Math.PI * limitar(t * 0.92 + 0.04)), 0.55);
      for (let j = 0; j <= rad; j++) {
        const k = i * (rad + 1) + j;
        const v = new THREE.Vector3(p.getX(k), p.getY(k), p.getZ(k)).sub(centro).multiplyScalar(grosor);
        p.setXYZ(k, centro.x + v.x, centro.y + v.y, centro.z + v.z);
        if (t < 0.06 || t > 0.95) tmp.copy(cafe);
        else if (t > 0.85) tmp.copy(amarillo).lerp(verdoso, (t - 0.85) / 0.1);
        else tmp.copy(amarillo).offsetHSL(0, 0, (Math.random() - 0.5) * 0.04);
        colores.push(tmp.r, tmp.g, tmp.b);
      }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, M.platano);
  };
  const racimo = () => {
    const g = new THREE.Group();
    [0.16, 0.2, 0.18].forEach((cu, i) => {
      const b = platano(cu);
      b.position.set(0, i * 0.07, (i - 1) * 0.17);
      b.rotation.set((i - 1) * 0.25, 0, 0);
      g.add(b);
    });
    return sombras(g);
  };
  const pan = () => {
    const g = guardar(new THREE.CapsuleGeometry(0.26, 0.7, 16, 40));
    g.rotateZ(Math.PI / 2);
    const p = g.attributes.position;
    const colores: number[] = [];
    const corteza = new THREE.Color(0xb8682a);
    const dorado = new THREE.Color(0xe2a25a);
    const miga = new THREE.Color(0xf1d3a0);
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      let y = p.getY(i);
      const z = p.getZ(i);
      y *= y > 0 ? 0.82 : 0.55;
      const corte = Math.sin(x * 9 + z * 2.5);
      const enCorte = y > 0.1 && corte > 0.82;
      if (enCorte) y -= 0.035;
      p.setXYZ(i, x, y, z * 0.92);
      tmp.copy(dorado).lerp(corteza, limitar(y / 0.2));
      if (enCorte) tmp.copy(miga);
      colores.push(tmp.r, tmp.g, tmp.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
    g.computeVertexNormals();
    return sombras(new THREE.Mesh(g, M.pan));
  };
  const botella = () => {
    const perfil = [
      [0, 0], [0.2, 0], [0.24, 0.04], [0.25, 0.55], [0.22, 0.72], [0.12, 0.86], [0.1, 0.98], [0.11, 1.0], [0.11, 1.03],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const grupo = new THREE.Group();
    grupo.add(new THREE.Mesh(guardar(new THREE.LatheGeometry(perfil, 48)), M.vidrio));
    const leche = perfil.slice(0, 5).map((v) => new THREE.Vector2(Math.max(0, v.x - 0.02), v.y + 0.015));
    leche[leche.length - 1] = new THREE.Vector2(0.18, 0.66);
    leche.push(new THREE.Vector2(0, 0.66));
    grupo.add(new THREE.Mesh(guardar(new THREE.LatheGeometry(leche, 48)), M.leche));
    const tapa = new THREE.Mesh(guardar(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 32)), M.tapa);
    tapa.position.y = 1.05;
    grupo.add(tapa);
    return sombras(grupo);
  };
  const zanahoria = () => {
    const perfil = Array.from({ length: 14 }, (_, i) => {
      const t = i / 13;
      return new THREE.Vector2(0.085 * Math.pow(1 - t, 0.8) * (1 + 0.04 * Math.sin(t * 40)), t * 0.75);
    });
    perfil.unshift(new THREE.Vector2(0, 0));
    const g = guardar(new THREE.LatheGeometry(perfil.reverse(), 24));
    const grupo = new THREE.Group();
    grupo.add(new THREE.Mesh(g, M.zanahoria));
    for (let i = 0; i < 4; i++) {
      const h = new THREE.Mesh(hojaGeo, M.hoja);
      h.scale.set(1.1, 0.5, 0.5);
      h.rotation.set(0, (i / 4) * Math.PI * 2, Math.PI / 2 - 0.25);
      h.position.y = 0.74;
      grupo.add(h);
    }
    return sombras(grupo);
  };
  const paltaMitad = () => {
    if (!palta) return manzana(true);
    const o = palta.scene.clone(true);
    const caja = new THREE.Box3().setFromObject(o);
    const tam = caja.getSize(new THREE.Vector3());
    o.scale.setScalar(0.62 / Math.max(tam.x, tam.y, tam.z));
    const centro = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    o.position.sub(centro);
    const g = new THREE.Group();
    g.add(o);
    return sombras(g);
  };

  /* ---------- Composición ---------- */
  interface Pieza {
    obj: THREE.Object3D;
    destino: THREE.Vector3;
    giro: THREE.Euler;
    retraso: number;
    flota?: { radio: number; alto: number; fase: number; vel: number };
  }
  const piezas: Pieza[] = [];
  const poner = (obj: THREE.Object3D, x: number, y: number, z: number, rx: number, ry: number, rz: number, retraso: number, padre: THREE.Object3D = canasta) => {
    padre.add(obj);
    piezas.push({ obj, destino: new THREE.Vector3(x, y, z), giro: new THREE.Euler(rx, ry, rz), retraso });
    return obj;
  };
  poner(botella(), -0.45, 0.2, -0.45, 0.05, 0, 0.12, 0.05);
  poner(pan(), 0.35, 0.75, -0.35, 0.15, 0.6, 0.55, 0.12);
  poner(naranja(), -0.6, 0.62, 0.15, 0.2, 0, 0.1, 0.2);
  poner(naranja(), 0.55, 0.55, 0.38, 0, 1, 0.3, 0.26);
  poner(manzana(), -0.15, 0.6, 0.55, 0.2, 0.3, -0.2, 0.32);
  poner(manzana(true), 0.2, 0.62, 0.05, -0.15, 1.2, 0.2, 0.38);
  poner(tomate(), 0.75, 0.68, -0.1, 0.1, 0, -0.2, 0.44);
  poner(racimo(), -0.1, 0.98, -0.05, 0.25, -0.5, 0.15, 0.5);
  poner(zanahoria(), -0.85, 0.75, -0.25, 0, 0, 0.95, 0.56);
  poner(paltaMitad(), 0.1, 0.78, 0.72, -0.9, 0.2, 0, 0.62);

  /* Alimentos que flotan alrededor */
  const flotantes = [
    { obj: naranja(), radio: 1.7, alto: 2.0, fase: 0.3, vel: 0.22, esc: 0.9 },
    { obj: tomate(), radio: 1.75, alto: 0.75, fase: 2.4, vel: 0.22, esc: 1 },
    { obj: manzana(), radio: 1.6, alto: 2.55, fase: 4.2, vel: 0.22, esc: 0.85 },
    { obj: paltaMitad(), radio: 1.8, alto: 1.4, fase: 5.5, vel: 0.22, esc: 0.9 },
  ];
  const orbita = new THREE.Group();
  escena.add(orbita);
  flotantes.forEach((f, i) => {
    f.obj.scale.setScalar(f.esc);
    poner(f.obj, 0, f.alto, 0, 0, 0, 0, 0.75 + i * 0.08, orbita);
    piezas[piezas.length - 1].flota = { radio: f.radio, alto: f.alto, fase: f.fase, vel: f.vel };
  });

  /* ---------- Animación ---------- */
  const reloj = new THREE.Clock();
  let activa = false;
  let cuadro = 0;
  let ancho = 1;
  let alto = 1;
  const meta = { x: 0, y: 0 };
  const actual = { x: 0, y: 0 };
  const inicio = opciones.quieta ? -100 : 0;

  const dibujar = () => {
    const t = reloj.getElapsedTime() + (opciones.quieta ? 100 : 0);
    actual.x += (meta.x - actual.x) * 0.05;
    actual.y += (meta.y - actual.y) * 0.05;

    canasta.rotation.y = -0.35 + (opciones.quieta ? 0 : Math.sin(t * 0.35) * 0.18) + actual.x * 0.35;
    canasta.position.y = opciones.quieta ? 0 : Math.sin(t * 0.9) * 0.03;
    escena.rotation.x = actual.y * 0.06;

    for (const p of piezas) {
      const e = salidaRebote((t - inicio - p.retraso) / 0.9);
      if (p.flota) {
        const a = p.flota.fase + (opciones.quieta ? 0 : t * p.flota.vel);
        p.obj.position.set(
          Math.cos(a) * p.flota.radio,
          p.flota.alto + (opciones.quieta ? 0 : Math.sin(t * 1.3 + p.flota.fase) * 0.12) + (1 - e) * 2.5,
          Math.sin(a) * p.flota.radio * 0.55,
        );
        p.obj.rotation.set(t * 0.4 + p.flota.fase, t * 0.6, 0);
        p.obj.visible = e > 0.001;
      } else {
        p.obj.position.copy(p.destino);
        p.obj.position.y += 0.12 + (1 - e) * 3.2;
        p.obj.rotation.copy(p.giro);
        p.obj.visible = e > 0.001;
      }
    }
    orbita.rotation.y = actual.x * 0.2;

    renderer.render(escena, camara);
    cuadro = activa ? requestAnimationFrame(dibujar) : 0;
  };

  const encuadrar = () => {
    const aspecto = ancho / alto;
    camara.aspect = aspecto;
    const lejos = aspecto < 1 ? 8.4 / Math.max(0.62, aspecto) : 8.4;
    camara.position.set(0, 2.3, lejos);
    camara.lookAt(mira);
    camara.updateProjectionMatrix();
  };

  return {
    tamano(w, h) {
      if (!w || !h) return;
      ancho = w;
      alto = h;
      renderer.setSize(w, h, false);
      encuadrar();
      if (!activa) dibujar();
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
    puntero(x, y) {
      meta.x = x;
      meta.y = y;
    },
    destruir() {
      activa = false;
      if (cuadro) cancelAnimationFrame(cuadro);
      escena.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      desechables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
