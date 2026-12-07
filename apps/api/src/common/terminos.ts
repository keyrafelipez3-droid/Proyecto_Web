import { SetMetadata } from '@nestjs/common';

// Versión vigente de los términos y condiciones (debe coincidir con la web y el móvil).
// Al cambiarla, todos los usuarios deben aceptarlos de nuevo al entrar.
export const VERSION_TERMINOS = '2026-12-07';

export const SIN_TERMINOS_KEY = 'sinTerminos';
/** La ruta funciona aunque el usuario todavía no haya aceptado los términos vigentes. */
export const SinTerminos = () => SetMetadata(SIN_TERMINOS_KEY, true);
