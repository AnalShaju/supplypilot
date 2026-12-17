import { CircleCheck, MapPin, Package, Play, TriangleAlert, Truck } from "lucide-react"
import { useShipmentEvents } from "@/hooks/shipments"
import { formatShipmentDate } from "@/components/shared/eta-text"
import { statuses } from "@/components/map/status"
import { Button } from "@/components/ui/button"
import styles from "./history.module.css"

const events = {
  created: { title: "Shipment created", Icon: Package },
  departed: { title: "Departed", Icon: Truck },
  moved: { title: "Location update", Icon: MapPin },
  delayed: { title: "Shipment delayed", Icon: TriangleAlert },
  resumed: { title: "Transit resumed", Icon: Play },
  delivered: { title: "Delivered", Icon: CircleCheck },
}

export default function TrackingHistory({ id }: { id: string }) {
  const { data, isLoading, error, refetch } = useShipmentEvents(id)
  return (
    <section className={styles.history} aria-labelledby="history-title">
      <div className={styles.heading}>
        <h2 id="history-title">Tracking history</h2>
        <span role="status">{data?.length ? data.length + (data.length === 1 ? " event" : " events") : null}</span>
      </div>
      {isLoading ? <p role="status">Loading history…</p> :
        error ? <p role="alert">Could not load tracking history. <Button onClick={refetch}>Retry</Button></p> :
        !data?.length ? <p>Tracking events will appear here when this shipment updates.</p> :
        <ol aria-label="Newest events first" aria-live="polite" aria-relevant="additions">
          {data.map((event, index) => {
            const { title, Icon } = events[event.type]
            return (
              <li key={event.id}>
                <span className={styles.icon} style={{ color: statuses[event.status].color }}>
                  <Icon size={16} aria-hidden />
                </span>
                <div>
                  <strong>{title}</strong>
                  {index === 0 && <span className={styles.latest}>Latest</span>}
                  <div className={styles.message}>{event.message}</div>
                </div>
                <time dateTime={event.createdAt}>{formatShipmentDate(event.createdAt, true)}</time>
              </li>
            )
          })}
        </ol>}
    </section>
  )
}
