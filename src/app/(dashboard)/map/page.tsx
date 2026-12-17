"use client"

import styles from "@/components/map/map.module.css"
import { MapPinned } from "lucide-react"
import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton"

const DemoMap = dynamic(() => import("@/components/map/demo-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-[75dvh]" aria-label="Loading shipment map" />,
})

export default function MapPage() {
  return (
    <section className={styles.screen}>
      <header><MapPinned size={19} /><h1>Shipment map</h1></header>
      <DemoMap />
    </section>
  )
}

