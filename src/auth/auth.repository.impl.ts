import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserAccountStatus } from '../../generated/prisma/client';
import { PrismaService, UserRoles } from '../shared';
import { hashInviteToken } from '../shared/invitations/invite-token.util';
import { AuthRepository } from './auth.repository';
import { AccessTokenDto } from './dto/access-token.dto';

@Injectable()
export class AuthRepositoryImpl implements AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async login(email: string, password: string): Promise<AccessTokenDto> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.accountStatus !== UserAccountStatus.ACTIVE) {
      throw new UnauthorizedException(
        'Conta pendente de ativação. Use o link do convite.',
      );
    }
    if (!bcrypt.compareSync(password, user.password)) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      userId: user.id,
      roles: user.roles as UserRoles[],
    };
  }

  async activateAccount(
    token: string,
    password: string,
    name?: string,
    unitLabel?: string,
  ): Promise<{ email: string }> {
    if (!token || password.length < 6) {
      throw new BadRequestException(
        'Token inválido ou senha muito curta (mín. 6)',
      );
    }

    const tokenHash = hashInviteToken(token);
    const invitation = await this.prisma.userInvitation.findUnique({
      where: { tokenHash },
      include: { User: true },
    });

    if (!invitation || invitation.consumedAt) {
      throw new BadRequestException('Convite inválido ou já utilizado');
    }
    if (invitation.expiresAt < new Date()) {
      throw new BadRequestException('Convite expirado');
    }

    const hashed = bcrypt.hashSync(password, 10);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: invitation.userId },
        data: {
          password: hashed,
          accountStatus: UserAccountStatus.ACTIVE,
          ...(name !== undefined && name !== '' ? { name } : {}),
          ...(unitLabel !== undefined ? { unitLabel } : {}),
        },
      });
      await tx.userInvitation.update({
        where: { id: invitation.id },
        data: { consumedAt: new Date() },
      });
    });

    return { email: invitation.User.email };
  }
}
