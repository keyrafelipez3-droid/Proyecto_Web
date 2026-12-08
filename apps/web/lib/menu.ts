import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeftRight,
  Boxes,
  Building2,
  ChartColumn,
  ClipboardList,
  FileSignature,
  HandCoins,
  HeartHandshake,
  House,
  PackageCheck,
  PackageOpen,
  Paperclip,
  ScrollText,
  ShoppingCart,
  Siren,
  Tags,
  Truck,
  UserRound,
  Users,
  Wheat,
  Warehouse,
  Signature,
  Award,
} from 'lucide-react';
import type { UsuarioSesion } from './api';

type Rol = UsuarioSesion['rol'];

export interface ItemMenu {
  href: string;
  texto: string;
  icono: LucideIcon;
  roles?: Rol[];
}

const GESTION: Rol[] = ['administrador', 'coordinador'];
const BODEGA: Rol[] = ['administrador', 'coordinador', 'voluntario'];

export const MENU: { grupo: string; items: ItemMenu[] }[] = [
  {
    grupo: 'General',
    items: [
      { href: '/', texto: 'Inicio', icono: House },
      { href: '/informes', texto: 'Informes', icono: ChartColumn, roles: BODEGA },
    ],
  },
  {
    grupo: 'Donantes y dinero',
    items: [
      { href: '/donantes', texto: 'Donantes', icono: HeartHandshake, roles: GESTION },
      { href: '/convenios', texto: 'Convenios', icono: FileSignature, roles: GESTION },
      { href: '/aportes', texto: 'Aportes', icono: HandCoins, roles: GESTION },
      { href: '/proveedores', texto: 'Proveedores', icono: Truck, roles: GESTION },
      { href: '/compras', texto: 'Compras', icono: ShoppingCart, roles: GESTION },
    ],
  },
  {
    grupo: 'Bodega e inventario',
    items: [
      { href: '/donaciones', texto: 'Donaciones', icono: PackageOpen, roles: BODEGA },
      { href: '/lotes', texto: 'Lotes', icono: Boxes, roles: BODEGA },
      { href: '/movimientos', texto: 'Movimientos', icono: ArrowLeftRight, roles: BODEGA },
      { href: '/productos', texto: 'Productos', icono: Wheat, roles: BODEGA },
      { href: '/categorias', texto: 'Categorías', icono: Tags, roles: BODEGA },
      { href: '/ubicaciones', texto: 'Ubicaciones', icono: Warehouse, roles: BODEGA },
    ],
  },
  {
    grupo: 'Beneficiarios y entregas',
    items: [
      { href: '/solicitudes', texto: 'Solicitudes', icono: ClipboardList, roles: ['administrador', 'coordinador', 'voluntario', 'organizacion'] },
      { href: '/entregas', texto: 'Entregas', icono: PackageCheck, roles: BODEGA },
      { href: '/organizaciones', texto: 'Organizaciones', icono: Building2, roles: GESTION },
      { href: '/emergencias', texto: 'Emergencias', icono: Siren, roles: GESTION },
    ],
  },
  {
    grupo: 'Administración',
    items: [
      { href: '/usuarios', texto: 'Usuarios', icono: Users, roles: ['administrador'] },
      { href: '/archivos', texto: 'Archivos', icono: Paperclip, roles: GESTION },
      { href: '/bitacora', texto: 'Bitácora', icono: ScrollText, roles: GESTION },
      { href: '/firmas', texto: 'Firmas de términos', icono: Signature, roles: ['administrador'] },
      { href: '/certificados', texto: 'Certificados', icono: Award, roles: ['administrador'] },
    ],
  },
  { grupo: 'Mi cuenta', items: [{ href: '/cuenta', texto: 'Mi cuenta y contraseña', icono: UserRound }] },
];

export const puedeVer = (item: ItemMenu, rol?: Rol) =>
  !item.roles || (rol ? rol === 'administrador' || item.roles.includes(rol) : false);

export const iconoDeRuta = (ruta: string): LucideIcon | undefined =>
  MENU.flatMap((g) => g.items).find((i) => i.href !== '/' && ruta.startsWith(i.href))?.icono;
