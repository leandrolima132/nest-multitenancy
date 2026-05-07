import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import type { WhatsappMessage, WhatsappTransporter } from '../dto/whatsapp';

interface TwilioWhatsappConfig {
  accountSid?: string;
  authToken?: string;
  from?: string;
  templateActivationSid?: string;
}

@Injectable()
export class TwilioWhatsappTransporter implements WhatsappTransporter {
  private readonly logger = new Logger(TwilioWhatsappTransporter.name);
  private readonly client: Twilio;
  private readonly from: string;

  constructor(config: ConfigService) {
    const cfg = config.getOrThrow<TwilioWhatsappConfig>('whatsapp.twilio');
    if (!cfg.accountSid || !cfg.authToken || !cfg.from) {
      throw new Error(
        'Twilio WhatsApp não configurado. Defina TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN e TWILIO_WHATSAPP_FROM (ou use WHATSAPP_DRIVER=log).',
      );
    }

    this.client = new Twilio(cfg.accountSid, cfg.authToken);
    this.from = cfg.from.startsWith('whatsapp:')
      ? cfg.from
      : `whatsapp:${cfg.from}`;
  }

  async send(message: WhatsappMessage): Promise<void> {
    const to = message.to.startsWith('whatsapp:')
      ? message.to
      : `whatsapp:${message.to}`;

    const payload =
      message.kind === 'template'
        ? {
            from: this.from,
            to,
            contentSid: message.contentSid,
            contentVariables: JSON.stringify(message.variables),
          }
        : {
            from: this.from,
            to,
            body: message.body,
          };

    const result = await this.client.messages.create(payload);
    this.logger.log(
      `WhatsApp enviado sid=${result.sid} status=${result.status} to=${to}`,
    );
  }
}
