import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
  Scope,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { UserRoles } from '../guards/user-roles';
import { PrismaService } from '../prisma/prisma.service';
import { TenantService } from './tenant.service';

interface RequestWithUser extends Request {
  user: { userId: string; roles: unknown };
}

@Injectable({
  scope: Scope.REQUEST,
})
export class TenantInterceptor implements NestInterceptor {
  constructor(
    private tenantService: TenantService,
    private prismaService: PrismaService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    const roles = user.roles;
    const isPlatformAdmin =
      Array.isArray(roles) && roles.includes(UserRoles.SUPER_ADMIN);

    /** Plataforma: cria/lista condomínios sem vínculo PartnerUser obrigatório */
    if (isPlatformAdmin) {
      return next.handle();
    }

    const partnerUser = await this.prismaService.partnerUser.findFirst({
      where: { userId: user.userId },
      include: { Partner: true },
    });
    if (!partnerUser) {
      throw new ForbiddenException('User does not have an associated partner');
    }

    this.tenantService.setTenant(partnerUser.Partner);
    return next.handle();
  }
}
