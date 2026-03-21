import { Controller, Get, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../shared/guards';
import { TenantInterceptor } from '../shared/tenant/tenant.interceptor';
import { UserPresenter } from './user.presenter';
import { UsersService } from './users.service';

/**
 * Listagem de usuários: super-admin vê todos; admin do condomínio vê só o tenant (interceptor).
 * Cadastro de moradores/porteiros: use POST /tenant/members/invites.
 */

@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
@UseInterceptors(TenantInterceptor)
@Roles(UserRoles.SUPER_ADMIN, UserRoles.ADMINISTRADOR)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll() {
    const users = await this.usersService.findAll();
    return users.map((user) => new UserPresenter(user));
  }
}
