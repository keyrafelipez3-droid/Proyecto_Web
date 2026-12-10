import Link from 'next/link';
import { CONTACTO_BAB } from '@/lib/terminos';

export const metadata = { title: 'Aviso de privacidad · Banco de Alimentos de Bolivia' };

export default function PrivacidadPage() {
  return (
    <div className="publica">
      <article className="publica-contenido">
        <Link href="/login" className="publica-volver">
          ← Volver
        </Link>
        <h1>Aviso de privacidad</h1>
        <p className="ayuda">Última actualización: 8 de diciembre de 2026. Forma parte de los <Link href="/terminos">Términos y condiciones</Link>.</p>

        <h2>Quién trata tus datos</h2>
        <p>
          El Banco de Alimentos de Bolivia usa este sistema para registrar donaciones, inventario y entregas de alimentos. Tus datos se
          tratan conforme al derecho a la privacidad e intimidad reconocido en el artículo 21 de la Constitución Política del Estado y al
          Reglamento de Tecnologías de Información y Comunicación (Decreto Supremo 1793), que exige tu consentimiento previo, expreso e
          informado. Guardamos la fecha en que aceptaste este aviso y los términos.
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

        <h2>Certificados y reconocimiento público</h2>
        <p>
          Donantes y voluntarios pueden descargar un certificado de reconocimiento con su nombre, desde cuándo ayudan y lo que aportaron
          (kilos, donaciones, entregas y organizaciones alcanzadas). Cada certificado tiene un código: quien lo reciba puede comprobarlo en la
          página <Link href="/reconocimientos">Quienes ayudan</Link>, que muestra solo lo que dice el certificado, sin email ni montos en
          bolivianos.
        </p>
        <p>
          Aparecer en la lista pública de quienes ayudan es <strong>opcional</strong>: solo apareces si lo activas en «Mi cuenta», y puedes
          quitarlo cuando quieras. Ahí se muestra tu nombre (o el de tu empresa) y tus cifras, nunca tus datos de contacto ni los montos de
          dinero. Guardamos la fecha en que lo activaste o lo quitaste.
        </p>

        <h2>Quién puede verlos</h2>
        <p>
          Cada rol ve solo lo que necesita para su trabajo: los donantes ven únicamente sus donaciones y las organizaciones solo sus
          solicitudes y entregas.
        </p>

        <h2>Cuánto tiempo los guardamos</h2>
        <p>
          Mientras tu cuenta esté activa. Las donaciones, lotes, entregas y la bitácora se conservan aunque se desactive la cuenta, porque
          son el respaldo de la trazabilidad de los alimentos y de la rendición de cuentas del Banco. Si pides la baja, desactivamos tu
          cuenta y dejamos de usar tus datos de contacto.
        </p>
        <p>
          El carnet y el teléfono de la persona que firma la recepción de una entrega se borran automáticamente a los 24 meses (queda solo
          el nombre, para la trazabilidad). Los registros de inicio de sesión guardan la dirección IP para la seguridad del sistema. Las
          copias de respaldo de la base de datos se guardan cifradas durante 30 días.
        </p>
        <p>
          Puedes activar la verificación en dos pasos en “Mi cuenta” para proteger tu acceso. Si olvidas tu contraseña, el enlace para
          cambiarla dura 30 minutos y sirve una sola vez.
        </p>

        <h2>Tus derechos</h2>
        <p>
          Puedes pedir conocer, corregir o eliminar tus datos, o retirar tu consentimiento, escribiendo al Banco de Alimentos de Bolivia
          por {CONTACTO_BAB}. Si la eliminación no es posible porque el dato respalda una entrega o donación, te lo explicaremos. Si no
          recibes respuesta, la Constitución (artículo 130) te reconoce la Acción de Protección de Privacidad.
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
