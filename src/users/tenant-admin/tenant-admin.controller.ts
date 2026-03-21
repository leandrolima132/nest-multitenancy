import {
  Body,
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../../shared';
import { TenantInterceptor } from '../../shared/tenant/tenant.interceptor';
import { TenantMembersService } from '../members/tenant-members.service';

/**
 * Atalho para convidar outro administrador do mesmo condomínio.
 * Fluxo completo de membros: POST /tenant/members/invites
 */
@Controller('users/tenant-admin')
@UseGuards(AuthGuard, RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(UserRoles.ADMINISTRADOR)
export class TenantAdminController {
  constructor(private readonly tenantMembersService: TenantMembersService) {}

  @Post()
  inviteAdmin(@Body() body: { name: string; email: string }) {
    return this.tenantMembersService.inviteMember({
      name: body.name,
      email: body.email,
      roles: [UserRoles.ADMINISTRADOR],
    });
  }
}
