import { Module } from '@nestjs/common';
import { UserRepository } from './user.repository';
import { UserRepositoryImpl } from './user.repository.impl';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { TenantAdminController } from './tenant-admin/tenant-admin.controller';
import { TenantAdminService } from './tenant-admin/tenant-admin.service';
import { SuperAdminService } from './super-admin/super-admin.service';
import { SuperAdminController } from './super-admin/super-admin.controller';

@Module({
  imports: [],
  controllers: [UsersController, TenantAdminController, SuperAdminController],
  providers: [
    UsersService,
    { provide: UserRepository, useClass: UserRepositoryImpl },
    TenantAdminService,
    SuperAdminService,
  ],
  exports: [UsersService],
})
export class UsersModule {}
