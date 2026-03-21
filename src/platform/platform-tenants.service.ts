import { ConflictException, Injectable, Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import {
  Prisma,
  TenantStatus,
  UserAccountStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../shared/prisma/prisma.service';
import { UserRoles } from '../shared/guards/user-roles';
import { generateInviteToken } from '../shared/invitations/invite-token.util';
import { MailService } from '../shared/mail/mail.service';
import { CreateTenantDto } from './dto/create-tenant.dto';

const INVITE_EXPIRES_DAYS = 7;

function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

@Injectable()
export class PlatformTenantsService {
  private readonly logger = new Logger(PlatformTenantsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  /**
   * Fluxo 1: super-admin cria tenant, provisiona (lógico) e convida o primeiro tenant-admin.
   * Provisionamento físico (schema/bucket) fica para integração futura.
   */
  async provisionTenant(dto: CreateTenantDto) {
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: dto.firstAdmin.email },
    });
    if (existingEmail) {
      throw new ConflictException('E-mail do primeiro admin já cadastrado');
    }

    const baseSlug = slugify(dto.name) || 'condominio';
    let publicSlug = `${baseSlug}-${randomBytes(4).toString('hex')}`;
    const slugTaken = await this.prisma.partner.findUnique({
      where: { publicSlug },
    });
    if (slugTaken) {
      publicSlug = `${baseSlug}-${randomBytes(8).toString('hex')}`;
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

    const result = await this.prisma.$transaction(async (tx) => {
      const partner = await tx.partner.create({
        data: {
          name: dto.name,
          address: dto.address ?? null,
          activeModules: dto.activeModules ?? [],
          status: TenantStatus.PROVISIONING,
          publicSlug,
        },
      });

      await this.runLogicalProvisioning(tx, partner.id);

      const user = await tx.user.create({
        data: {
          name: dto.firstAdmin.name,
          email: dto.firstAdmin.email,
          password: placeholderPassword,
          roles: [UserRoles.ADMINISTRADOR],
          accountStatus: UserAccountStatus.PENDING_ACTIVATION,
        },
      });

      await tx.partnerUser.create({
        data: {
          partnerId: partner.id,
          userId: user.id,
        },
      });

      await tx.userInvitation.create({
        data: {
          tokenHash,
          userId: user.id,
          partnerId: partner.id,
          expiresAt,
        },
      });

      const activePartner = await tx.partner.update({
        where: { id: partner.id },
        data: {
          status: TenantStatus.ACTIVE,
          provisionedAt: new Date(),
        },
      });

      return { partner: activePartner, userId: user.id };
    });

    this.mail.sendTenantAdminInvite({
      to: dto.firstAdmin.email,
      tenantName: dto.name,
      activationUrl,
    });

    this.logger.log(
      `Tenant provisionado: ${result.partner.id} | primeiro admin (pendente): ${dto.firstAdmin.email}`,
    );

    return {
      tenantId: result.partner.id,
      publicSlug: result.partner.publicSlug,
      status: result.partner.status,
      firstAdminUserId: result.userId,
      inviteExpiresAt: expiresAt.toISOString(),
      message:
        'Tenant criado. O primeiro administrador deve ativar a conta pelo link enviado (e-mail stub no log).',
    };
  }

  /**
   * Ponto de extensão: defaults, filas, storage, DB dedicado por tenant, etc.
   */
  private async runLogicalProvisioning(
    _tx: Prisma.TransactionClient,
    _partnerId: string,
  ): Promise<void> {
    // MVP: sem I/O adicional. Ex.: schema dedicado, bucket, filas.
  }
}
