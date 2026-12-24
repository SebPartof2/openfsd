"use client";

import { CheckIcon, CopyIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function CopyButton({ label, value }: { label: string; value: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed"); // Browsers only allow clipboard access over HTTPS
    }
    setTimeout(() => setState("idle"), 2000);
  }

  const Icon = { idle: CopyIcon, copied: CheckIcon, failed: XIcon }[state];
  return (
    <>
      <Button variant="ghost" size="icon" onClick={copy} aria-label={`Copy ${label}`} title={`Copy ${label}`}>
        <Icon />
      </Button>
      <span role="status" className="text-sm empty:hidden">
        {{ idle: "", copied: "Copied", failed: "Can't copy" }[state]}
      </span>
    </>
  );
}
