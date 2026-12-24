"use client";

import { Button } from "@/components/ui/button";

export default function AppError() {
  return (
    <div className="px-4 py-16 text-center">
      <h1 className="text-xl font-bold">Sebnet can&apos;t reach the network server</h1>
      <p className="mt-1 mb-6 text-muted-foreground">It may be restarting. Try again in a moment.</p>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </div>
  );
}
