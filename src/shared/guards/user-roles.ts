export enum UserRoles {
  SUPER_ADMIN = 'SUPER_ADMIN', // administra todos os tenants
  TENANT_ADMIN = 'TENANT_ADMIN', // administra um tenant específico
  USER = 'USER', // usuário inquilino
  // READ_ONLY = 'READ_ONLY', // acesso apenas leitura
  // PARTNER = 'PARTNER', // usuário do parceiro
  // SUPPORT = 'SUPPORT', // suporte
}
