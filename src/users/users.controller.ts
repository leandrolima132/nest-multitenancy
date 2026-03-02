import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, Roles, RolesGuard, UserRoles } from '../shared/guards';
import { CreateUserDto } from './dto/create-user.dto';
import { UserPresenter } from './user.presenter';
import { UsersService } from './users.service';

/**
 * @description: Controller para gerenciar usuários comuns.
 * @permissions:
 * - Reservar local (Desk)
 * - Cancelar reserva (24h antes)
 * - Cadastrar visitante (com CPF e nome)
 * - Cadastrar veiculo (com placa e marca)
 * - abrir chamado (com assunto, descrição e foto)
 */

@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRoles.SUPER_ADMIN, UserRoles.TENANT_ADMIN)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  @Post()
  async create(@Body() data: CreateUserDto) {
    const user = await this.usersService.createUser(data);
    return new UserPresenter(user);
  }

  @Get()
  async findAll() {
    const users = await this.usersService.findAll();
    return users.map((user) => new UserPresenter(user));
  }
}
