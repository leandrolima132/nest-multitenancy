export default () => ({
  database: {
    url: process.env.DATABASE_URL || 'file:./dev.db',
  },
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  mail: {
    driver: process.env.MAIL_DRIVER || 'log',
    from: process.env.MAIL_FROM || 'no-reply@localhost',
    replyTo: process.env.MAIL_REPLY_TO,
    smtp: {
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  },
  whatsapp: {
    driver: process.env.WHATSAPP_DRIVER || 'log',
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID,
      authToken: process.env.TWILIO_AUTH_TOKEN,
      /** Número de origem em E.164 com prefixo `whatsapp:`, ex.: "whatsapp:+14155238886" (sandbox) */
      from: process.env.TWILIO_WHATSAPP_FROM,
      /** SID do template HSM aprovado pela Meta (obrigatório fora da sandbox para mensagens outbound) */
      templateActivationSid: process.env.TWILIO_WA_TEMPLATE_ACTIVATION_SID,
    },
  },
});
