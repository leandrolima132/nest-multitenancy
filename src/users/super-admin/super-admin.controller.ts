import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../../shared';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserPresenter } from '../user.presenter';
import { SuperAdminService } from './super-admin.service';

/**
 * @description: Controller para gerenciar usuários super admins.
 * @permissions:
 * - cadastrar usuários (SUPER_ADMIN, TENANT_ADMIN, USER)
 */
@Controller('users/super-admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRoles.SUPER_ADMIN)
export class SuperAdminController {
  constructor(private readonly superAdminService: SuperAdminService) {}

  @Post()
  async createUserSuperAdmin(@Body() createUserDto: CreateUserDto) {
    const user =
      await this.superAdminService.createUserSuperAdmin(createUserDto);
    return new UserPresenter(user);
  }
}
