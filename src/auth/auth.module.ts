import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import * as dotenv from 'dotenv';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PartnerUsersController } from './partner-users/partner-users.controller';
import { PartnerUsersService } from './partner-users/partner-users.service';
import { UsersService } from './users/users.service';

dotenv.config();

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1h' },
    }),
  ],
  controllers: [PartnerUsersController, AuthController],
  providers: [PartnerUsersService, AuthService, UsersService],
})
export class AuthModule {}
