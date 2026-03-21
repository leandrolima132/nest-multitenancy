import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserRoles } from '../../shared';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserRepository } from '../user.repository';

@Injectable()
export class TenantAdminService {
  constructor(private readonly userRepository: UserRepository) {}

  async createUserTenantAdmin(createUserDto: CreateUserDto) {
    return this.userRepository.create({
      ...createUserDto,
      password: this.generateHash(createUserDto.password),
      roles: [UserRoles.ADMINISTRADOR],
    });
  }

  generateHash(password: string): string {
    return bcrypt.hashSync(password, 10);
  }
}
