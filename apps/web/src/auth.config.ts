import type { NextAuthConfig } from "next-auth";
import Keycloak from "next-auth/providers/keycloak";

/**
 * Edge-safe Auth.js configuration shared by the Node runtime (`auth.ts`) and
 * the Edge middleware (`middleware.ts`). Keep free of Node-only APIs.
 */
export default {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  providers: [
    Keycloak({
      clientId: process.env.AUTH_KEYCLOAK_ID,
      clientSecret: process.env.AUTH_KEYCLOAK_SECRET,
      issuer: process.env.AUTH_KEYCLOAK_ISSUER,
    }),
  ],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const protectedPrefixes = [
        "/dashboard",
        "/apply",
        "/gate",
        "/enforcement",
      ];
      const isProtected = protectedPrefixes.some((prefix) =>
        nextUrl.pathname.startsWith(prefix),
      );
      if (isProtected) {
        return isLoggedIn; // unauthenticated -> redirected to `pages.signIn`
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
