/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthRepository } from './auth.repository';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly jwtService: JwtService,
  ) {}

  async login(data: LoginDto): Promise<{ access_token: string }> {
    try {
      const user = await this.authRepository.login(data.email, data.password);

      return {
        access_token: this.jwtService.sign(user),
      };
    } catch {
      throw new UnauthorizedException('Invalid credentials or user not found');
    }
  }

  async activate(dto: ActivateAccountDto) {
    const { email } = await this.authRepository.activateAccount(
      dto.token,
      dto.password,
      dto.name,
      dto.unitLabel,
    );
    return {
      email,
      message: 'Conta ativada. Você já pode fazer login.',
    };
  }
}
