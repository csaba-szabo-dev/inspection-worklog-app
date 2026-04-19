import { getOptionalEnv, getRequiredEnv } from "@/lib/config/env";
import { logger } from "@/lib/logger";

type SendVerificationEmailInput = {
  email: string;
  fullName: string;
  verificationUrl: string;
};

export async function sendVerificationEmail({
  email,
  fullName,
  verificationUrl
}: SendVerificationEmailInput) {
  const resendApiKey = getOptionalEnv("RESEND_API_KEY");

  if (!resendApiKey) {
    logger.info(
      {
        email,
        verificationUrl
      },
      "Email verification link generated (delivery disabled, no RESEND_API_KEY configured)"
    );

    return {
      delivered: false,
      provider: "log"
    } as const;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: getRequiredEnv("EMAIL_FROM"),
      to: [email],
      subject: "Erősítse meg az e-mail-címét",
      html: buildVerificationEmailHtml({ fullName, verificationUrl })
    }),
    cache: "no-store"
  });

  if (!response.ok) {
    const responseBody = await response.text();

    logger.error(
      {
        email,
        status: response.status,
        responseBody
      },
      "Failed to deliver verification email"
    );

    throw new Error("Nem sikerült elküldeni a megerősítő e-mailt.");
  }

  return {
    delivered: true,
    provider: "resend"
  } as const;
}

function buildVerificationEmailHtml({
  fullName,
  verificationUrl
}: {
  fullName: string;
  verificationUrl: string;
}) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h1 style="font-size: 24px; margin-bottom: 16px;">E-mail-cím megerősítése</h1>
      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 16px;">
        Kedves ${escapeHtml(fullName)}!
      </p>
      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
        Köszönjük a regisztrációt. A fiók aktiválásához kérjük, erősítse meg az e-mail-címét az alábbi gombbal.
      </p>
      <p style="margin-bottom: 24px;">
        <a
          href="${verificationUrl}"
          style="display: inline-block; background: #0f766e; color: #ffffff; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 600;"
        >
          E-mail-cím megerősítése
        </a>
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 12px;">
        Ha a gomb nem működik, másolja be ezt a linket a böngészőbe:
      </p>
      <p style="font-size: 14px; line-height: 1.6; word-break: break-all; color: #0f766e;">
        ${verificationUrl}
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #475569; margin-top: 24px;">
        Ha nem Ön kezdeményezte a regisztrációt, ezt az üzenetet nyugodtan figyelmen kívül hagyhatja.
      </p>
    </div>
  `;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
