import {
  BadRequestException,
  Body,
  ForbiddenException,
  Controller,
  Get,
  Param,
  Patch,
  PayloadTooLargeException,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import '@fastify/multipart';
import { isValidObjectId } from 'mongoose';
import { ArchivosService, ArchivoSubido } from './archivos.service';
import { AsociarArchivoDto, SubirArchivoDto } from './dto/archivo.dto';
import { MAX_VIDEO, validarTabla } from './archivos.reglas';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('archivos')
@Protegido('coordinador', 'voluntario')
@Controller('archivos')
export class ArchivosController {
  constructor(private readonly service: ArchivosService) {}

  @Post()
  @Protegido('coordinador', 'voluntario', 'organizacion', 'donante')
  @ApiOperation({ summary: 'Subir un archivo (multipart: archivo + tabla). Devuelve { _id, url, ... }' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: SubirArchivoDto })
  async subir(@Req() req: FastifyRequest, @UsuarioActual() user: UsuarioToken) {
    if (!req.isMultipart()) throw new BadRequestException('Envía el archivo como multipart/form-data');
    let archivo: ArchivoSubido | undefined;
    const campos: Record<string, string> = {};
    try {
      for await (const part of req.parts({ limits: { fileSize: MAX_VIDEO, files: 1 } })) {
        if (part.type === 'file') {
          archivo = { nombre: part.filename, mime: part.mimetype, buffer: await part.toBuffer() };
        } else {
          campos[part.fieldname] = String(part.value);
        }
      }
    } catch (e) {
      if ((e as { code?: string }).code === 'FST_REQ_FILE_TOO_LARGE') {
        throw new PayloadTooLargeException('El archivo supera el máximo permitido (100 MB para videos, 10 MB para el resto)');
      }
      throw e;
    }
    if (!archivo) throw new BadRequestException('Falta el campo "archivo"');
    validarTabla(campos.tabla);
    if (campos.registroId && (user.rol === 'donante' || user.rol === 'organizacion')) {
      // Un donante u organización no puede colgar archivos en registros ajenos (OWASP API1: BOLA).
      throw new ForbiddenException('Solo el personal del Banco puede asociar archivos a un registro');
    }
    if (campos.registroId && !isValidObjectId(campos.registroId)) {
      throw new BadRequestException('registroId no es un id válido');
    }
    const urlBase = `${req.protocol}://${req.headers.host}`;
    return this.service.subir(archivo, campos.tabla, user.sub, urlBase, campos.registroId);
  }

  @Get()
  @ApiOperation({ summary: 'Listar archivos (filtros: tabla, registroId, tipo)' })
  @ApiQuery({ name: 'tabla', required: false })
  @ApiQuery({ name: 'registroId', required: false })
  listar(
    @Query() query: ListarQueryDto,
    @Query('tabla') tabla?: string,
    @Query('registroId') registroId?: string,
  ) {
    return this.service.listar({ ...query, tabla, registroId });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver un archivo' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Asociar el archivo a su registro: { registroId }' })
  asociar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: AsociarArchivoDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: 'Desactivar un archivo' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.desactivar(id, user.sub);
  }
}
