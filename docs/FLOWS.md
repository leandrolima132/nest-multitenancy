# Fluxos do SaaS (condomínios)

## 1. Criação de tenant (super-admin)

1. Login como `SUPER_ADMIN` → `POST /auth/login`
2. `POST /platform/tenants` com `name`, `address?`, `activeModules?`, `firstAdmin: { name, email }`
3. Sistema cria `Partner`, primeiro admin (`PENDING_ACTIVATION`), `PartnerUser`, `UserInvitation`
4. Link de ativação em log (`MailService`) — configure `APP_URL`

## 2. Usuários dentro do tenant (tenant-admin)

1. Admin ativa conta → `POST /auth/activate` → login
2. `POST /tenant/members/invites` com `name`, `email`, `roles[]`, `unitLabel?`
3. `POST /users/tenant-admin` com `{ name, email }` — outro `ADMINISTRADOR`
4. `GET /tenant/members` — lista do condomínio atual

## 3. Ativação de usuário

1. `POST /auth/activate` — `token`, `password` (mín. 6), `name?`, `unitLabel?`
2. `POST /auth/login`

## Variáveis

- `APP_URL`, `JWT_SECRET`, `DATABASE_URL`
