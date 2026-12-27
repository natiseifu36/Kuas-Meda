// Send transactional email through Resend's HTTPS API.
// This avoids SMTP connectivity restrictions on the hosting platform.

interface EmailOptions {
  from?: string;
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
}

class EmailService {
  async sendEmail(options: EmailOptions) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY is not configured.");
    }

    // Prefer the sender supplied by the calling workflow (FROM_EMAIL), then the
    // shared Resend sender setting, and finally the restricted test sender.
    const from =
      options.from ||
      process.env.RESEND_FROM_EMAIL ||
      "Kuas-Meda <onboarding@resend.dev>";

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(options.to) ? options.to : [options.to],
        subject: options.subject,
        html: options.html,
        text: options.text,
      }),
    });

    const result = (await response.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (!response.ok) {
      const reason = result.message || result.name || `HTTP ${response.status}`;
      throw new Error(`Resend email request failed: ${reason}`);
    }

    return result;
  }
}

export default new EmailService();
