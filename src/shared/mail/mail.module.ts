import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MAIL_TRANSPORTER, type MailTransporter } from './dto/mail';
import { MailService } from './mail.service';
import { LogTransporter } from './transporters/log.transporter';
import { SmtpTransporter } from './transporters/smtp.transporter';

@Global()
@Module({
  providers: [
    MailService,
    {
      provide: MAIL_TRANSPORTER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): MailTransporter => {
        const driver = config.get<string>('mail.driver') ?? 'log';
        if (driver === 'smtp') {
          return new SmtpTransporter(config);
        }
        return new LogTransporter();
      },
    },
  ],
  exports: [MailService],
})
export class MailModule {}
