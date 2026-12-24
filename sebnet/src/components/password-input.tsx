"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasswordInput(props: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="h-10 bg-card pr-16" />
      <Button
        type="button" variant="ghost" size="sm" className="absolute top-1.5 right-1.5 text-muted-foreground"
        onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"}
      >
        {shown ? "Hide" : "Show"}
      </Button>
    </div>
  );
}
