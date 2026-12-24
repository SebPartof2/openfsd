"use client";

import { TriangleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Online } from "@/lib/openfsd";

const REFRESH_INTERVAL_MS = 15_000; // openfsd regenerates its datafeed every 15 seconds

/** Who's online, kept up to date. Children are shown in the band under the headline. */
export function OnlineBoard({ initial, children }: { initial: Online | null; children: React.ReactNode }) {
  const router = useRouter();
  const [online, setOnline] = useState(initial);
  const [failed, setFailed] = useState(initial === null);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/online", { cache: "no-store" });
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error(`/api/online returned ${res.status}`);
        setOnline(await res.json());
        setFailed(false);
      } catch (err) {
        console.error(err);
        setFailed(true);
      }
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <>
      <div className="chart-band">
        <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-8 sm:px-6 lg:pt-10">
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{headline(online)}</h1>
          <p className="mt-2 mb-8 text-sm text-muted-foreground">Updates every 15 seconds</p>
          {children}
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        {(failed || online?.stale) && (
          <Alert className="mb-8">
            <TriangleAlertIcon />
            <AlertTitle>{online ? "This list may be out of date" : "The list isn't available right now"}</AlertTitle>
            <AlertDescription>Sebnet can&apos;t get updates from the network server. It will keep trying.</AlertDescription>
          </Alert>
        )}

        {online && (
          <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-2">
            <Group
              title="Controllers" titleClass="text-controller" detail="Frequency"
              empty="No controllers online." rows={online.controllers.map((atc) => ({
                ...atc,
                primary: atc.frequency ?? "–",
                secondary: atc.position,
              }))}
            />
            <Group
              title="Pilots" titleClass="text-pilot" detail="Altitude"
              empty="No pilots online." rows={online.pilots.map((pilot) => ({
                ...pilot,
                primary: `${pilot.altitude.toLocaleString("en-US")} ft`,
                secondary: `${pilot.groundspeed} kt`,
              }))}
            />
          </div>
        )}
      </div>
    </>
  );
}

type Row = { callsign: string; name: string; primary: string; secondary: string; minutesOnline: number };

function Group({ title, titleClass, detail, empty, rows }: {
  title: string;
  titleClass: string;
  detail: string;
  empty: string;
  rows: Row[];
}) {
  return (
    <section>
      <h2 className={`border-b-2 border-current pb-2 text-lg font-bold ${titleClass}`}>{title}</h2>
      {rows.length === 0 ? (
        <p className="py-4 text-muted-foreground">{empty}</p>
      ) : (
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-0 font-normal text-muted-foreground">Callsign</TableHead>
              <TableHead className="w-[32%] text-right font-normal text-muted-foreground">{detail}</TableHead>
              <TableHead className="w-[22%] pr-0 text-right font-normal text-muted-foreground">Online</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.callsign} className="hover:bg-transparent">
                <TableCell className="py-3 pl-0 align-top whitespace-normal">
                  <div className="text-base font-bold wrap-anywhere">{row.callsign}</div>
                  <div className="wrap-anywhere text-muted-foreground">{row.name}</div>
                </TableCell>
                <TableCell className="py-3 text-right align-top">
                  <div className="text-base tabular-nums">{row.primary}</div>
                  <div className="text-muted-foreground">{row.secondary}</div>
                </TableCell>
                <TableCell className="py-3 pr-0 text-right align-top leading-6 tabular-nums">{formatDuration(row.minutesOnline)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

function headline(online: Online | null) {
  if (!online) return "Who's online";
  const parts = [plural(online.controllers.length, "controller"), plural(online.pilots.length, "pilot")].filter(Boolean);
  return parts.length ? `${parts.join(" and ")} online` : "Nobody is online right now";
}

function plural(count: number, noun: string) {
  return count > 0 && `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
