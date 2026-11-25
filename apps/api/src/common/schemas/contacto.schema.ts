import { Prop, Schema } from '@nestjs/mongoose';

/** Sub-documento { nombre, telefono, email } (donantes y proveedores). */
@Schema({ _id: false })
export class Contacto {
  @Prop() nombre?: string;
  @Prop() telefono?: string;
  @Prop({ lowercase: true, trim: true }) email?: string;
}
