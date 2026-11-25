import Link from 'next/link';

export const metadata = { title: 'Aviso de privacidad · Banco de Alimentos de Bolivia' };

/** Aviso de privacidad (página pública). */
export default function PrivacidadPage() {
  return (
    <div className="publica">
      <article className="publica-contenido">
        <Link href="/login" className="publica-volver">
          ← Volver
        </Link>
        <h1>Aviso de privacidad</h1>
        <p className="ayuda">Última actualización: noviembre de 2026</p>

        <h2>Quién trata tus datos</h2>
        <p>
          El Banco de Alimentos de Bolivia usa este sistema para registrar donaciones, inventario y entregas de alimentos. Tus datos se
          tratan conforme al derecho a la privacidad e intimidad reconocido en el artículo 21 de la Constitución Política del Estado.
        </p>

        <h2>Qué datos guardamos y para qué</h2>
        <ul>
          <li>
            <strong>Cuentas:</strong> nombre, email y rol, para darte acceso. La contraseña se guarda cifrada y nadie puede leerla.
          </li>
          <li>
            <strong>Donantes:</strong> nombre o razón social, NIT o CI y contacto, para registrar y agradecer las donaciones y emitir comprobantes.
          </li>
          <li>
            <strong>Organizaciones y emergencias:</strong> responsable, contacto y personas atendidas, para planificar las entregas.
          </li>
          <li>
            <strong>Entregas:</strong> nombre, CI y teléfono de quien recibe, como respaldo de que los alimentos llegaron.
          </li>
          <li>
            <strong>Bitácora:</strong> quién hizo cada cambio y cuándo, para la transparencia y el control interno.
          </li>
        </ul>
        <p>Solo pedimos los datos necesarios. No vendemos ni cedemos tus datos a terceros con fines comerciales.</p>

        <h2>Quién puede verlos</h2>
        <p>
          Cada rol ve solo lo que necesita para su trabajo: los donantes ven únicamente sus donaciones y las organizaciones solo sus
          solicitudes y entregas.
        </p>

        <h2>Tus derechos</h2>
        <p>
          Puedes pedir conocer, corregir o eliminar tus datos escribiendo al Banco de Alimentos. Si no recibes respuesta, la Constitución
          (artículo 130) te reconoce la Acción de Protección de Privacidad.
        </p>

        <h2>Seguridad</h2>
        <p>
          El acceso es con usuario y contraseña. Bloqueamos los intentos repetidos de inicio de sesión, registramos los cambios en una
          bitácora y los datos viajan cifrados cuando el sistema está publicado.
        </p>
      </article>
    </div>
  );
}
