import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { User } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UserRoles } from './user-roles';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  async createUser(createUserDto: CreateUserDto): Promise<User> {
    return await this.prisma.user.create({
      data: {
        name: createUserDto.name,
        email: createUserDto.email,
        password: this.generateHash(createUserDto.password),
        roles: [UserRoles.USER],
      },
    });
  }

  findById(id: string) {
    return this.prisma.user.findFirst({
      where: { id },
    });
  }

  findByEmail(email: string) {
    return this.prisma.user.findFirst({
      where: { email },
    });
  }

  findAll() {
    return this.prisma.user.findMany();
  }

  generateHash(password: string): string {
    return bcrypt.hashSync(password, 10);
  }
}
