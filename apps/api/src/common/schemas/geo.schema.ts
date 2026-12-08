import { Prop, Schema } from '@nestjs/mongoose';
import { DEPARTAMENTOS_BO } from '../geo';

/* Dónde está algo o alguien en Bolivia: el departamento siempre, el punto exacto si se marcó en el mapa */
@Schema({ _id: false })
export class Geo {
  @Prop({ enum: DEPARTAMENTOS_BO }) departamento?: string;
  @Prop({ trim: true }) municipio?: string;
  @Prop({ min: -90, max: 90 }) lat?: number;
  @Prop({ min: -180, max: 180 }) lng?: number;
}
