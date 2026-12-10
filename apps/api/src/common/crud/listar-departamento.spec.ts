import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Model, Mongoose, Schema } from 'mongoose';
import { BitacoraService } from '../../bitacora/bitacora.service';
import { DonantesService } from '../../donantes/donantes.service';
import { DonanteSchema } from '../../donantes/schemas/donante.schema';
import { EmergenciasService } from '../../emergencias/emergencias.service';
import { EmergenciaSchema } from '../../emergencias/schemas/emergencia.schema';
import { OrganizacionesService } from '../../organizaciones/organizaciones.service';
import { OrganizacionSchema } from '../../organizaciones/schemas/organizacion.schema';
import { UbicacionesService } from '../../ubicaciones/ubicaciones.service';
import { UbicacionSchema } from '../../ubicaciones/schemas/ubicacion.schema';
import { UsuariosService } from '../../usuarios/usuarios.service';
import { UsuarioSchema } from '../../usuarios/schemas/usuario.schema';
import { ListarGeoQueryDto } from '../dto/listar-query.dto';
import { DEPARTAMENTOS_BO } from '../geo';
import { BaseCrudService } from './base-crud.service';

function probarListado<T>(
  nombre: string,
  schema: Schema<T>,
  // Algunos servicios reciben más dependencias (conexión, otros modelos); aquí no se usan
  Servicio: new (modelo: Model<T>, bitacora: BitacoraService, ...otros: any[]) => BaseCrudService<T>,
  campoBusqueda: string,
) {
  describe(nombre, () => {
    const modelo = new Mongoose().model<T>(nombre, schema);
    const servicio = new Servicio(modelo, {} as BitacoraService);

    afterEach(() => jest.restoreAllMocks());

    const prepararConsulta = () => {
      const consulta = modelo.find();
      jest.spyOn(consulta, 'lean').mockResolvedValue([]);
      const buscar = jest.spyOn(modelo, 'find').mockReturnValue(consulta);
      const contar = jest.spyOn(modelo, 'countDocuments').mockResolvedValue(31);
      return { consulta, buscar, contar };
    };

    it('aplica el departamento en la consulta y en el total, junto con la búsqueda y la paginación', async () => {
      const { consulta, buscar, contar } = prepararConsulta();
      const saltar = jest.spyOn(consulta, 'skip');
      const limitar = jest.spyOn(consulta, 'limit');
      const resultado = await servicio.listar({ departamento: 'LP', q: 'punto.sur', page: 2, limit: 15 });

      const filtro = { 'geo.departamento': 'LP', $or: expect.arrayContaining([{ [campoBusqueda]: /punto\.sur/i }]) };
      expect(buscar).toHaveBeenCalledWith(filtro);
      expect(contar).toHaveBeenCalledWith(filtro);
      expect(saltar).toHaveBeenCalledWith(15);
      expect(limitar).toHaveBeenCalledWith(15);
      expect(resultado).toEqual({ data: [], total: 31, page: 2, limit: 15 });
    });

    it('sin departamento conserva los registros con y sin ubicación', async () => {
      const { buscar, contar } = prepararConsulta();
      await servicio.listar({});
      expect(buscar).toHaveBeenCalledWith({});
      expect(contar).toHaveBeenCalledWith({});
    });
  });
}

describe('Listados por departamento', () => {
  probarListado('donantes', DonanteSchema, DonantesService, 'nombre');
  probarListado('organizaciones', OrganizacionSchema, OrganizacionesService, 'nombre');
  probarListado('emergencias', EmergenciaSchema, EmergenciasService, 'zona');
  probarListado('ubicaciones', UbicacionSchema, UbicacionesService, 'nombre');
  probarListado('usuarios', UsuarioSchema, UsuariosService, 'nombre');
});

describe('Parámetro departamento', () => {
  const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: false });
  const validar = (query: Record<string, unknown>) => pipe.transform(query, { type: 'query', metatype: ListarGeoQueryDto });

  it.each(DEPARTAMENTOS_BO)('acepta %s y conserva la transformación de los parámetros de paginación', async (departamento) => {
    await expect(validar({ departamento, page: '2' })).resolves.toMatchObject({ departamento, page: 2 });
  });

  it.each(['XX', '', ['LP', 'CB']])('rechaza el valor inválido %j', async (departamento) => {
    await expect(validar({ departamento })).rejects.toBeInstanceOf(BadRequestException);
  });
});
