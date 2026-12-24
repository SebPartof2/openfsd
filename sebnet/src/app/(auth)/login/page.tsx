import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Sign in</h1>
      <Suspense>
        <PasswordChanged searchParams={searchParams} />
      </Suspense>
      <LoginForm />
      <p className="mt-8 border-t pt-6 text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/register" className="text-primary underline underline-offset-4">Create an account</Link>
      </p>
    </>
  );
}

async function PasswordChanged({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  if (!(await searchParams).changed) return null;
  return (
    <p role="status" className="mb-6 rounded-md bg-muted px-4 py-3 text-sm">
      Your password has changed. Sign in with the new one, and update it in your pilot or controller client.
    </p>
  );
}
