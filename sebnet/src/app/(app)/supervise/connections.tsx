import Link from "next/link";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Connection } from "@/lib/openfsd";

import { DisconnectButton } from "./disconnect-button";

export function Connections({ connections, empty }: { connections: Connection[]; empty: string }) {
  if (connections.length === 0) return <p className="border-t py-4 text-muted-foreground">{empty}</p>;
  return (
    <Table className="table-fixed border-t">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-0 font-normal text-muted-foreground">Callsign</TableHead>
          <TableHead className="hidden font-normal text-muted-foreground sm:table-cell">Status</TableHead>
          <TableHead className="w-28 pr-0"><span className="sr-only">Disconnect</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {connections.map((connection) => (
          <TableRow key={connection.callsign + connection.logonTime} className="hover:bg-transparent">
            <TableCell className="py-3 pl-0 whitespace-normal">
              <div className="text-base font-bold wrap-anywhere">{connection.callsign}</div>
              <Link
                href={`/supervise/${connection.cid}`}
                className="wrap-anywhere text-primary underline-offset-4 hover:underline"
              >
                {connection.name} ({connection.cid})
              </Link>
              <div className="text-muted-foreground sm:hidden">{connection.doing}</div>
            </TableCell>
            <TableCell className="hidden py-3 tabular-nums whitespace-normal sm:table-cell">{connection.doing}</TableCell>
            <TableCell className="py-3 pr-0 text-right">
              <DisconnectButton callsign={connection.callsign} name={connection.name} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
