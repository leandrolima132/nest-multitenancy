/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { UserAccountStatus } from '../../../generated/prisma/client';
import { UserRoles } from '../../shared/guards/user-roles';
import { generateInviteToken } from '../../shared/invitations/invite-token.util';
import { MailService } from '../../shared/mail/mail.service';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { TenantService } from '../../shared/tenant/tenant.service';
import { InviteMemberDto } from './dto/invite-member.dto';

const INVITE_EXPIRES_DAYS = 7;

@Injectable()
export class TenantMembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly mail: MailService,
  ) {}

  /**
   * Fluxo 2: tenant-admin convida moradores/porteiros/conselho etc.
   */
  async inviteMember(dto: InviteMemberDto) {
    const tenant = this.tenantService.getTenant();
    if (!tenant) {
      throw new ForbiddenException(
        'Contexto de condomínio obrigatório para convidar membros',
      );
    }

    if (dto.roles.includes(UserRoles.SUPER_ADMIN)) {
      throw new ForbiddenException(
        'Não é permitido atribuir SUPER_ADMIN pelo painel do condomínio',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('E-mail já cadastrado na plataforma');
    }

    const { plain: token, hash: tokenHash } = generateInviteToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRES_DAYS);

    const placeholderPassword = bcrypt.hashSync(
      randomBytes(32).toString('hex'),
      10,
    );
    const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
    const activationUrl = `${appUrl}/ativar-conta?token=${token}`;

    const user = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          password: placeholderPassword,
          roles: dto.roles,
          accountStatus: UserAccountStatus.PENDING_ACTIVATION,
          unitLabel: dto.unitLabel ?? null,
        },
      });

      await tx.partnerUser.create({
        data: {
          partnerId: tenant.id,
          userId: u.id,
        },
      });

      await tx.userInvitation.create({
        data: {
          tokenHash,
          userId: u.id,
          partnerId: tenant.id,
          expiresAt,
        },
      });

      return u;
    });

    this.mail.sendMemberInvite({
      to: dto.email,
      tenantName: tenant.name,
      activationUrl,
      rolesLabel: dto.roles.join(', '),
    });

    return {
      userId: user.id,
      email: user.email,
      inviteExpiresAt: expiresAt.toISOString(),
      message:
        'Convite criado. O usuário deve ativar a conta pelo link enviado (e-mail stub no log).',
    };
  }

  async listMembersForCurrentTenant() {
    const tenant = this.tenantService.getTenant();
    if (!tenant) {
      throw new ForbiddenException('Contexto de condomínio obrigatório');
    }

    return this.prisma.user.findMany({
      where: {
        PartnerUser: { some: { partnerId: tenant.id } },
      },
      select: {
        id: true,
        name: true,
        email: true,
        roles: true,
        accountStatus: true,
        unitLabel: true,
        createdAt: true,
      },
    });
  }
}
