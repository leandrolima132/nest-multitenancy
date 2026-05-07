export const WHATSAPP_TRANSPORTER = Symbol('WHATSAPP_TRANSPORTER');

export interface WhatsappFreeformMessage {
  kind: 'freeform';
  /** Telefone em E.164 (ex.: "+5511999998888"). O prefixo "whatsapp:" é adicionado pelo transporter. */
  to: string;
  body: string;
}

export interface WhatsappTemplateMessage {
  kind: 'template';
  to: string;
  /** SID do template HSM aprovado (Twilio Content API) */
  contentSid: string;
  /** Variáveis posicionais do template, ex.: { "1": "João", "2": "https://..." } */
  variables: Record<string, string>;
}

export type WhatsappMessage = WhatsappFreeformMessage | WhatsappTemplateMessage;

export interface WhatsappTransporter {
  send(message: WhatsappMessage): Promise<void>;
}

/**
 * Valida se uma string está em E.164. Aceita "+" seguido de 8 a 15 dígitos.
 * Não valida DDD/operadora — só formato.
 */
export function isE164(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}
