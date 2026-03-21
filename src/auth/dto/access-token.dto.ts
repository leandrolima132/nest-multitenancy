import { UserRoles } from '../../shared';

export class AccessTokenDto {
  userId: string;
  roles: UserRoles[];
}
