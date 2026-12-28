/**
 * Outbound transactional email, dependency-free.
 *
 * Uses Resend's HTTP API when RESEND_API_KEY and EMAIL_FROM are configured.
 * Without a provider the sign-in link is only logged outside production so
 * local development keeps working; in production it is a silent no-op and the
 * raw token never reaches the logs.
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
 * POSTs one transactional email to Resend.
 *
 * Throws when Resend answers with a non-2xx status so callers can log the
 * failure without ever echoing the recipient or link.
 */
async function postResendEmail({
  apiKey,
  from,
  to,
  subject,
  html,
}: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const response = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to, subject, html }),
  });

  if (!response.ok) {
    throw new Error(`Resend rejected the email (status ${response.status})`);
  }

  const accepted = (await response.json().catch(() => null)) as { id?: string } | null;
  console.info(`[email] resend accepted id=${accepted?.id ?? 'unknown'}`);
}

/**
 * Sends a sign-in (magic link) email containing `magicUrl`.
 *
 * With RESEND_API_KEY + EMAIL_FROM set, POSTs to Resend and throws when the
 * API responds with a non-2xx status. Otherwise, outside production it logs one
 * line with the masked address and the link; in production it does nothing.
 * @param params - recipient address and the sign-in link to include.
 */
export async function sendMagicLinkEmail({
  to,
  magicUrl,
}: {
  to: string;
  magicUrl: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (apiKey && from) {
    await postResendEmail({
      apiKey,
      from,
      to,
      subject: 'Your sign-in link',
      html: [
        '<p>Use the link below to sign in to your account.</p>',
        `<p><a href="${escapeHtml(magicUrl)}">Sign in</a></p>`,
        '<p>This link expires in 15 minutes and can be used once. If you did not request it, you can ignore this email.</p>',
      ].join(''),
    });
    return;
  }

  if (process.env.NODE_ENV !== 'production') {
    console.info(
      `[magic-link] no email provider configured; sign-in link for ${maskEmail(to)}: ${magicUrl}`
    );
  }
}
