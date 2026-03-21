import { Injectable, Logger } from '@nestjs/common';

/**
 * Stub de envio de e-mail. Troque por SendGrid, SES, Resend, etc.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  sendTenantAdminInvite(params: {
    to: string;
    tenantName: string;
    activationUrl: string;
  }): void {
    this.logger.log(
      `[convite tenant-admin] Para: ${params.to} | Condomínio: ${params.tenantName} | Link: ${params.activationUrl}`,
    );
  }

  sendMemberInvite(params: {
    to: string;
    tenantName: string;
    activationUrl: string;
    rolesLabel: string;
  }): void {
    this.logger.log(
      `[convite membro] Para: ${params.to} | ${params.tenantName} | Papéis: ${params.rolesLabel} | Link: ${params.activationUrl}`,
    );
  }
}
