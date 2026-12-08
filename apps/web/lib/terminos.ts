// Términos y condiciones del sistema. Si cambias el texto de forma importante, cambia también
// VERSION_TERMINOS aquí, en la API (apps/api/src/common/terminos.ts) y en el móvil:
// todos los usuarios tendrán que volver a aceptarlos al entrar.
export const VERSION_TERMINOS = '2026-12-08';
export const FECHA_TERMINOS = '8 de diciembre de 2026';
export const CONTACTO_BAB = 'WhatsApp +591 64896535';

export type RolTerminos = 'administrador' | 'coordinador' | 'voluntario' | 'donante' | 'organizacion';

export interface SeccionTerminos {
  titulo: string;
  /** Si tiene roles, la sección aplica solo a esos roles. */
  roles?: RolTerminos[];
  parrafos: string[];
}

export const SECCIONES_TERMINOS: SeccionTerminos[] = [
  {
    titulo: '1. Objeto y aceptación',
    parrafos: [
      'Estos términos regulan el uso del sistema de trazabilidad del Banco de Alimentos de Bolivia (en adelante, el Banco): la página web, la aplicación móvil y la API. El sistema registra donaciones, compras, inventario, solicitudes y entregas de alimentos para personas en situación de vulnerabilidad, en el marco del derecho a la alimentación reconocido en el artículo 16 de la Constitución Política del Estado.',
      'Al crear una cuenta o al pulsar «Acepto» declaras que leíste estos términos y el Aviso de privacidad, y que los aceptas. Si no estás de acuerdo, no uses el sistema.',
      'Al entrar por primera vez, y cada vez que estos términos cambien, el sistema te pide escribir tu nombre completo y dibujar tu firma. La firma, junto con la fecha, la versión aceptada, la dirección IP y el dispositivo, se guarda como constancia de tu aceptación. Solo la administración del Banco puede verla, y no se publica ni se usa para otro fin.',
    ],
  },
  {
    titulo: '2. Cuentas y seguridad',
    parrafos: [
      'Cada cuenta es personal e intransferible. Eres responsable de lo que se haga con ella: no compartas tu contraseña y cierra sesión en equipos ajenos. Si sospechas que alguien la usa, cámbiala y avisa al Banco.',
      'Los datos que registres deben ser verdaderos, completos y actuales. Las cuentas de donantes y organizaciones quedan pendientes hasta que el Banco las revise y apruebe.',
      'El sistema bloquea por un momento los intentos repetidos de inicio de sesión, cierra la sesión tras 30 minutos sin actividad y registra en una bitácora quién hizo cada cambio y cuándo.',
    ],
  },
  {
    titulo: '3. Uso permitido y prohibido',
    parrafos: [
      'Solo puedes usar el sistema para la labor del Banco y para lo que permite tu rol. Está prohibido: acceder o intentar acceder a datos de otras personas u organizaciones; registrar información falsa o alterar registros para ocultar pérdidas, vencimientos o desvíos; subir archivos con virus, contenido ilegal o datos de terceros sin su permiso; copiar o extraer datos de forma masiva; y usar los alimentos o la información con fines comerciales, políticos o de proselitismo.',
      'Los alimentos donados o comprados por el Banco son gratuitos para quienes los reciben y no pueden venderse, canjearse ni condicionarse a ninguna contraprestación.',
    ],
  },
  {
    titulo: '4. Personal del Banco: administración, coordinación y voluntariado',
    roles: ['administrador', 'coordinador', 'voluntario'],
    parrafos: [
      'Accedes a datos personales de donantes, organizaciones y personas beneficiarias solo por tu trabajo en el Banco. Debes guardar confidencialidad, también después de terminar tu labor, y no puedes copiarlos fuera del sistema salvo en los informes que el sistema genera para fines del Banco.',
      'Registra cada recepción, movimiento y entrega en el momento en que ocurre, con cantidades y fechas reales. No registres como lote un producto vencido o en mal estado: regístralo como rechazado o como merma, con su motivo y, cuando sea posible, una foto. Respeta la cadena de frío que el sistema exige para los productos refrigerados.',
      'La administración aprueba cuentas, asigna roles y no puede quitarse su propio rol ni desactivarse. La coordinación aprueba o rechaza solicitudes con motivo y revisa compras y aportes.',
    ],
  },
  {
    titulo: '5. Donantes',
    roles: ['donante'],
    parrafos: [
      'Solo dona alimentos que sean tuyos o que tengas derecho a donar, aptos para el consumo humano, dentro de su fecha de vencimiento, en envases íntegros y con su etiqueta legible. Informa al anunciar la donación cualquier condición especial de conservación (por ejemplo, refrigeración).',
      'El Banco revisa cada donación al recibirla y puede rechazar total o parcialmente lo que no cumpla las normas de inocuidad (Ley 830 de Sanidad Agropecuaria e Inocuidad Alimentaria). Lo rechazado no entra al inventario y queda registrado con su motivo.',
      'Una vez recibida, la donación pasa a ser del Banco, que decide su destino según las necesidades de las organizaciones y emergencias. Puedes seguir en el sistema a cuántas entregas llegó tu donación.',
      'La constancia de recepción que emita el Banco sirve como respaldo de la donación. Si deseas deducirla de tus impuestos, la deducción y su valuación se rigen por la Ley 843 y su reglamento y son tu responsabilidad; consulta a tu asesor tributario.',
    ],
  },
  {
    titulo: '6. Organizaciones beneficiarias',
    roles: ['organizacion'],
    parrafos: [
      'Solo pueden pedir alimentos las organizaciones verificadas por el Banco. Debes mantener actualizados los datos de tu organización, su responsable y el número de personas que atiendes, y presentar los respaldos que el Banco pida (por ejemplo, personería jurídica o acta).',
      'Los alimentos recibidos son solo para las personas que atiende tu organización. No puedes venderlos, canjearlos, entregarlos a terceros ajenos a tu labor ni usarlos con fines políticos o comerciales.',
      'Al recibir una entrega, la persona que firma confirma cantidades y estado. Conserva los alimentos en condiciones adecuadas y consúmelos antes de su vencimiento. Avisa al Banco si algún producto llega en mal estado.',
      'El incumplimiento de estas reglas permite al Banco suspender las entregas y la cuenta de la organización.',
    ],
  },
  {
    titulo: '7. Inocuidad y trazabilidad',
    parrafos: [
      'Cada lote guarda su origen (donación o compra), sus movimientos y las entregas en que salió, para poder seguir un alimento de punta a punta y retirarlo si hiciera falta. Por eso los registros no se borran: se desactivan o se corrigen con un movimiento que queda en la bitácora.',
      'El sistema no permite entregar lotes vencidos ni cambiar la fecha de vencimiento de un lote ya vencido.',
    ],
  },
  {
    titulo: '8. Datos personales',
    parrafos: [
      'El Banco trata tus datos conforme a los artículos 21 y 130 de la Constitución, al Reglamento de Tecnologías de Información y Comunicación (Decreto Supremo 1793) y a lo que explica el Aviso de privacidad, que forma parte de estos términos. Puedes pedir conocer, corregir o eliminar tus datos por el contacto del final.',
    ],
  },
  {
    titulo: '9. Archivos y evidencias',
    parrafos: [
      'Solo se aceptan archivos PDF, Word (docx), Excel (xlsx), fotos JPG o PNG (hasta 10 MB) y videos MP4 (hasta 100 MB). Al subir un archivo declaras que tienes derecho a hacerlo y que no contiene datos de terceros innecesarios. El Banco puede usar las fotos de recepciones y entregas como respaldo y para rendir cuentas, sin publicar datos personales.',
    ],
  },
  {
    titulo: '10. Disponibilidad y responsabilidad',
    parrafos: [
      'El Banco procura que el sistema esté disponible, pero puede haber interrupciones por mantenimiento o fallas del servicio de alojamiento. Haz copias de los documentos que necesites conservar.',
      'Cada persona responde por la veracidad de lo que registra. El Banco no responde por el mal uso que un tercero haga de una cuenta cuya contraseña fue compartida.',
    ],
  },
  {
    titulo: '11. Suspensión de cuentas',
    parrafos: [
      'El Banco puede desactivar una cuenta que incumpla estos términos o que lleve tiempo sin uso. Al desactivarla, la sesión se corta de inmediato. Los registros hechos con esa cuenta se conservan por trazabilidad.',
    ],
  },
  {
    titulo: '12. Cambios, ley aplicable y contacto',
    parrafos: [
      'El Banco puede actualizar estos términos. Si el cambio es importante, el sistema te pedirá aceptarlos de nuevo al entrar.',
      'Estos términos se rigen por las leyes del Estado Plurinacional de Bolivia. Para consultas, reclamos o pedidos sobre tus datos, escribe al Banco de Alimentos de Bolivia por ' + CONTACTO_BAB + '.',
    ],
  },
];

export function seccionesPara(rol?: string) {
  return SECCIONES_TERMINOS.filter((s) => !s.roles || !rol || s.roles.includes(rol as RolTerminos));
}
