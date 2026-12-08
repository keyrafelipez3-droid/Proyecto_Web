import { seccionesPara, SECCIONES_TERMINOS } from '@/lib/terminos';

const NOMBRE_ROL: Record<string, string> = {
  administrador: 'Administración',
  coordinador: 'Coordinación',
  voluntario: 'Voluntariado',
  donante: 'Donantes',
  organizacion: 'Organizaciones',
};

/** Texto de los términos. Con `rol`, muestra solo las secciones generales y las de ese rol. */
export function TextoTerminos({ rol }: { rol?: string }) {
  const secciones = rol ? seccionesPara(rol) : SECCIONES_TERMINOS;
  return (
    <>
      {secciones.map((s) => (
        <section key={s.titulo} className="terminos-seccion">
          <h2>{s.titulo}</h2>
          {s.roles && !rol ? <p className="terminos-aplica">Aplica a: {s.roles.map((r) => NOMBRE_ROL[r]).join(', ')}</p> : null}
          {s.parrafos.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      ))}
    </>
  );
}
