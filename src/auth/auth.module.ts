import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthRepository } from './auth.repository';
import { AuthRepositoryImpl } from './auth.repository.impl';
import { AuthService } from './auth.service';

@Module({
  imports: [
    UsersModule,
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: {
        expiresIn: process.env.JWT_EXPIRES_IN
          ? parseInt(process.env.JWT_EXPIRES_IN, 10) || 3600
          : 3600,
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    { provide: AuthRepository, useClass: AuthRepositoryImpl },
  ],
})
export class AuthModule {}
