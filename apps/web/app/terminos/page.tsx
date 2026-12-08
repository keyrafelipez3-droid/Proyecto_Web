import Link from 'next/link';
import { TextoTerminos } from '@/components/TextoTerminos';
import { FECHA_TERMINOS, VERSION_TERMINOS } from '@/lib/terminos';

export const metadata = { title: 'Términos y condiciones · Banco de Alimentos de Bolivia' };

export default function TerminosPage() {
  return (
    <div className="publica">
      <article className="publica-contenido">
        <Link href="/login" className="publica-volver">
          ← Volver
        </Link>
        <h1>Términos y condiciones de uso</h1>
        <p className="ayuda">
          Vigentes desde el {FECHA_TERMINOS} (versión {VERSION_TERMINOS}). Se aplican a todas las personas que usan el sistema;
          algunas secciones son solo para un rol. Lee también el <Link href="/privacidad">Aviso de privacidad</Link>.
        </p>
        <TextoTerminos />
      </article>
    </div>
  );
}
