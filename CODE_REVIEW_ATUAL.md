# Code Review - NestJS Multitenancy (Atual)

Review detalhada da aplicação, conduzida sob a perspectiva de um Desenvolvedor Backend Sênior especializado em NestJS, Clean Architecture, SOLID e boas práticas. **Baseado no estado atual do código.**

---

## 🚨 Problemas Arquiteturais Graves

### 1. Senha Armazenada em Texto Plano (CRÍTICO – Segurança)

**Onde está:** `src/auth/users/users.service.ts` + `src/auth/users/user.repository.impl.ts`

**Problema:** O método `createUser` passa o DTO diretamente ao repositório sem aplicar hash na senha. O `UsersService` possui `generateHash()` mas **nunca o utiliza**. O `UserRepositoryImpl` persiste `data` recebido sem transformação:

```typescript
// users.service.ts - linha 10-11
async createUser(createUserDto: CreateUserDto): Promise<User> {
  return await this.userRepository.create(createUserDto); // Senha em plain text!
}

// user.repository.impl.ts - linha 11-13
async create(data: CreateUserDto): Promise<User> {
  return this.prisma.user.create({ data }); // Persiste senha sem hash!
}
```

**Por que é grave:** Viola segurança básica. Senhas em texto plano permitem comprometimento total em vazamento de dados. LGPD/GDPR exigem proteção de dados sensíveis.

**Como melhorar:**

```typescript
// users.service.ts
async createUser(createUserDto: CreateUserDto): Promise<User> {
  const hashedDto = {
    ...createUserDto,
    password: this.generateHash(createUserDto.password),
  };
  return await this.userRepository.create(hashedDto);
}
```

Ou, melhor ainda, não expor senha no DTO no repositório:

```typescript
// user.repository.ts - ajustar assinatura
abstract create(data: CreateUserInput): Promise<User>;

// CreateUserInput = Omit<CreateUserDto, 'password'> & { passwordHash: string }
```

**Impacto em projetos reais:** Comprometimento de contas, responsabilidade legal, perda de confiança.

**Conceitos para estudar:** OWASP Password Storage Cheat Sheet, bcrypt/argon2, Hashing vs Encryption.

---

### 2. AuthGuard e JwtModule com `process.env` Direto (Segurança e Configuração)

**Onde está:**
- `src/auth/auth.guard.ts` linha 25: `secret: process.env.JWT_SECRET`
- `src/auth/auth.module.ts` linhas 16-18: `secret: process.env.JWT_SECRET`

**Problema:** Acesso direto a variáveis de ambiente sem validação. Se `JWT_SECRET` for `undefined`, o JWT pode aceitar tokens inválidos ou a aplicação pode falhar em tempo de execução. Dificulta testes (mock de `process.env`).

**Por que é grave:** Comportamento indefinido em produção, risco de autenticação comprometida.

**Como melhorar:**

```typescript
// config/configuration.ts
export default () => ({
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
});

// config/validation.schema.ts (com @nestjs/config + Joi)
import * as Joi from 'joi';
export const validationSchema = Joi.object({
  JWT_SECRET: Joi.string().required().min(32),
  DATABASE_URL: Joi.string().required(),
});

// app.module.ts
ConfigModule.forRoot({
  isGlobal: true,
  load: [configuration],
  validationSchema,
});
```

**Impacto em projetos reais:** Falhas em produção, autenticação insegura, troubleshooting complexo.

**Conceitos para estudar:** NestJS ConfigModule, 12-Factor App, Fail-fast principle.

---

### 3. PartnersController – Falta de Isolamento por Tenant (TENANT_ADMIN)

**Onde está:** `src/partners/partners.controller.ts` e `src/partners/partners.service.ts`

**Problema:** `findOne`, `update` e `remove` não filtram por tenant. Um usuário com role `TENANT_ADMIN` pode acessar, alterar ou excluir partners de outros tenants:

```typescript
// partners.service.ts - findOne, update, remove não usam tenantId
findOne(id: string) {
  return this.prismaService.partner.findUnique({
    where: { id }, // Qualquer ID aceito!
  });
}
```

O `TenantInterceptor` define o tenant, mas o `PartnersService` não utiliza `TenantService` para filtrar essas operações.

**Por que é grave:** Quebra de isolamento multitenant. Dados de um tenant podem ser alterados por outro.

**Como melhorar:**

```typescript
// partners.service.ts
constructor(
  private readonly prismaService: PrismaService,
  private readonly tenantService: TenantService,
) {}

findOne(id: string, tenantId?: string) {
  const where: { id: string; id?: string } = { id };
  if (tenantId) {
    where.id = id; // Garantir que o partner pertence ao tenant
    // Partner não tem tenantId direto - a relação é via PartnerUser
    // Necessário verificar se o partner está associado ao usuário do tenant
  }
  return this.prismaService.partner.findFirst({
    where: {
      id,
      PartnerUser: { some: { userId: /* userId do tenant admin */ } },
    },
  });
}
```

**Nota:** O modelo `Partner` não tem campo `tenantId`. O isolamento é via `PartnerUser` (userId → partnerId). O `TenantInterceptor` resolve o Partner do usuário atual. Para TENANT_ADMIN, a regra deve ser: só pode operar no Partner ao qual está vinculado. O `TenantService.getTenant()` retorna esse Partner. Então:

```typescript
// Para TENANT_ADMIN: só pode operar no partner do contexto
findOne(id: string) {
  const tenant = this.tenantService.getTenant();
  if (!tenant) throw new ForbiddenException('Tenant context required');
  return this.prismaService.partner.findFirst({
    where: { id, id: tenant.id }, // Só o próprio partner
  });
}
```

Na verdade, para TENANT_ADMIN, faz sentido permitir apenas operações no próprio partner. O `findOne(id)` deveria validar `id === tenant.id`.

**Impacto em projetos reais:** Vazamento e alteração indevida de dados entre tenants, problemas de compliance.

**Conceitos para estudar:** Multitenancy patterns, Row-Level Security, Tenant isolation.

---

### 4. Ausência de Validação de Entrada (DTOs e ValidationPipe)

**Onde está:** Todos os DTOs (`CreateUserDto`, `LoginDto`, `CreateEventDto`, `CreatePartnerDto`), `src/main.ts`

**Problema:** Nenhum DTO usa `class-validator`. Não há `ValidationPipe` global. Dados inválidos (email malformado, senha vazia, datas inválidas) chegam à camada de negócio.

**Exemplo atual:**

```typescript
// create-user.dto.ts
export class CreateUserDto {
  name: string;
  email: string;
  password: string;
  roles: UserRoles[];
}
```

**Por que é grave:** Risco de injeção, dados corrompidos, violação de regras de negócio.

**Como melhorar:**

```typescript
// main.ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
}));

// create-user.dto.ts
import { IsEmail, IsEnum, IsString, MinLength, IsArray } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  password: string;

  @IsArray()
  @IsEnum(UserRoles, { each: true })
  roles: UserRoles[];
}
```

**Impacto em projetos reais:** Dados inconsistentes, vulnerabilidades, dificuldade de debug.

**Conceitos para estudar:** class-validator, ValidationPipe, Input sanitization, Defensive programming.

---

### 5. `dotenv.config()` em Múltiplos Lugares

**Onde está:** `src/auth/auth.module.ts` linha 11, `src/prisma/prisma.service.ts` linhas 3-6

**Problema:** Carregamento duplicado de variáveis de ambiente. O ponto único deveria ser o `main.ts` ou `ConfigModule.forRoot()`.

**Por que é moderado/grave:** Dificulta controle de carregamento e ordem, pode mascarar erros de configuração.

**Como melhorar:** Remover todas as chamadas a `dotenv.config()` e usar apenas `ConfigModule.forRoot()` no `AppModule`.

---

### 6. Uso de `@Req() request: any` (Tipagem Fraca)

**Onde está:** `src/partners/partners.controller.ts` linha 31

```typescript
create(@Body() createPartnerDto: CreatePartnerDto, @Req() request: any) {
```

**Problema:** `any` elimina verificação de tipos. Propriedade `request.user` pode não existir ou ter formato incorreto.

**Por que é relevante:** Aumenta risco de erros em tempo de execução e dificulta refatoração.

**Como melhorar:**

```typescript
interface RequestWithUser extends Request {
  user: { userId: string; roles: UserRoles[] };
}

create(@Body() dto: CreatePartnerDto, @Req() request: RequestWithUser) {
  return this.partnersService.create({
    ...dto,
    userId: request.user.userId,
  });
}
```

---

## ⚠️ Problemas Moderados

### 1. Estrutura de Pastas – Roles e UserRoles

**Onde está:** `src/auth/roles/` (RolesGuard, Roles decorator) e `src/auth/users/user-roles.ts`

**Problema:** `UserRoles` está em `users/` enquanto Roles guard/decorator estão em `roles/`. Há dependência circular implícita: roles depende de users para o enum.

**Sugestão:** Centralizar em `auth/roles/`:

```
auth/
  roles/
    user-roles.ts
    roles.decorator.ts
    roles.guard.ts
```

---

### 2. UserRepositoryImpl – Sem Hash de Senha

**Onde está:** `src/auth/users/user.repository.impl.ts`

**Problema:** O repositório recebe o DTO completo e persiste sem transformar a senha. A responsabilidade de hashing está no `UsersService` (que possui `generateHash`) mas não é usada antes de chamar o repositório.

**Sugestão:** Garantir que o hash seja aplicado no Service antes de chamar o repositório (conforme item 1 de problemas graves).

---

### 3. UserPresenter e Serialização

**Onde está:** `src/auth/users/user.presenter.ts`

**Problema:** O método `toJSON()` é chamado pelo `JSON.stringify()`, mas o retorno `new UserPresenter(user)` pode não ser serializado corretamente em todos os cenários (ex.: quando o NestJS serializa arrays).

**Sugestão:** Usar `class-transformer` com `@Exclude()` e `@Expose()` para controle explícito, ou retornar explicitamente `presenter.toJSON()` no controller.

---

### 4. PrismaService – Configuração no Construtor

**Onde está:** `src/prisma/prisma.service.ts`

**Problema:** `process.env.DATABASE_URL` é acessado diretamente no construtor. Dificulta testes e validação de configuração no startup.

**Sugestão:** Injetar `ConfigService` e usar `configService.get<string>('database.url')`.

---

### 5. Comentário Residual no `main.ts`

**Onde está:** `src/main.ts` linha 10: `// 1:53:42`

**Sugestão:** Remover.

---

### 6. `noImplicitAny: false` no tsconfig.json

**Onde está:** `tsconfig.json`

**Problema:** Permite `any` implícito, reduzindo segurança de tipos.

**Sugestão:** Habilitar gradualmente `noImplicitAny: true` e `strict: true`.

---

## 💡 Sugestões de Melhoria

### 1. Repository Pattern Inconsistente

**Contexto:** `UsersService` usa `UserRepository`, mas `PartnersService`, `EventsService` acessam `PrismaService` diretamente.

**Benefício:** Testabilidade e possível troca de ORM no futuro. Consistência arquitetural.

**Exemplo:**

```typescript
// partners/partner.repository.ts
export abstract class PartnerRepository {
  abstract create(data: CreatePartnerInput): Promise<Partner>;
  abstract findById(id: string): Promise<Partner | null>;
  abstract findAll(): Promise<Partner[]>;
}
```

---

### 2. Cache para Consultas Frequentes

**Contexto:** `findAll()` em Partners e Users podem ser consultas frequentes.

**Benefício:** Reduzir carga no banco e tempo de resposta.

```typescript
// Exemplo com cache em memória ou Redis
@Injectable()
export class PartnersService {
  @Cacheable({ ttl: 60 })
  async findAll() { ... }
}
```

---

### 3. Observabilidade – Logging e Métricas

**Contexto:** Não há logging estruturado nem métricas.

**Sugestão:** Usar `Logger` do NestJS, OpenTelemetry ou Prometheus, e Correlation ID por request.

---

### 4. Documentação com Swagger/OpenAPI

**Contexto:** Não há documentação da API.

**Exemplo:**

```typescript
// main.ts
const config = new DocumentBuilder()
  .setTitle('Multitenancy API')
  .addBearerAuth()
  .build();
const document = SwaggerModule.createDocument(app, config);
SwaggerModule.setup('api', app, document);
```

---

### 5. EventsModule – Isolamento por Tenant

**Contexto:** O `EventsService` já usa `TenantService` corretamente para filtrar por `partnerId`. Boa prática no contexto multitenant.

**Possível melhoria:** Garantir que rotas que não exigem tenant (ex.: se existir rota pública) não chamem `getTenant()` sem contexto.

---

### 6. TenantService com Scope.REQUEST

**Contexto:** O `TenantService` está com `Scope.REQUEST`, o que resolve o problema de race condition entre requisições concorrentes. Boa evolução em relação a versões anteriores.

---

## Resumo das Prioridades

| Prioridade | Item | Esforço |
|------------|------|---------|
| P0 | Corrigir armazenamento de senha (aplicar hash antes de persistir) | Baixo |
| P0 | Proteger operações de Partners por tenant (TENANT_ADMIN) | Médio |
| P1 | Adicionar ValidationPipe e class-validator nos DTOs | Médio |
| P1 | ConfigModule e validação de env no startup | Médio |
| P1 | Substituir `request: any` por interface tipada | Baixo |
| P2 | Remover `dotenv.config()` duplicado | Baixo |
| P2 | Centralizar UserRoles em auth/roles | Baixo |
| P3 | Repository Pattern para Partners/Events | Médio |
| P3 | Swagger, Logging, Cache | Variado |

---

## Pontos Positivos Identificados

1. **TenantService com Scope.REQUEST** – Bom isolamento de contexto por requisição.
2. **Uso de UnauthorizedException e ForbiddenException** – Exceções adequadas do NestJS.
3. **UserRepository Pattern** – Boa abstração para Users (falta apenas o hash).
4. **EventsService** – Isolamento por tenant bem aplicado via `TenantService`.
5. **AuthGuard e RolesGuard** – Proteção de rotas configurada nos controllers de usuários e partners.
6. **Modularização** – `AppModule` orquestra apenas imports; domínios separados em módulos.

---

## Conceitos Recomendados para Estudo

1. **Arquitetura:** Clean Architecture, Hexagonal Architecture, DDD
2. **NestJS:** Documentação oficial (Modules, Guards, Interceptors, Pipes), ConfigModule
3. **Segurança:** OWASP, JWT best practices, RBAC/ABAC, Password hashing
4. **Multitenancy:** Row-Level Security, Tenant isolation patterns
5. **TypeScript:** Strict mode, Type narrowing, Utility types
6. **Testes:** Unit vs Integration vs E2E, Mocking strategies
7. **Observabilidade:** Structured logging, Distributed tracing, APM
