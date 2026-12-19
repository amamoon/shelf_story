import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AUTH_REPOSITORY, DrizzleAuthRepository } from './auth.repository.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import type { AuthConfig } from './config.js';
import { DATABASE, type AuthDatabase } from './db/database.js';

export class AuthModule {
  static register(config: AuthConfig, db: AuthDatabase) {
    @Module({
      imports: [
        JwtModule.register({
          secret: config.jwtSecret,
          signOptions: { expiresIn: config.jwtExpiresIn as never },
        }),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: DATABASE, useValue: db },
        { provide: AUTH_REPOSITORY, useClass: DrizzleAuthRepository },
        { provide: 'NOW', useValue: () => new Date() },
      ],
    })
    class ConfiguredAuthModule {}
    return ConfiguredAuthModule;
  }
}
