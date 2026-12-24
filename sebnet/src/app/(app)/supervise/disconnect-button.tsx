"use client";

import { useState, useTransition } from "react";

import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

import { disconnect } from "./actions";

export function DisconnectButton({ callsign, name }: { callsign: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // The list takes up to 15 seconds to catch up
  if (done) return <span role="status" className="text-muted-foreground">Disconnected</span>;

  function confirm() {
    startTransition(async () => {
      const problem = await disconnect(callsign).catch(() => "Sebnet isn't responding. Try again in a moment.");
      setError(problem);
      if (!problem) {
        setOpen(false);
        setDone(true);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => { setOpen(next); setError(null); }}>
      <AlertDialogTrigger render={<Button variant="outline" size="sm" aria-label={`Disconnect ${callsign}`} />}>
        Disconnect
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Disconnect {callsign}?</AlertDialogTitle>
          <AlertDialogDescription>
            {name} will be dropped from the network straight away. They can reconnect unless you also suspend them.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <FieldError>{error}</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={pending}>
            {pending ? "Disconnecting…" : "Disconnect"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
