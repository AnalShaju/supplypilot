import Link from "next/link";
import { ShipmentList } from "@/components/shipment-list/shipment-list";

export default function Page() {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">Shipments</h1>
        <Link className="pilot-action" href="/shipments/new">New shipment</Link>
      </header>
      <div className="grid min-w-0 gap-5 rounded-lg border bg-background p-4 md:p-5"><ShipmentList items={null} /></div>
    </>
  );
}
