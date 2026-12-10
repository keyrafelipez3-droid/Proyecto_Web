'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Link2, Trash2, Upload } from 'lucide-react';
import { api, subirArchivo } from '@/lib/api';
import { useSesion } from '@/lib/sesion';
import { Avatar } from './Avatar';

/** Tamaño máximo del archivo que se elige (antes de achicarlo) */
const MAX_MB = 8;
/** La foto se recorta cuadrada y se guarda a este tamaño: pesa poco y se ve nítida en pantallas grandes */
const LADO = 512;

/** Recorta al centro, achica a 512 × 512 y devuelve un JPG liviano. */
async function prepararImagen(fuente: CanvasImageSource, ancho: number, alto: number): Promise<File> {
  const lado = Math.min(ancho, alto);
  const canvas = document.createElement('canvas');
  canvas.width = LADO;
  canvas.height = LADO;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(fuente, (ancho - lado) / 2, (alto - lado) / 2, lado, lado, 0, 0, LADO, LADO);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
  if (!blob) throw new Error('No se pudo preparar la imagen');
  return new File([blob], 'foto-perfil.jpg', { type: 'image/jpeg' });
}

function cargarImagen(archivo: File): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => mal(new Error('Ese archivo no es una imagen que se pueda abrir (usa JPG o PNG)'));
    img.src = url;
  });
}

export function FotoPerfil() {
  const { usuario, actualizar } = useSesion();
  const [modo, setModo] = useState<'' | 'enlace' | 'camara'>('');
  const [enlace, setEnlace] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const archivoRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const flujoRef = useRef<MediaStream | null>(null);

  const apagarCamara = () => {
    flujoRef.current?.getTracks().forEach((t) => t.stop());
    flujoRef.current = null;
  };
  useEffect(() => apagarCamara, []);

  const guardarUrl = async (foto: string) => {
    const r = await api<{ foto: string | null }>('/auth/foto', { method: 'PATCH', body: { foto } });
    actualizar({ foto: r.foto });
  };

  const ejecutar = async (fn: () => Promise<void>, ok: string) => {
    setError('');
    setAviso('');
    setGuardando(true);
    try {
      await fn();
      setAviso(ok);
      setModo('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const subir = (archivo: File) =>
    ejecutar(async () => {
      if (!/^image\/(jpeg|png)$/.test(archivo.type)) throw new Error('Elige una foto JPG o PNG');
      if (archivo.size > MAX_MB * 1024 * 1024) throw new Error(`La foto pesa ${(archivo.size / 1048576).toFixed(1)} MB. El máximo es ${MAX_MB} MB.`);
      const img = await cargarImagen(archivo);
      const lista = await prepararImagen(img, img.naturalWidth, img.naturalHeight);
      const r = await subirArchivo(lista, 'usuarios');
      await guardarUrl(r.url);
    }, 'Foto actualizada');

  const abrirCamara = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      // Celulares sin acceso directo: el selector de archivos abre la cámara
      archivoRef.current?.setAttribute('capture', 'user');
      archivoRef.current?.click();
      return;
    }
    try {
      const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } }, audio: false });
      flujoRef.current = flujo;
      setModo('camara');
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = flujo;
          void videoRef.current.play();
        }
      });
    } catch {
      setError('No se pudo abrir la cámara. Revisa el permiso del navegador o sube un archivo.');
    }
  };

  const tomarFoto = () =>
    ejecutar(async () => {
      const v = videoRef.current;
      if (!v || !v.videoWidth) throw new Error('La cámara todavía no está lista');
      const lista = await prepararImagen(v, v.videoWidth, v.videoHeight);
      apagarCamara();
      const r = await subirArchivo(lista, 'usuarios');
      await guardarUrl(r.url);
    }, 'Foto tomada y guardada');

  return (
    <section className="panel foto-perfil" aria-labelledby="titulo-foto">
      <h2 id="titulo-foto">Foto de perfil</h2>
      <div className="foto-perfil-cuerpo">
        <Avatar nombre={usuario?.nombre} foto={usuario?.foto} tamano={112} className="foto-perfil-grande" />
        <div className="foto-perfil-opciones">
          <p className="ayuda">Se recorta cuadrada y se guarda a {LADO} × {LADO} px. Archivo JPG o PNG de hasta {MAX_MB} MB.</p>
          <div className="foto-botones">
            <button type="button" className="boton secundario con-icono" disabled={guardando} onClick={() => archivoRef.current?.click()}>
              <Upload aria-hidden size={16} /> Subir archivo
            </button>
            <button type="button" className="boton secundario con-icono" disabled={guardando} onClick={abrirCamara}>
              <Camera aria-hidden size={16} /> Usar la cámara
            </button>
            <button type="button" className="boton secundario con-icono" disabled={guardando} onClick={() => setModo(modo === 'enlace' ? '' : 'enlace')}>
              <Link2 aria-hidden size={16} /> Pegar un enlace
            </button>
            {usuario?.foto ? (
              <button type="button" className="boton-texto peligro con-icono" disabled={guardando} onClick={() => ejecutar(() => guardarUrl(''), 'Foto quitada')}>
                <Trash2 aria-hidden size={14} /> Quitar
              </button>
            ) : null}
          </div>
          <input
            ref={archivoRef}
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              e.target.removeAttribute('capture');
              if (f) void subir(f);
            }}
          />
          {modo === 'enlace' ? (
            <form
              className="foto-enlace"
              onSubmit={(e) => {
                e.preventDefault();
                ejecutar(async () => {
                  const url = enlace.trim();
                  if (!/^https:\/\/\S+$/i.test(url)) throw new Error('El enlace debe empezar con https://');
                  await new Promise<void>((ok, mal) => {
                    const img = new Image();
                    img.onload = () => ok();
                    img.onerror = () => mal(new Error('Ese enlace no abre una imagen. Copia la dirección de la imagen, no de la página.'));
                    img.src = url;
                  });
                  await guardarUrl(url);
                  setEnlace('');
                }, 'Foto actualizada');
              }}
            >
              <label>
                Enlace de la imagen
                <input type="url" inputMode="url" placeholder="https://…/mi-foto.jpg" value={enlace} onChange={(e) => setEnlace(e.target.value)} maxLength={600} required />
              </label>
              <button className="boton" disabled={guardando}>
                Guardar enlace
              </button>
            </form>
          ) : null}
          {modo === 'camara' ? (
            <div className="foto-camara">
              <video ref={videoRef} playsInline muted aria-label="Vista de la cámara" />
              <div className="foto-botones">
                <button type="button" className="boton con-icono" disabled={guardando} onClick={tomarFoto}>
                  <Camera aria-hidden size={16} /> {guardando ? 'Guardando…' : 'Tomar foto'}
                </button>
                <button
                  type="button"
                  className="boton secundario"
                  onClick={() => {
                    apagarCamara();
                    setModo('');
                  }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : null}
          {guardando && modo !== 'camara' ? <p className="ayuda" role="status">Guardando…</p> : null}
          {aviso ? <div className="aviso" role="status">{aviso}</div> : null}
          {error ? <div className="error" role="alert">{error}</div> : null}
        </div>
      </div>
    </section>
  );
}
