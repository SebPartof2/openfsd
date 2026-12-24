import { Suspense } from "react";

import { ConnectDetails } from "@/components/connect-details";
import { OnlineBoard } from "@/components/online-board";
import { getOnline, getServerHost } from "@/lib/openfsd";
import { requireUser } from "@/lib/session";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="chart-band h-72" role="status" aria-label="Loading" />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const user = await requireUser();
  const [online, host] = await Promise.all([
    getOnline().catch((err) => {
      console.error(err);
      return null; // The list keeps retrying in the browser
    }),
    getServerHost(),
  ]);

  return (
    <OnlineBoard initial={online}>
      <ConnectDetails cid={user.cid} host={host} />
    </OnlineBoard>
  );
}
