import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const RESULTADOS_VISITA = ['aprobada', 'observada', 'suspendida'] as const;

/**
 * Lista de chequeo de la visita de monitoreo a una organización beneficiaria. Basada en las visitas
 * anuales de los bancos de Feeding America y en los Estándares 4, 7 y 8 de la GFN.
 */
export const PUNTOS_VISITA = [
  { clave: 'almacenSeguro', texto: 'Almacén limpio, seco, sin plagas y con los alimentos sobre tarimas o estantes' },
  { clave: 'frioControlado', texto: 'Refrigerador o congelador con termómetro y temperatura en rango (si recibe fríos)' },
  { clave: 'primeroEnVencer', texto: 'Entrega primero lo que vence antes y no guarda productos vencidos' },
  { clave: 'registrosAlDia', texto: 'Lleva registro de personas atendidas y de lo recibido' },
  { clave: 'personaCapacitada', texto: 'Al menos una persona capacitada en manipulación de alimentos' },
  { clave: 'sinCobro', texto: 'No cobra ni vende los alimentos donados' },
  { clave: 'sinDiscriminacion', texto: 'Atiende sin discriminar (religión, origen, partido político, etc.) y sin exigir nada a cambio' },
  { clave: 'avisosRetiro', texto: 'Sabe qué hacer si el banco avisa un retiro de producto' },
] as const;

@Schema({ collection: 'visitas', timestamps: true })
export class Visita {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Organizacion', required: true }) organizacionId: Types.ObjectId;
  @Prop({ required: true }) fecha: Date;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' }) responsableId?: Types.ObjectId;
  @Prop({ type: SchemaTypes.Mixed, default: {} }) lista: Record<string, boolean>;
  @Prop({ default: 0 }) cumplidos: number;
  @Prop({ default: 0 }) total: number;
  @Prop({ enum: RESULTADOS_VISITA, required: true }) resultado: string;
  @Prop() observaciones?: string;
  @Prop() proximaVisita?: Date;
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Archivo' }], default: [] }) archivos: Types.ObjectId[];
  @Prop({ default: true }) activo: boolean;
}

export type VisitaDocument = HydratedDocument<Visita>;
export const VisitaSchema = SchemaFactory.createForClass(Visita);
VisitaSchema.index({ organizacionId: 1, fecha: -1 });
