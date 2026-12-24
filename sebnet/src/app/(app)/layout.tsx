import Link from "next/link";
import { Suspense } from "react";

import { signOut } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { ratingName, SUPERVISOR } from "@/lib/ratings";
import { requireUser } from "@/lib/session";

// Shared frame for every signed-in page. Add new pages as folders beside this file.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="chart-band">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-1 px-4 py-2 sm:px-6">
          <Link href="/" className="text-xl font-bold tracking-tight">Sebnet</Link>
          <Suspense>
            <SupervisorNav />
            <Account />
          </Suspense>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}

// Drops onto its own line on phones
async function SupervisorNav() {
  const user = await requireUser();
  if (user.ratingLevel < SUPERVISOR) return null;
  return (
    <nav className="order-last w-full pb-1 sm:order-none sm:mr-auto sm:w-auto sm:pb-0">
      <Link href="/supervise" className="text-sm text-primary underline-offset-4 hover:underline">Supervise</Link>
    </nav>
  );
}

async function Account() {
  const user = await requireUser();
  return (
    <div className="flex items-center gap-4">
      <Link href="/account" className="group text-right text-sm leading-tight" title="Account settings">
        <span className="block wrap-anywhere underline-offset-4 group-hover:underline">{user.name}</span>
        <span className="block text-muted-foreground">{ratingName(user.ratingLevel)}</span>
      </Link>
      <form action={signOut}>
        <Button type="submit" variant="ghost" className="border-border">Sign out</Button>
      </form>
    </div>
  );
}
