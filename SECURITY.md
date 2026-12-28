# Security Policy

This repository contains the code for the Nairobi Tech Creative marketing site
and its admin CMS (Next.js App Router, Prisma/PostgreSQL on Neon, Cloudinary
media uploads, Auth.js / next-auth v5).

## Supported Versions

Only the latest commit on the `stable` branch (and the deployment built from
it) receives security fixes. Older commits and forks are unsupported.

| Version            | Supported          |
| ------------------ | ------------------ |
| `stable` (0.1.x)   | :white_check_mark: |
| anything older     | :x:                |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue, pull request or discussion for a
suspected vulnerability.

- Preferred: use GitHub's private vulnerability reporting on this repository
  (<https://github.com/seanwambua/thenairobitechcreative/security/advisories/new>),
  which opens a private advisory visible only to maintainers. The same URL is
  published at `/.well-known/security.txt`.
- Include: affected route / server action / file, reproduction steps, impact,
  and any proof of concept (screenshots, requests) you can share.
- Do not test against the production site with other people's accounts or
  real user data, and do not run volumetric / denial-of-service tests.
- This is a small, maintainer-run project: reports are triaged on a best-effort
  basis (aiming for an initial response within about 5 business days). You
  will be told whether the report is accepted, and once a fix is released the
  advisory is published with credit if you want it.

## Security Controls in Place

### Authentication and sessions

- Credentials sign-in via next-auth v5 (JWT sessions, `maxAge` 3600 s / 1 h).
- Passwords hashed with `bcryptjs`, cost factor 12 (`src/lib/auth.ts`,
  `src/lib/actions/users.ts`, `src/lib/actions/admin.ts`).
- The `jwt` callback re-reads `role` and `status` from the database on every
  request, so a deleted, demoted or unapproved account loses access within the
  session lifetime instead of keeping stale claims.
- Self-service signup creates accounts with role `USER` and status `PENDING`;
  sign-in is refused until an admin approves the account. Admins always pass
  the status check.
- Failed sign-in returns a generic error (invalid email or password) so the
  login form does not confirm whether an email exists.
- `callbackUrl` on login is sanitised before redirect (same-origin relative
  paths only).
- Session cookie settings are pinned in `src/lib/auth.config.ts`:
  `httpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` with the `__Secure-`
  prefix in production (`useSecureCookies` is derived from
  `NODE_ENV === 'production'`, so a plain-http misconfiguration cannot
  downgrade the cookie). Dev over http keeps working.

### Authorisation

- The `/dashboard` tree is admin-only: `src/proxy.ts` (edge-safe middleware
  built from `authConfig`) plus the `authorized` callback in
  `src/lib/auth.config.ts` reject anonymous, unapproved and non-admin users.
- Every mutating server action in `src/lib/actions/**` checks the session and
  the required role or ownership (comments, feedback, testimonials are
  owner-or-admin; projects, milestones, tasks, posts, settings, users,
  quotations admin-only).
- Every `/api/**` handler checks auth: `/api/upload`, `/api/assets` (POST) and
  `/api/settings/founder-message` (POST) require `ADMIN`; `GET` handlers expose
  only non-sensitive CMS content (assets metadata, the founder message).
- Public self-service writes (signup, inquiry form) validate input with zod
  and write only explicitly mapped fields (no mass assignment of `status`,
  `role`, etc.).
- Database reads never select `hashedPassword`, and API/action responses return
  narrow DTOs instead of full `User` rows.
- `/api/upload` only accepts small base64 image data URLs (`png|jpg|jpeg|webp|gif`,
  max 5 MB) and uploads server-side with the Cloudinary secret; the client
  never supplies a signature or timestamp.

### CSRF and origin checks

- Server Actions rely on Next.js' built-in Origin/Host verification.
- Cookie-authenticated mutating Route Handlers (`POST /api/upload`,
  `POST/PUT/DELETE /api/assets`, `POST /api/settings/founder-message`) call
  `rejectCrossOriginRequest` (`src/lib/security/origin.ts`): requests whose
  `Origin`/`Referer` host does not match the request host (or whose
  `Sec-Fetch-Site` is cross-site), or that carry neither header, get a `403`.

### Rate limiting

Dependency-free in-memory limiter (`src/lib/security/rate-limit.ts`), keyed by
client IP from `x-forwarded-for` (then `x-real-ip`, `x-vercel-forwarded-for`):

| Scope                                               | Limit           |
| --------------------------------------------------- | --------------- |
| Public writes: comments, likes, feedback, inquiries | 10 / min / IP   |
| Signup (`createUser`)                               | 5 / 10 min / IP |
| Admin media upload (`/api/upload`)                  | 20 / min / IP   |
| Password confirmation (account self-deletion)       | 5 / 10 min / IP |

### HTTP security headers (`next.config.ts`)

Applied to all routes via `headers()`:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  (production builds only, so local http dev is never pinned to HTTPS)
- `Content-Security-Policy-Report-Only` — see limitations below
- `X-Powered-By` disabled (`poweredByHeader: false`)

### Logging and error handling

- Server logs record a tagged context plus the error `name`/`code` only
  (`describeError` in `src/lib/security/log.ts`); raw Prisma/Auth.js errors,
  query arguments, credentials and user rows are not logged.
- Client-facing failures are generic strings; no raw Prisma error messages or
  stack traces are returned by actions or API handlers.

### Secrets

- All secrets (`DATABASE_URL`, `AUTH_SECRET`, `CLOUDINARY_*`, `ADMIN_*`) live in
  `.env`, which is git-ignored; `.env.example` documents the contract with
  placeholders. Only `NEXT_PUBLIC_*` values reach the browser bundle.

## Known Limitations and Hardening Backlog

- **In-memory rate limits are per instance.** On serverless or multi-instance
  hosting each process keeps its own counters and they reset on cold start.
  Use a shared store (Redis/Upstash) for cluster-wide enforcement, and put
  volumetric protection in front of the app (Vercel/Cloudflare WAF).
- **IP-based limits trust proxy headers.** `x-forwarded-for` is only reliable
  behind a proxy that overwrites it.
- **CSP is Report-Only.** Next.js streams inline hydration scripts and
  next-themes injects an inline script, so a strict policy needs nonces in
  `proxy.ts` plus dynamic rendering, or an `'unsafe-inline'` exception. The
  policy is reported (browser console only) until that trade-off is validated
  in a live environment; then switch the header key to
  `Content-Security-Policy`.
- **No MFA, email verification or password reset.** Passwords only need 6
  characters at signup (`CreateUserSchema`); consider raising the minimum and
  adding breach-password checks.
- **Signup reveals existing emails** ("user with this email already exists")
  and is open to anyone; accounts cannot sign in until approved.
- **Admin user creation** (`adminCreateUser`) does not validate password
  strength beyond what bcrypt accepts.
- **next-auth v5 is in beta**; track advisories and upgrade promptly.
- **Public read endpoints**: `GET /api/assets`, `GET /api/assets/[id]` and
  `GET /api/settings/founder-message` are unauthenticated by design (they
  serve public site content).
- **Dependency hygiene**: no automated Dependabot/Renovate config is checked
  in; run `pnpm audit` before releases and keep Prisma/Next.js patched.
