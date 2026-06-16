import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { auth, signOut } from "@/auth";
import { Button } from "@/components/ui/button";

/**
 * Top navigation bar. Deep-Navy surface with a Gold wordmark; shows Login or
 * the signed-in user's name + Logout based on session state.
 */
export async function Navbar() {
  const session = await auth();
  const user = session?.user;

  return (
    <header className="sticky top-0 z-50 w-full bg-[#001f3f] text-white shadow-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-[#D4AF37]" />
          <span className="text-xl font-bold tracking-tight text-[#D4AF37]">
            e-ILP
          </span>
          <span className="hidden text-sm font-medium text-white/70 sm:inline">
            Inner Line Permit Portal
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-sm text-white/80 sm:inline">
                {user.name ?? user.email}
              </span>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  className="gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </form>
            </>
          ) : (
            <Button asChild variant="secondary" size="sm">
              <Link href="/login">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
