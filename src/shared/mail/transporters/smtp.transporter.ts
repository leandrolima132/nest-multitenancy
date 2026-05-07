/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import * as nodemailer from 'nodemailer';
import type { MailMessage, MailTransporter } from '../dto/mail';

interface SmtpConfig {
  host?: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
}

@Injectable()
export class SmtpTransporter implements MailTransporter, OnModuleDestroy {
  private readonly logger = new Logger(SmtpTransporter.name);
  private readonly transporter: Transporter;
  private readonly from: string;
  private readonly replyTo?: string;

  constructor(config: ConfigService) {
    const smtp = config.getOrThrow<SmtpConfig>('mail.smtp');
    if (!smtp.host) {
      throw new Error(
        'SMTP_HOST não configurado. Defina as variáveis SMTP_* ou use MAIL_DRIVER=log.',
      );
    }

    this.from = config.getOrThrow<string>('mail.from');
    this.replyTo = config.get<string>('mail.replyTo');

    this.transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    });
  }

  async send(message: MailMessage): Promise<void> {
    const info = await this.transporter.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      replyTo: message.replyTo ?? this.replyTo,
    });
    this.logger.log(
      `Email enviado id=${info.messageId} to=${Array.isArray(message.to) ? message.to.join(',') : message.to}`,
    );
  }

  onModuleDestroy(): void {
    this.transporter.close();
  }
}
