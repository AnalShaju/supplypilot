"use client";
import "leaflet/dist/leaflet.css";
import {MapContainer,TileLayer,Marker,Popup,Polyline} from "react-leaflet";
import {divIcon,latLngBounds} from "leaflet";
import Link from "next/link";
import type {Shipment} from "@/types/shipment";
import {statuses,StatusBadge} from "@/components/shared/status-badge";
import {EtaText} from "@/components/shared/eta-text";
import {renderToStaticMarkup} from "react-dom/server";
export default function MapCanvas({items,route=false}:{items:Shipment[];route?:boolean}){
 const stops=items.flatMap(s=>route?[s.origin,s.destination]:[s.currentLocation]);
 const bounds=latLngBounds(stops.map(p=>[p.lat,p.lng]));
 return <MapContainer bounds={bounds} boundsOptions={{padding:[30,30],maxZoom:10}} scrollWheelZoom={false} style={{height:route?270:490,width:"100%",zIndex:0}}><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'/>{items.map(s=>{const Icon=statuses[s.status].icon;return <Marker key={s.id} position={[s.currentLocation.lat,s.currentLocation.lng]} title={s.reference} icon={divIcon({className:"",html:renderToStaticMarkup(<span className={"map-pin "+statuses[s.status].style}><Icon size={18}/></span>),iconSize:[32,32],iconAnchor:[16,16]})}><Popup><b>{s.reference}</b><p>{s.origin.name} → {s.destination.name}</p><StatusBadge status={s.status}/><p>ETA <EtaText eta={s.eta}/></p><Link href={"/shipments/"+s.id}>Shipment details</Link></Popup></Marker>})}{route&&items.map(s=><Polyline key={s.id} positions={[[s.origin.lat,s.origin.lng],[s.destination.lat,s.destination.lng]]} pathOptions={{color:"#525252",weight:2,dashArray:"5 6"}}/>)}</MapContainer>
}