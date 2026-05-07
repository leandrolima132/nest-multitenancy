import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../shared/prisma/prisma.service';
import { TenantService } from '../shared/tenant/tenant.service';
import { UpdatePartnerDto } from './dto/update-partner.dto';

@Injectable()
export class PartnersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  /**
   * Listagem global — restrito a SUPER_ADMIN no controller.
   */
  findAll() {
    return this.prisma.partner.findMany();
  }

  async findOne(id: string) {
    this.assertCanAccess(id);
    const partner = await this.prisma.partner.findUnique({ where: { id } });
    if (!partner) {
      throw new NotFoundException('Condomínio não encontrado');
    }
    return partner;
  }

  async update(id: string, updatePartnerDto: UpdatePartnerDto) {
    this.assertCanAccess(id);
    return this.prisma.partner.update({
      where: { id },
      data: updatePartnerDto,
    });
  }

  async remove(id: string) {
    this.assertCanAccess(id);
    return this.prisma.partner.delete({ where: { id } });
  }

  /**
   * Bloqueia acesso cross-tenant.
   *
   * Super-admin não tem `tenant` setado pelo `TenantInterceptor` (passa direto),
   * portanto pode acessar qualquer condomínio. Demais papéis só conseguem operar
   * sobre o próprio tenant.
   */
  private assertCanAccess(id: string): void {
    const tenant = this.tenantService.getTenant();
    if (!tenant) return;
    if (tenant.id !== id) {
      throw new ForbiddenException(
        'Acesso negado: condomínio fora do seu contexto',
      );
    }
  }
}
