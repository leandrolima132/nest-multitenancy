# Code Review - NestJS Multitenancy

Review detalhada da aplicação como um todo, conduzida sob a perspectiva de um Desenvolvedor Backend Sênior especializado em NestJS, Clean Architecture, SOLID e boas práticas.

---

## 🚨 Problemas Arquiteturais Graves

### 1. Race Condition no TenantService (Estado Mutável Global)

**Onde está:** `src/tenant/tenant.service.ts` + `src/tenant/tenant.interceptor.ts`

**Problema:** O `TenantService` é um singleton que armazena o tenant atual em memória (`private tenant: Partner`). O `TenantInterceptor` é `Scope.REQUEST`, mas o `TenantService` é singleton. Em requisições concorrentes assíncronas:

1. Request A: Interceptor seta tenant do User 1
2. Request B: Interceptor seta tenant do User 2 (sobrescreve!)
3. Request A: EventsService.create() usa `getTenant()` e obtém o tenant errado (User 2)

**Por que é grave:** Violação de isolamento de contexto. Dados de um tenant podem vazar para outro (problema crítico em multitenancy).

**Como melhorar:**

```typescript
// tenant.service.ts - Usar REQUEST scope
@Injectable({ scope: Scope.REQUEST })
export class TenantService {
  private tenant: Partner;

  setTenant(tenant: Partner) {
    this.tenant = tenant;
  }

  getTenant() {
    return this.tenant;
  }
}
```

Ou usar `AsyncLocalStorage` para contexto isolado por request:

```typescript
// tenant.context.ts
import { AsyncLocalStorage } from 'async_hooks';

export const tenantStorage = new AsyncLocalStorage<Partner>();

// tenant.service.ts
@Injectable()
export class TenantService {
  setTenant(tenant: Partner) {
    // Definido no interceptor via storage.run()
  }

  getTenant(): Partner {
    const tenant = tenantStorage.getStore();
    if (!tenant) throw new ForbiddenException('Tenant context not set');
    return tenant;
  }
}
```

**Impacto em projetos reais:** Vazamento de dados entre tenants, violação de LGPD/GDPR, bugs intermitentes difíceis de reproduzir.

**Conceitos para estudar:** AsyncLocalStorage, Request-scoped providers no NestJS, Multitenancy patterns (Row-Level Security, Schema-per-tenant).

---

### 2. Endpoints Públicos sem Autenticação (Segurança Crítica)

**Onde está:** 
- `src/auth/users/users.controller.ts` - POST /users e GET /users
- `src/auth/partner-users/partner-users.controller.ts` - POST /partners/users

**Problema:** Qualquer pessoa pode criar usuários (comuns ou partners) e listar todos os usuários do sistema sem autenticação. Não há `@UseGuards(AuthGuard)` nem verificação de roles.

**Por que é grave:** Vulnerabilidade de segurança direta. Permite:
- Criação ilimitada de contas
- Enumeração de usuários (vazamento de emails)
- Acesso não autorizado a dados sensíveis

**Como melhorar:**

```typescript
// users.controller.ts
@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRoles.ADMIN) // Apenas admin pode criar/listar usuários
export class UsersController {
  // ...
}

// partner-users.controller.ts  
@Controller('partners/users')
@UseGuards(AuthGuard, TenantInterceptor, RolesGuard)
@Roles(UserRoles.PARTNER)
export class PartnerUsersController {
  // Garantir que o partner do token corresponde ao contexto
}
```

**Impacto em projetos reais:** Comprometimento total do sistema, ataques de spam, violação de compliance.

**Conceitos para estudar:** OWASP Top 10, Authentication vs Authorization, RBAC (Role-Based Access Control).

---

### 3. Uso de `throw new Error()` em vez de Exceptions do NestJS

**Onde está:**
- `src/auth/auth.service.ts` linha 17: `throw new Error('Invalid credentials')`
- `src/tenant/tenant.interceptor.ts` linha 37: `throw new Error('User not have a partner')`

**Problema:** Exceções genéricas do JavaScript não são tratadas pelo exception filter do NestJS. O cliente receberá 500 Internal Server Error com stack trace em desenvolvimento, e mensagens inconsistentes em produção.

**Por que é grave:** Quebra a camada de apresentação HTTP. NestJS não converte `Error` em respostas HTTP apropriadas (401, 403, etc.).

**Como melhorar:**

```typescript
// auth.service.ts
import { UnauthorizedException } from '@nestjs/common';

if (!user || !bcrypt.compareSync(data.password, user.password)) {
  throw new UnauthorizedException('Invalid credentials');
}

// tenant.interceptor.ts
import { ForbiddenException } from '@nestjs/common';

if (!partnerUser) {
  throw new ForbiddenException('User does not have an associated partner');
}
```

**Impacto em projetos reais:** UX ruim, dificuldade de debug, possíveis vazamentos de stack trace em produção.

**Conceitos para estudar:** NestJS Exception Filters, HTTP Status Codes (RFC 7231), Tratamento de erros em APIs REST.

---

### 4. Violação do Princípio de Responsabilidade Única (SRP) e DRY - Criação de Usuários Duplicada

**Onde está:** 
- `src/auth/users/users.service.ts` - `createUser()` + `generateHash()`
- `src/auth/partner-users/partner-users.service.ts` - `createUser()` + `generateHash()`

**Problema:** Lógica idêntica de criação de usuário e hash de senha duplicada em dois serviços. Cada serviço faz `prisma.user.create()` com estrutura quase idêntica, diferenciando apenas o role (`UserRoles.USER` vs `UserRoles.PARTNER`).

**Por que é grave:** Viola SRP (cada serviço deveria ter uma responsabilidade) e DRY. Alterações em regras de senha, validações ou fluxo de criação precisam ser feitas em dois lugares.

**Como melhorar:**

```typescript
// users/users.service.ts - Manter como fonte única de verdade
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createUser(dto: CreateUserDto, roles: UserRoles[] = [UserRoles.USER]): Promise<User> {
    return this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: this.hashPassword(dto.password),
        roles,
      },
    });
  }

  hashPassword(password: string): string {
    return bcrypt.hashSync(password, 10);
  }
  // ... outros métodos
}

// partner-users/partner-users.service.ts - Delegar para UsersService
@Injectable()
export class PartnerUsersService {
  constructor(private readonly usersService: UsersService) {}

  async createPartnerUser(dto: CreateUserDto): Promise<User> {
    return this.usersService.createUser(dto, [UserRoles.PARTNER]);
  }
}
```

**Impacto em projetos reais:** Bugs por inconsistência (corrigir em um lugar e esquecer no outro), manutenção custosa.

**Conceitos para estudar:** SOLID - Single Responsibility e DRY, Composition over Inheritance.

---

### 5. Falta de Modularização - Controllers/Services no Lugar Errado

**Onde está:** `src/app.module.ts`

**Problema:** `UsersController` e `UsersService` são declarados diretamente no `AppModule`, mas pertencem ao domínio de Auth/Users. O `AuthModule` já importa `UsersService` como provider para uso pelo `AuthService`, criando dependências circulares implícitas e quebrando o encapsulamento de módulos.

**Por que é grave:** Viola o princípio de modularização do NestJS. O AppModule deveria apenas orquestrar imports de módulos de domínio, não declarar controllers específicos. Alta coesão dentro do módulo, baixo acoplamento entre módulos.

**Como melhorar:**

```typescript
// auth.module.ts
@Module({
  imports: [JwtModule.register({...})],
  controllers: [AuthController, PartnerUsersController, UsersController],
  providers: [AuthService, PartnerUsersService, UsersService],
  exports: [UsersService], // Para uso por outros módulos
})
export class AuthModule {}

// app.module.ts
@Module({
  imports: [AuthModule, PrismaModule, PartnersModule, EventsModule, TenantModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

**Impacto em projetos reais:** Dificulta escalabilidade, testes isolados e entendimento da arquitetura.

**Conceitos para estudar:** NestJS Modules (encapsulamento), Domain-Driven Design (bounded contexts).

---

### 6. Uso Direto de `process.env` nos Serviços (Acoplamento e Testabilidade)

**Onde está:**
- `src/auth/auth.guard.ts` linha 25: `secret: process.env.JWT_SECRET`
- `src/auth/auth.module.ts`: `secret: process.env.JWT_SECRET`
- `src/prisma/prisma.service.ts`: `process.env.DATABASE_URL`

**Problema:** Acesso direto a variáveis de ambiente acopla o código à configuração runtime. Dificulta testes unitários (precisa mockar `process.env`), e não há validação se as variáveis existem no startup.

**Por que é grave:** Se `JWT_SECRET` estiver undefined, o JWT aceitará qualquer token (comportamento perigoso). Aplicação pode iniciar em estado inválido.

**Como melhorar:**

```typescript
// config/configuration.ts
export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  database: {
    url: process.env.DATABASE_URL || 'file:./dev.db',
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
});

// config/validation.schema.ts (usando @nestjs/config e Joi)
import * as Joi from 'joi';

export const validationSchema = Joi.object({
  JWT_SECRET: Joi.string().required(),
  DATABASE_URL: Joi.string().required(),
});

// app.module.ts
ConfigModule.forRoot({
  isGlobal: true,
  load: [configuration],
  validationSchema,
});
```

**Impacto em projetos reais:** Falhas silenciosas em produção, difícil troubleshooting, insegurança.

**Conceitos para estudar:** NestJS ConfigModule, 12-Factor App (config), Fail-fast principle.

---

### 7. Ausência de Validação de Entrada (DTOs sem class-validator)

**Onde está:** Todos os DTOs (`CreateUserDto`, `LoginDto`, `CreateEventDto`, `CreatePartnerDto`)

**Problema:** Nenhum DTO usa decorators do `class-validator`. Dados inválidos (email malformado, senha vazia, datas inválidas) podem chegar à camada de negócio. Não há `ValidationPipe` global no `main.ts`.

**Por que é grave:** Vulnerabilidade a dados malformados, possíveis injection, inconsistência no banco.

**Como melhorar:**

```typescript
// main.ts
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
}));

// create-user.dto.ts
import { IsEmail, IsString, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6, { message: 'Password must be at least 6 characters' })
  password: string;
}

// login.dto.ts
export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
```

**Impacto em projetos reais:** Dados corrompidos, vulnerabilidades, regras de negócio violadas.

**Conceitos para estudar:** class-validator, ValidationPipe, Input sanitization, Defensive programming.

---

### 8. PartnersController - Falta de Isolamento por Tenant e Debug em Produção

**Onde está:** `src/partners/partners.controller.ts`

**Problema 1:** `console.log(request.user)` deixado no código (linha 26).  
**Problema 2:** `findAll()`, `findOne()`, `update()`, `remove()` não filtram por tenant. Um usuário autenticado como Partner pode listar/editar/deletar partners de outros tenants.  
**Problema 3:** `@Req() request: any` - tipagem fraca.

**Por que é grave:** 
- Console.log em produção polui logs e pode vazar dados sensíveis
- Falta de isolamento permite que Partner A acesse dados do Partner B

**Como melhorar:**

```typescript
// Remover console.log
// Adicionar TenantInterceptor e filtrar por tenant

@Controller('partners')
@UseGuards(AuthGuard, RolesGuard)
@UseInterceptors(TenantInterceptor)
export class PartnersController {
  create(@Body() dto: CreatePartnerDto, @Req() request: RequestWithUser) {
    return this.partnersService.create({ ...dto, userId: request.user.userId });
  }

  @Get()
  @Roles(UserRoles.ADMIN) // Apenas admin vê todos
  findAll() { ... }

  // Para PARTNER role: filtrar por tenant
}
```

E criar interface tipada:

```typescript
interface RequestWithUser extends Request {
  user: { userId: string; roles: UserRoles[] };
}
```

**Impacto em projetos reais:** Vazamento de dados entre tenants, logs poluídos, dificuldade de auditoria.

**Conceitos para estudar:** Multitenancy data isolation, TypeScript strict typing.

---

## ⚠️ Problemas Moderados

### 1. `dotenv.config()` Chamado em Múltiplos Lugares

**Onde está:** `src/prisma/prisma.service.ts`, `src/auth/auth.module.ts`, `prisma.config.ts`

**Problema:** Carregamento duplicado de variáveis de ambiente. O NestJS com ConfigModule ou o próprio `main.ts` deveria ser o único ponto de carregamento.

**Como melhorar:** Usar `ConfigModule.forRoot()` no `AppModule` e remover todas as chamadas a `dotenv.config()`.

---

### 2. Estrutura de Pastas - Roles fora do Auth

**Onde está:** `src/auth/roles/` - O RolesGuard e Roles decorator estão em pasta separada mas são específicos de auth.

**Problema:** Menor - a estrutura é aceitável. Porém, `UserRoles` está em `users/user-roles.ts` e o decorator importa de lá. Poderia centralizar em `auth/roles/` para maior coesão.

**Sugestão:** Mover `user-roles.ts` para `auth/roles/user-roles.ts` e ajustar imports.

---

### 3. DTOs sem Tipagem de Retorno em Métodos de Serviço

**Onde está:** Vários services como `EventsService.create()`, `PartnersService.create()` - retornam `Promise<any>` implícito ou tipo Prisma genérico.

**Problema:** Dificulta contratos claros e refatoração. Não fica explícito o que cada método retorna.

**Como melhorar:** Definir interfaces de retorno ou usar tipos Prisma gerados explicitamente:

```typescript
async create(dto: CreateEventDto): Promise<Event> {
  return this.prismaService.event.create({ ... });
}
```

---

### 4. PrismaService - Construtor com Lógica de Configuração

**Onde está:** `src/prisma/prisma.service.ts`

**Problema:** O PrismaClient é estendido e o adapter é construído no constructor. Em testes, pode ser difícil mockar. Além disso, `extends PrismaClient` acopla ao cliente gerado.

**Sugestão:** Considerar injeção da URL via ConfigService em vez de acessar `process.env` diretamente.

---

### 5. Comentário Residual no main.ts

**Onde está:** `src/main.ts` linha 9: `// 1:53:42`

**Problema:** Comentário sem significado, provavelmente leftover de desenvolvimento.

**Sugestão:** Remover.

---

### 6. UserPresenter - Método toJSON() não é Utilizado Automaticamente

**Onde está:** `src/auth/users/user.presenter.ts`

**Problema:** O NestJS serializa objetos automaticamente. O método `toJSON()` é chamado pelo `JSON.stringify()` quando o objeto é retornado na response. Porém, a classe retornada `new UserPresenter(user)` pode não ser serializada corretamente em todos os cenários (ex: arrays).

**Sugestão:** Usar `@Exclude()` e `@Expose()` do `class-transformer` para controle explícito de serialização, ou garantir que o controller retorne explicitamente `presenter.toJSON()`.

---

## 💡 Sugestões de Melhoria

### 1. Implementar CQRS para Separação de Comandos e Consultas

**Contexto:** O padrão CQRS separa operações de escrita (commands) das de leitura (queries). Em cenários com diferentes modelos de leitura/escrita ou necessidade de otimização independente, traz benefícios.

**Exemplo:** 
- `CreateUserCommand` + `CreateUserHandler`
- `GetUsersQuery` + `GetUsersHandler`

**Benefício:** Escalabilidade de leitura vs escrita, clareza de intenção.

**Conceitos:** CQRS, Event Sourcing (complementar).

---

### 2. Repository Pattern para Abstração do Prisma

**Contexto:** Os services acessam `PrismaService` diretamente. Para testes e possível troca de ORM, um Repository abstrai a persistência.

```typescript
// users/user.repository.ts
@Injectable()
export class UserRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateUserData): Promise<User> {
    return this.prisma.user.create({ data });
  }
}

// users.service.ts usa UserRepository em vez de PrismaService
```

**Benefício:** Testabilidade, inversão de dependência (DIP).

---

### 3. Cache para Consultas Frequentes

**Contexto:** `PartnersService.findAll()`, `UsersService.findAll()` podem ser consultas frequentes. Cache em memória (ou Redis) reduz carga no banco.

```typescript
@Injectable()
export class PartnersService {
  @Cacheable({ ttl: 60 }) // Exemplo com cache decorator
  async findAll() { ... }
}
```

**Benefício:** Performance, menor custo de infra.

---

### 4. Observabilidade - Logging e Métricas

**Contexto:** Não há logging estruturado nem métricas. Em produção, é essencial.

**Sugestão:** 
- `Logger` do NestJS em pontos críticos
- OpenTelemetry ou Prometheus para métricas
- Correlation ID por request (já ajuda no multitenancy)

---

### 5. Documentação com Swagger/OpenAPI

**Contexto:** Não há documentação da API. Swagger facilita integração e onboarding.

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

### 6. Testes de Integração para Fluxos Críticos

**Contexto:** Existem specs unitários, mas fluxos como login + criação de event com tenant podem beneficiar de testes e2e.

**Sugestão:** Testes e2e cobrindo: login → obter token → criar event (com tenant no contexto).

---

### 7. Considerar Event-Driven para Operações Assíncronas

**Contexto:** Criação de usuário poderia emitir evento `UserCreated` para tarefas como envio de email, auditoria, etc.

**Benefício:** Desacoplamento, escalabilidade, resiliência.

**Conceitos:** Event-Driven Architecture, NestJS EventEmitter.

---

### 8. Tipagem TypeScript Mais Rigorosa

**Onde está:** `tsconfig.json` - `noImplicitAny: false`, `strictBindCallApply: false`

**Sugestão:** Habilitar gradualmente `strict: true` e `noImplicitAny: true` para maior segurança de tipos.

---

## Resumo das Prioridades

| Prioridade | Item | Esforço |
|------------|------|---------|
| P0 | Corrigir race condition no TenantService | Médio |
| P0 | Proteger endpoints /users e /partners/users com AuthGuard | Baixo |
| P0 | Substituir Error por Exceptions do NestJS | Baixo |
| P1 | Adicionar ValidationPipe e class-validator nos DTOs | Médio |
| P1 | Centralizar UsersService e remover duplicação | Médio |
| P1 | Mover UsersController/UsersService para AuthModule | Baixo |
| P1 | ConfigModule e validação de env no startup | Médio |
| P2 | Isolamento de dados no PartnersController | Médio |
| P2 | Remover console.log e melhorar tipagem | Baixo |
| P3 | Repository Pattern, Cache, Swagger, Logging | Variado |

---

**Conceitos Gerais Recomendados para Estudo:**

1. **Arquitetura:** Clean Architecture, Hexagonal Architecture, DDD
2. **NestJS:** Documentação oficial (Modules, Guards, Interceptors, Pipes), ConfigModule
3. **Segurança:** OWASP, JWT best practices, RBAC/ABAC
4. **Multitenancy:** Row-Level Security, Schema-per-tenant, Tenant isolation patterns
5. **TypeScript:** Strict mode, Type narrowing, Utility types
6. **Testes:** Unit vs Integration vs E2E, Mocking strategies
7. **Observabilidade:** Structured logging, Distributed tracing, APM
