Thenairobi Tech Creative — portfolio site and CMS (Next.js 16 + Prisma 6 + Postgres)

A full-stack Next.js (App Router) application that serves as a portfolio and Content Management System (CMS). It uses Prisma ORM 6 with a PostgreSQL database, Auth.js (next-auth v5) for authentication, and Tailwind CSS v4 for styling.

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router) with React 19
- **Database ORM:** [Prisma 6](https://www.prisma.io/) (`@prisma/client` 6.x, default `prisma-client-js` output)
- **Database:** PostgreSQL
- **Auth:** [Auth.js / next-auth v5](https://authjs.dev/) (beta) with Prisma adapter
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/postcss`) + `tailwindcss-animate` + `@tailwindcss/typography`
- **UI Components:** [ShadCN UI](https://ui.shadcn.com/) (Radix primitives)
- **Media:** Cloudinary (upload route + `next-cloudinary`)
- **Validation:** [Zod](https://zod.dev/)
- **Package manager:** pnpm (pinned via `packageManager` in `package.json`)

## Project Structure

```
.
├── prisma/
│   ├── schema.prisma          # Data models (client output: default node_modules/.prisma/client)
│   ├── migrations/            # SQL migrations
│   └── seed.ts                # Seed script (pnpm run db:seed)
├── public/                    # Static assets
├── src/
│   ├── app/                   # App Router routes
│   │   ├── api/               # Route handlers (assets, auth, settings, upload)
│   │   ├── dashboard/         # Admin CMS
│   │   ├── blog/ …            # Public pages (about, services, projects, pricing, …)
│   │   └── globals.css        # Tailwind v4 entry (imports tailwindcss + @config)
│   ├── components/            # UI and feature components (components/ui = ShadCN)
│   ├── hooks/                 # Client hooks
│   └── lib/                   # prisma.ts, auth.ts, schemas, actions, db seed helper
├── next.config.ts             # Next.js config (allowedDevOrigins, image remotePatterns)
├── tailwind.config.ts         # Theme extensions + plugins (loaded via @config in globals.css)
├── vercel.json                # Vercel build config (pnpm)
├── .github/
│   ├── workflows/ci.yml       # CI: install, prisma generate, lint, typecheck, test, build
│   └── dependabot.yml         # Weekly npm + GitHub Actions dependency updates
├── .env.example               # Required environment variables (names + placeholders)
└── package.json
```

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in real values. Never commit `.env` (it is git-ignored).

```bash
cp .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | next-auth v5 session secret |
| `RESEND_API_KEY` | Resend API key — sends sign-in (magic link) emails |
| `EMAIL_FROM` | Sender for sign-in emails, on a Resend-verified domain (e.g. `NTC <noreply@thenairobitechcreative.africa>`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `ADMIN_EMAIL` / `ADMIN_NAME` / `ADMIN_PASSWORD` | Seeded admin account (password is only used by admin tooling, not for sign-in) |
| `WHATSAPP_PHONE_NUMBER` | Public WhatsApp contact number |
| `NEXT_PUBLIC_APP_URL` | Public site URL (sitemap, robots, status page, sign-in link base) |

### Authentication — passwordless magic links

Sign-in is passwordless: there is no password form or password reset flow. The login page takes an email address, calls the `requestMagicLink` server action, and the response always says the same generic thing — what gets emailed depends on the account state (`magicLinkIntent` in `src/lib/magic-link.ts`):

| Account state | What is emailed |
| --- | --- |
| Approved user (`status: APPROVED`), or any `ADMIN` | Sign-in link to `/auth/magic?email=…&token=…` (single-use, 15 minutes) |
| Address with no account, or a `PENDING` account | Registration link to `/register?email=…` — no sign-in token is created |
| Any other state (e.g. `REJECTED`) | Nothing |

Visiting a sign-in link calls `signIn('magic-link', …)` with a custom next-auth Credentials provider (`id: 'magic-link'`) that validates the token against `VerificationToken` (stored as SHA-256 hash under the `magic-link:<email>` identifier), consumes it once, requires the account to be `APPROVED` (or `ADMIN`), and issues the normal JWT session.

`/register` is the target of the registration email. It prefills the address from `?email=` and posts a name + email to the `requestRegistration` server action, which creates a `USER` / `PENDING` row (passwordless: `hashedPassword` stays `null`) when the address is new, leaves existing rows untouched, and always answers "If that email can be registered, it is now pending approval." An administrator then approves or rejects the request in the dashboard (`/dashboard/users`). `/signup` is closed and redirects to `/login`.

The response of `requestMagicLink` and `requestRegistration` never depends on whether the email exists (no account enumeration); both are rate-limited per IP. Links are built from `NEXT_PUBLIC_APP_URL`, falling back to `https://$VERCEL_URL` and then `http://localhost:9003` (`resolveAppBaseUrl`).

Email delivery uses Resend when `RESEND_API_KEY` and `EMAIL_FROM` are set (the sending domain must be verified in Resend with its TXT/CNAME DNS records). Without a provider, local development logs the link to the console instead of sending (`[magic-link]` for sign-in links, `[registration]` for registration links); production silently skips delivery. Outstanding sign-in links stay valid until they expire or are used — requesting a new link never cancels an earlier one.

### 3. Set up the database

Apply the committed migrations and generate the Prisma client:

```bash
pnpm exec prisma migrate deploy
```

To create a new migration during development use `pnpm exec prisma migrate dev --name <name>`.

### 4. Seed the database (optional)

```bash
pnpm run db:seed
```

### 5. Run the development server

```bash
pnpm dev
```

`pnpm dev` regenerates the Prisma client, then starts Next.js on port 9003 (`next dev --port 9003 --hostname 0.0.0.0`). The app is available at [http://localhost:9003](http://localhost:9003).

## Useful Commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Generate Prisma client and start dev server on port 9003 |
| `pnpm run build` | Generate Prisma client and build for production |
| `pnpm start` | Serve the production build |
| `pnpm run lint` | Run ESLint (flat config, `eslint.config.mjs`) |
| `pnpm run lint:fix` | Auto-fix ESLint issues |
| `pnpm run typecheck` | Type-check with `tsc --noEmit` |
| `pnpm test` | Run the test suite once (Vitest, `vitest run`) |
| `pnpm run test:watch` | Run Vitest in watch mode |
| `pnpm run format` | Format with Prettier |
| `pnpm run db:seed` | Seed the database (`tsx prisma/seed.ts`) |
| `pnpm run db:studio` | Open Prisma Studio |
| `pnpm exec prisma migrate deploy` | Apply pending migrations |
| `pnpm exec prisma generate` | Regenerate the Prisma client manually |

## Notes

- Tailwind CSS v4 is wired through `src/app/globals.css` (`@import "tailwindcss"` + `@config "../../tailwind.config.ts"`), so the theme extensions and plugins defined in `tailwind.config.ts` are loaded explicitly.
- Prisma uses the default `prisma-client-js` generator output (no custom output directory); do not add a generated client directory to `src/`.
- Deployment builds run on pnpm via `vercel.json` (`pnpm install --frozen-lockfile`, `pnpm run build`).

## Testing and CI

### Tests

The test suite uses [Vitest](https://vitest.dev/) (`vitest` is a devDependency).

```bash
pnpm test            # run once (vitest run)
pnpm run test:watch  # watch mode
```

CI runs the suite without a live database service, so tests must not require a running Postgres instance (mock Prisma or use fixtures).

Configuration lives in `vitest.config.ts` at the repo root: Node environment, `tests/**/*.test.ts` as the test glob, and the `@/*` alias mapped to `src/` so tests import modules the same way the app does. Tests also typecheck under `pnpm run typecheck` (the root `tsconfig.json` includes every `.ts` file) and lint under `pnpm run lint`, so each test file must import `describe`/`it`/`expect` from `vitest` explicitly.

Current suites cover the pure library modules only — `src/lib/utils.ts`, `src/lib/schemas.ts`, `src/lib/privacy.ts`, `src/lib/roles.ts`, `src/lib/errors.ts` and `src/lib/security/{origin,rate-limit,log}.ts`. Modules that need Prisma, `next/cache`, `next/headers` request scope or a Next.js server runtime are out of scope for unit tests; the rate limiter keeps buckets in module memory, so tests use unique keys and fake timers (`vi.useFakeTimers`) rather than relying on shared state.

### CI workflow

`.github/workflows/ci.yml` runs on every `push` and `pull_request` targeting `main` or `stable`. A single job named **CI** runs on `ubuntu-latest` with Node 22 and pnpm 12.29.0 (matching `packageManager` in `package.json`); superseded runs on the same ref are cancelled automatically via a concurrency group.

Steps, in order:

1. `pnpm install --frozen-lockfile`
2. `pnpm exec prisma generate` (no database required)
3. `pnpm run lint`
4. `pnpm run typecheck`
5. `pnpm test`
6. `pnpm run build` — with placeholder env values only (`DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`), so no secrets are needed. The build does not touch a real database (`src/app/sitemap.ts` wraps its Prisma query in `try`/`catch`).

Dependencies are kept current by `.github/dependabot.yml` (weekly npm and GitHub Actions updates).

### Branch protection and deployment

- Configure branch protection on `stable` (GitHub → Settings → Branches) to require the **CI** status check before merging.
- Deployment is handled by Vercel's Git integration, which builds from the `stable` branch using `vercel.json`. CI does not deploy: there is no deploy workflow and no Vercel secrets are stored in GitHub Actions. If a manual deploy workflow is ever added, it would need `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID` repository secrets and should be gated to `stable`.
