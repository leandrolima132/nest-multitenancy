import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { PartnersModule } from './partners/partners.module';
import { ConfigModule } from './shared/config/config.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { TenantModule } from './shared/tenant/tenant.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    PrismaModule,
    PartnersModule,
    EventsModule,
    TenantModule,
    UsersModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
