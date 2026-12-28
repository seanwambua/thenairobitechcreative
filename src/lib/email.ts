/**
 * Outbound transactional email, dependency-free.
 *
 * Uses Resend's HTTP API when RESEND_API_KEY and EMAIL_FROM are configured.
 * Without a provider the reset link is only logged outside production so local
 * development keeps working; in production it is a silent no-op and the raw
 * token never reaches the logs.
 */

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

/** Reduces an email address to `first-character***@domain` for log output. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at <= 0 || at === email.length - 1) return '***';
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  return `${local.slice(0, 1)}***@${domain}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sends a password-reset email containing `resetUrl`.
 *
 * With RESEND_API_KEY + EMAIL_FROM set, POSTs to Resend and throws when the
 * API responds with a non-2xx status. Otherwise, outside production it logs one
 * line with the masked address and the link; in production it does nothing.
 * @param params - recipient address and the reset link to include.
 */
export async function sendPasswordResetEmail({
  to,
  resetUrl,
}: {
  to: string;
  resetUrl: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (apiKey && from) {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject: 'Reset your password',
        html: [
          '<p>We received a request to reset your password.</p>',
          `<p><a href="${escapeHtml(resetUrl)}">Reset your password</a></p>`,
          '<p>This link expires in 1 hour. If you did not request it, you can ignore this email.</p>',
        ].join(''),
      }),
    });

    if (!response.ok) {
      throw new Error(`Resend rejected the password-reset email (status ${response.status})`);
    }
    return;
  }

  if (process.env.NODE_ENV !== 'production') {
    console.info(
      `[password-reset] no email provider configured; reset link for ${maskEmail(to)}: ${resetUrl}`
    );
  }
}
