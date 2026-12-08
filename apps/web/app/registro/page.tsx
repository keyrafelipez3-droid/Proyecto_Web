'use client';

import { ClaveConOjo } from '@/components/ui/ClaveConOjo';
import { CampoUbicacion, type Geo } from '@/components/ui/CampoUbicacion';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Building2, Check, ClipboardCheck, HandHeart, HeartHandshake, MailCheck, PackageCheck, ShieldCheck, Truck, UserRound } from 'lucide-react';
import { api } from '@/lib/api';
import { claveSegura, esEmail } from '@/lib/validacion';

type Rol = 'donante' | 'organizacion';

const ROLES: { valor: Rol; titulo: string; detalle: string; icono: typeof HandHeart; beneficios: string[] }[] = [
  {
    valor: 'donante',
    titulo: 'Quiero donar',
    detalle: 'Empresa, institución o persona',
    icono: HandHeart,
    beneficios: ['Anuncia tus donaciones desde el celular', 'Mira a cuántas familias llegaron', 'Descarga tus convenios y aportes'],
  },
  {
    valor: 'organizacion',
    titulo: 'Recibo alimentos',
    detalle: 'Hogar, comedor, asilo o albergue',
    icono: Building2,
    beneficios: ['Pide alimentos según lo que necesitas', 'Sigue el estado de cada solicitud', 'Ten el historial de tus entregas'],
  },
];

const PASOS = ['Tu perfil', 'Tus datos', 'Tu contraseña'];

function fuerzaClave(v: string) {
  let n = 0;
  if (v.length >= 8) n++;
  if (/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(v) && /\d/.test(v)) n++;
  if (v.length >= 12 || /[^A-Za-z0-9ÁÉÍÓÚáéíóúÑñ]/.test(v)) n++;
  return n;
}

function useImpacto() {
  const [datos, setDatos] = useState<{ kgRecibidos: number; personasBeneficiadas: number; organizaciones: number } | null>(null);
  useEffect(() => {
    api<typeof datos>('/informes/impacto').then(setDatos).catch(() => setDatos(null));
  }, []);
  return datos;
}

export default function RegistroPage() {
  const [paso, setPaso] = useState(0);
  const [v, setV] = useState({ nombre: '', email: '', password: '', repetir: '', rol: '' as Rol | '', acepta: false });
  const [geo, setGeo] = useState<Geo>();
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const tituloPaso = useRef<HTMLHeadingElement>(null);
  const impacto = useImpacto();
  const rol = ROLES.find((r) => r.valor === v.rol);

  useEffect(() => {
    tituloPaso.current?.focus();
  }, [paso, listo]);

  const set = (k: keyof typeof v, valor: string | boolean) => {
    setV((x) => ({ ...x, [k]: valor }));
    setErrores((e) => ({ ...e, [k]: '' }));
  };

  const validarPaso = (p: number) => {
    const errs: Record<string, string> = {};
    if (p === 0 && !v.rol) errs.rol = 'Elige si quieres donar o recibir alimentos';
    if (p === 1) {
      if (v.nombre.trim().length < 3) errs.nombre = v.rol === 'organizacion' ? 'Escribe el nombre de tu organización' : 'Escribe tu nombre o el de tu institución';
      if (!esEmail(v.email)) errs.email = 'El email no tiene un formato válido (ejemplo: nombre@empresa.bo)';
    }
    if (p === 2) {
      const regla = claveSegura(v.password);
      if (regla) errs.password = regla;
      if (v.password !== v.repetir) errs.repetir = 'Las contraseñas no coinciden';
      if (!v.acepta) errs.acepta = 'Debes aceptar los términos y condiciones y el aviso de privacidad';
    }
    setErrores(errs);
    return Object.keys(errs).length === 0;
  };

  const siguiente = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validarPaso(paso)) return;
    if (paso < PASOS.length - 1) {
      setPaso(paso + 1);
      return;
    }
    setEnviando(true);
    try {
      await api('/auth/registro', {
        method: 'POST',
        body: {
          nombre: v.nombre.trim(),
          email: v.email.trim(),
          password: v.password,
          rol: v.rol,
          aceptaPrivacidad: true,
          aceptaTerminos: true,
          geo: geo && (geo.departamento || geo.municipio?.trim())
            ? { ...geo, municipio: geo.municipio?.trim() || undefined }
            : undefined,
        },
      });
      setListo(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const err = (k: string) => (errores[k] ? <span className="error-campo">{errores[k]}</span> : null);
  const fuerza = fuerzaClave(v.password);
  const num = (n: number) => n.toLocaleString('es-BO');

  return (
    <div className="login registro">
      <section className="login-lado registro-lado">
        <Link href="/bienvenida" className="registro-marca">
          <img src="/marca/jucumari.svg" alt="" width={64} height={64} />
          <span>
            Banco de Alimentos
            <small>de Bolivia</small>
          </span>
        </Link>
        <div>
          <h1>Súmate a la cadena que lleva alimentos a la mesa</h1>
          <p>Con tu cuenta, cada kilo que entra al Banco se sigue hasta la familia que lo recibe.</p>
        </div>

        {impacto ? (
          <dl className="registro-cifras">
            <div>
              <dt>kg recibidos</dt>
              <dd>{num(impacto.kgRecibidos)}</dd>
            </div>
            <div>
              <dt>personas beneficiadas</dt>
              <dd>{num(impacto.personasBeneficiadas)}</dd>
            </div>
            <div>
              <dt>organizaciones</dt>
              <dd>{num(impacto.organizaciones)}</dd>
            </div>
          </dl>
        ) : null}

        <ol className="registro-camino" aria-label="Cómo funciona">
          <li>
            <span className="registro-icono"><UserRound aria-hidden size={20} /></span>
            <div>
              <strong>Creas tu cuenta</strong>
              <span>En menos de un minuto, en tres pasos.</span>
            </div>
          </li>
          <li>
            <span className="registro-icono"><ClipboardCheck aria-hidden size={20} /></span>
            <div>
              <strong>El Banco la revisa</strong>
              <span>Verificamos que seas quien dices ser.</span>
            </div>
          </li>
          <li>
            <span className="registro-icono">{v.rol === 'organizacion' ? <Truck aria-hidden size={20} /> : <PackageCheck aria-hidden size={20} />}</span>
            <div>
              <strong>{v.rol === 'organizacion' ? 'Recibes alimentos' : 'Empiezas a donar'}</strong>
              <span>{v.rol === 'organizacion' ? 'Pides lo que necesitas y sigues cada entrega.' : 'Anuncias tu donación y ves a quién llegó.'}</span>
            </div>
          </li>
        </ol>
        <div className="franja-bolivia" aria-hidden>
          <span />
          <span />
          <span />
        </div>
      </section>

      <div className="login-derecha">
        <form className="login-form registro-form" onSubmit={siguiente} noValidate>
          {listo ? (
            <div className="registro-listo">
              <span className="registro-listo-icono"><MailCheck aria-hidden size={34} /></span>
              <h2 ref={tituloPaso} tabIndex={-1}>¡Gracias, {v.nombre.trim().split(' ')[0]}!</h2>
              <p>Tu cuenta fue creada y está pendiente de aprobación. Un coordinador del Banco la revisará y podrás entrar con <strong>{v.email.trim()}</strong>.</p>
              <ul className="registro-checks">
                <li><Check aria-hidden size={18} /> Cuenta creada</li>
                <li><Check aria-hidden size={18} /> Términos y privacidad aceptados</li>
                <li className="pendiente"><ClipboardCheck aria-hidden size={18} /> Revisión del Banco</li>
              </ul>
              <Link href="/login" className="boton ancho">Ir a iniciar sesión</Link>
            </div>
          ) : (
            <>
              <div className="registro-progreso" aria-label={`Paso ${paso + 1} de ${PASOS.length}`}>
                {PASOS.map((p, i) => (
                  <div key={p} className={`registro-paso ${i < paso ? 'hecho' : ''} ${i === paso ? 'actual' : ''}`} aria-current={i === paso ? 'step' : undefined}>
                    <span className="registro-paso-num">{i < paso ? <Check aria-hidden size={14} /> : i + 1}</span>
                    <span className="registro-paso-texto">{p}</span>
                  </div>
                ))}
              </div>

              {paso === 0 ? (
                <>
                  <div>
                    <h2 ref={tituloPaso} tabIndex={-1}>Crea tu cuenta</h2>
                    <p className="ayuda">¿Cómo quieres participar?</p>
                  </div>
                  <fieldset className={`campo registro-roles ${errores.rol ? 'con-error' : ''}`}>
                    <legend className="sr-only">Tipo de cuenta</legend>
                    {ROLES.map((r) => (
                      <label key={r.valor} className={`registro-rol ${v.rol === r.valor ? 'activa' : ''}`}>
                        <input type="radio" name="rol" value={r.valor} checked={v.rol === r.valor} onChange={() => set('rol', r.valor)} />
                        <span className="registro-rol-icono"><r.icono aria-hidden size={26} /></span>
                        <span className="registro-rol-texto">
                          <strong>{r.titulo}</strong>
                          <span>{r.detalle}</span>
                        </span>
                        <span className="registro-rol-marca" aria-hidden><Check size={16} /></span>
                      </label>
                    ))}
                    {err('rol')}
                  </fieldset>
                  {rol ? (
                    <ul className="registro-beneficios" aria-label="Lo que podrás hacer">
                      {rol.beneficios.map((b) => (
                        <li key={b}><HeartHandshake aria-hidden size={16} /> {b}</li>
                      ))}
                    </ul>
                  ) : null}
                </>
              ) : null}

              {paso === 1 ? (
                <>
                  <div>
                    <h2 ref={tituloPaso} tabIndex={-1}>{v.rol === 'organizacion' ? 'Datos de tu organización' : 'Tus datos'}</h2>
                    <p className="ayuda">Los usaremos para contactarte y aprobar tu cuenta.</p>
                  </div>
                  <label className={`campo ${errores.nombre ? 'con-error' : ''}`}>
                    <span className="campo-etiqueta">{v.rol === 'organizacion' ? 'Nombre de la organización' : 'Nombre o institución'}</span>
                    <input
                      value={v.nombre}
                      onChange={(e) => set('nombre', e.target.value)}
                      autoComplete={v.rol === 'organizacion' ? 'organization' : 'name'}
                      placeholder={v.rol === 'organizacion' ? 'Hogar San José' : 'Ana Mamani o Panadería La Paz'}
                      aria-invalid={Boolean(errores.nombre)}
                    />
                    {err('nombre')}
                  </label>
                  <label className={`campo ${errores.email ? 'con-error' : ''}`}>
                    <span className="campo-etiqueta">Email</span>
                    <input type="email" value={v.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" placeholder="nombre@empresa.bo" aria-invalid={Boolean(errores.email)} />
                    {errores.email ? err('email') : <span className="ayuda">Con este correo iniciarás sesión.</span>}
                  </label>
                  <CampoUbicacion valor={geo} onChange={setGeo} etiqueta="Ubicación en Bolivia" />
                </>
              ) : null}

              {paso === 2 ? (
                <>
                  <div>
                    <h2 ref={tituloPaso} tabIndex={-1}>Protege tu cuenta</h2>
                    <p className="ayuda">Mínimo 8 caracteres, con letras y números.</p>
                  </div>
                  <label className={`campo ${errores.password ? 'con-error' : ''}`}>
                    <span className="campo-etiqueta">Contraseña</span>
                    <ClaveConOjo value={v.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errores.password)} />
                    <span className={`registro-fuerza nivel-${fuerza}`} aria-hidden>
                      <span /><span /><span />
                    </span>
                    {errores.password ? err('password') : (
                      <span className="ayuda" aria-live="polite">
                        {v.password ? ['Muy débil', 'Débil', 'Buena', 'Muy buena'][fuerza] : ' '}
                      </span>
                    )}
                  </label>
                  <label className={`campo ${errores.repetir ? 'con-error' : ''}`}>
                    <span className="campo-etiqueta">Repite la contraseña</span>
                    <ClaveConOjo value={v.repetir} onChange={(e) => set('repetir', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errores.repetir)} />
                    {err('repetir')}
                  </label>
                  <label className={`campo campo-checkbox consentimiento ${errores.acepta ? 'con-error' : ''}`}>
                    <input type="checkbox" checked={v.acepta} onChange={(e) => set('acepta', e.target.checked)} />
                    <span>
                      Leí y acepto los <Link href="/terminos" target="_blank">términos y condiciones</Link> y el{' '}
                      <Link href="/privacidad" target="_blank">aviso de privacidad</Link>.
                    </span>
                  </label>
                  {err('acepta')}
                  <p className="registro-seguro"><ShieldCheck aria-hidden size={16} /> Tu contraseña se guarda cifrada; nadie del Banco puede verla.</p>
                </>
              ) : null}

              {error ? (
                <div className="error" role="alert">
                  {error}
                </div>
              ) : null}

              <div className="registro-botones">
                {paso > 0 ? (
                  <button type="button" className="boton secundario" onClick={() => { setErrores({}); setPaso(paso - 1); }}>
                    <ArrowLeft aria-hidden size={18} /> Atrás
                  </button>
                ) : null}
                <button className="boton" disabled={enviando}>
                  {paso < PASOS.length - 1 ? (
                    <>Continuar <ArrowRight aria-hidden size={18} /></>
                  ) : enviando ? 'Creando cuenta…' : 'Crear cuenta'}
                </button>
              </div>
              <p className="ayuda centrado">
                ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
              </p>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
