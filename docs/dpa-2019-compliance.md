# Kenya Data Protection Act, 2019 — compliance note

**Scope:** this website (Next.js app + admin CMS) operated by The Nairobi Tech Creative ("the studio"), a software studio based in Nairobi, Kenya, acting as **data controller**.
**Notice version:** `2026-12-28` (see `src/lib/privacy.ts`).
**Status of this note:** engineering assessment of what the code does and what has been changed. It is **not legal advice**. Items in section 9 need the studio (and, where flagged, a lawyer) to act outside the codebase.

Reviewed against the Data Protection Act, No. 24 of 2019 (Cap. 411C): s.25 (principles), s.26 (rights of a data subject), s.30 (lawful processing), s.31 (DPIA), s.32 (conditions of consent), s.36 (objecting), s.38 (portability), s.39 (retention limitation), s.40 (rectification and erasure), s.41–42 (data protection by design; organisational measures), s.43 (breach notification, 72 hours to the ODPC), s.44–47 (sensitive personal data), s.48–50 (transfer out of Kenya), s.24 (Data Protection Officer), s.56 (complaints).

---

## 1. Data inventory (verified in code)

| Data | Collected where | Stored where | Processors / off-site | Exposed |
| --- | --- | --- | --- | --- |
| Name, email, bcrypt `hashedPassword` (admin-created accounts only), role, status, timestamps | `adminCreateUser` (`src/lib/actions/admin.ts`); `createUser` (`src/lib/actions/users.ts`, no public form — sign-up is closed and `/signup` redirects to `/login`) | `User` (`prisma/schema.prisma`) | Neon Postgres, AWS `us-east-1` (USA) | Session JWT holds id/role/status (`src/lib/auth.ts`); profile edit returns id/name/email only |
| Profile image URL | Admin user editor (`src/components/user-editor-dialog.tsx`) | `User.image` | Neon; Cloudinary (uploaded images in admin editors) | Shown on comments (`id`, `name`, `image` only) |
| Comment content + `userId` | `createComment` (`src/lib/actions/comments.ts`) from `src/components/comments.tsx` | `Comment` | Neon | Public blog pages: comment text, author name, avatar |
| Likes | `likePost` (`src/lib/actions/likes.ts`) | `Like` | Neon | Public pages receive the count and whether *the viewer* liked the post (`getLikes`, `hasLiked`); like rows are not attributed publicly |
| Testimonial: quote, author name, title, avatar | `createTestimonial` (`src/lib/actions/testimonials.ts`), admin/self-service editor | `Testimonial` | Neon; Cloudinary for avatar URLs | Public home page (quote, author, title, avatar). `getAllTestimonials()` returns the full row incl. `userId` to the RSC payload — see gap G6 |
| Feedback: content, rating, subject, page path, `heardFrom` JSON | `createFeedback` (`src/lib/actions/feedback.ts`) from `src/components/feedback-fab.tsx` | `Feedback` | Neon | No public exposure; no dashboard screen reads it back |
| Feedback consent evidence: `consentVersion`, `consentAt` | Added: written by `createFeedback` from the checkbox on the feedback form | `Feedback` (new nullable columns, migration `20261228120000_add_feedback_consent`) | Neon | Returned to the user in their own data export |
| Inquiry: name, email, company, service, message | `createQuotation` (`src/lib/actions/quotations.ts`) from `src/components/inquiry-sheet.tsx` and `src/components/contact-form.tsx` | `Quotation` | Neon | Admin-only `/dashboard/quotations` (`getQuotations` is ADMIN-gated) |
| Client IP address | Not collected into the database. Read from `x-forwarded-for`/`x-real-ip` headers for in-memory rate limiting (`src/lib/security/rate-limit.ts`) | Process memory only, fixed-window buckets; not persisted | Vercel (request headers, logs) | Not exposed |
| Page views, referrer, coarse device/country | `@vercel/analytics` `<Analytics />` in `src/app/layout.tsx` | Vercel Web Analytics | Vercel Inc. (global edge, outside Kenya) | Aggregate report in Vercel dashboard only |
| Server logs (IP, user-agent, timestamps, error codes) | Automatic on requests | Vercel / Neon log retention | Vercel, Neon | Error paths log error name/code only (`src/lib/security/log.ts`) |
| Session cookie | `next-auth` JWT strategy (`src/lib/auth.ts`, `session.maxAge = 3600`) | Browser cookie + signed JWT | — | Presented to the server on each request |
| Sign-in (magic link) token (SHA-256 hash of a random token, 15 min expiry, single use) | `requestMagicLink` (`src/lib/actions/magic-link.ts`) from `/login` | `VerificationToken` (`identifier` = `magic-link:<email>`, `token` = hash, `expires`) | Neon; Resend — only when `RESEND_API_KEY` and `EMAIL_FROM` are set, receives the email address and the sign-in link | Not exposed; deleted on use or when a new link is requested |

**Off-site data flows confirmed:** Neon (`DATABASE_URL`, us-east-1), Cloudinary (`src/app/api/upload/route.ts`, admin-only, 5 MB cap), Vercel hosting + Web Analytics, and the outbound WhatsApp link (`wa.me`, triggered only when the user clicks it) and the external Zoho Bookings link in `src/lib/data.ts`. **Google Fonts:** `next/font/google` (Poppins in `src/app/layout.tsx`) self-hosts the font at build time; the CSP in `next.config.ts` (`font-src 'self' data:`) confirms no fonts are fetched from Google at runtime.

**Sensitive personal data (s.44–47):** the schema has no sensitive-data fields, and there is no health, biometric, financial or political data collected by design. Free-text fields (feedback, comments, inquiry messages) *can* contain sensitive data if a user volunteers it; staff should treat those fields accordingly and delete on request.

**Verified directly by reading the code:** every table above, the absence of a payment integration in the app (the pricing page books through an external Zoho link), the absence of advertising/tracking scripts beyond `@vercel/analytics`, and the fact that `contact-form.tsx` previously logged `{name, email, message}` to the browser console and showed a success toast without sending anything (fixed — see section 6).
**Not verified:** production Neon region, Vercel/Cloudinary/Neon contract terms and retention periods, and anything in the NextAuth adapter session/account tables in production data. These are configuration/contract facts, not code facts.

---

## 2. Lawful basis per purpose (s.30)

| Purpose | Basis |
| --- | --- |
| Account creation, sign-in, account security | Consent (s.30(1)(a)) and performance of the agreement (s.30(1)(b)) |
| Comments, likes | Consent (s.30(1)(a)) — checkbox on the comment form |
| Testimonials | Consent (s.30(1)(a)) — submitted by the author for publication |
| Feedback | Consent (s.30(1)(a)) — checkbox, with version + timestamp recorded |
| Inquiries / quotes | Pre-contractual measures at the data subject's request (s.30(1)(b)) / consent (s.30(1)(a)) |
| Site security, abuse prevention, aggregate analytics | Legitimate interests (s.30(1)(f)) |

No automated decision-making (s.35) and no commercial use of data (s.37).

---

## 3. Cross-border transfers (s.25(h), s.48–49)

| Recipient | Data | Location | Transfer condition to document |
| --- | --- | --- | --- |
| Neon (managed Postgres) | All database personal data | AWS `us-east-1`, USA | s.48(a)–(b) proof of safeguards to the ODPC / s.48(c)(i) contract necessity. Needs a written processor contract + documented safeguards |
| Cloudinary | Images uploaded by admins (logos, avatars, post/project images) | International | Same as above; avatars may identify a person |
| Vercel | Request metadata, server logs, Web Analytics | Global edge | Same as above |
| Zoho Bookings | Only what the user types on Zoho's own site, after clicking the booking link | International | Zoho is its own controller for that booking; the notice discloses the link |
| Google Fonts | **None at runtime** (self-hosted at build) | — | No transfer |

The privacy notice at `/privacy` discloses each recipient and that these are outside Kenya. Engineered controls: `.env.example` documents the env contract; no personal data is sent to any other host (`connect-src` in `next.config.ts` allows only Vercel vitals/scripts and self).

---

## 4. Retention (s.39)

| Data | Current behaviour |
| --- | --- |
| Account, comments, likes, testimonials, feedback | Deleted immediately when the user runs "Delete my account" (`deleteMyAccount`) or deletes the item |
| Inquiries (`Quotation`) | **No automated purge** — kept until deleted by an admin or on request |
| Feedback | **No automated purge** — kept until the author deletes their account or an admin deletes it |
| Vercel/Neon logs | Governed by the providers' retention; not configured in this repo |

There is no scheduled job or cron in the repository that purges old rows. This is stated in the privacy notice rather than glossed over; a retention job is a gap (G4).

---

## 5. Rights implementation (s.26, s.31, s.36, s.38, s.40)

| Right | Implementation |
| --- | --- |
| To be informed (s.26(a)) | `/privacy` (`src/app/privacy/page.tsx`) linked from the footer (`src/components/layout/footer-ui.tsx`), the consent checkbox on every collecting form (`src/components/privacy/privacy-consent.tsx`) and the collection notice on the inquiry/contact forms |
| Access + portability (s.26(b), s.38) | `exportData()` in `src/lib/actions/privacy.ts`; "Download my data" in `src/components/privacy/privacy-data-panel.tsx` (JSON: account, login providers, comments, likes, testimonials, feedback — excludes `hashedPassword`, OAuth/session tokens) |
| Erasure (s.26(e), s.40) | `deleteMyAccount()` in `src/lib/actions/privacy.ts`; requires the account password and a typed `DELETE`; blocks self-deletion of `ADMIN` accounts; deletes comments, likes, testimonials, feedback then the user in one transaction (`Account`/`Session` cascade) |
| Rectification (s.26(d), s.40) | Profile name/email editing in `src/app/dashboard/settings/settings-client.tsx` → `updateUser` |
| Objection / consent withdrawal (s.32(2), s.36) | By contacting the studio (contact form / WhatsApp); withdrawing consent for account data is actioned by account deletion |
| Complaints (s.56) | ODPC contact details published on `/privacy` |

**Accessibility caveat:** `/dashboard` is admin-only (`src/lib/auth.config.ts` redirects non-admin users to `/`), so the settings panel is reachable only by admins. The same `PrivacyDataPanel` is therefore rendered on `/privacy` for any signed-in user, which is the working self-service path for ordinary accounts. A dedicated `/account` route (owned elsewhere) would be cleaner — see gap G1.

Consent evidence: `Feedback.consentVersion` + `Feedback.consentAt` are written server-side from the server constant `POLICY_VERSION`, not from client input, so the evidence reflects the notice actually in force (s.32(1)). Signup and comment consent is enforced by a required checkbox plus a server-side `consent === 'true'` check (comments); signup has no per-user consent column yet (gap G2).

---

## 6. Code changes made in this pass

| File | Change |
| --- | --- |
| `src/lib/privacy.ts` | New shared constants: `POLICY_VERSION`, `POLICY_LAST_UPDATED`, `PRIVACY_PATH`, consent text |
| `src/app/privacy/page.tsx` | New `/privacy` notice (controller, inventory, lawful basis, sharing/transfers, cookies, retention, security, rights, ODPC complaint route, versioning) |
| `src/components/privacy/privacy-consent.tsx` | New required consent checkbox linking `/privacy` |
| `src/components/privacy/privacy-data-panel.tsx` | New "Privacy & data" panel (export + delete account) |
| `src/lib/actions/privacy.ts` | New `exportData()` and `deleteMyAccount()` actions |
| `src/components/layout/footer-ui.tsx` | Privacy Policy + Contact links in the footer |
| `src/components/feedback-fab.tsx` | Required consent checkbox; sends `consent=true` |
| `src/app/signup/page.tsx` | Public sign-up removed: the page now redirects to `/login`; accounts are created by administrators |
| `src/components/comments.tsx` | Required consent checkbox before posting a comment |
| `src/components/contact-form.tsx` | Removed `console.log(values)` (was logging name/email/message to the browser console and never sending the form); now persists via `createQuotation` like the inquiry sheet, with a collection notice + link |
| `src/components/inquiry-sheet.tsx` | Collection notice + Privacy Policy link |
| `src/lib/actions/feedback.ts` | Consent gate + writes `consentVersion`/`consentAt` |
| `src/lib/actions/comments.ts` | Consent gate on `createComment` |
| `prisma/schema.prisma`, `prisma/migrations/20261228120000_add_feedback_consent/migration.sql` | Nullable `consentVersion`, `consentAt` on `Feedback` (**migration not applied** — run `prisma migrate deploy`) |
| `src/app/dashboard/settings/settings-client.tsx` | Renders `PrivacyDataPanel` |

---

## 7. Security controls observed (s.41–42)

- Passwords hashed with bcrypt cost 12; never returned by any action or query (`admin.ts`, `users.ts`, `get-user-by-id.ts`, comment selects all exclude it).
- Sign-in is passwordless: a single-use magic-link token (SHA-256 hash stored in `VerificationToken`, 15 min expiry, namespaced `magic-link:<email>`) is exchanged via the `magic-link` credentials provider; the request action always returns the same generic message so it cannot enumerate accounts.
- JWT sessions (`maxAge` 3600 s) re-read role/status from the DB on each request; a deleted user's token is stripped (`src/lib/auth.ts`).
- Admin-only guards on dashboard, quotations, uploads, settings writes; uploads capped at 5 MB with a data-URL allowlist.
- Security headers + report-only CSP, HSTS in production, `poweredByHeader: false` (`next.config.ts`).
- Error logging reduced to name/code (`src/lib/security/log.ts`) so Prisma errors cannot leak query arguments.
- Rate limiting is in-memory per IP and therefore advisory on serverless (documented in `src/lib/security/rate-limit.ts`).

---

## 8. Items needing non-code action

**G1.** Decide whether ordinary users should get their own `/account` page (dashboard is admin-only). Until then, `/privacy` is the self-service route.
**G2.** Signup consent is checked but not stored per user (no consent columns on `User`). Add `consentVersion`/`consentAt` to `User` or keep the signup flow gated by the checkbox — needs a product decision.
**G3.** Publish a dedicated data-protection contact (e.g. a `privacy@` mailbox) and a named Data Protection Officer if s.24(1)(b) or (c) applies; the site currently only exposes WhatsApp and the inquiry form. Add the email to the notice and to `.env`.
**G4.** Write a retention schedule and implement a purge (currently only deletion on request). Document the period for `Quotation` and `Feedback`.
**G5.** Written processor contracts / data-processing agreements with Neon, Cloudinary and Vercel, and evidence of the safeguards relied on for s.48 transfers. Verify the Neon region in the production console (the code cannot prove it).
**G6.** `getAllTestimonials()` returns full rows incl. `userId` to the home page RSC payload (`src/lib/actions/testimonials.ts` + `src/app/page.tsx`). Not a credential, but a pseudonymous identifier; narrow the select. (Not changed here — outside this pass's file scope.)
**G7.** ODPC registration: check whether the studio must register as a data controller under Part III of the Act / the Registration Regulations, 2021. **Not verified and not claimed as done.**
**G8.** Breach runbook: 72-hour ODPC notification and communication to affected data subjects (s.43), with an incident log. The notice commits to this; no process exists yet.
**G9.** DPIA (s.31) for the feedback/analytics processing; low risk today but should be recorded.
**G10.** Add `/privacy` to `src/app/sitemap.ts` (owned by another agent — one line) and consider it in `robots.ts`.
**G11.** Have a Kenyan-qualified lawyer review `/privacy` and this note before relying on them; in particular the 30-day response commitment and the "aim to respond" wording are business promises, not verified practice.
**G12.** Confirm the WhatsApp number shown in the notice is monitored for data-subject requests.

---

## 9. Verification performed

- `pnpm exec tsc --noEmit` and `pnpm exec eslint .` run after the changes (see the hand-over report for exact output).
- `pnpm exec prisma generate` was run to refresh the generated client for the new nullable `Feedback` columns; the SQL migration was **not** applied to any database.
- The privacy page and the new components were not exercised in a browser (no dev server was run in this pass).
