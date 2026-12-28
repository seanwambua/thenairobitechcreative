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
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `ADMIN_PASSWORD` | Password for the seeded admin user |
| `WHATSAPP_PHONE_NUMBER` | Public WhatsApp contact number |
| `NEXT_PUBLIC_APP_URL` | Public site URL (sitemap, robots, status page) |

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
| `pnpm run typecheck` | Type-check with `tsc --noEmit` |
| `pnpm run format` | Format with Prettier |
| `pnpm run db:seed` | Seed the database (`tsx prisma/seed.ts`) |
| `pnpm run db:studio` | Open Prisma Studio |
| `pnpm exec prisma migrate deploy` | Apply pending migrations |
| `pnpm exec prisma generate` | Regenerate the Prisma client manually |

## Notes

- Tailwind CSS v4 is wired through `src/app/globals.css` (`@import "tailwindcss"` + `@config "../../tailwind.config.ts"`), so the theme extensions and plugins defined in `tailwind.config.ts` are loaded explicitly.
- Prisma uses the default `prisma-client-js` generator output (no custom output directory); do not add a generated client directory to `src/`.
- Deployment builds run on pnpm via `vercel.json` (`pnpm install --frozen-lockfile`, `pnpm run build`).
