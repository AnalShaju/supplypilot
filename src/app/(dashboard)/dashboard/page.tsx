import Link from "next/link";
import { LiveOverview } from "@/components/dashboard/live-overview";

export default function Page() {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Shipment overview</h1>
        <Link className="pilot-action" href="/shipments">View shipments</Link>
      </header>
      <LiveOverview />
    </>
  );
}

