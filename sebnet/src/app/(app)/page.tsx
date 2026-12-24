import { Suspense } from "react";

import { ConnectDetails } from "@/components/connect-details";
import { OnlineBoard } from "@/components/online-board";
import { getConnectionInfo, getOnline } from "@/lib/openfsd";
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
  const [online, connection] = await Promise.all([
    getOnline().catch((err) => {
      console.error(err);
      return null; // The list keeps retrying in the browser
    }),
    getConnectionInfo(),
  ]);

  return (
    <OnlineBoard initial={online}>
      <ConnectDetails cid={user.cid} connection={connection} />
    </OnlineBoard>
  );
}
