import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Scope,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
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
  ): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    const partnerUser = await this.prismaService.partnerUser.findFirst({
      where: { userId: user.userId },
      include: { Partner: true },
    });
    if (!partnerUser) {
      throw new Error('User not have a partner');
    }

    this.tenantService.setTenant(partnerUser.Partner);
    return next.handle();
  }
}
