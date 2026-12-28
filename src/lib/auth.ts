import NextAuth, { type DefaultSession } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import prisma from '@/lib/prisma';
import Credentials from 'next-auth/providers/credentials';
import { Role } from '@/lib/roles';
import { authConfig } from '@/lib/auth.config';
import { type Adapter } from 'next-auth/adapters';
import { describeError } from '@/lib/security/log';
import { hashMagicToken, magicIdentifier, isMagicTokenLive, expiredMagicTokenWhere } from '@/lib/magic-link';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: Role;
      status: string;
    } & DefaultSession['user'];
  }
  interface User {
    id: string;
    role: Role;
    status: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: Role;
    status: string;
  }
}

/**
 * NextAuth instance: passwordless sign-in via a one-time magic-link token
 * (stored hashed in `VerificationToken`) presented to a custom Credentials
 * provider with id `magic-link`, using the Prisma adapter with JWT sessions
 * (1h maxAge) and a jwt callback that re-reads role/status from the database
 * on each use. Exports the route handlers and the auth helpers.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    Credentials({
      id: 'magic-link',
      name: 'Magic Link',
      credentials: {
        email: { label: 'Email', type: 'email' },
        token: { label: 'Token', type: 'text' },
      },
      async authorize(credentials) {
        try {
          const rawEmail = typeof credentials?.email === 'string' ? credentials.email : '';
          const rawToken = typeof credentials?.token === 'string' ? credentials.token : '';
          if (!rawEmail || !rawToken) return null;

          const email = rawEmail.trim().toLowerCase();
          const identifier = magicIdentifier(email);
          const tokenHash = hashMagicToken(rawToken);

          const record = await prisma.verificationToken.findUnique({
            where: { identifier_token: { identifier, token: tokenHash } },
          });

          if (!record) return null;

          // Expired: prune stale rows for this address and refuse the sign-in.
          if (!isMagicTokenLive(record.expires)) {
            await prisma.verificationToken.deleteMany({
              where: expiredMagicTokenWhere(identifier),
            });
            return null;
          }

          // Single-use: consume only the presented token. Other links emailed
          // to the same address stay valid until they expire or are used, so a
          // user clicking an older email is not locked out.
          await prisma.verificationToken.deleteMany({
            where: { identifier, token: tokenHash },
          });

          const user = await prisma.user.findUnique({ where: { email } });
          if (!user) return null;

          // Approval check: only APPROVED users (or admins) can sign in.
          if (user.status !== 'APPROVED' && user.role !== Role.ADMIN) {
            return null;
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role as Role,
            status: user.status,
          };
        } catch (error) {
          // Only the error name/code is logged; the token and user id stay out
          // of the logs.
          console.error('[AUTH_MAGIC_LINK_ERROR]:', describeError(error));
          return null;
        }
      },
    }),
  ],
  callbacks: {
    // Keep the callbacks defined in auth.config.ts (authorized / session) and
    // override only the jwt callback so we can re-check the DB on every request.
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.status = user.status;
      }

      // JWT claims are only seeded at sign-in, so re-read role/status from the DB
      // on each use: a deleted, demoted or unapproved user loses access within maxAge.
      const userId = token.id ?? token.sub;
      if (userId) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true, status: true },
          });

          if (dbUser) {
            token.role = dbUser.role as Role;
            token.status = dbUser.status;
          } else {
            // Account no longer exists: strip identity and privileges from the token.
            token.id = '';
            token.sub = '';
            token.role = Role.USER;
            token.status = 'REJECTED';
          }
        } catch (error) {
          // Only the error name/code is logged; the token and user id stay out
          // of the logs.
          console.error('[AUTH_JWT_REFRESH_ERROR]:', describeError(error));
        }
      }

      return token;
    },
  },
  session: { strategy: 'jwt', maxAge: 3600 },
});
