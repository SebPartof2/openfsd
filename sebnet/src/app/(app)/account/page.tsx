import type { Metadata } from "next";
import { Suspense } from "react";

import { requireUser } from "@/lib/session";

import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold">Account</h1>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Loading…</p>}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const user = await requireUser();
  return (
    <>
      <p className="mt-1 text-muted-foreground">{user.name}, CID {user.cid}</p>
      <Section
        title="Password"
        description="Changing it signs you out everywhere. Update it in your pilot or controller client too."
      >
        <PasswordForm />
      </Section>
    </>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 grid gap-6 border-t pt-8 md:grid-cols-[16rem_minmax(0,24rem)] md:gap-12">
      <div>
        <h2 className="font-bold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
