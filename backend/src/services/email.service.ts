interface EmailOptions {
  from?: string;
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  inlineImage?: { filename: string; contentType: string; contentBase64: string; contentId: string };
}

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GmailSendResponse {
  id?: string;
  threadId?: string;
  labelIds?: string[];
}

function encodeBase64Lines(value: string): string {
  return Buffer.from(value, "utf8").toString("base64").replace(/.{1,76}/g, "$&\r\n").trim();
}

function encodeHeader(value: string): string {
  const clean = value.replace(/[\r\n]/g, " ").trim();
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

class EmailService {
  async sendEmail(options: EmailOptions): Promise<GmailSendResponse> {
    const user = process.env.GMAIL_USER?.trim();
    const clientId = process.env.GMAIL_CLIENT_ID?.trim();
    const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
    const refreshToken = process.env.GMAIL_REFRESH_TOKEN?.trim();

    if (!user || !clientId || !clientSecret || !refreshToken) {
      throw new Error(
        "Gmail API is not configured. Set GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and GMAIL_REFRESH_TOKEN in the backend environment.",
      );
    }

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    const tokenData = (await tokenResponse.json()) as GoogleTokenResponse;
    if (!tokenResponse.ok || !tokenData.access_token) {
      const reason = tokenData.error_description || tokenData.error || `HTTP ${tokenResponse.status}`;
      throw new Error(`Google OAuth token refresh failed: ${reason}`);
    }

    const recipients = (Array.isArray(options.to) ? options.to : [options.to])
      .map((address) => address.replace(/[\r\n]/g, "").trim())
      .filter(Boolean);
    if (!recipients.length) throw new Error("At least one valid email recipient is required.");

    const from = (options.from || `Kuas-Meda <${user}>`).replace(/[\r\n]/g, " ").trim();
    const subject = encodeHeader(options.subject || "Kuas-Meda notification");
    const boundary = `kuasmeda_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const alternativeBoundary = `${boundary}_alternative`;
    const parts: string[] = [];
    if (options.text) {
      parts.push(
        `--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${encodeBase64Lines(options.text)}`,
      );
    }
    if (options.html) {
      parts.push(
        `--${boundary}\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${encodeBase64Lines(options.html)}`,
      );
    }
    if (!parts.length) throw new Error("Email must include a text or HTML body.");

    const bodyParts = options.inlineImage
      ? [
          `--${boundary}`,
          `Content-Type: multipart/alternative; boundary="${alternativeBoundary}"`,
          "",
          ...parts.map((part) => part.replaceAll(boundary, alternativeBoundary)),
          `--${alternativeBoundary}--`,
          `--${boundary}`,
          `Content-Type: ${options.inlineImage.contentType}; name="${options.inlineImage.filename}"`,
          "Content-Transfer-Encoding: base64",
          `Content-ID: <${options.inlineImage.contentId}>`,
          `Content-Disposition: inline; filename="${options.inlineImage.filename}"`,
          "",
          options.inlineImage.contentBase64.replace(/.{1,76}/g, "    const mimeMessage = [
      `From: ${from}`,
      `To: ${recipients.join(", ")}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      "",
      ...parts,
      `--${boundary}--`,
      "",
    ].join("\r\n");\\r\\n").trim(),
          `--${boundary}--`,
        ]
      : [...parts, `--${boundary}--`];
    const mimeMessage = [
      `From: ${from}`,
      `To: ${recipients.join(", ")}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      `Content-Type: ${options.inlineImage ? "multipart/related" : "multipart/alternative"}; boundary="${boundary}"`,
      "",
      ...bodyParts,
      "",
    ].join("\r\n");
    const raw = Buffer.from(mimeMessage, "utf8").toString("base64url");

    const sendResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
    });

    if (!sendResponse.ok) {
      const detail = (await sendResponse.text()).replace(/\s+/g, " ").slice(0, 300);
      throw new Error(`Gmail API rejected the message (HTTP ${sendResponse.status}): ${detail}`);
    }
    return (await sendResponse.json()) as GmailSendResponse;
  }
}

export default new EmailService();
