import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { divIcon, latLngBounds, type LatLngBoundsLiteral, type Map as LeafletMap, type Marker as LeafletMarker } from "leaflet"
import { MapContainer, Marker, Popup, TileLayer, Polyline, CircleMarker, Tooltip, useMap } from "react-leaflet"
import { Expand, Shrink, Layers, Search, Maximize } from "lucide-react"
import { useMapTheme } from "./map-theme"
import { EtaText } from "@/components/shared/eta-text"
import { statuses } from "./status"
import type { Shipment } from "@/types/shipment"
export type MapShipment = Pick<Shipment, "id" | "reference" | "status" | "currentLocation" | "origin" | "destination" | "progress" | "eta">
import Link from "next/link"
import { Button } from "@/components/ui/button"
import "leaflet/dist/leaflet.css"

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
        ETA <EtaText eta={item.eta} />
      </span>}
      <span data-progress=""><span><span style={{width: Math.round(item.progress * 100) + "%", background: color}} /></span>{Math.round(item.progress * 100)}%</span>
    </span>
  )
}

function Pin({ item, active, select }: {
  item: MapShipment; active: boolean; select: React.Dispatch<React.SetStateAction<string | null>>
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
      eventHandlers={{ popupopen: () => select(item.id), popupclose: () => select(current => current === item.id ? null : current) }}>
      {createPortal(
        <span data-pin="" data-active={active} className="flex size-9 items-center justify-center rounded-full border-2 border-background text-background shadow-sm"
          style={{ backgroundColor: color }}>
          <Icon size={19} strokeWidth={2.5} />
          {!active && <span data-reference="">{item.reference}</span>}
        </span>, element)}
      <Popup maxWidth={230} maxHeight={140}>
        <Summary item={item} />
        <Link data-details="" href={"/shipments/" + item.id}>View details</Link>
      </Popup>
    </Marker>
  )
}

function shipmentBounds(items: MapShipment[]): LatLngBoundsLiteral {
  const bounds = latLngBounds(
    items.flatMap(item => [item.origin, item.destination, item.currentLocation]),
  )
  const sw = bounds.getSouthWest()
  const ne = bounds.getNorthEast()
  return [[sw.lat, sw.lng], [ne.lat, ne.lng]]
}

function fitShipmentBounds(map: LeafletMap, bounds: LatLngBoundsLiteral) {
  const container = map.getContainer()
  if (!container.clientWidth || !container.clientHeight) return
  map.invalidateSize({ animate: false, pan: false })
  const { x: width, y: height } = map.getSize()
  const horizontal = Math.min(48, Math.floor(width * 0.12))
  const vertical = Math.min(66, Math.floor(height * 0.20))
  map.fitBounds(bounds, {
    paddingTopLeft: [horizontal, vertical],
    paddingBottomRight: [horizontal, vertical],
    maxZoom: 10,
    animate: false,
  })
}

function Viewport({ items, visibleItems, clearSelection }: {
  items: MapShipment[]
  visibleItems: MapShipment[]
  clearSelection: () => void
}) {
  const map = useMap()
  // Only refit when the geographic extent changes, not on every simulated movement.
  const bounds = JSON.stringify(shipmentBounds(items))

  useEffect(() => {
    let frame = 0
    const fit = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => fitShipmentBounds(map, JSON.parse(bounds)))
    }
    const observer = new ResizeObserver(fit)
    observer.observe(map.getContainer())
    fit()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [bounds, map])

  return (
    <Button data-fit="" size="sm" variant="outline" onClick={() => {
      clearSelection()
      fitShipmentBounds(map, shipmentBounds(visibleItems))
    }}>
      <Maximize />Fit routes
    </Button>
  )
}

export default function ShipmentMap({ shipments }: { shipments: MapShipment[] }) {
  const [expanded, setExpanded] = useState(false)
  const theme = useMapTheme()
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
  const [tileErrors, setTileErrors] = useState(0)
  const [tileAttempt, setTileAttempt] = useState(0)
  const matches = shipments.filter(item =>
    [item.reference, item.origin.name, item.destination.name].some(value =>
      value.toLowerCase().includes(query.trim().toLowerCase())))
  const items = matches.filter(item => filter === "all" || filter === item.status)
  const active = items.find(item => item.id === selected)
  return (
    <div className={theme.className} data-panel="" data-expanded={expanded && items.length > 0}>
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
        {shipments.length ? <>No matching shipments. <Button variant="outline" onClick={() => { setQuery(""); setFilter("all") }}>Clear filters</Button></> : <>No shipments to track. <Link className="underline" href="/shipments/new">Create a shipment</Link> to see it on the map.</>}
      </div> :
      <div data-layout="">
        <div data-list="">
          <div data-heading="">Shipments <span>{items.length}</span></div>
          {items.map(item => <button key={item.id} aria-pressed={selected === item.id}
            className="block w-full cursor-pointer p-4 text-left hover:bg-muted focus-visible:outline-offset-[-3px] aria-pressed:bg-muted"
            onClick={() => {
              select(current => current === item.id ? null : item.id)
            }}>
            <Summary item={item} />
          </button>)}
        </div>
        <div data-canvas="" data-street={street}>
          <div data-tools="">
            {!street && theme.control}
            <Button aria-label={street ? "Use grayscale map" : "Use street colors"} title="Toggle street colors"
              aria-pressed={street} onClick={() => setStreet(!street)}><Layers /></Button>
            <Button aria-label={expanded ? "Exit expanded map" : "Expand map"} title={expanded ? "Exit expanded map" : "Expand map"}
              onClick={() => setExpanded(!expanded)}>{expanded ? <Shrink /> : <Expand />}</Button>
          </div>
          {tileErrors > 0 && <div data-tile-notice="" role="status">
            Some map tiles could not load. Shipment markers are still available.
            <Button variant="outline" size="sm" onClick={() => {
              setTileErrors(0)
              setTileAttempt(value => value + 1)
            }}>Retry tiles</Button>
          </div>}
          <MapContainer data-map=""
            zoomSnap={0.25} center={[42,-76]} zoom={6} fadeAnimation={false}>
            <TileLayer key={tileAttempt} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              eventHandlers={{ tileerror: () => setTileErrors(value => value + 1) }} />
            <Viewport items={active ? [active] : items} visibleItems={items} clearSelection={() => select(null)} />
            {!active && items.map(item => (
              <Polyline key={item.id} positions={[item.origin, item.destination]} interactive={false}
                pathOptions={{ color: "var(--route-ink)", opacity: .55, dashArray: "3 6", weight: 2.5 }} />
            ))}
            {active && <>
              <Polyline positions={[active.origin, active.currentLocation]} pathOptions={{ color: statuses[active.status].color, weight: 4 }} />
              <Polyline positions={[active.currentLocation, active.destination]} pathOptions={{ color: "var(--route-ink)", dashArray: "5 6", weight: 2 }} />
              {[active.origin, active.destination].map(point => <CircleMarker key={point.name} center={point} radius={6}
                pathOptions={{ color: "var(--route-ink)", fillColor: "var(--background)", fillOpacity: 1 }}>
                <Tooltip permanent direction="bottom" offset={[0, 9]}>{point.name}</Tooltip>
              </CircleMarker>)}
            </>}
            {items.map(item => <Pin key={item.id} item={item} active={selected === item.id} select={select} />)}
          </MapContainer>
        </div>
      </div>}
    </div>
  )
}
