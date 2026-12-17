"use client"

import { Suspense } from "react"
import { useParams } from "next/navigation"
import ShipmentDetail from "@/components/shipment-detail/shipment-detail"

export default function ShipmentPage() {
  return <Suspense fallback={<p>Loading shipment…</p>}><Details /></Suspense>
}

function Details() {
  const { id } = useParams<{ id: string }>()
  return <ShipmentDetail key={id} id={id} />
}
