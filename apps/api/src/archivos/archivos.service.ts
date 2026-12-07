import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Archivo } from './schemas/archivo.schema';
import { validarArchivo, validarContenido, validarTabla } from './archivos.reglas';

export const CARPETA_UPLOADS = join(process.cwd(), 'uploads');

export interface ArchivoSubido {
  nombre: string;
  mime: string;
  buffer: Buffer;
}

@Injectable()
export class ArchivosService extends BaseCrudService<Archivo> {
  protected readonly tabla = 'archivos';
  protected camposBusqueda = ['nombreOriginal', 'tabla'];
  protected filtrosPermitidos = ['tabla', 'registroId'];
  private readonly logger = new Logger(ArchivosService.name);
  private readonly usaCloudinary: boolean;

  constructor(
    @InjectModel(Archivo.name) model: Model<Archivo>,
    bitacora: BitacoraService,
    config: ConfigService,
  ) {
    super(model, bitacora);
    const cloud_name = config.get<string>('CLOUDINARY_CLOUD_NAME');
    const api_key = config.get<string>('CLOUDINARY_API_KEY');
    const api_secret = config.get<string>('CLOUDINARY_API_SECRET');
    this.usaCloudinary = Boolean(cloud_name && api_key && api_secret);
    if (this.usaCloudinary) {
      cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
    } else {
      this.logger.warn('Cloudinary no está configurado: los archivos se guardan en la carpeta uploads/');
    }
  }

  async subir(
    archivo: ArchivoSubido,
    tabla: string,
    usuarioId: string,
    urlBase: string,
    registroId?: string,
  ) {
    tabla = validarTabla(tabla);
    const { formato, tipo } = validarArchivo(archivo.nombre, archivo.mime, archivo.buffer.length);
    validarContenido(formato, archivo.buffer);
    let url: string;
    let publicId: string;
    if (this.usaCloudinary) {
      const res = await this.subirACloudinary(archivo.buffer, tabla, tipo);
      url = res.secure_url;
      publicId = res.public_id;
    } else {
      publicId = `bab/${tabla}/${randomUUID()}.${formato}`;
      const destino = join(CARPETA_UPLOADS, tabla);
      await mkdir(destino, { recursive: true });
      await writeFile(join(CARPETA_UPLOADS, publicId.replace(/^bab\//, '')), archivo.buffer);
      url = `${urlBase}/uploads/${publicId.replace(/^bab\//, '')}`;
    }
    return this.crear(
      {
        url,
        publicId,
        tipo,
        formato,
        tamanoBytes: archivo.buffer.length,
        nombreOriginal: archivo.nombre,
        tabla,
        registroId: registroId ? new Types.ObjectId(registroId) : undefined,
        subidoPor: new Types.ObjectId(usuarioId),
      },
      usuarioId,
    );
  }

  private subirACloudinary(buffer: Buffer, tabla: string, tipo: string): Promise<UploadApiResponse> {
    const resource_type = tipo === 'video' ? 'video' : tipo === 'imagen' ? 'image' : 'raw';
    return new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: `bab/${tabla}`, resource_type }, (err, res) =>
          err || !res ? reject(err) : resolve(res),
        )
        .end(buffer);
    });
  }
}
