import { UserRoles } from '../../shared/guards/user-roles';

export class CreateUserDto {
  name: string;
  email: string;
  password: string;
  roles: UserRoles[];
}
