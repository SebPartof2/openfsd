"use client";

import Link from "next/link";
import { useActionState } from "react";

import { register } from "@/app/actions";
import { PasswordInput } from "@/components/password-input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PASSWORD_HINT } from "@/lib/password";

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, {});

  if (state.cid) {
    return (
      <div role="status">
        <h1 className="text-2xl font-bold">Your account is ready</h1>
        <p className="mt-6 text-sm text-muted-foreground">Your CID</p>
        <p className="text-5xl font-bold">{state.cid}</p>
        <p className="mt-4 mb-8">
          Write it down. You need it with your password to sign in here and to connect from your pilot or controller client.
        </p>
        <Link href="/" className={buttonVariants({ className: "h-10 w-full" })}>Continue to Sebnet</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Create an account</h1>
      <form action={action}>
        <FieldGroup>
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
            <Field>
              <FieldLabel htmlFor="firstName">First name</FieldLabel>
              <Input
                id="firstName" name="firstName" autoComplete="given-name" maxLength={50}
                defaultValue={state.values?.firstName} className="h-10 bg-card" autoFocus required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="lastName">Last name</FieldLabel>
              <Input
                id="lastName" name="lastName" autoComplete="family-name" maxLength={50}
                defaultValue={state.values?.lastName} className="h-10 bg-card" required
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <PasswordInput
              id="password" name="password" autoComplete="new-password" minLength={8}
              aria-invalid={!!state.passwordError} aria-describedby="password-help" required
            />
            {state.passwordError ? (
              <FieldError id="password-help">{state.passwordError}</FieldError>
            ) : (
              <FieldDescription id="password-help">{PASSWORD_HINT}</FieldDescription>
            )}
          </Field>
          {state.error && <FieldError>{state.error}</FieldError>}
          <Button type="submit" className="h-10" disabled={pending}>
            {pending ? "Creating account…" : "Create account"}
          </Button>
        </FieldGroup>
      </form>
      <p className="mt-8 border-t pt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-primary underline underline-offset-4">Sign in</Link>
      </p>
    </>
  );
}
