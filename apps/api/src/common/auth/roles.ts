export const ROLES = [
  'administrador',
  'coordinador',
  'voluntario',
  'donante',
  'organizacion',
] as const;
export type RolNombre = (typeof ROLES)[number];

export interface UsuarioToken {
  sub: string;
  email: string;
  nombre: string;
  rol: RolNombre;
}
