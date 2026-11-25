import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthCommonModule } from './common/auth/auth-common.module';
import { BitacoraModule } from './bitacora/bitacora.module';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { RolesModule } from './roles/roles.module';
import { ArchivosModule } from './archivos/archivos.module';
import { OrganizacionesModule } from './organizaciones/organizaciones.module';
import { EmergenciasModule } from './emergencias/emergencias.module';
import { DonantesModule } from './donantes/donantes.module';
import { ConveniosModule } from './convenios/convenios.module';
import { AportesModule } from './aportes/aportes.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { ComprasModule } from './compras/compras.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ProductosModule } from './productos/productos.module';
import { UbicacionesModule } from './ubicaciones/ubicaciones.module';
import { DonacionesModule } from './donaciones/donaciones.module';
import { LotesModule } from './lotes/lotes.module';
import { MovimientosModule } from './movimientos/movimientos.module';
import { SolicitudesModule } from './solicitudes/solicitudes.module';
import { EntregasModule } from './entregas/entregas.module';
import { InformesModule } from './informes/informes.module';
import { SaludController } from './common/salud.controller';
import { PortalModule } from './portal/portal.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI') || 'mongodb://127.0.0.1:27017/bab',
      }),
    }),
    AuthCommonModule,
    BitacoraModule,
    // Base, usuarios y archivos
    AuthModule,
    UsuariosModule,
    RolesModule,
    ArchivosModule,
    OrganizacionesModule,
    EmergenciasModule,
    // Donantes y dinero
    DonantesModule,
    ConveniosModule,
    AportesModule,
    ProveedoresModule,
    ComprasModule,
    // Bodega e inventario
    CategoriasModule,
    ProductosModule,
    UbicacionesModule,
    DonacionesModule,
    LotesModule,
    MovimientosModule,
    // Después del avance
    SolicitudesModule,
    EntregasModule,
    InformesModule,
    PortalModule,
  ],
  controllers: [SaludController],
})
export class AppModule {}
