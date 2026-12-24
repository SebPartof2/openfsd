import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getConnections, searchMembers } from "@/lib/openfsd";
import { OBSERVER, ratingName } from "@/lib/ratings";
import { requireSupervisor } from "@/lib/session";

import { AutoRefresh } from "./auto-refresh";
import { Connections } from "./connections";

export const metadata: Metadata = { title: "Supervise" };

export default function SupervisePage({ searchParams }: PageProps<"/supervise">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold">Supervise</h1>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Loading…</p>}>
        <Supervise searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Supervise({ searchParams }: Pick<PageProps<"/supervise">, "searchParams">) {
  const { token } = await requireSupervisor();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const page = Math.min(Math.max(Math.trunc(Number(params.page)) || 0, 0), 1_000_000);
  const [connections, { members, hasMore }] = await Promise.all([getConnections(), searchMembers(token, query, page)]);

  return (
    <div className="mt-8 grid items-start gap-x-14 gap-y-12 lg:grid-cols-2">
      <AutoRefresh />
      <section>
        <h2 className="mb-3 flex min-h-10 items-center text-lg font-bold">Online now</h2>
        <Connections connections={connections} empty="Nobody is online." />
      </section>

      <section>
        <div className="mb-3 flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h2 className="text-lg font-bold">Members</h2>
          <Form action="/supervise" className="flex gap-2" role="search">
            <Input
              key={query} name="q" type="search" defaultValue={query} placeholder="Name or CID" maxLength={100}
              aria-label="Search members by name or CID" className="h-10 w-48 bg-card"
            />
            <Button type="submit" variant="outline" className="h-10 px-4">Search</Button>
          </Form>
        </div>
        {members.length === 0 ? (
          <p className="border-t py-4 text-muted-foreground">
            {query ? `No members match “${query}”.` : "No more members."}
          </p>
        ) : (
          <Table className="table-fixed border-t">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-20 pl-0 font-normal text-muted-foreground">CID</TableHead>
                <TableHead className="font-normal text-muted-foreground">Name</TableHead>
                <TableHead className="w-32 pr-0 text-right font-normal text-muted-foreground">Rating</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.cid} className="hover:bg-transparent">
                  <TableCell className="py-3 pl-0 tabular-nums">{member.cid}</TableCell>
                  <TableCell className="py-3 whitespace-normal">
                    <Link
                      href={`/supervise/${member.cid}`} prefetch={false}
                      className="wrap-anywhere text-primary underline-offset-4 hover:underline"
                    >
                      {member.name}
                    </Link>
                  </TableCell>
                  <TableCell className={`py-3 pr-0 text-right ${member.ratingLevel < OBSERVER ? "text-destructive" : ""}`}>
                    {ratingName(member.ratingLevel)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {(page > 0 || hasMore) && (
          <nav aria-label="Member pages" className="mt-4 flex justify-between">
            {page > 0 ? <PageLink query={query} page={page - 1}>Newer</PageLink> : <span />}
            {hasMore && <PageLink query={query} page={page + 1}>Older</PageLink>}
          </nav>
        )}
      </section>
    </div>
  );
}

function PageLink({ query, page, children }: { query: string; page: number; children: React.ReactNode }) {
  return (
    <Link href={{ pathname: "/supervise", query: { q: query, page } }} className={buttonVariants({ variant: "outline" })}>
      {children}
    </Link>
  );
}
