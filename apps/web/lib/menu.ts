import type { UsuarioSesion } from './api';

type Rol = UsuarioSesion['rol'];

export interface ItemMenu {
  href: string;
  texto: string;
  roles?: Rol[];
}

const GESTION: Rol[] = ['administrador', 'coordinador'];
const BODEGA: Rol[] = ['administrador', 'coordinador', 'voluntario'];

/** Menú lateral con enlaces a todos los módulos, agrupado como en la guía. */
export const MENU: { grupo: string; items: ItemMenu[] }[] = [
  {
    grupo: 'General',
    items: [
      { href: '/', texto: 'Inicio' },
      { href: '/informes', texto: 'Informes', roles: BODEGA },
    ],
  },
  {
    grupo: 'Donantes y dinero',
    items: [
      { href: '/donantes', texto: 'Donantes', roles: GESTION },
      { href: '/convenios', texto: 'Convenios', roles: GESTION },
      { href: '/aportes', texto: 'Aportes', roles: GESTION },
      { href: '/proveedores', texto: 'Proveedores', roles: GESTION },
      { href: '/compras', texto: 'Compras', roles: GESTION },
    ],
  },
  {
    grupo: 'Bodega e inventario',
    items: [
      { href: '/donaciones', texto: 'Donaciones', roles: BODEGA },
      { href: '/lotes', texto: 'Lotes', roles: BODEGA },
      { href: '/movimientos', texto: 'Movimientos', roles: BODEGA },
      { href: '/productos', texto: 'Productos', roles: BODEGA },
      { href: '/categorias', texto: 'Categorías', roles: BODEGA },
      { href: '/ubicaciones', texto: 'Ubicaciones', roles: BODEGA },
    ],
  },
  {
    grupo: 'Beneficiarios y entregas',
    items: [
      { href: '/solicitudes', texto: 'Solicitudes', roles: ['administrador', 'coordinador', 'voluntario', 'organizacion'] },
      { href: '/entregas', texto: 'Entregas', roles: BODEGA },
      { href: '/organizaciones', texto: 'Organizaciones', roles: GESTION },
      { href: '/emergencias', texto: 'Emergencias', roles: GESTION },
    ],
  },
  {
    grupo: 'Administración',
    items: [
      { href: '/usuarios', texto: 'Usuarios', roles: ['administrador'] },
      { href: '/archivos', texto: 'Archivos', roles: GESTION },
      { href: '/bitacora', texto: 'Bitácora', roles: GESTION },
    ],
  },
  { grupo: 'Mi cuenta', items: [{ href: '/cuenta', texto: 'Mi cuenta y contraseña' }] },
];

export const puedeVer = (item: ItemMenu, rol?: Rol) =>
  !item.roles || (rol ? rol === 'administrador' || item.roles.includes(rol) : false);
