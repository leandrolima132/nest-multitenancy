import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { UserAccountStatus } from '../../../generated/prisma/client';
import { UserRoles } from '../../shared/guards/user-roles';
import { generateInviteToken } from '../../shared/invitations/invite-token.util';
import { MailService } from '../../shared/mail/mail.service';
import { PrismaService } from '../../shared/prisma/prisma.service';
import { TenantService } from '../../shared/tenant/tenant.service';
import { isE164 } from '../../shared/whatsapp/dto/whatsapp';
import { WhatsappService } from '../../shared/whatsapp/whatsapp.service';
import { InviteMemberDto } from './dto/invite-member.dto';

const INVITE_EXPIRES_DAYS = 7;

@Injectable()
export class TenantMembersService {
  private readonly logger = new Logger(TenantMembersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
    private readonly mail: MailService,
    private readonly whatsapp: WhatsappService,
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

    if (dto.phone && !isE164(dto.phone)) {
      throw new ConflictException(
        'Telefone deve estar em formato E.164 (ex.: +5511999998888)',
      );
    }

    const conflictConditions: { email?: string; phone?: string }[] = [
      { email: dto.email },
    ];
    if (dto.phone) {
      conflictConditions.push({ phone: dto.phone });
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: conflictConditions },
      select: { email: true, phone: true },
    });

    if (existing) {
      if (existing.email === dto.email) {
        throw new ConflictException('E-mail já cadastrado na plataforma');
      }
      throw new ConflictException('Telefone já cadastrado na plataforma');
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
          phone: dto.phone ?? null,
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

    void this.mail
      .sendMemberInvite({
        to: dto.email,
        tenantName: tenant.name,
        activationUrl,
        rolesLabel: dto.roles.join(', '),
      })
      .catch((err: unknown) =>
        this.logger.error(
          `Falha ao enviar convite de membro (e-mail) para ${dto.email}`,
          err instanceof Error ? err.stack : String(err),
        ),
      );

    if (dto.phone) {
      void this.whatsapp
        .sendActivationLink({
          to: dto.phone,
          tenantName: tenant.name,
          activationUrl,
        })
        .catch((err: unknown) =>
          this.logger.error(
            `Falha ao enviar convite de membro (WhatsApp) para ${dto.phone}`,
            err instanceof Error ? err.stack : String(err),
          ),
        );
    }

    return {
      userId: user.id,
      email: user.email,
      inviteExpiresAt: expiresAt.toISOString(),
      message:
        'Convite criado. O usuário deve ativar a conta pelo link enviado por e-mail e/ou WhatsApp.',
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
