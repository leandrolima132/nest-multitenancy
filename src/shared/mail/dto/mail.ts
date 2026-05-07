export const MAIL_TRANSPORTER = Symbol('MAIL_TRANSPORTER');

export interface MailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export interface MailTransporter {
  send(message: MailMessage): Promise<void>;
}
