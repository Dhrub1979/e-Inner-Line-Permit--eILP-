import NextAuth from "next-auth";
import authConfig from "./auth.config";

/** Decode the realm roles from a Keycloak access token (JWT) payload. */
function extractRealmRoles(accessToken?: string): string[] {
  if (!accessToken) return [];
  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return [];
    const json = Buffer.from(payload, "base64").toString("utf8");
    const decoded = JSON.parse(json) as {
      realm_access?: { roles?: string[] };
    };
    return decoded.realm_access?.roles ?? [];
  } catch {
    return [];
  }
}

/**
 * Full Auth.js instance (Node runtime). Persists the Keycloak access token and
 * realm roles so the frontend can authorize API calls and gate role-based UI.
 */
export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.idToken = account.id_token;
        token.roles = extractRealmRoles(account.access_token);
      }
      return token;
    },
    session({ session, token }) {
      if (typeof token.accessToken === "string") {
        session.accessToken = token.accessToken;
      }
      session.roles = Array.isArray(token.roles) ? token.roles : [];
      return session;
    },
  },
});
