// backend/src/sevices/email.service.ts
import nodemailer, { Transporter, SendMailOptions } from "nodemailer";

class EmailService {
  private transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      // Render may resolve Gmail to IPv6 even when the service has no IPv6 route.
      // Prefer IPv4 and fail promptly with a useful error if SMTP is unreachable.
      family: 4,
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendEmail(options: SendMailOptions) {
    return this.transporter.sendMail(options);
  }
}

export default new EmailService();
