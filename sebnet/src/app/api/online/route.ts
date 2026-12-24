import { connection } from "next/server";

import { getOnline } from "@/lib/openfsd";
import { getUser } from "@/lib/session";

export async function GET() {
  await connection(); // Never prerender this route
  try {
    if (!(await getUser())) {
      return Response.json({ error: "Not signed in" }, { status: 401 });
    }
    return Response.json(await getOnline());
  } catch (err) {
    console.error(err);
    return Response.json({ error: "openfsd is unavailable" }, { status: 502 });
  }
}
