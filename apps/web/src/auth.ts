import NextAuth from "next-auth";
import authConfig from "./auth.config";

/**
 * Full Auth.js instance (Node runtime). The jwt/session callbacks persist the
 * Keycloak access token so the frontend can authorize calls to the NestJS API.
 */
export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.idToken = account.id_token;
      }
      return token;
    },
    session({ session, token }) {
      if (typeof token.accessToken === "string") {
        session.accessToken = token.accessToken;
      }
      return session;
    },
  },
});
