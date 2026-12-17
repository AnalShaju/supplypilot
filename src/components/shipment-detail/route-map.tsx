import { useEffect, useState } from "react"
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet"
import { Button } from "@/components/ui/button"
import type { Shipment } from "@/types/shipment"
import { useMapTheme } from "@/components/map/map-theme"
import { statuses } from "@/components/map/status"
import "leaflet/dist/leaflet.css"

function Fit({ shipment: { origin, destination } }: { shipment: Shipment }) {
  const map = useMap()
  useEffect(() => {
    const resize = new ResizeObserver(() => {
      map.invalidateSize()
      map.fitBounds([[origin.lat, origin.lng], [destination.lat, destination.lng]], {
        padding: [65, 55], maxZoom: 10, animate: false,
      })
    })
    resize.observe(map.getContainer())
    return () => resize.disconnect()
  }, [map, origin, destination])
  return null
}

export default function RouteMap({ shipment }: { shipment: Shipment }) {
  const { origin, destination, currentLocation, status } = shipment
  const color = statuses[status].color
  const theme = useMapTheme()
  const [tileError, setTileError] = useState(false)
  const [tileAttempt, setTileAttempt] = useState(0)
  return <div className={theme.className} data-route-map="">
    {theme.control}
    <MapContainer center={currentLocation} zoom={6} zoomSnap={0.25} scrollWheelZoom={false}>
    <Fit shipment={shipment} />
    <TileLayer key={tileAttempt} eventHandlers={{ tileerror: () => setTileError(true) }} url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
    <Polyline positions={[currentLocation, destination]} pathOptions={{ color: "var(--route-ink)", dashArray: "4 6" }} />
    <Polyline positions={[origin, currentLocation]} pathOptions={{ color, weight: 5 }} />
    {[origin, destination].map(point => <CircleMarker key={point.name} center={point} radius={6}
      pathOptions={{ color: "var(--route-ink)", fillColor: "var(--background)", fillOpacity: 1 }}>
      <Tooltip permanent direction="bottom" offset={[0, 10]}>{point.name}</Tooltip>
    </CircleMarker>)}
    <CircleMarker center={currentLocation} radius={10} pathOptions={{ color: "var(--background)", fillColor: color, fillOpacity: 1 }}>
      <Tooltip>{shipment.reference}</Tooltip>
    </CircleMarker>
  </MapContainer>
    {tileError && <div data-route-notice="" role="status">
      Map tiles could not load. Route and shipment details are still available.
      <Button variant="outline" size="sm" onClick={() => {
        setTileError(false)
        setTileAttempt(attempt => attempt + 1)
      }}>Retry tiles</Button>
    </div>}
  </div>
}
