import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

const SECRETO_DESARROLLO = 'solo-para-desarrollo-cambiar';

export function secretoJwt(config: ConfigService): string {
  const secreto = config.get<string>('JWT_SECRET');
  if (secreto && secreto.length >= 32) return secreto;
  if (config.get<string>('NODE_ENV') === 'production') {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres en producción');
  }
  return secreto || SECRETO_DESARROLLO;
}

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: secretoJwt(config),
        signOptions: { expiresIn: (config.get<string>('JWT_EXPIRES_IN') || '8h') as any },
      }),
    }),
  ],
  providers: [JwtAuthGuard, RolesGuard],
  exports: [JwtModule, JwtAuthGuard, RolesGuard],
})
export class AuthCommonModule {}
