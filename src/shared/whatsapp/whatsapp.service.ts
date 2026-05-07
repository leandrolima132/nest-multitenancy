import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  isE164,
  WHATSAPP_TRANSPORTER,
  type WhatsappTransporter,
} from './dto/whatsapp';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(
    @Inject(WHATSAPP_TRANSPORTER)
    private readonly transporter: WhatsappTransporter,
    private readonly config: ConfigService,
  ) {}

  /**
   * Envia o link de ativação via WhatsApp.
   *
   * - Em sandbox / dev (sem template SID configurado): manda mensagem freeform.
   * - Em produção (com TWILIO_WA_TEMPLATE_ACTIVATION_SID): manda via template HSM
   *   aprovado pela Meta. As variáveis assumem o seguinte template, que você deve
   *   cadastrar no Twilio Console:
   *
   *     "Olá! Você foi convidado para o {{1}}. Ative sua conta: {{2}}"
   */
  async sendActivationLink(params: {
    to: string;
    tenantName: string;
    activationUrl: string;
  }): Promise<void> {
    if (!isE164(params.to)) {
      this.logger.warn(
        `Telefone fora do padrão E.164, pulando envio: ${params.to}`,
      );
      return;
    }

    const templateSid = this.config.get<string>(
      'whatsapp.twilio.templateActivationSid',
    );

    try {
      if (templateSid) {
        await this.transporter.send({
          kind: 'template',
          to: params.to,
          contentSid: templateSid,
          variables: {
            '1': params.tenantName,
            '2': params.activationUrl,
          },
        });
      } else {
        await this.transporter.send({
          kind: 'freeform',
          to: params.to,
          body:
            `Olá! Você foi convidado para *${params.tenantName}*.\n` +
            `Ative sua conta: ${params.activationUrl}`,
        });
      }
    } catch (err) {
      this.logger.error(
        `Falha ao enviar WhatsApp para ${params.to}`,
        err instanceof Error ? err.stack : String(err),
      );
      throw err;
    }
  }
}
