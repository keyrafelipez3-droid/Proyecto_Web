/** Los 5 roles del sistema (tabla roles). */
export const ROLES = [
  'administrador',
  'coordinador',
  'voluntario',
  'donante',
  'organizacion',
] as const;
export type RolNombre = (typeof ROLES)[number];

/** Usuario que viaja dentro del token JWT. */
export interface UsuarioToken {
  sub: string;
  email: string;
  nombre: string;
  rol: RolNombre;
}
