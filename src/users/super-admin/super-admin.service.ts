import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserRoles } from '../../shared';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserRepository } from '../user.repository';

@Injectable()
export class SuperAdminService {
  constructor(private readonly userRepository: UserRepository) {}

  async createUserSuperAdmin(createUserDto: CreateUserDto) {
    return this.userRepository.create({
      ...createUserDto,
      password: this.generateHash(createUserDto.password),
      roles: [UserRoles.SUPER_ADMIN],
    });
  }

  generateHash(password: string): string {
    return bcrypt.hashSync(password, 10);
  }
}
