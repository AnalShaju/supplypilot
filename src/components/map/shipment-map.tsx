import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { divIcon, type LatLngTuple, type Marker as LeafletMarker } from "leaflet"
import { MapContainer, Marker, Popup, TileLayer, Polyline, CircleMarker, Tooltip, useMap } from "react-leaflet"
import { Expand, Shrink, Layers, Search, CircleCheck, Clock, Maximize, TriangleAlert, Truck } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import "leaflet/dist/leaflet.css"

const statuses = {
  pending: { label: "Pending", Icon: Clock, color: "var(--status-pending,var(--muted-foreground))" },
  in_transit: { label: "In transit", Icon: Truck, color: "var(--status-in-transit,var(--color-blue-600,#2563eb))" },
  delayed: { label: "Delayed", Icon: TriangleAlert, color: "var(--status-delayed,var(--color-amber-600,#d97706))" },
  delivered: { label: "Delivered", Icon: CircleCheck, color: "var(--status-delivered,var(--color-green-600,#16a34a))" },
}

type Point = { lat: number; lng: number }
export type MapShipment = {
  id: string
  reference: string
  status: keyof typeof statuses
  currentLocation: Point
  origin: Point & { name: string }
  destination: Point & { name: string }
  progress: number
  eta: string
}

function Summary({ item }: { item: MapShipment }) {
  const { Icon, label, color } = statuses[item.status]
  return (
    <span data-summary="">
      <span className="flex items-center gap-3">
        <strong className="font-mono">{item.reference}</strong>
        <span data-status="" style={{ "--accent": color } as React.CSSProperties}><Icon size={15} color={color} />{label}</span>
      </span>
      <span>{item.origin.name} → {item.destination.name}</span>
      {item.status !== "delivered" && <span className="text-xs text-muted-foreground">
        ETA {new Date(item.eta).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
      </span>}
      <span data-progress=""><span><span style={{width: Math.round(item.progress * 100) + "%", background: color}} /></span>{Math.round(item.progress * 100)}%</span>
    </span>
  )
}

function Pin({ item, active, select, demo }: {
  item: MapShipment; active: boolean; select: (id: string | null) => void; demo: boolean
}) {
  const marker = useRef<LeafletMarker>(null)
  const [element] = useState(() => document.createElement("span"))
  const icon = useMemo(() => divIcon({
    html: element, className: "", iconSize: [36, 36], popupAnchor: [0, -18],
  }), [element])
  const { Icon, label, color } = statuses[item.status]
  useEffect(() => {
    if (active) marker.current?.openPopup()
    else marker.current?.closePopup()
  }, [active])
  return (
    <Marker ref={marker} zIndexOffset={active ? 1000 : 0} position={item.currentLocation} icon={icon}
      title={item.reference + " · " + label}
      eventHandlers={{ popupopen: () => select(item.id), popupclose: () => { if (active) select(null) } }}>
      {createPortal(
        <span data-pin="" data-active={active} className="flex size-9 items-center justify-center rounded-full border-2 border-background text-background shadow-sm"
          style={{ backgroundColor: color }}>
          <Icon size={19} strokeWidth={2.5} />
          {!active && <span data-reference="">{item.reference}</span>}
        </span>, element)}
      <Popup>
        <Summary item={item} />
        {!demo && <Link className="mt-2 block underline" href={"/shipments/" + item.id}>View details</Link>}
      </Popup>
    </Marker>
  )
}

function Viewport({ items }: { items: MapShipment[] }) {
  const map = useMap()
  const points = items.flatMap(item => [item.origin, item.destination]).map<LatLngTuple>(p => [p.lat, p.lng])
  const bounds = JSON.stringify(points)
  useEffect(() => {
    const fit = () => map.fitBounds(JSON.parse(bounds), { paddingTopLeft: [65, 112], paddingBottomRight: [65, 64], maxZoom: 10, animate: false })
    fit()
    const observer = new ResizeObserver(() => { map.invalidateSize(); fit() })
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [bounds, map])
  return <Button data-fit="" size="sm" variant="outline"
    onClick={() => map.fitBounds(points, { paddingTopLeft: [65, 112], paddingBottomRight: [65, 64], maxZoom: 10, animate: false })}>
    <Maximize />Fit routes
  </Button>
}

export default function ShipmentMap({ shipments, demo = false }: { shipments: MapShipment[]; demo?: boolean }) {
  const canvas = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [street, setStreet] = useState(false)
  useEffect(() => {
    if (!expanded) return
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false)
    }
    document.addEventListener("keydown", close)
    return () => document.removeEventListener("keydown", close)
  }, [expanded])
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<string>("all")
  const [selected, select] = useState<string | null>(null)
  const [tileError, setTileError] = useState(false)
  const matches = shipments.filter(item =>
    [item.reference, item.origin.name, item.destination.name].some(value =>
      value.toLowerCase().includes(query.trim().toLowerCase())))
  const items = matches.filter(item => filter === "all" || filter === item.status)
  const active = items.find(item => item.id === selected)
  return (
    <div data-panel="" data-expanded={expanded}>
      <div data-filters="">
        <label data-search="">
          <Search size={16} />
          <input type="search" placeholder="Search ID or city" aria-label="Search ID or city"
            value={query} onChange={event => { setQuery(event.target.value); select(null) }} />
        </label>
        {["all", ...Object.keys(statuses)].map(key => {
          const status = statuses[key as keyof typeof statuses]
          return <Button key={key} size="sm" aria-pressed={key === filter}
            variant={key === filter ? "default" : "ghost"} onClick={() => { select(null); setFilter(key) }}>
            {status && <status.Icon size={15} color={status.color} />}<span data-name="">{status ? status.label : "All"}</span> <span>{matches.filter(s => key === "all" || s.status === key).length}</span>
          </Button>
        })}
      </div>
      {!items.length ? <div role="status" className="p-8 text-center text-sm">
        {shipments.length ? <>No matching shipments. <Button variant="outline" onClick={() => { setQuery(""); setFilter("all") }}>Clear filters</Button></> : "Create a shipment to see its location here."}
      </div> :
      <div data-layout="">
        <div data-list="">
          <div data-heading="">Shipments <span>{items.length}</span></div>
          {items.map(item => <button key={item.id} aria-pressed={selected === item.id}
            className="block w-full cursor-pointer p-4 text-left hover:bg-muted focus-visible:outline-offset-[-3px] aria-pressed:bg-muted"
            onClick={() => {
              select(item.id === selected ? null : item.id)
              if (item.id !== selected) canvas.current?.scrollIntoView({ block: "nearest" })
            }}>
            <Summary item={item} />
          </button>)}
        </div>
        <div ref={canvas} data-canvas="" data-street={street}>
          <div data-tools="">
            <Button aria-label={street ? "Use grayscale map" : "Use street colors"} title="Toggle street colors"
              aria-pressed={street} onClick={() => setStreet(!street)}><Layers /></Button>
            <Button aria-label={expanded ? "Exit expanded map" : "Expand map"} title={expanded ? "Exit expanded map" : "Expand map"}
              onClick={() => setExpanded(!expanded)}>{expanded ? <Shrink /> : <Expand />}</Button>
          </div>
          {tileError && <div role="alert" className="absolute inset-x-0 bottom-6 z-[600] bg-background p-2 text-center text-sm">
            Map tiles unavailable. Check your connection and reload.
          </div>}
          <MapContainer data-map=""
            zoomSnap={0.25} center={[42,-76]} zoom={6} fadeAnimation={false}>
            <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              eventHandlers={{ tileerror: () => setTileError(true), tileload: () => setTileError(false) }} />
            <Viewport items={active ? [active] : items} />
            {!active && items.map(item => (
              <Polyline key={item.id} positions={[item.origin, item.destination]} interactive={false}
                pathOptions={{ color: "var(--primary)", opacity: .55, dashArray: "3 6", weight: 2.5 }} />
            ))}
            {active && <>
              <Polyline positions={[active.origin, active.currentLocation]} pathOptions={{ color: statuses[active.status].color, weight: 4 }} />
              <Polyline positions={[active.currentLocation, active.destination]} pathOptions={{ color: "var(--primary)", dashArray: "5 6", weight: 2 }} />
              {[active.origin, active.destination].map(point => <CircleMarker key={point.name} center={point} radius={6}
                pathOptions={{ color: "var(--primary)", fillColor: "var(--background)", fillOpacity: 1 }}>
                <Tooltip permanent direction="bottom" offset={[0, 9]}>{point.name}</Tooltip>
              </CircleMarker>)}
            </>}
            {items.map(item => <Pin key={item.id} item={item} active={selected === item.id} select={select} demo={demo} />)}
          </MapContainer>
        </div>
      </div>}
    </div>
  )
}
