import type { NextAuthConfig } from 'next-auth';
import { Role } from '@/lib/roles';
import { routes } from '@/lib/routes';

// Secure cookies are mandatory behind HTTPS in production. Auth.js would infer
// this from the request URL, but an http:// misconfiguration (or a proxy that
// hides the scheme) would silently downgrade the session cookie; pin it to the
// build environment instead. Dev stays on http so local login keeps working.
const useSecureCookies = process.env.NODE_ENV === 'production';

/**
 * Edge-safe Auth.js config: login/error pages, the hardened session cookie and
 * the `authorized` guard that restricts `/dashboard` to approved ADMIN users.
 * Credentials providers are attached in src/lib/auth.ts.
 */
export const authConfig: NextAuthConfig = {
  pages: {
    signIn: routes.login,
    error: '/unauthorized',
  },
  providers: [], 
  // Explicit cookie hardening (matches Auth.js defaults, but pinned here so a
  // dependency default change cannot weaken it):
  //  - session token: httpOnly, SameSite=Lax, Path=/, Secure + __Secure- prefix in prod
  //  - JWT session lifetime is capped by session.maxAge in src/lib/auth.ts (1h)
  useSecureCookies,
  cookies: {
    sessionToken: {
      name: `${useSecureCookies ? '__Secure-' : ''}authjs.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: useSecureCookies,
      },
    },
  },
  callbacks: {
    async authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const userRole = auth?.user?.role;
      const userStatus = auth?.user?.status;
      
      const isDashboardRoute = nextUrl.pathname.startsWith(routes.admin.dashboard);
      const isLoginPage = nextUrl.pathname === routes.login;

      if (isDashboardRoute) {
        if (!isLoggedIn) return false; 
        
        // Block non-approved users from dashboard
        if (userStatus !== 'APPROVED' && userRole !== Role.ADMIN) {
          return Response.redirect(new URL('/unauthorized', nextUrl));
        }

        // Dashboard is specifically for admins in this app's current logic
        if (userRole !== Role.ADMIN) {
          return Response.redirect(new URL('/', nextUrl));
        }
        return true;
      }

      if (isLoginPage && isLoggedIn) {
        const redirectUrl = userRole === Role.ADMIN 
          ? routes.admin.dashboard 
          : '/';
        return Response.redirect(new URL(redirectUrl, nextUrl));
      }

      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.status = user.status;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.status = token.status as string;
      }
      return session;
    },
  },
  trustHost: true,
};
