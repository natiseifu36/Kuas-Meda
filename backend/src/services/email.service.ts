import nodemailer from "nodemailer";

interface EmailOptions {
  from?: string;
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
}

class EmailService {
  async sendEmail(options: EmailOptions) {
    const user = process.env.GMAIL_USER;
    const appPassword = process.env.GMAIL_APP_PASSWORD;

    if (!user || !appPassword) {
      throw new Error(
        "Gmail email is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in the backend environment.",
      );
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass: appPassword.replace(/\s/g, "") },
    });

    const from = options.from || \`Kuas-Meda <\${user}>\`;
    return transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  }
}

export default new EmailService();
