import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../../shared';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserPresenter } from '../user.presenter';
import { TenantAdminService } from './tenant-admin.service';

/**
 * @description: Controller para gerenciar usuários tenant admins.
 * @permissions:
 * - Cadastrar usuários (TENANT_ADMIN, USER)
 * - Listar usuários do partner
 * - Publicar avisos
 */
@Controller('users/tenant-admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRoles.SUPER_ADMIN, UserRoles.TENANT_ADMIN)
export class TenantAdminController {
  constructor(private readonly tenantAdminService: TenantAdminService) {}

  @Post()
  async createUserTenantAdmin(@Body() createUserDto: CreateUserDto) {
    const user =
      await this.tenantAdminService.createUserTenantAdmin(createUserDto);
    return new UserPresenter(user);
  }
}
