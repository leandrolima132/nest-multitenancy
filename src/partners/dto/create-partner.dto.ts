export class CreatePartnerDto {
  name: string;
  address?: string;
  /** Módulos ativos do condomínio (JSON no banco) */
  activeModules?: string[];
}
