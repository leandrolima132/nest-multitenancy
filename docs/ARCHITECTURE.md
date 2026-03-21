# Arquitetura — SaaS multi-tenant para condomínios

> Rotas e passos operacionais: **[FLOWS.md](./FLOWS.md)**.

Este documento descreve como evoluir o projeto para um **SaaS multi-tenant** com **super-admin (plataforma)**, **admin do condomínio (tenant)** e **usuários finais** (moradores, porteiros, conselheiros, etc.), priorizando **modularidade**, **escalabilidade** e **performance**.

---

## 1. Visão de camadas

| Camada | Responsabilidade |
|--------|------------------|
| **Plataforma** | Billing, cadastro de condomínios (tenants), suporte, métricas globais, feature flags. Papel: `SUPER_ADMIN`. |
| **Tenant (condomínio)** | Dados isolados por condomínio: unidades, moradores, reservas, visitantes, assembleias, chamados. Papel principal: `ADMINISTRADOR` (síndico/admin do condomínio). |
| **Usuário final** | Operações no próprio condomínio conforme papel: `MORADOR`, `PORTEIRO`, `CONSELHEIRO`, `FUNCIONARIO`, etc. |

**Modelo de dados atual:** `Partner` representa o **tenant** (condomínio). `PartnerUser` liga **um usuário a um condomínio** (hoje 1:1 por `@@unique([userId])` — ver seção 4).

---

## 2. Multi-tenancy e isolamento

### Estratégia recomendada (evolução)

1. **Agora (row-level):** todas as tabelas tenant-scoped com `partnerId` (ou `tenantId` após rename). Queries sempre filtram por tenant obtido do `TenantService` (request-scoped).
2. **Depois (escala):** mesmo padrão com **PostgreSQL** + índices `(partnerId, ...)`; opcional **RLS** (Row Level Security) no Postgres para defesa em profundidade.
3. **Futuro (muito grande):** schema por tenant ou DB dedicado só se houver requisito legal/SLA extremo — custo operacional alto.

### Super-admin e tenant

- **SUPER_ADMIN** opera na **plataforma** (criar condomínios, listar todos, impersonação opcional).
- Não precisa de `PartnerUser` para **criar o primeiro condomínio**; o `TenantInterceptor` ignora a exigência de partner para esse papel (implementado no código).
- Rotas **estritamente tenant-scoped** (ex.: eventos do condomínio) devem exigir `ADMINISTRADOR` / papéis do condomínio ou header explícito `X-Partner-Id` no futuro, se o super-admin precisar agir “como” um tenant.

---

## 3. Modularidade (NestJS)

Organização sugerida por **bounded contexts**:

```
src/
  platform/           # super-admin: tenants, billing (futuro), métricas
  condominiums/       # CRUD tenant (hoje partners) — pode renomear gradualmente
  identity/           # auth, convites, reset senha (pode absorver auth/)
  residents/          # moradores, unidades, vínculos
  operations/         # portaria, visitantes, reservas
  governance/         # assembleias, conselho, documentos
  shared/             # prisma, guards, tenant, config, pipes
```

**Regras:**

- Cada módulo expõe **facade** (service + controller) e depende de **interfaces** (repositories), não de Prisma direto nos controllers.
- **Shared** só contém infra transversal; regras de negócio ficam nos domínios.

---

## 4. Papéis (RBAC)

| Papel | Escopo | Exemplos de permissão |
|-------|--------|------------------------|
| `SUPER_ADMIN` | Plataforma | CRUD condomínios, usuários globais, feature flags |
| `ADMINISTRADOR` | Tenant | Configuração do condomínio, usuários do condomínio, relatórios |
| `CONSELHEIRO` | Tenant | Leitura + fluxos de assembleia / aprovações |
| `PORTEIRO` | Tenant | Visitantes, entrada/saída, alertas |
| `MORADOR` | Tenant | Reservas, chamados próprios, cadastro visitante |
| `FUNCIONARIO` | Tenant | Manutenção, limpeza, tarefas operacionais |
| `VISITANTE` | Limitado | App de visita / QR (se aplicável) |

**JWT:** manter payload enxuto (`userId`, `roles[]`). Autorização fina (ex.: “pode aprovar reserva da piscina”) pode evoluir para **permissions** por recurso ou **ABAC** depois.

**Multi-condomínio:** hoje um `userId` só pode ter um `PartnerUser`. Para usuário em **vários** condomínios, remover `@@unique([userId])`, adicionar `membershipId` no token ou escolha de tenant no login (`activePartnerId`).

---

## 5. Performance

- **Índices:** `partnerId` em todas as tabelas tenant; compostos alinhados às queries (`partnerId`, `createdAt`), etc.
- **Paginação:** cursor ou offset em todas as listas; evitar `findMany` sem limite.
- **Cache:** Redis para sessões, rate limit, filas (BullMQ) para e-mail/notificações.
- **Leituras pesadas:** read replicas (Postgres) ou CQRS para relatórios.
- **API:** HTTP caching onde fizer sentido; versionamento `/v1`.

---

## 6. Segurança

- Senhas com **bcrypt** (já usado); política de força e rotação.
- **HTTPS** obrigatório em produção; secrets em vault/ENV.
- **Auditoria:** tabela `AuditLog` (quem, o quê, tenant, IP) para ações sensíveis.
- **LGPD:** bases legais, DSR export/delete por tenant.

---

## 7. Roadmap sugerido

1. **Bootstrap:** `npm run db:seed` para primeiro `SUPER_ADMIN` (ver `prisma/seed.ts`).
2. **Fluxo:** Login → criar condomínio (`POST /partners`) → convidar `ADMINISTRADOR` / moradores.
3. **Evoluir schema:** `Unit`, `Membership` (user + partner + roles), `Reservation`, `Visitor` amarrados a `partnerId`.
4. **Testes:** e2e por tenant + testes de guard (roles + tenant).
5. **Observabilidade:** OpenTelemetry, logs estruturados com `partnerId` / `userId`.

---

## 8. Glossário

- **Tenant:** condomínio cliente do SaaS (modelo `Partner` no código atual).
- **Tenant admin:** `ADMINISTRADOR` no enum de papéis.
- **Platform admin:** `SUPER_ADMIN`.

Este arquivo deve ser revisado a cada mudança relevante em schema ou estratégia de isolamento.
