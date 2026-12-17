"use client"

import { useEffect } from "react"
import { toast } from "sonner"
import { Toaster } from "@/components/ui/sonner"

let createdId: string | undefined

export function markCreated(id: string) {
  createdId = id
}

export function CreationNotice({ id, reference }: { id: string; reference: string }) {
  useEffect(() => {
    if (createdId !== id) return
    createdId = undefined
    toast.success("Shipment " + reference + " created")
  }, [id, reference])
  return <Toaster theme="light" position="top-center" />
}
