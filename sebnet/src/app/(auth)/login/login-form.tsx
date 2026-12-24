"use client";

import { useActionState } from "react";

import { signIn } from "@/app/actions";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {});

  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="cid">CID</FieldLabel>
          <Input
            id="cid" name="cid" inputMode="numeric" pattern="[0-9]+" title="Numbers only"
            autoComplete="username" defaultValue={state.cid} className="h-10 bg-card" autoFocus required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <PasswordInput id="password" name="password" autoComplete="current-password" required />
          <FieldDescription>Forgot it? Ask an administrator to set a new one.</FieldDescription>
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="remember" name="remember" className="bg-card" />
          <FieldLabel htmlFor="remember" className="font-normal">Keep me signed in for 30 days</FieldLabel>
        </Field>
        {state.error && <FieldError>{state.error}</FieldError>}
        <Button type="submit" className="h-10" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </FieldGroup>
    </form>
  );
}
