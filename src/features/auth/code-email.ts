import "server-only";
import { isPlaceholderEmail } from "@/features/auth/placeholder-email";
import { sendMail } from "@/lib/mailer";

export const CODE_LIFETIME_MINUTES = 10;

type CodePurpose = "sign-in" | "email-verification" | "forget-password" | "change-email";

const purposes: Record<Exclude<CodePurpose, "sign-in">, { subject: string; lead: string }> = {
  "email-verification": {
    subject: "Verify your email",
    lead: "Enter this code to verify your email on Do Or Due.",
  },
  "change-email": {
    subject: "Verify your email",
    lead: "Enter this code to add this email to your Do Or Due account.",
  },
  "forget-password": {
    subject: "Reset your password",
    lead: "Enter this code to choose a new password for your Do Or Due account.",
  },
};

export async function sendCodeEmail({
  email,
  otp,
  type,
}: {
  email: string;
  otp: string;
  type: CodePurpose;
}): Promise<void> {
  // Passwordless sign-in is switched off, and a placeholder address can never receive mail.
  if (type === "sign-in" || isPlaceholderEmail(email)) return;
  const { subject, lead } = purposes[type];
  const footnote = `The code expires in ${CODE_LIFETIME_MINUTES} minutes. If you did not ask for it, you can ignore this email.`;

  await sendMail({
    to: email,
    subject: `${otp} · ${subject}`,
    text: `${lead}\n\n${otp}\n\n${footnote}\n\nDo Or Due`,
    html: `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#f1efea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2b2a27">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#fdfcfa;border-radius:20px;border:1px solid #dcd9d2">
          <tr><td style="padding:32px 32px 8px">
            <div style="display:inline-block;width:28px;height:28px;border-radius:9px;background:#2f6e55;color:#fff;font-weight:700;text-align:center;line-height:28px;font-size:16px">&#10003;</div>
            <span style="font-weight:600;font-size:16px;vertical-align:middle;margin-left:8px">Do Or Due</span>
          </td></tr>
          <tr><td style="padding:16px 32px 0;font-size:15px;line-height:1.55">${lead}</td></tr>
          <tr><td style="padding:20px 32px">
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:#2f6e55;background:#e7f0ea;border-radius:14px;padding:16px 0;text-align:center">${otp}</div>
          </td></tr>
          <tr><td style="padding:0 32px 32px;font-size:13px;line-height:1.5;color:#6b6862">${footnote}</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
  });
}
