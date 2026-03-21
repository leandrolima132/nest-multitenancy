import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../../shared/guards';
import { TenantInterceptor } from '../../shared/tenant/tenant.interceptor';
import { InviteMemberDto } from './dto/invite-member.dto';
import { TenantMembersService } from './tenant-members.service';

/**
 * Painel do condomínio: convites e listagem de usuários do tenant atual.
 */
@Controller('tenant/members')
@UseGuards(AuthGuard, RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(UserRoles.ADMINISTRADOR)
export class TenantMembersController {
  constructor(private readonly tenantMembersService: TenantMembersService) {}

  @Post('invites')
  invite(@Body() dto: InviteMemberDto) {
    return this.tenantMembersService.inviteMember(dto);
  }

  @Get()
  list() {
    return this.tenantMembersService.listMembersForCurrentTenant();
  }
}
