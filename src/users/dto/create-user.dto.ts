import { UserAccountStatus } from '../../../generated/prisma/client';
import { UserRoles } from '../../shared/guards/user-roles';

export class CreateUserDto {
  name: string;
  email: string;
  password: string;
  roles: UserRoles[];
  partnerId?: string;
  tenantId?: string;
  accountStatus?: UserAccountStatus;
  unitLabel?: string;
}
