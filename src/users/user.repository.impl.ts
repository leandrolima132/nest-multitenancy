import { Injectable } from '@nestjs/common';
import { User, UserAccountStatus } from '../../generated/prisma/client';
import { PrismaService } from '../shared';
import { CreateUserDto } from './dto/create-user.dto';
import { UserRepository } from './user.repository';

@Injectable()
export class UserRepositoryImpl implements UserRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateUserDto): Promise<User> {
    return this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: data.password,
        roles: data.roles,
        accountStatus: data.accountStatus ?? UserAccountStatus.ACTIVE,
        unitLabel: data.unitLabel ?? null,
      },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findAll(partnerId?: string): Promise<User[]> {
    if (partnerId) {
      return this.prisma.user.findMany({
        where: { PartnerUser: { some: { partnerId } } },
      });
    }
    return this.prisma.user.findMany();
  }
}
