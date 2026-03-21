import { Module } from '@nestjs/common';
import { TenantMembersController } from './members/tenant-members.controller';
import { TenantMembersService } from './members/tenant-members.service';
import { SuperAdminController } from './super-admin/super-admin.controller';
import { SuperAdminService } from './super-admin/super-admin.service';
import { TenantAdminController } from './tenant-admin/tenant-admin.controller';
import { UserRepository } from './user.repository';
import { UserRepositoryImpl } from './user.repository.impl';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [],
  controllers: [
    UsersController,
    TenantAdminController,
    TenantMembersController,
    SuperAdminController,
  ],
  providers: [
    UsersService,
    TenantMembersService,
    { provide: UserRepository, useClass: UserRepositoryImpl },
    SuperAdminService,
  ],
  exports: [UsersService],
})
export class UsersModule {}
