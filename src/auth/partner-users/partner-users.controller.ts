import { Body, Controller, Post } from '@nestjs/common';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { UserPresenter } from '../users/user.presenter';
import { PartnerUsersService } from './partner-users.service';

@Controller('partners/users')
export class PartnerUsersController {
  constructor(private readonly partnerUsersService: PartnerUsersService) {}
  @Post()
  async create(@Body() data: CreateUserDto) {
    const user = await this.partnerUsersService.createUser(data);
    return new UserPresenter(user);
  }
}
