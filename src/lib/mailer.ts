import "server-only";
import { createTransport, type Transporter } from "nodemailer";
import { serverEnv } from "@/lib/env";

export type Mail = { to: string; subject: string; text: string; html: string };

let cached: { key: string; transport: Transporter; from: string } | undefined;

function getTransport(): { transport: Transporter; from: string } | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM } = serverEnv();
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !EMAIL_FROM) return null;

  const port = SMTP_PORT ?? 465;
  const key = [SMTP_HOST, port, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM].join("\u0000");
  if (cached?.key !== key) {
    const transport = createTransport({
      host: SMTP_HOST,
      port,
      // 465 speaks TLS from the first byte; 587 and 25 upgrade with STARTTLS.
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    });
    cached = { key, transport, from: EMAIL_FROM };
  }
  return cached;
}

export async function sendMail(mail: Mail): Promise<void> {
  const configured = getTransport();
  if (!configured) {
    // Failing loudly in production beats telling someone a code is on its way when it is not.
    if (process.env.NODE_ENV === "production")
      throw new Error(
        "Email is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM.",
      );
    console.info(
      `\n[mail] SMTP is not configured, so this was not sent.\nTo: ${mail.to}\n${mail.text}\n`,
    );
    return;
  }
  await configured.transport.sendMail({ from: configured.from, ...mail });
}
