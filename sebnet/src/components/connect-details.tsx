import { ChevronRightIcon } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const FSD_PORT = "6809";
// The last version that works with openfsd without a patch
const VRC_INSTALLER =
  "https://web.archive.org/web/20250518164130/https://vrc.rosscarlson.dev/files/VRCSetup1.2.6.exe";

export function ConnectDetails({ cid, host }: { cid: number; host: string }) {
  return (
    <section aria-labelledby="connect" className="border-t pt-6">
      <h2 id="connect" className="font-bold">Connect with swift or VRC</h2>
      <p className="mt-1 text-sm text-muted-foreground">Other clients can&apos;t connect to Sebnet.</p>
      <dl className="mt-4 grid grid-cols-2 gap-x-10 gap-y-4 md:flex md:flex-wrap">
        <Detail label="Server address" value={host} className="col-span-2" />
        <Detail label="Port" value={FSD_PORT} />
        <Detail label="CID" value={String(cid)} />
        <div className="col-span-2">
          <dt className="text-sm text-muted-foreground">Password</dt>
          <dd className="flex min-h-8 items-center">Same as here</dd>
        </div>
      </dl>
      <div className="mt-5 grid items-start gap-x-14 gap-y-3 text-sm lg:grid-cols-2">
        <Setup title="Set up swift for flying">
          <li>Install swift from <External href="https://swift-project.org">swift-project.org</External>.</li>
          <li>In Settings, open Servers and add a server with the address, port, CID and password above.</li>
          <li>Set <b>Eco.</b> to “FSD (Private)” and <b>Type</b> to “FSD [VATSIM]”.</li>
          <li>
            In the FSD tab, turn on send and receive for <b>Parts</b>, <b>Gnd. flag</b> and <b>Send visual pos.</b> Leave{" "}
            <b>Fast pos</b> off.
          </li>
          <li>Save it. On the Connect page, pick it under Other servers.</li>
        </Setup>
        <Setup title="Set up VRC for controlling">
          <li>
            Download and install <External href={VRC_INSTALLER}>VRC 1.2.6</External>. Newer versions won&apos;t work.
          </li>
          <li>
            In the VRC folder in My Documents, add this line to <b>myservers.txt</b>. Create the file if it isn&apos;t there.
            <span className="flex items-center gap-1 text-base">
              <span className="wrap-anywhere">{host} Sebnet</span>
              <CopyButton label="myservers.txt line" value={`${host} Sebnet`} />
            </span>
          </li>
          <li>Restart VRC and connect to Sebnet with your CID and password.</li>
        </Setup>
      </div>
    </section>
  );
}

function Setup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Collapsible>
      <CollapsibleTrigger className="group flex items-center gap-1 rounded-sm text-primary underline-offset-4 outline-offset-4 hover:underline">
        <ChevronRightIcon className="size-4 transition-transform group-data-panel-open:rotate-90" />
        {title}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="max-w-prose list-decimal space-y-2 pt-3 pb-2 pl-5 leading-normal">{children}</ol>
      </CollapsibleContent>
    </Collapsible>
  );
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="text-primary underline underline-offset-4">{children}</a>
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
