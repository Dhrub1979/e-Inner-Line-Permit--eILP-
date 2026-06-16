import NextAuth from "next-auth";
import authConfig from "@/auth.config";

// Edge middleware built from the lightweight, edge-safe config.
// The `authorized` callback enforces access to /dashboard and /apply.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/apply/:path*",
    "/gate/:path*",
    "/enforcement/:path*",
  ],
};
