import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import {
  InjectModel,
  InjectConnection,
} from '@nestjs/mongoose';

import { Connection, Model, Types } from 'mongoose';
import { randomUUID } from 'crypto';
import PDFDocument from 'pdfkit';

import {
  Certificado,
  CertificadoDocument,
} from './schemas/certificado.schema';

import { CreateCertificadoDto } from './dto/create-certificado.dto';
import { UsuarioToken } from '../common/auth/roles';

@Injectable()
export class CertificadosService {
  constructor(
    @InjectModel(Certificado.name)
    private readonly certificadoModel: Model<CertificadoDocument>,

    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async crear(
    dto: CreateCertificadoDto,
    user: UsuarioToken,
  ) {
    if (user.rol !== 'administrador') {
      throw new ForbiddenException(
        'Solo el administrador puede emitir certificados',
      );
    }

    const id = new Types.ObjectId(dto.beneficiarioId);

    let nombreBeneficiario = '';
    let cantidadParticipaciones = 0;
    let pesoKg = 0;
    let montoBs = 0;
    let usuarioId: Types.ObjectId | undefined;
    let donanteId: Types.ObjectId | undefined;

    if (dto.tipo === 'voluntariado') {
      const voluntario = await this.connection
        .collection('usuarios')
        .findOne({ _id: id, estado: 'activo' });

      if (!voluntario) {
        throw new NotFoundException(
          'Voluntario no encontrado',
        );
      }

      const rol = await this.connection
        .collection('roles')
        .findOne({
          _id: voluntario.rolId,
          nombre: 'voluntario',
        });

      if (!rol) {
        throw new BadRequestException(
          'El usuario no tiene el rol de voluntario',
        );
      }

      const participaciones = await this.connection
        .collection('donaciones')
        .find({
          voluntarioId: id,
          activo: true,
          estado: 'recibida',
        })
        .project({ _id: 1 })
        .toArray();
      cantidadParticipaciones = participaciones.length;

      if (cantidadParticipaciones === 0) {
        throw new BadRequestException(
          'El voluntario no tiene participaciones registradas',
        );
      }

      nombreBeneficiario = voluntario.nombre;
      usuarioId = id;
    } else if (dto.tipo === 'donacion') {
      const donante = await this.connection
        .collection('donantes')
        .findOne({ _id: id, activo: true });

      if (!donante) {
        throw new NotFoundException(
          'Donante no encontrado',
        );
      }
      if (!donante.usuarioId) {
        throw new BadRequestException(
          'El donante debe tener una cuenta de usuario vinculada para consultar su certificado',
        );
      }

      const donaciones = await this.connection
        .collection('donaciones')
        .find({
          donanteId: id,
          activo: true,
          estado: 'recibida',
        })
        .toArray();

      const aportes = await this.connection
        .collection('aportes')
        .find({
          donanteId: id,
          activo: true,
          monto: { $gt: 0 },
        })
        .toArray();

      const aportesValidos = aportes.filter((item) => Number(item.monto) > 0);

      pesoKg = donaciones.reduce(
        (total, item) => total + (item.pesoKg || 0),
        0,
      );

      montoBs = aportes.reduce(
        (total, item) => total + (item.monto || 0),
        0,
      );

      cantidadParticipaciones =
        donaciones.length + aportesValidos.length;

      if (cantidadParticipaciones === 0) {
        throw new BadRequestException(
          'El donante no tiene donaciones recibidas ni aportes registrados',
        );
      }

      nombreBeneficiario = donante.nombre;
      donanteId = id;
      usuarioId = donante.usuarioId;
    } else {
      throw new BadRequestException(
        'Tipo de certificado incorrecto',
      );
    }

    const prefijo =
      dto.tipo === 'voluntariado' ? 'VOL' : 'DON';

    const codigo =
      `CERT-${prefijo}-${randomUUID().toUpperCase()}`;

    return this.certificadoModel.create({
      codigo,
      tipo: dto.tipo,
      usuarioId,
      donanteId,
      nombreBeneficiario,
      descripcion:
        dto.descripcion?.trim() ||
        (dto.tipo === 'voluntariado'
          ? 'Por su participación en las actividades solidarias del Banco de Alimentos de Bolivia.'
          : 'Por sus donaciones y contribuciones solidarias al Banco de Alimentos de Bolivia.'),
      cantidadParticipaciones,
      montoBs: Math.round(montoBs * 100) / 100,
      pesoKg: Math.round(pesoKg * 100) / 100,
      fechaEmision: new Date(),
      emitidoPor: new Types.ObjectId(user.sub),
      nombreAdministrador: user.nombre,
      activo: true,
    });
  }

  async listar(user: UsuarioToken) {
    if (user.rol === 'administrador') {
      return this.certificadoModel
        .find()
        .sort({ fechaEmision: -1 })
        .exec();
    }

    const userId = new Types.ObjectId(user.sub);
    const filter: Record<string, unknown> = { usuarioId: userId, activo: true };
    if (user.rol === 'donante') {
      const donante = await this.connection.collection('donantes').findOne({ usuarioId: userId, activo: true });
      filter.$or = [
        { usuarioId: userId },
        ...(donante ? [{ donanteId: donante._id }] : []),
      ];
      delete filter.usuarioId;
    }
    return this.certificadoModel
      .find(filter)
      .sort({ fechaEmision: -1 })
      .exec();
  }

  async beneficiariosElegibles() {
    const usuarios = await this.connection.collection('usuarios').aggregate([
      { $match: { estado: 'activo' } },
      { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'rol' } },
      { $unwind: '$rol' },
      { $match: { 'rol.nombre': 'voluntario' } },
      { $lookup: { from: 'donaciones', let: { uid: '$_id' }, pipeline: [
        { $match: { $expr: { $and: [{ $eq: ['$voluntarioId', '$$uid'] }, { $eq: ['$activo', true] }, { $eq: ['$estado', 'recibida'] }] } } },
        { $count: 'total' },
      ], as: 'participaciones' } },
      { $project: { _id: 1, nombre: 1, total: { $ifNull: [{ $arrayElemAt: ['$participaciones.total', 0] }, 0] } } },
      { $match: { total: { $gt: 0 } } },
      { $sort: { nombre: 1 } },
    ]).toArray();

    const donantes = await this.connection.collection('donantes').aggregate([
      { $match: { activo: true, usuarioId: { $exists: true, $ne: null } } },
      { $lookup: { from: 'donaciones', let: { did: '$_id' }, pipeline: [
        { $match: { $expr: { $and: [{ $eq: ['$donanteId', '$$did'] }, { $eq: ['$activo', true] }, { $eq: ['$estado', 'recibida'] }] } } },
        { $group: { _id: null, total: { $sum: 1 }, peso: { $sum: '$pesoKg' } } },
      ], as: 'donaciones' } },
      { $lookup: { from: 'aportes', let: { did: '$_id' }, pipeline: [
        { $match: { $expr: { $and: [{ $eq: ['$donanteId', '$$did'] }, { $eq: ['$activo', true] }, { $gt: ['$monto', 0] }] } } },
        { $group: { _id: null, total: { $sum: 1 }, monto: { $sum: '$monto' } } },
      ], as: 'aportes' } },
      { $project: {
        _id: 1, nombre: 1, usuarioId: 1,
        nd: { $ifNull: [{ $arrayElemAt: ['$donaciones.total', 0] }, 0] },
        kg: { $ifNull: [{ $arrayElemAt: ['$donaciones.peso', 0] }, 0] },
        na: { $ifNull: [{ $arrayElemAt: ['$aportes.total', 0] }, 0] },
        bs: { $ifNull: [{ $arrayElemAt: ['$aportes.monto', 0] }, 0] },
      } },
      { $match: { $expr: { $gt: [{ $add: ['$nd', '$na'] }, 0] } } },
      { $sort: { nombre: 1 } },
    ]).toArray();

    return [
      ...usuarios.map((u) => ({ id: String(u._id), tipo: 'voluntariado', nombre: u.nombre, detalle: `${u.total} participación(es) registrada(s)` })),
      ...donantes.map((d) => ({ id: String(d._id), tipo: 'donacion', nombre: d.nombre, detalle: `${d.nd} donación(es), ${d.na} aporte(s) · ${Number(d.kg).toFixed(2)} kg · Bs ${Number(d.bs).toFixed(2)}`, usuarioVinculado: Boolean(d.usuarioId) })),
    ];
  }

  async buscarPorId(
    id: string,
    user: UsuarioToken,
  ) {
    const certificado = await this.certificadoModel
      .findById(id)
      .exec();

    if (!certificado) {
      throw new NotFoundException(
        'Certificado no encontrado',
      );
    }

    if (
      user.rol !== 'administrador' &&
      (
        certificado.usuarioId?.toString() !== user.sub ||
        !certificado.activo
      )
    ) {
      throw new ForbiddenException(
        'No tienes permiso para consultar este certificado',
      );
    }

    return certificado;
  }

  async anular(
    id: string,
    user: UsuarioToken,
  ) {
    if (user.rol !== 'administrador') {
      throw new ForbiddenException(
        'Solo el administrador puede anular certificados',
      );
    }

    const certificado = await this.certificadoModel
      .findByIdAndUpdate(
        id,
        { activo: false },
        { new: true },
      )
      .exec();

    if (!certificado) {
      throw new NotFoundException(
        'Certificado no encontrado',
      );
    }

    return certificado;
  }

  async generarPdf(
    id: string,
    user: UsuarioToken,
  ): Promise<Buffer> {
    const certificado = await this.buscarPorId(id, user);

    if (!certificado.activo) {
      throw new BadRequestException(
        'El certificado está anulado',
      );
    }

    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 50,
      });

      const buffers: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => {
        buffers.push(chunk);
      });

      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });

      doc.on('error', reject);

      const ancho = doc.page.width;
      const alto = doc.page.height;

      doc
        .rect(20, 20, ancho - 40, alto - 40)
        .lineWidth(4)
        .strokeColor('#24533C')
        .stroke();

      doc
        .rect(29, 29, ancho - 58, alto - 58)
        .lineWidth(1)
        .strokeColor('#B89B52')
        .stroke();

      doc
        .font('Helvetica-Bold')
        .fontSize(19)
        .fillColor('#24533C')
        .text(
          'BANCO DE ALIMENTOS DE BOLIVIA',
          50,
          65,
          { align: 'center' },
        );

      doc
        .font('Times-Bold')
        .fontSize(45)
        .text('CERTIFICADO', 50, 110, {
          align: 'center',
        });

      doc
        .font('Helvetica-Bold')
        .fontSize(21)
        .fillColor('#92753A')
        .text(
          certificado.tipo === 'voluntariado'
            ? 'DE VOLUNTARIADO'
            : 'DE DONACIÓN',
          50,
          165,
          { align: 'center' },
        );

      doc
        .font('Helvetica')
        .fontSize(14)
        .fillColor('#333333')
        .text(
          'Se otorga el presente certificado a:',
          50,
          210,
          { align: 'center' },
        );

      doc
        .font('Times-BoldItalic')
        .fontSize(30)
        .fillColor('#24533C')
        .text(
          certificado.nombreBeneficiario,
          80,
          240,
          {
            width: ancho - 160,
            height: 70,
            align: 'center',
            ellipsis: true,
          },
        );

      doc
        .font('Helvetica')
        .fontSize(13)
        .fillColor('#333333')
        .text(
          certificado.descripcion,
          100,
          320,
          {
            width: ancho - 200,
            height: 90,
            align: 'center',
            ellipsis: true,
          },
        );

      const detalle =
        certificado.tipo === 'voluntariado'
          ? `Participaciones registradas: ${certificado.cantidadParticipaciones}`
          : `Alimentos: ${certificado.pesoKg.toFixed(2)} kg | Aportes: Bs ${certificado.montoBs.toFixed(2)}`;

      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text(detalle, 50, 420, {
          align: 'center',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .text(
          `Fecha: ${certificado.fechaEmision.toLocaleDateString('es-BO', {
            timeZone: 'America/La_Paz',
          })}`,
          70,
          470,
          { width: 280, align: 'center' },
        );

      doc.text(
        certificado.nombreAdministrador,
        ancho - 350,
        470,
        { width: 280, align: 'center' },
      );

      doc.text(
        'Administrador responsable',
        ancho - 350,
        490,
        { width: 280, align: 'center' },
      );

      doc
        .fontSize(9)
        .fillColor('#666666')
        .text(
          `Código: ${certificado.codigo}`,
          50,
          540,
          { align: 'center' },
        );

      doc.end();
    });
  }
}
