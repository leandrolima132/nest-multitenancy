import { Injectable, Logger } from '@nestjs/common';
import type { WhatsappMessage, WhatsappTransporter } from '../dto/whatsapp';

@Injectable()
export class WhatsappLogTransporter implements WhatsappTransporter {
  private readonly logger = new Logger(WhatsappLogTransporter.name);

  send(message: WhatsappMessage): Promise<void> {
    if (message.kind === 'template') {
      this.logger.log(
        `[whatsapp:log] template to=${message.to} sid=${message.contentSid} vars=${JSON.stringify(message.variables)}`,
      );
    } else {
      this.logger.log(
        `[whatsapp:log] freeform to=${message.to} body="${message.body}"`,
      );
    }
    return Promise.resolve();
  }
}
