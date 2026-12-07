/**
 * Transactional email sender for NetStudy Auth (Password Reset & Email Verification).
 * Uses Resend REST API when RESEND_API_KEY is configured in environment variables.
 * Never leaks tokens back to the HTTP client when email delivery is unconfigured.
 */

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendAuthEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "NetStudy <onboarding@resend.dev>";

  if (!apiKey) {
    console.warn(
      `[NetStudy Mailer] RESEND_API_KEY not configured. Suppressed email "${opts.subject}" to ${opts.to}.`
    );
    return { sent: false };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error("[NetStudy Mailer] Resend error:", res.status, errText);
    return { sent: false };
  }

  return { sent: true };
}
