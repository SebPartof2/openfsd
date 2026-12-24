"use client";

import { useActionState } from "react";

import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Member } from "@/lib/openfsd";
import { PASSWORD_HINT } from "@/lib/password";
import { RATINGS } from "@/lib/ratings";

import { saveMember, setPassword, type MemberState } from "../actions";

export function MemberForm({ member, highestRating, isSelf }: {
  member: Member;
  highestRating: number;
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState(saveMember.bind(null, member.cid), {});
  return (
    // The key remounts the fields with the new values once a change is saved
    <form key={`${member.firstName}:${member.lastName}:${member.ratingLevel}`} action={action}>
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <Field>
            <FieldLabel htmlFor="firstName">First name</FieldLabel>
            <Input
              id="firstName" name="firstName" defaultValue={member.firstName} maxLength={50} autoComplete="off"
              className="h-10 bg-card" required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="lastName">Last name</FieldLabel>
            <Input
              id="lastName" name="lastName" defaultValue={member.lastName} maxLength={50} autoComplete="off"
              className="h-10 bg-card"
            />
          </Field>
        </div>
        {!isSelf && (
          <Field>
            <FieldLabel htmlFor="rating">Rating</FieldLabel>
            <NativeSelect id="rating" name="rating" defaultValue={member.ratingLevel} className="w-full [&_select]:h-10 [&_select]:bg-card">
              {RATINGS.filter(({ level }) => level <= highestRating).map(({ level, name }) => (
                <NativeSelectOption key={level} value={level}>{name}</NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
        <Submit state={state} pending={pending} label="Save changes" />
      </FieldGroup>
    </form>
  );
}

export function SetPasswordForm({ cid }: { cid: number }) {
  const [state, action, pending] = useActionState(setPassword.bind(null, cid), {});
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <PasswordInput id="new-password" name="password" autoComplete="new-password" minLength={8} required />
          <FieldDescription>{PASSWORD_HINT}</FieldDescription>
        </Field>
        <Submit state={state} pending={pending} label="Set password" />
      </FieldGroup>
    </form>
  );
}

function Submit({ state, pending, label }: { state: MemberState; pending: boolean; label: string }) {
  return (
    <>
      {state.error && <FieldError>{state.error}</FieldError>}
      <div className="flex items-center gap-4">
        <Button type="submit" className="h-10 px-4" disabled={pending}>{pending ? "Saving…" : label}</Button>
        {state.saved && !pending && <p role="status" className="text-sm">{state.saved}</p>}
      </div>
    </>
  );
}
