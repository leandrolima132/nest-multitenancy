import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { User } from '../../../generated/prisma/client';
import { UserRoles } from '../users/user-roles';
import * as bcrypt from 'bcrypt';

@Injectable()
export class PartnerUsersService {
  constructor(private readonly prisma: PrismaService) {}
  async createUser(createUserDto: CreateUserDto): Promise<User> {
    return await this.prisma.user.create({
      data: {
        name: createUserDto.name,
        email: createUserDto.email,
        password: this.generateHash(createUserDto.password),
        roles: [UserRoles.PARTNER],
      },
    });
  }

  generateHash(password: string): string {
    return bcrypt.hashSync(password, 10);
  }
}
