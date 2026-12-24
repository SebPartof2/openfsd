import "server-only";

import { displayName } from "@/lib/ratings";

// Client for the openfsd web API. Only Sebnet's server talks to openfsd; browsers never do.

const API_URL = process.env.OPENFSD_API_URL ?? "http://localhost:8000";
const STALE_AFTER_MS = 60_000;
const FACILITIES = ["Observer", "Flight Service", "Delivery", "Ground", "Tower", "Approach", "Center"];

export type User = { cid: number; name: string; ratingLevel: number };
export type Member = User & { firstName: string; lastName: string };

export type Controller = {
  callsign: string;
  name: string;
  frequency: string | null;
  position: string;
  minutesOnline: number;
};

export type Pilot = {
  callsign: string;
  name: string;
  altitude: number;
  groundspeed: number;
  minutesOnline: number;
};

export type Online = { controllers: Controller[]; pilots: Pilot[]; stale: boolean };

async function request(path: string, body?: unknown, accessToken?: string, method = body ? "POST" : "GET") {
  const headers: Record<string, string> = {};
  if (body) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(API_URL + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
}

async function getJSON(path: string) {
  const res = await request(path);
  if (!res.ok) throw new Error(`openfsd ${path} returned ${res.status}`);
  return res.json();
}

/** Exchanges credentials for a refresh token. Returns null if they are wrong. */
export async function logIn(cid: number, password: string, remember: boolean): Promise<string | null> {
  const res = await request("/api/v1/auth/login", { cid, password, remember_me: remember });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`openfsd login returned ${res.status}`);
  return (await res.json()).data.refresh_token;
}

async function getAccessToken(refreshToken: string): Promise<string | null> {
  const res = await request("/api/v1/auth/refresh", { refresh_token: refreshToken });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`openfsd refresh returned ${res.status}`);
  return (await res.json()).data.access_token;
}

/** Resolves a refresh token to its user, with their current rating. Returns null if it is not valid. */
export async function getUserByRefreshToken(refreshToken: string): Promise<User | null> {
  const accessToken = await getAccessToken(refreshToken);
  if (!accessToken) return null;

  // This token came straight from openfsd, so its signature does not need checking here.
  const claims = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8"));
  return {
    cid: claims.cid,
    name: displayName(claims.cid, claims.first_name, claims.last_name),
    ratingLevel: claims.network_rating,
  };
}

/** Throws unless openfsd accepted the request or refused it with one of the given statuses. */
async function expectStatus<T extends number>(res: Response, ...refusals: T[]): Promise<T | "ok"> {
  if (res.ok) return "ok";
  const refusal = refusals.find((status) => status === res.status);
  if (!refusal) throw new Error(`openfsd ${new URL(res.url).pathname} returned ${res.status}`);
  return refusal;
}

export type Registration = { firstName: string; lastName: string; password: string };

/** Creates an Observer account. */
export async function register({ firstName, lastName, password }: Registration) {
  const res = await request("/api/v1/user/register", {
    first_name: firstName, last_name: lastName, password,
  });
  const status = await expectStatus(res, 400, 429);
  return status === "ok" ? { status, cid: (await res.json()).data.cid as number } : { status };
}

export async function changePassword(refreshToken: string, currentPassword: string, newPassword: string) {
  const accessToken = await getAccessToken(refreshToken);
  if (!accessToken) return 401;
  const body = { current_password: currentPassword, new_password: newPassword };
  return expectStatus(await request("/api/v1/user/changepassword", body, accessToken), 400, 401, 403);
}

// Supervisor tools. openfsd checks the caller's rating on each of these.

type ApiUser = { cid: number; first_name: string; last_name: string; network_rating: number };

const toMember = (user: ApiUser): Member => ({
  cid: user.cid,
  firstName: user.first_name,
  lastName: user.last_name,
  name: displayName(user.cid, user.first_name, user.last_name),
  ratingLevel: user.network_rating,
});

async function supervisorRequest(refreshToken: string, path: string, body: unknown, method?: string) {
  const accessToken = await getAccessToken(refreshToken);
  if (!accessToken) throw new Error("the session has ended");
  return request(path, body, accessToken, method);
}

/** Finds members by CID or part of their name, newest first. Pages start at 0. */
export async function searchMembers(refreshToken: string, query: string, page: number) {
  const res = await supervisorRequest(refreshToken, "/api/v1/user/search", { query, page });
  if (!res.ok) throw new Error(`openfsd user search returned ${res.status}`);
  const { users, has_more } = (await res.json()).data as { users: ApiUser[]; has_more: boolean };
  return { members: users.map(toMember), hasMore: has_more };
}

export async function getMember(refreshToken: string, cid: number): Promise<Member | null> {
  const res = await supervisorRequest(refreshToken, "/api/v1/user/load", { cid });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`openfsd user load returned ${res.status}`);
  return toMember((await res.json()).data);
}

export type MemberChanges = { firstName?: string; lastName?: string; ratingLevel?: number; password?: string };

export async function updateMember(refreshToken: string, cid: number, changes: MemberChanges) {
  const body = {
    cid,
    first_name: changes.firstName,
    last_name: changes.lastName,
    network_rating: changes.ratingLevel,
    password: changes.password,
  };
  return expectStatus(await supervisorRequest(refreshToken, "/api/v1/user/update", body, "PATCH"), 403, 404);
}

/** Drops a connection. 404 means it was already gone. */
export async function disconnect(refreshToken: string, callsign: string) {
  return expectStatus(await supervisorRequest(refreshToken, "/api/v1/fsdconn/kickuser", { callsign }), 403, 404);
}

type FeedClient = { callsign: string; cid: number; name: string; logon_time: string };
type Feed = {
  general: { update_timestamp: string };
  controllers: (FeedClient & { frequency: string; facility: number })[];
  pilots: (FeedClient & { altitude: number; groundspeed: number })[];
};

const getFeed = (): Promise<Feed> => getJSON("/api/v1/data/openfsd-data.json");

const isControlling = (atc: Feed["controllers"][number]) => atc.facility > 0 && !!atc.frequency;

export type Connection = { callsign: string; cid: number; name: string; doing: string; logonTime: string };

/** Everyone connected, for supervisors. */
export async function getConnections(): Promise<Connection[]> {
  const feed = await getFeed();
  const common = ({ callsign, cid, name, logon_time }: FeedClient) => ({ callsign, cid, name, logonTime: logon_time });
  return [
    ...feed.controllers.map((atc) => ({
      ...common(atc),
      doing: isControlling(atc) ? `${FACILITIES[atc.facility] ?? "Controlling"}, ${atc.frequency}` : "Observing",
    })),
    ...feed.pilots.map((pilot) => ({
      ...common(pilot),
      doing: `${pilot.altitude.toLocaleString("en-US")} ft, ${pilot.groundspeed} kt`,
    })),
  ].sort((a, b) => a.callsign.localeCompare(b.callsign));
}

export async function getOnline(): Promise<Online> {
  const feed = await getFeed();
  const updated = Date.parse(feed.general.update_timestamp);
  const common = (client: FeedClient) => ({
    callsign: client.callsign,
    name: client.name,
    minutesOnline: Math.max(0, Math.floor((updated - Date.parse(client.logon_time)) / 60_000)),
  });
  const byCallsign = (a: FeedClient, b: FeedClient) => a.callsign.localeCompare(b.callsign);

  return {
    controllers: feed.controllers.sort(byCallsign).map((atc) => ({
      ...common(atc),
      // Observers send a placeholder frequency
      frequency: isControlling(atc) ? atc.frequency : null,
      position: FACILITIES[atc.facility] ?? "Unknown",
    })),
    pilots: feed.pilots.sort(byCallsign).map((pilot) => ({
      ...common(pilot),
      altitude: pilot.altitude,
      groundspeed: pilot.groundspeed,
    })),
    stale: Date.now() - updated > STALE_AFTER_MS,
  };
}

/** The flight server's public address, as set by "FSD Server Hostname" in openfsd's config editor. */
export async function getServerHost(): Promise<string> {
  return (await getJSON("/api/v1/data/openfsd-servers.json"))[0].hostname_or_ip;
}
