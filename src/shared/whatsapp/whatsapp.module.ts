import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WHATSAPP_TRANSPORTER, type WhatsappTransporter } from './dto/whatsapp';
import { WhatsappLogTransporter } from './transporters/log.transporter';
import { TwilioWhatsappTransporter } from './transporters/twilio.transporter';
import { WhatsappService } from './whatsapp.service';

@Global()
@Module({
  providers: [
    WhatsappService,
    {
      provide: WHATSAPP_TRANSPORTER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): WhatsappTransporter => {
        const driver = config.get<string>('whatsapp.driver') ?? 'log';
        if (driver === 'twilio') {
          return new TwilioWhatsappTransporter(config);
        }
        return new WhatsappLogTransporter();
      },
    },
  ],
  exports: [WhatsappService],
})
export class WhatsappModule {}
