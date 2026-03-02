import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { User } from '../../generated/prisma/client';
import { UserRoles } from '../shared';
import { CreateUserDto } from './dto/create-user.dto';
import { UserRepository } from './user.repository';

@Injectable()
export class UsersService {
  constructor(private readonly userRepository: UserRepository) {}
  async createUser(createUserDto: CreateUserDto): Promise<User> {
    return await this.userRepository.create({
      ...createUserDto,
      password: this.generateHash(createUserDto.password),
      roles: [UserRoles.USER],
    });
  }

  findById(id: string): Promise<User | null> {
    return this.userRepository.findById(id);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  findAll(): Promise<User[]> {
    return this.userRepository.findAll();
  }

  generateHash(password: string): string {
    return bcrypt.hashSync(password, 10);
  }
}
