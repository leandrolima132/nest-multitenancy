import { SetMetadata } from '@nestjs/common';
import { UserRoles } from './user-roles';

export const Roles = (...args: UserRoles[]) => SetMetadata('roles', args);
