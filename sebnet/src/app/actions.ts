"use server";

import { redirect } from "next/navigation";

import * as openfsd from "@/lib/openfsd";
import { passwordProblem } from "@/lib/password";
import { endSession, getSessionToken, startSession } from "@/lib/session";

const UNAVAILABLE = "Sebnet can't reach the network server right now. Try again in a moment.";
const TOO_MANY = "Too many requests right now. Try again in a few minutes.";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const secret = (form: FormData, name: string) => String(form.get(name) ?? ""); // Spaces count in passwords

/** Runs a call to openfsd. Returns null if openfsd can't be reached or misbehaves. */
async function attempt<T>(call: () => Promise<T>): Promise<{ value: T } | null> {
  try {
    return { value: await call() };
  } catch (err) {
    console.error(err);
    return null;
  }
}

export type SignInState = { error?: string; cid?: string };

export async function signIn(_: SignInState, form: FormData): Promise<SignInState> {
  const cid = text(form, "cid");
  const password = secret(form, "password");
  const remember = form.get("remember") === "on";
  const mismatch = { cid, error: "That CID and password don't match. Check them and try again." };

  if (!/^[1-9]\d{0,9}$/.test(cid) || !password) return mismatch;

  const result = await attempt(() => openfsd.logIn(Number(cid), password, remember));
  if (!result) return { cid, error: UNAVAILABLE };
  if (!result.value) return mismatch;

  await startSession(result.value, remember);
  redirect("/");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}

export type RegisterState = {
  cid?: number;
  error?: string;
  passwordError?: string;
  values?: { firstName: string; lastName: string };
};

export async function register(_: RegisterState, form: FormData): Promise<RegisterState> {
  const values = { firstName: text(form, "firstName"), lastName: text(form, "lastName") };
  const password = secret(form, "password");
  const problem = passwordProblem(password);
  if (problem) return { values, passwordError: problem };

  const result = await attempt(() => openfsd.register({ ...values, password }));
  if (!result) return { values, error: UNAVAILABLE };
  switch (result.value.status) {
    case 400: return { values, error: "Check your name. It can't contain colons or special characters." };
    case 429: return { values, error: TOO_MANY };
  }

  // The account exists now, so a failure here only means signing in by hand.
  const cid = result.value.cid!;
  const login = await attempt(() => openfsd.logIn(cid, password, false));
  if (login?.value) await startSession(login.value, false);
  return { cid };
}

export type ChangePasswordState = { error?: string };

export async function changePassword(_: ChangePasswordState, form: FormData): Promise<ChangePasswordState> {
  const password = secret(form, "password");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  const token = await getSessionToken();
  if (!token) redirect("/login");
  const result = await attempt(() => openfsd.changePassword(token, secret(form, "currentPassword"), password));
  if (!result) return { error: UNAVAILABLE };
  switch (result.value) {
    case 400: return { error: "That password can't be used. Try another." };
    case 401: redirect("/login");
    case 403: return { error: "Your current password isn't right." };
  }

  // openfsd ends every session when the password changes, including this one.
  await endSession();
  redirect("/login?changed=1");
}
