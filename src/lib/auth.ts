import NextAuth, { AuthError, type DefaultSession } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import prisma from '@/lib/prisma';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { Role } from '@/lib/roles';
import { authConfig } from '@/lib/auth.config';
import { type Adapter } from 'next-auth/adapters';
import { describeError } from '@/lib/security/log';

/**
 * Custom Error Class for granular UI feedback
 * while maintaining security (preventing account enumeration).
 */
class InvalidLoginError extends AuthError {
  static type = "Invalid credentials";
}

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
 * NextAuth instance: Credentials sign-in via the Prisma adapter with JWT
 * sessions (1h maxAge) and a jwt callback that re-reads role/status from the
 * database on each use. Exports the route handlers and the auth helpers.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials.password) return null;

          const user = await prisma.user.findUnique({
            where: { email: credentials.email as string },
          });

          // Standard check: user must exist and have a password
          if (!user || !user.hashedPassword) {
             return null;
          }

          // Security check: Verify password
          const isPasswordCorrect = await bcrypt.compare(
            credentials.password as string,
            user.hashedPassword
          );

          if (!isPasswordCorrect) {
            return null;
          }

          // Approval check: Only APPROVED users can sign in
          if (user.status !== 'APPROVED' && user.role !== Role.ADMIN) {
            throw new Error("Your account is pending approval.");
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role as Role,
            status: user.status,
          };
        } catch (error) {
          // Re-throw deliberate approval errors; everything else is logged as a
          // redacted summary (never the credentials or user row).
          if (error instanceof Error) throw error;
          console.error('[AUTH_CRITICAL_ERROR]:', describeError(error));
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
