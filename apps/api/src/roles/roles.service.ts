import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { PERMISOS_POR_ROL, Rol } from './schemas/rol.schema';
import { ROLES, RolNombre } from '../common/auth/roles';

@Injectable()
export class RolesService extends BaseCrudService<Rol> {
  protected readonly tabla = 'roles';

  constructor(@InjectModel(Rol.name) model: Model<Rol>, bitacora: BitacoraService) {
    super(model, bitacora);
  }

  async buscarPorNombre(nombre: RolNombre) {
    const rol = await this.model.findOne({ nombre }).lean();
    if (!rol) throw new NotFoundException(`No existe el rol ${nombre}. ¿Corriste npm run seed?`);
    return rol;
  }

  /** Crea los 5 roles si no existen (lo usa el seed). */
  async asegurarRoles(): Promise<void> {
    for (const nombre of ROLES) {
      await this.model.updateOne(
        { nombre },
        { $setOnInsert: { nombre, permisos: PERMISOS_POR_ROL[nombre], activo: true } },
        { upsert: true },
      );
    }
  }
}
