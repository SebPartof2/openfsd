import { CompassRose } from "@/components/compass-rose";

// Shared frame for the signed-out pages.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[5fr_6fr]">
      <div className="chart-band relative overflow-hidden px-6 py-6 sm:px-10 lg:px-14 lg:py-12">
        <CompassRose className="absolute -right-60 -bottom-72 size-[26rem] text-border lg:-right-[14%] lg:-bottom-[12%] lg:size-[46rem]" />
        <p className="relative text-2xl font-bold tracking-tight lg:text-5xl">Sebnet</p>
        <p className="relative mt-1 text-muted-foreground lg:mt-3 lg:text-lg">Flight simulation network</p>
      </div>
      <main className="flex flex-1 justify-center px-6 py-10 sm:px-10 lg:items-center">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
