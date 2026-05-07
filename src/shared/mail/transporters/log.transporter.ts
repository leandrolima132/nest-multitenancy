import { Injectable, Logger } from '@nestjs/common';
import type { MailMessage, MailTransporter } from '../dto/mail';

/**
 * Fallback de desenvolvimento: apenas loga. Útil quando MAIL_DRIVER=log.
 */
@Injectable()
export class LogTransporter implements MailTransporter {
  private readonly logger = new Logger(LogTransporter.name);

  send(message: MailMessage): Promise<void> {
    this.logger.log(
      `[mail:log] to=${Array.isArray(message.to) ? message.to.join(',') : message.to} | subject="${message.subject}"`,
    );
    this.logger.debug?.(message.html);
    return Promise.resolve();
  }
}
