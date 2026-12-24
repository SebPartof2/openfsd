import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getConnections, getMember } from "@/lib/openfsd";
import { ratingName } from "@/lib/ratings";
import { requireSupervisor } from "@/lib/session";

import { AutoRefresh } from "../auto-refresh";
import { Connections } from "../connections";
import { MemberForm, SetPasswordForm } from "./member-forms";

export const metadata: Metadata = { title: "Member" };

export default function MemberPage({ params }: PageProps<"/supervise/[cid]">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <Link href="/supervise" className="text-sm text-primary underline underline-offset-4">Back to Supervise</Link>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Loading…</p>}>
        <MemberDetails params={params} />
      </Suspense>
    </div>
  );
}

async function MemberDetails({ params }: Pick<PageProps<"/supervise/[cid]">, "params">) {
  const { user, token } = await requireSupervisor();
  const { cid } = await params;
  if (!/^[1-9]\d{0,9}$/.test(cid)) notFound();
  const [member, connections] = await Promise.all([getMember(token, Number(cid)), getConnections()]);
  if (!member) notFound();
  const isSelf = member.cid === user.cid;

  return (
    <>
      <AutoRefresh />
      <h1 className="mt-4 text-2xl font-bold wrap-anywhere">{member.name}</h1>
      <p className="mt-1 text-muted-foreground">CID {member.cid}, {ratingName(member.ratingLevel)}</p>

      <Section title="Online now">
        <Connections connections={connections.filter((c) => c.cid === member.cid)} empty="Not connected." />
      </Section>
      {member.ratingLevel > user.ratingLevel ? (
        <p className="mt-8 border-t pt-8">You can&apos;t change this account, because its rating is higher than yours.</p>
      ) : (
        <>
          <Section
            title="Details"
            description={
              isSelf
                ? "You can't change your own rating."
                : "Suspended and Inactive members can't connect. Choosing either one disconnects them now. Other rating changes apply the next time they connect."
            }
          >
            <MemberForm member={member} highestRating={user.ratingLevel} isSelf={isSelf} />
          </Section>
          {!isSelf && (
            <Section title="Password" description="Sets a new password and signs them out of Sebnet. Give it to them privately.">
              <SetPasswordForm cid={member.cid} />
            </Section>
          )}
        </>
      )}
    </>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 grid gap-6 border-t pt-8 md:grid-cols-[16rem_minmax(0,30rem)] md:gap-12">
      <div>
        <h2 className="font-bold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="[&_[data-slot=table]]:border-t-0">{children}</div>
    </section>
  );
}
