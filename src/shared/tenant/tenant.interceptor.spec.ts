import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { TenantInterceptor } from './tenant.interceptor';
import { TenantService } from './tenant.service';

describe('TenantInterceptor', () => {
  let interceptor: TenantInterceptor;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantInterceptor,
        { provide: TenantService, useValue: {} },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    interceptor = module.get<TenantInterceptor>(TenantInterceptor);
  });

  it('should be defined', () => {
    expect(interceptor).toBeDefined();
  });
});
