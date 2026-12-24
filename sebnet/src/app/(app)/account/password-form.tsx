"use client";

import { useActionState } from "react";

import { changePassword } from "@/app/actions";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { PASSWORD_HINT } from "@/lib/password";

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="current-password">Current password</FieldLabel>
          <PasswordInput id="current-password" name="currentPassword" autoComplete="current-password" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <PasswordInput id="new-password" name="password" autoComplete="new-password" minLength={8} required />
          <FieldDescription>{PASSWORD_HINT}</FieldDescription>
        </Field>
        {state.error && <FieldError>{state.error}</FieldError>}
        <Button type="submit" className="h-10 self-start px-4" disabled={pending}>
          {pending ? "Saving…" : "Change password"}
        </Button>
      </FieldGroup>
    </form>
  );
}
