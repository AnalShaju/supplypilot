"use client"

import { useState, useTransition, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Package, Route } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { DEMO_BRANCHES, DEMO_CARGO } from "@/lib/simulator/demo-data"
import { createShipmentInputSchema } from "@/lib/shipments/schemas"
import { ApiClientError, createShipment } from "@/lib/shipments/client"
import { liveShipmentData } from "@/lib/shipments/mode"
import { markCreated } from "./creation-notice"
import styles from "./form.module.css"

export default function ShipmentForm() {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSaving] = useState(false)
  const [redirecting, startTransition] = useTransition()
  const saving = submitting || redirecting

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const branch = (key: string) => DEMO_BRANCHES.find(place => place.name === fields.get(key))
    const parsed = createShipmentInputSchema.safeParse({
      cargo: fields.get("cargo"),
      quantityCases: Number(fields.get("quantityCases")),
      origin: branch("origin"),
      destination: branch("destination"),
    })
    if (!parsed.success) {
      const messages: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0])
        messages[field] ??= issue.message
      }
      if (!branch("origin")) messages.origin = "Choose the origin branch"
      if (!branch("destination")) messages.destination = "Choose the destination branch"
      setErrors(messages)
      form.querySelector<HTMLElement>('[name="' + Object.keys(messages)[0] + '"]')?.focus()
      return
    }
    setErrors({})
    setSaving(true)
    try {
      const shipment = await createShipment(parsed.data)
      markCreated(shipment.id)
      form.reset()
      startTransition(() => router.replace("/shipments/" + shipment.id))
      setSaving(false)
    } catch (error) {
      setErrors(error instanceof ApiClientError
        ? { ...error.fields, form: error.message }
        : { form: "Could not create shipment. Please try again." })
      setSaving(false)
    }
  }

  function field(name: string) {
    return {
      id: name, name, required: true,
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? name + "-error" : undefined,
    }
  }
  function message(name: string) {
    return errors[name] && <small role="alert" id={name + "-error"}>{errors[name]}</small>
  }

  return <main className={styles.page}>
    <Link href="/map"><ArrowLeft size={16} />Shipment map</Link>
    <h1>New shipment</h1>
    <p>{liveShipmentData ? "Choose the cargo and delivery branches." : "Demo shipments are saved in this browser tab."}</p>
    <form onSubmit={submit} noValidate aria-busy={saving}>
      <fieldset disabled={saving}>
        <legend><Package size={18} />Cargo</legend>
        <div className={styles.row}>
          <label>Cargo description
            <Input {...field("cargo")} list="cargo-options" placeholder="e.g. Copy paper, A4" />
            <datalist id="cargo-options">{DEMO_CARGO.map(value => <option key={value} value={value} />)}</datalist>
            {message("cargo")}
          </label>
          <label>Quantity (cases)
            <Input {...field("quantityCases")} type="number" min={1} max={10000} step={1} placeholder="1–10,000" />
            {message("quantityCases")}
          </label>
        </div>
      </fieldset>
      <fieldset disabled={saving}>
        <legend><Route size={18} />Route</legend>
        <div className={styles.row}>
          {(["origin", "destination"] as const).map(key => <label key={key}>
            {key === "origin" ? "Origin" : "Destination"}
            <select {...field(key)} defaultValue="">
              <option value="">Choose a branch</option>
              {DEMO_BRANCHES.map(place => <option key={place.name}>{place.name}</option>)}
            </select>
            {message(key)}
          </label>)}
        </div>
      </fieldset>
      {message("form")}
      <span className="sr-only" role="status">{saving ? "Creating shipment…" : ""}</span>
      <footer>
        <Link href="/map">Cancel</Link>
        <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create shipment"}</Button>
      </footer>
    </form>
  </main>
}
