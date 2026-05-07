import { Inject, Injectable, Logger } from '@nestjs/common';
import { MAIL_TRANSPORTER, type MailTransporter } from './dto/mail';
import { htmlToText, renderTemplate } from './templates/template-renderer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject(MAIL_TRANSPORTER) private readonly transporter: MailTransporter,
  ) {}

  async sendTenantAdminInvite(params: {
    to: string;
    tenantName: string;
    activationUrl: string;
  }): Promise<void> {
    const subject = `Ative sua conta no ${params.tenantName}`;
    const html = renderTemplate('tenant-admin-invite', params, { subject });

    await this.send({
      to: params.to,
      subject,
      html,
    });
  }

  async sendMemberInvite(params: {
    to: string;
    tenantName: string;
    activationUrl: string;
    rolesLabel: string;
  }): Promise<void> {
    const subject = `Você foi convidado(a) para ${params.tenantName}`;
    const html = renderTemplate('member-invite', params, { subject });

    await this.send({
      to: params.to,
      subject,
      html,
    });
  }

  private async send(params: {
    to: string | string[];
    subject: string;
    html: string;
  }): Promise<void> {
    try {
      await this.transporter.send({
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: htmlToText(params.html),
      });
    } catch (err) {
      this.logger.error(
        `Falha ao enviar e-mail "${params.subject}" para ${Array.isArray(params.to) ? params.to.join(',') : params.to}`,
        err instanceof Error ? err.stack : String(err),
      );
      throw err;
    }
  }
}
