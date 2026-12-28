import type { Metadata } from 'next';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { PrivacyDataPanel } from '@/components/privacy/privacy-data-panel';
import { POLICY_LAST_UPDATED, POLICY_VERSION, POLICY_VERSION_LABEL } from '@/lib/privacy';

export const metadata: Metadata = {
  title: 'Privacy Policy | The Nairobi Tech Creative',
  description:
    'How The Nairobi Tech Creative collects, uses, shares and protects personal data under the Kenya Data Protection Act, 2019.',
};

const ODPC = {
  name: 'Office of the Data Protection Commissioner (ODPC)',
  website: 'https://www.odpc.go.ke',
  email: 'complaint@odpc.go.ke',
  infoEmail: 'info@odpc.go.ke',
  phone: '+254 20 780 1800',
  address: 'Britam Tower, 12th & 13th Floor, Hospital Road, Upper Hill, Nairobi',
  postal: 'P.O. Box 30920-00100 G.P.O, Nairobi, Kenya',
};

export default async function PrivacyPage() {
  const session = await auth();
  const whatsappDigits = (process.env.WHATSAPP_PHONE_NUMBER ?? '').replace(/\D/g, '');
  const whatsappHref = whatsappDigits ? `https://wa.me/${whatsappDigits}` : null;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-16">
      <header className="mb-10 space-y-3">
        <h1 className="font-headline text-4xl font-bold tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated: {POLICY_LAST_UPDATED} · Notice version{' '}
          {POLICY_VERSION_LABEL}
        </p>
      </header>

      <article className="prose prose-neutral max-w-none text-pretty text-foreground dark:prose-invert prose-headings:font-headline prose-headings:text-foreground prose-p:leading-relaxed prose-a:text-primary">
        <h2 id="who-we-are">1. Who we are</h2>
        <p>
          The Nairobi Tech Creative (“we”, “us”, “our”) is a software studio
          based in Nairobi, Kenya. For the personal data described in this
          notice we act as the <strong>data controller</strong> under the
          Kenya Data Protection Act, 2019 (the “Act”).
        </p>
        <p>
          This notice explains what personal data we collect through this
          website, why we collect it, who we share it with, where it is stored,
          how long we keep it, and the rights you have.
        </p>

        <h2 id="what-we-collect">2. What we collect</h2>
        <p>
          We only collect what you give us, plus a small amount of technical
          data generated when any website is visited. We do not buy personal
          data, and we do not sell it.
        </p>
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Collected when</th>
              <th>Stored in</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Name, email address, password</strong> (stored only as a
                one-way bcrypt hash — never in plain text), account status and
                role, account timestamps
              </td>
              <td>You create an account</td>
              <td>User record</td>
            </tr>
            <tr>
              <td>
                <strong>Profile image URL</strong>, if one is set on your
                account
              </td>
              <td>Added to your account</td>
              <td>User record</td>
            </tr>
            <tr>
              <td>
                <strong>Comment content</strong>, the post it belongs to, and
                timestamps. Your display name and profile image are shown
                publicly next to your comment.
              </td>
              <td>You post a comment on a blog post</td>
              <td>Comment record</td>
            </tr>
            <tr>
              <td>
                <strong>Likes</strong> — which posts you liked, and when. Likes
                are counted, not attributed publicly.
              </td>
              <td>You like a blog post</td>
              <td>Like record</td>
            </tr>
            <tr>
              <td>
                <strong>Testimonial</strong> — quote, author name, title and
                avatar image (shown publicly on the site)
              </td>
              <td>You submit a testimonial</td>
              <td>Testimonial record</td>
            </tr>
            <tr>
              <td>
                <strong>Feedback</strong> — message, 1–5 rating, subject
                category, the page you were on, and your answers to “how did
                you hear about us”. We also record the date and version of this
                notice that you agreed to.
              </td>
              <td>You submit the feedback form</td>
              <td>Feedback record</td>
            </tr>
            <tr>
              <td>
                <strong>Inquiry details</strong> — name, email address,
                optional company name, service of interest, message
              </td>
              <td>You submit the contact or project inquiry form</td>
              <td>Quotation record</td>
            </tr>
            <tr>
              <td>
                <strong>Technical data</strong> — IP address, browser user
                agent and timestamps in server logs; page views, referring
                page and coarse device/country information in analytics
              </td>
              <td>Automatically, on every visit</td>
              <td>Hosting and analytics provider logs</td>
            </tr>
          </tbody>
        </table>
        <p>
          We do not process payment cards or mobile-money details on this
          site. If you book a consultation through the booking link in the
          navigation, you leave our site and are taken to Zoho Bookings, which
          is operated by a third party under its own privacy policy.
        </p>

        <h2 id="how-we-use">3. Why we use it, and our lawful basis</h2>
        <table>
          <thead>
            <tr>
              <th>Purpose</th>
              <th>Data used</th>
              <th>Lawful basis (s.30 of the Act)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Creating, running and securing your account; signing you in</td>
              <td>Name, email, hashed password, account status</td>
              <td>
                Consent — you create the account yourself (s.30(1)(a)), and
                performance of our agreement with you (s.30(1)(b))
              </td>
            </tr>
            <tr>
              <td>Showing your comments and likes on blog posts</td>
              <td>Comment content, display name, image, likes</td>
              <td>Consent (s.30(1)(a))</td>
            </tr>
            <tr>
              <td>Publishing testimonials you send us</td>
              <td>Quote, author name, title, avatar</td>
              <td>Consent (s.30(1)(a))</td>
            </tr>
            <tr>
              <td>Reading and acting on feedback</td>
              <td>Feedback message, rating, subject, page, source</td>
              <td>Consent (s.30(1)(a))</td>
            </tr>
            <tr>
              <td>
                Responding to inquiries and preparing quotes (pre-contractual
                steps at your request)
              </td>
              <td>Name, email, company, service, message</td>
              <td>
                Pre-contractual measures at your request (s.30(1)(b)) or consent
                (s.30(1)(a))
              </td>
            </tr>
            <tr>
              <td>
                Keeping the site secure, available and free of abuse; aggregate
                analytics
              </td>
              <td>Technical data, server logs, page views</td>
              <td>Legitimate interests (s.30(1)(f)) — not overridden by your rights</td>
            </tr>
          </tbody>
        </table>
        <p>
          We do not use your data for automated decision-making or profiling,
          and we do not use it for advertising.
        </p>

        <h2 id="sharing">4. Who we share it with, and where it goes</h2>
        <p>
          We do not sell or rent personal data. We use service providers
          (“data processors”) to run the site. Some of them store or process
          data <strong>outside Kenya</strong>, which we disclose here as
          required by section 25(h) of the Act:
        </p>
        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>What it does</th>
              <th>Where the data is</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Neon (managed PostgreSQL)</td>
              <td>
                Stores the database behind accounts, comments, likes,
                testimonials, feedback and inquiries
              </td>
              <td>
                United States (AWS <code>us-east-1</code>, N. Virginia)
              </td>
            </tr>
            <tr>
              <td>Cloudinary</td>
              <td>
                Hosts images uploaded by administrators (logos, post and
                project images, testimonial avatars)
              </td>
              <td>International (outside Kenya)</td>
            </tr>
            <tr>
              <td>Vercel</td>
              <td>
                Hosting, content delivery, server logs and aggregate web
                analytics
              </td>
              <td>International (global edge network, outside Kenya)</td>
            </tr>
            <tr>
              <td>Zoho Bookings (external link)</td>
              <td>Consultation booking, only if you choose to follow the link</td>
              <td>International (operated by Zoho, outside Kenya)</td>
            </tr>
            <tr>
              <td>Resend (sign-in emails)</td>
              <td>
                Sends one-time sign-in (magic link) emails only when email
                delivery is configured; receives your email address and the
                sign-in link
              </td>
              <td>International (outside Kenya)</td>
            </tr>
          </tbody>
        </table>
        <p>
          We may also disclose data if we are required to do so by law or by a
          lawful order.
        </p>
        <p>
          <strong>Fonts:</strong> the typeface used on this site is downloaded
          at build time and served from our own domain, so no request is sent
          to Google Fonts when you browse.
        </p>

        <h2 id="cookies">5. Cookies and analytics</h2>
        <p>
          We do not run advertising or cross-site tracking cookies. The only
          browser storage we set is what the site needs to work: your chosen
          colour theme, and — if you are signed in — a session cookie that
          keeps you logged in.
        </p>
        <p>
          We use Vercel Web Analytics, which, according to Vercel’s
          documentation, is cookieless and reports aggregate page views and
          referring pages together with coarse request metadata (such as
          country, operating system and browser type) derived from the
          request. We use this to understand which content is useful; we do not
          use it to identify individuals.
        </p>

        <h2 id="retention">6. How long we keep it</h2>
        <ul>
          <li>
            <strong>Account data</strong> — kept while your account exists. You
            can delete your account yourself (see section 8) and the account,
            its comments, likes, testimonials and feedback are removed
            immediately.
          </li>
          <li>
            <strong>Comments, likes, testimonials, feedback</strong> — kept
            until you delete them or your account, or until we remove them.
          </li>
          <li>
            <strong>Inquiries</strong> — kept so we can respond and keep a
            record of work we quoted for. They are not linked to your account
            and are only deleted on request.
          </li>
          <li>
            <strong>Server logs and analytics</strong> — kept for a limited
            period by our hosting provider and then discarded.
          </li>
        </ul>
        <p>
          We are honest that we do not yet have a fully automated
          deletion schedule — deletion of inquiries is handled manually on
          request. If you want something removed before then, contact us and we
          will do it.
        </p>

        <h2 id="security">7. How we protect it</h2>
        <ul>
          <li>Passwords are stored only as bcrypt hashes, never in plain text.</li>
          <li>
            Data travels over HTTPS (HSTS in production) with security headers
            and a Content-Security-Policy in report-only mode.
          </li>
          <li>
            Administration screens are restricted to approved administrator
            accounts; media uploads are administrator-only.
          </li>
          <li>
            We avoid writing personal data such as names, emails or passwords to
            logs.
          </li>
        </ul>
        <p>
          No system is perfectly secure. If a breach ever put your data at real
          risk of harm, we would notify the ODPC within 72 hours of becoming
          aware of it, and tell you in writing without undue delay, as required
          by section 43 of the Act.
        </p>

        <h2 id="your-rights">8. Your rights</h2>
        <p>Under the Act you have the right to:</p>
        <ul>
          <li>be informed how your data is used (s.26(a));</li>
          <li>access a copy of your personal data (s.26(b), s.31);</li>
          <li>object to processing (s.26(c), s.36);</li>
          <li>have inaccurate or misleading data corrected (s.26(d), s.40);</li>
          <li>have data deleted (s.26(e), s.40);</li>
          <li>
            receive your data in a structured, machine-readable format and move
            it elsewhere (s.38);
          </li>
          <li>withdraw consent at any time (s.32(2)), and</li>
          <li>
            not be subject to a decision based solely on automated processing
            (s.35) — we do not carry out such processing.
          </li>
        </ul>

        <h2 id="how-to-exercise">9. How to exercise your rights</h2>
        <p>
          <strong>If you have an account:</strong> sign in, then use the
          Privacy &amp; data panel below. “Download my data” produces a JSON
          file containing your profile, comments, likes, testimonials and
          feedback. “Delete my account” removes your account and the content
          attached to it after you confirm your password and type DELETE.
        </p>
        <p>
          <strong>Anything else</strong> — an inquiry you submitted without an
          account, a correction, an objection, or a copy of data you cannot
          reach through the panel: contact us through the{' '}
          <Link href="/#contact">contact form</Link>
          {whatsappHref ? (
            <>
              {' '}
              or on WhatsApp{' '}
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                +{whatsappDigits}
              </a>
            </>
          ) : null}
          , telling us which right you are exercising. We may need to verify
          that you are the person the data is about before we act. We aim to
          respond within 30 days; if we cannot, we will tell you why.
        </p>
        <p>
          Withdrawing consent does not affect processing that happened before
          you withdrew it. Withdrawing consent for data we need to keep an
          account open means we will close the account.
        </p>

        {session?.user ? (
          <div className="not-prose my-8 rounded-lg border border-border/60 p-6">
            <PrivacyDataPanel userEmail={session.user.email} />
          </div>
        ) : (
          <p>
            <Link href="/login">Sign in</Link> to use the self-service data
            export and account deletion panel here.
          </p>
        )}

        <h2 id="complaints">10. Complaints</h2>
        <p>
          If you think we have handled your data improperly, please tell us
          first so we can try to put it right. You also have the right to
          lodge a complaint with the {ODPC.name}, under section 56 of the Act:
        </p>
        <ul>
          <li>
            Website: <a href={ODPC.website} target="_blank" rel="noopener noreferrer">{ODPC.website.replace('https://', '')}</a>
          </li>
          <li>
            Email: <a href={`mailto:${ODPC.email}`}>{ODPC.email}</a> (general
            enquiries: <a href={`mailto:${ODPC.infoEmail}`}>{ODPC.infoEmail}</a>)
          </li>
          <li>Telephone: {ODPC.phone}</li>
          <li>
            Office: {ODPC.address} · {ODPC.postal}
          </li>
        </ul>

        <h2 id="changes">11. Changes to this notice</h2>
        <p>
          This notice is versioned ({POLICY_VERSION}); the current version and
          its date appear at the top of this page. When we make a material
          change we will update the version on this page. Where consent is
          captured by a form, we record the version of the notice in force at
          that moment, so we can show what you agreed to.
        </p>
        <p className="text-sm text-muted-foreground">
          This page is a plain-language notice about how this website handles
          personal data. It is not legal advice.
        </p>
      </article>
    </div>
  );
}
