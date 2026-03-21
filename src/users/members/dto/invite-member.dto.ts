import { UserRoles } from '../../../shared/guards/user-roles';

export class InviteMemberDto {
  name: string;
  email: string;
  roles: UserRoles[];
  /** Unidade sugerida; o usuário pode confirmar/ajustar na ativação */
  unitLabel?: string;
}
