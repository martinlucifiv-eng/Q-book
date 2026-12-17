import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useApp } from "@/lib/app-store";

type Need = "customer" | "admin" | "provider";

const COPY: Record<Need, { title: string; signedOut: string; denied: string }> = {
  customer: {
    title: "Sign in to see your bookings",
    signedOut: "Your bookings and saved providers live in your Q account.",
    denied: "",
  },
  provider: {
    title: "Business panel",
    signedOut: "Sign in to manage your business, bookings and availability.",
    denied: "List your business on Q to unlock your business panel.",
  },
  admin: {
    title: "Admin access only",
    signedOut: "Sign in with your admin account to continue.",
    denied: "This area is restricted to the platform team.",
  },
};

/**
 * UI gate only. Real authorisation is enforced by row-level security and
 * security-definer functions in the database; this just avoids showing dead screens.
 */
export function AccessGate({ need, children }: { need: Need; children: ReactNode }) {
  const { user, authReady, openAuth } = useApp();
  const copy = COPY[need];

  if (!authReady) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-10 sm:px-6" aria-busy="true" aria-label="Checking access">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const allowed =
    need === "customer" ? Boolean(user) : need === "admin" ? user?.isAdmin : user?.isProvider || user?.isAdmin;
  if (allowed) return <>{children}</>;

  const path = typeof window !== "undefined" ? window.location.pathname + window.location.search : undefined;

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-secondary">
        <Lock className="size-5" />
      </span>
      <h1 className="mt-5 font-display text-2xl font-bold">{copy.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{!user ? copy.signedOut : copy.denied}</p>
      <div className="mt-6 flex justify-center gap-2">
        {!user ? (
          <>
            <Button
              onClick={() =>
                openAuth({
                  mode: "signin",
                  reason: copy.signedOut,
                  ...(path ? { redirectTo: path } : {}),
                  ...(need === "provider" ? { role: "provider" as const } : {}),
                })
              }
            >
              Sign in
            </Button>
            <Button variant="outline" asChild>
              <Link to="/">Back to home</Link>
            </Button>
          </>
        ) : need === "provider" ? (
          <Button asChild>
            <Link to="/list-your-business">List your business</Link>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link to="/">Back to home</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
