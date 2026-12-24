import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getUserByRefreshToken } from "@/lib/openfsd";
import { SUPERVISOR } from "@/lib/ratings";
import { SESSION_COOKIE } from "@/lib/session-cookie";

const REMEMBER_SECONDS = 30 * 24 * 60 * 60; // Matches the lifetime openfsd gives remembered refresh tokens

export async function startSession(refreshToken: string, remember: boolean) {
  const isHttps = (await headers()).get("x-forwarded-proto")?.split(",")[0] === "https";
  (await cookies()).set(SESSION_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: remember ? REMEMBER_SECONDS : undefined,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** The signed-in user, or null. Checked with openfsd once per request. */
export const getUser = cache(async () => {
  const token = await getSessionToken();
  return token ? getUserByRefreshToken(token) : null;
});

/** The signed-in user. Sends anyone else to the login page. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** The signed-in supervisor or administrator, and their token. Sends anyone else to the home page. */
export async function requireSupervisor() {
  const user = await requireUser();
  if (user.ratingLevel < SUPERVISOR) redirect("/");
  return { user, token: (await getSessionToken())! };
}
