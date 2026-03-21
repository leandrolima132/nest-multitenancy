import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { User } from '../../generated/prisma/client';
import { UserRoles } from '../shared';
import { TenantService } from '../shared/tenant/tenant.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UserRepository } from './user.repository';

@Injectable()
export class UsersService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly tenantService: TenantService,
  ) {}

  /** Preferir fluxo de convite: POST /tenant/members/invites */
  async createUser(createUserDto: CreateUserDto): Promise<User> {
    return await this.userRepository.create({
      ...createUserDto,
      password: this.generateHash(createUserDto.password),
      roles: createUserDto.roles?.length
        ? createUserDto.roles
        : [UserRoles.MORADOR],
    });
  }

  findById(id: string): Promise<User | null> {
    return this.userRepository.findById(id);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  findAll(): Promise<User[]> {
    const tenant = this.tenantService.getTenant();
    return this.userRepository.findAll(tenant?.id);
  }

  generateHash(password: string): string {
    return bcrypt.hashSync(password, 10);
  }
}
