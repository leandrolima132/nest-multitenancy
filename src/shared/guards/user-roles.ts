/**
 * Papéis da plataforma e do condomínio (tenant).
 * SUPER_ADMIN = operador da plataforma SaaS (todos os tenants).
 * ADMINISTRADOR = admin do condomínio (síndico / gestor do tenant).
 */
export enum UserRoles {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMINISTRADOR = 'ADMINISTRADOR',
  CONSELHEIRO = 'CONSELHEIRO',
  /** Conselho (assembleia) — alias semântico de CONSELHEIRO */
  CONSELHO = 'CONSELHO',
  PORTEIRO = 'PORTEIRO',
  MORADOR = 'MORADOR',
  INQUILINO = 'INQUILINO',
  FUNCIONARIO = 'FUNCIONARIO',
  VISITANTE = 'VISITANTE',
}
