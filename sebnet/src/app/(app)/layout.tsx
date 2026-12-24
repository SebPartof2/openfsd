import Link from "next/link";
import { Suspense } from "react";

import { signOut } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";

// Shared frame for every signed-in page. Add new pages as folders beside this file.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="chart-band">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
          <Link href="/" className="text-xl font-bold tracking-tight">Sebnet</Link>
          <Suspense>
            <Account />
          </Suspense>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}

async function Account() {
  const user = await requireUser();
  return (
    <div className="flex items-center gap-4">
      <Link href="/account" className="group text-right text-sm leading-tight" title="Account settings">
        <span className="block wrap-anywhere underline-offset-4 group-hover:underline">{user.name}</span>
        <span className="block text-muted-foreground">{user.rating}</span>
      </Link>
      <form action={signOut}>
        <Button type="submit" variant="ghost" className="border-border">Sign out</Button>
      </form>
    </div>
  );
}
