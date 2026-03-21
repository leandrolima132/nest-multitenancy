export class FirstTenantAdminDto {
  name: string;
  email: string;
}

export class CreateTenantDto {
  name: string;
  address?: string;
  /** Ex.: ["reservations", "visitors", "events"] */
  activeModules?: string[];
  firstAdmin: FirstTenantAdminDto;
}
