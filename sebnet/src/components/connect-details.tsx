import { ChevronRightIcon } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { ConnectionInfo } from "@/lib/openfsd";

const FSD_PORT = "6809";

export function ConnectDetails({ cid, connection }: { cid: number; connection: ConnectionInfo }) {
  return (
    <section aria-labelledby="connect" className="border-t pt-6">
      <h2 id="connect" className="font-bold">Connect with your pilot or controller client</h2>
      <dl className="mt-4 grid grid-cols-2 gap-x-10 gap-y-4 md:flex md:flex-wrap">
        <Detail label="Server address" value={connection.host} className="col-span-2" />
        <Detail label="Port" value={FSD_PORT} />
        <Detail label="CID" value={String(cid)} />
        <div className="col-span-2">
          <dt className="text-sm text-muted-foreground">Password</dt>
          <dd className="flex min-h-8 items-center">Same as here</dd>
        </div>
      </dl>
      <Collapsible className="mt-5 text-sm">
        <div className="flex flex-wrap gap-x-10 gap-y-2">
          <CollapsibleTrigger className="group flex items-center gap-1 rounded-sm text-primary underline-offset-4 outline-offset-4 hover:underline">
            <ChevronRightIcon className="size-4 transition-transform group-data-panel-open:rotate-90" />
            My client asks for a URL
          </CollapsibleTrigger>
          <a
            href="https://github.com/renorris/openfsd/wiki/Client-Connection" target="_blank" rel="noopener"
            className="text-primary underline underline-offset-4"
          >
            Setup guide for vPilot, xPilot and EuroScope
          </a>
        </div>
        <CollapsibleContent>
          <dl className="space-y-3 pt-4">
            <Detail label="Status URL" value={connection.statusUrl} />
            <Detail label="Login (JWT) URL" value={connection.jwtUrl} />
          </dl>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}

function Detail({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex min-h-8 items-center gap-1 text-base">
        <span className="wrap-anywhere">{value}</span>
        <CopyButton label={label} value={value} />
      </dd>
    </div>
  );
}
