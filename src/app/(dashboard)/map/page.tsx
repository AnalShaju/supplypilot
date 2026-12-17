"use client"

import styles from "@/components/map/map.module.css"
import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton"

const DemoMap = dynamic(() => import("@/components/map/demo-map"), {
  ssr: false,
  loading: () => <Skeleton className={styles.loading} aria-label="Loading shipment map" />,
})

export default function MapPage() {
  return <section className={styles.screen}><DemoMap /></section>
}
