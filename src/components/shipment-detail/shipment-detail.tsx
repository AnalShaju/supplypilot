import { liveShipmentData } from "@/lib/shipments/mode"
import { formatShipmentDate } from "@/components/shared/eta-text"
import TrackingHistory from "./tracking-history"
import { CreationNotice } from "@/components/shipment-form/creation-notice"
import dynamic from "next/dynamic"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Package } from "lucide-react"
import { useShipment } from "@/hooks/shipments"
import { statuses } from "@/components/map/status"
import { Button } from "@/components/ui/button"
import styles from "./detail.module.css"

const RouteMap = dynamic(() => import("./route-map"), {
  ssr: false, loading: () => <p role="status">Loading route…</p>,
})

export default function ShipmentDetail({ id }: { id: string }) {
  const { data, isLoading, error, refetch } = useShipment(id)
  const status = data && statuses[data.status]
  const percent = data ? Math.round(data.progress * 100) : 0

  return <main className={styles.page}>
    <Link href="/map"><ArrowLeft size={16} /> Shipment map</Link>
    {isLoading ? <p role="status">Loading shipment…</p> :
      error ? <section role="alert"><h1>Could not load shipment</h1>
        <Button onClick={refetch}>Try again</Button></section> :
      !data || !status ? <section><h1>Shipment not found</h1>
        <p>This shipment may have been deleted or the ID may be incorrect. Choose a shipment on the map.</p></section> :
      <>
        <CreationNotice id={id} reference={data.reference} />
        <header><h1>{data.reference}</h1>
          <span style={{ background: "color-mix(in srgb, " + status.color + " 12%, transparent)" }}>
            <status.Icon color={status.color} size={16} />{status.label}
          </span>
        </header>
        <p><Package size={16} /> {data.cargo} · {data.quantityCases.toLocaleString()} cases</p>
        <section>
          <div className={styles.route}>
            <div><small>Origin</small><h2>{data.origin.name}</h2></div>
            <ArrowRight size={20} />
            <div><small>Destination</small><h2>{data.destination.name}</h2></div>
          </div>
          <div className={styles.track} role="progressbar" aria-label="Route progress" aria-valuenow={percent}>
            <div style={{ width: percent + "%", background: status.color }} />
          </div>
          <dl>
            <div><dt>Progress</dt><dd>{percent}%</dd></div>
            <div><dt>{data.deliveredAt ? "Delivered" : "Estimated arrival"}</dt>
              <dd>{formatShipmentDate(data.deliveredAt ?? data.eta)}</dd></div>
            <div><dt>Total delay</dt><dd>{data.delayMinutes ? data.delayMinutes + " min" : "No delay"}</dd></div>
          </dl>
          <RouteMap shipment={data} />
        </section>
        <TrackingHistory id={id} />
        <footer>{liveShipmentData ? "Connected data" : "Demo data"} · Updated {formatShipmentDate(data.updatedAt)}</footer>
      </>}
  </main>
}
