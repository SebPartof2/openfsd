"use server";

import { refresh } from "next/cache";

import * as openfsd from "@/lib/openfsd";
import { passwordProblem } from "@/lib/password";
import { OBSERVER } from "@/lib/ratings";
import { requireSupervisor } from "@/lib/session";

const FAILED = "Sebnet couldn't do that. Check the network server is running, then try again.";
const NOT_ALLOWED = "You can't change someone with a higher rating than yours, or give a rating above your own.";

/** Returns an error message, or null once the connection is gone. */
export async function disconnect(callsign: string): Promise<string | null> {
  const { token } = await requireSupervisor();
  try {
    const status = await openfsd.disconnect(token, callsign);
    return status === 403 ? "You can't disconnect people." : null;
  } catch (err) {
    console.error(err);
    return FAILED;
  }
}

export type MemberState = { error?: string; saved?: string };

export async function saveMember(cid: number, _: MemberState, form: FormData): Promise<MemberState> {
  const { user, token } = await requireSupervisor();
  const firstName = String(form.get("firstName") ?? "").trim();
  const lastName = String(form.get("lastName") ?? "").trim();
  const ratingLevel = Number(form.get("rating") ?? NaN);
  const changesRating = cid !== user.cid; // Nobody can change their own, so an administrator can't lock themselves out
  if (!firstName) return { error: "Enter a first name." };
  if (/[:\p{Cc}]/u.test(firstName + lastName)) return { error: "Names can't contain colons or special characters." };
  if (changesRating && !Number.isInteger(ratingLevel)) return { error: "Choose a rating." };

  try {
    const status = await openfsd.updateMember(token, cid, {
      firstName, lastName, ratingLevel: changesRating ? ratingLevel : undefined,
    });
    if (status === 403) return { error: NOT_ALLOWED };
    if (status === 404) return { error: "This account no longer exists." };
  } catch (err) {
    console.error(err);
    return { error: FAILED };
  }
  refresh();

  // openfsd only checks ratings when someone connects, so end the sessions they already have.
  if (changesRating && ratingLevel < OBSERVER) {
    try {
      const theirs = (await openfsd.getConnections()).filter((connection) => connection.cid === cid);
      await Promise.all(theirs.map((connection) => openfsd.disconnect(token, connection.callsign)));
    } catch (err) {
      console.error(err);
      return { error: "Saved, but Sebnet couldn't disconnect them. Do it from the Supervise page." };
    }
  }
  return { saved: "Changes saved" };
}

export async function setPassword(cid: number, _: MemberState, form: FormData): Promise<MemberState> {
  const { token } = await requireSupervisor();
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };

  try {
    const status = await openfsd.updateMember(token, cid, { password });
    if (status === 403) return { error: NOT_ALLOWED };
    if (status === 404) return { error: "This account no longer exists." };
  } catch (err) {
    console.error(err);
    return { error: FAILED };
  }
  return { saved: "Password set" };
}
