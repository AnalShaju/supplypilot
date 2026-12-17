import { useEffect, useState } from "react"
import { useShipments } from "@/hooks/shipments"
import Link from "next/link"
import { Plus, Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import ShipmentMap, { type MapShipment } from "./shipment-map"

const branches = {
  Scranton: [41.41, -75.66], Buffalo: [42.89, -78.87],
  Albany: [42.65, -73.75], Philadelphia: [39.95, -75.16],
  Stamford: [41.05, -73.54], Utica: [43.1, -75.23],
  Syracuse: [43.05, -76.15], Pittsburgh: [40.44, -80],
}

function place(name: keyof typeof branches) {
  const [lat, lng] = branches[name]
  return { name, lat, lng }
}

const routes: [keyof typeof branches, keyof typeof branches, MapShipment["status"], number][] = [
  ["Scranton", "Stamford", "in_transit", .45],
  ["Buffalo", "Scranton", "delayed", .43],
  ["Philadelphia", "Pittsburgh", "in_transit", .6],
  ["Utica", "Albany", "pending", 0],
  ["Syracuse", "Philadelphia", "delivered", 1],
  ["Albany", "Buffalo", "in_transit", .31],
]

export function sampleShipments(step: number, start: number): MapShipment[] {
  return routes.map(([from, to, status, offset], i) => {
    const origin = place(from)
    const destination = place(to)
    const progress = status === "in_transit" ? Math.min(1, offset + step / 100) : offset
    return {
      progress, id: "demo-" + i, reference: "DM-" + (1001 + i), origin, destination,
      status: progress >= 1 ? "delivered" : status,
      currentLocation: {
        lat: origin.lat + progress * (destination.lat - origin.lat),
        lng: origin.lng + progress * (destination.lng - origin.lng),
      },
      eta: new Date(start + (1 - offset) * 300000 + (status === "delayed" ? 3600000 : 0)).toISOString(),
    }
  })
}

function Playback() {
  const [start, setStart] = useState(Date.now)
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(true)
  const finished = step >= 69
  useEffect(() => {
    if (!running || finished) return
    const timer = setInterval(() => setStep(value => value + 1), 3000)
    return () => clearInterval(timer)
  }, [running, finished])
  return (
    <>
      <div data-playback="">
        <span className="text-muted-foreground">Demo data</span>
        <Button size="sm" variant="outline" onClick={() => {
          if (finished) { setStart(Date.now()); setStep(0); setRunning(true) }
          else { setStart(Date.now() - step * 3000); setRunning(!running) }
        }}>
          {running && !finished ? <Pause /> : <Play />}
          {finished ? "Replay" : running ? "Pause" : "Resume"}
        </Button>
      </div>
      <ShipmentMap shipments={sampleShipments(step, start)} demo />
    </>
  )
}

export default function DemoMap() {
  const [preview, setPreview] = useState(false)
  const { data, error, refetch } = useShipments({ pageSize: 100 })
  return <>
    <div data-switch="">
      <Link href="/shipments/new"><Plus size={16} />New shipment</Link>
      <Button variant="outline" onClick={() => setPreview(!preview)}>
        {preview ? "Back to shipments" : "Preview movement"}
      </Button>
    </div>
    {preview ? <Playback /> : <>
      <div data-playback="">Demo data</div>
      {error ? <div role="status">Could not load shipments. <Button onClick={refetch}>Retry</Button></div>
        : data ? <ShipmentMap shipments={data.items} /> : <div role="status">Loading shipments…</div>}
    </>}
  </>
}
