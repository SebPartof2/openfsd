import "server-only";

// Client for the openfsd web API. Only Sebnet's server talks to openfsd; browsers never do.

const API_URL = process.env.OPENFSD_API_URL ?? "http://localhost:8000";
const STALE_AFTER_MS = 60_000;
const FACILITIES = ["Observer", "Flight Service", "Delivery", "Ground", "Tower", "Approach", "Center"];
// Indexed by network rating, starting from 0. Inactive (-1) is handled by the fallback.
const RATINGS = [
  "Suspended", "Observer", "Student 1", "Student 2", "Student 3", "Controller 1", "Controller 2",
  "Controller 3", "Instructor 1", "Instructor 2", "Instructor 3", "Supervisor", "Administrator",
];

export type User = { cid: number; name: string; rating: string };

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

export type ConnectionInfo = { host: string; statusUrl: string; jwtUrl: string };

async function request(path: string, body?: unknown, accessToken?: string) {
  const headers: Record<string, string> = {};
  if (body) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(API_URL + path, {
    method: body ? "POST" : "GET",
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
    name: [claims.first_name, claims.last_name].filter(Boolean).join(" ") || `CID ${claims.cid}`,
    rating: RATINGS[claims.network_rating] ?? "Inactive",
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

type FeedClient = { callsign: string; name: string; logon_time: string };
type Feed = {
  general: { update_timestamp: string };
  controllers: (FeedClient & { frequency: string; facility: number })[];
  pilots: (FeedClient & { altitude: number; groundspeed: number })[];
};

export async function getOnline(): Promise<Online> {
  const feed: Feed = await getJSON("/api/v1/data/openfsd-data.json");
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
      frequency: atc.facility > 0 && atc.frequency ? atc.frequency : null,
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

export async function getConnectionInfo(): Promise<ConnectionInfo> {
  const [servers, status] = await Promise.all([
    getJSON("/api/v1/data/openfsd-servers.json"),
    getJSON("/api/v1/data/status.json"),
  ]);
  // openfsd's public address, as set by "API Server Base URL" in its config editor
  const publicUrl = (status.data.v3[0] as string).replace(/\/api\/v1\/data\/.*$/, "");
  return {
    host: servers[0].hostname_or_ip,
    statusUrl: `${publicUrl}/api/v1/data/status.txt`,
    jwtUrl: `${publicUrl}/api/v1/fsd-jwt`,
  };
}
