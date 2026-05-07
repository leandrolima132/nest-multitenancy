import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { PlatformModule } from './platform/platform.module';
import { PartnersModule } from './partners/partners.module';
import { ConfigModule } from './shared/config/config.module';
import { MailModule } from './shared/mail/mail.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { TenantModule } from './shared/tenant/tenant.module';
import { WhatsappModule } from './shared/whatsapp/whatsapp.module';
import { UsersModule } from './users/users.module';
import { VisitorsModule } from './visitors/visitors.module';
import { ReservationsModule } from './reservations/reservations.module';

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    PrismaModule,
    MailModule,
    WhatsappModule,
    PlatformModule,
    PartnersModule,
    EventsModule,
    TenantModule,
    UsersModule,
    VisitorsModule,
    ReservationsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
