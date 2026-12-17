"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, Plus, RotateCcw, StepForward, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { simulator } from "@/lib/shipments/client";
import { useShipmentStats, useAllShipments } from "@/hooks/shipments";
import { liveShipmentData } from "@/lib/shipments/mode";

export default function SimulatorControls() {
  const { data: stats, error: statsError, refetch: retryStats } = useShipmentStats();
  const { data: shipments, error: shipmentsError, refetch: retryShipments } = useAllShipments();
  const eligible = (shipments ?? []).filter(shipment => shipment.status === "in_transit" || shipment.status === "delayed");
  const [count, setCount] = useState("8");
  const [minutes, setMinutes] = useState("60");
  const [target, setTarget] = useState("");
  const targetUnavailable = Boolean(target && !eligible.some(shipment => shipment.id === target));
  const [automatic, setAutomatic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [result, setResult] = useState("Ready to simulate shipment movement.");
  const [error, setError] = useState("");
  const locked = useRef(false);

  const run = useCallback(async (action: () => Promise<string>) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      setResult(await action());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The operation failed. Try again.");
      setAutomatic(false);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }, []);

  const tick = useCallback(() => run(async () => {
    const change = await simulator.tick();
    return "Updated " + change.updated + " shipments, " + change.delayed + " delayed, " + change.delivered + " delivered.";
  }), [run]);

  useEffect(() => {
    if (!automatic) return;
    const timer = window.setInterval(() => void tick(), 3000);
    return () => window.clearInterval(timer);
  }, [automatic, tick]);

  return <main className="grid min-w-0 gap-6">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
      <div>
        <h1 className="text-3xl font-medium tracking-tight">Shipment simulator</h1>
        <p className="mt-2 text-sm text-muted-foreground">Generate shipments, advance routes, and test delivery delays.</p>
      </div>
      <Link className="pilot-secondary" href="/map">View map</Link>
    </header>
    {statsError ? <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border p-4">
      <p>Could not load shipment totals.</p>
      <Button variant="outline" onClick={() => void retryStats()}>Retry totals</Button>
    </div> : !stats ? <div role="status" aria-label="Loading shipment totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {["total", "active", "delayed", "delivered"].map(key => <Skeleton key={key} className="h-24" />)}
    </div> : <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[
        ["Total shipments", stats.total],
        ["Active", stats.active],
        ["Delayed", stats.byStatus.delayed],
        ["Delivered", stats.byStatus.delivered],
      ].map(([label, value]) => <div key={label} className="rounded-lg border p-4">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="mt-2 text-2xl font-semibold tabular-nums">{value}</dd>
      </div>)}
    </dl>}
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="min-w-0 space-y-4 rounded-lg border p-5">
        <h2 className="font-semibold">Generate shipments</h2>
        <p className="text-sm text-muted-foreground">Create pending shipments between the demo branches.</p>
        <form className="flex flex-wrap items-end gap-3" onSubmit={event => {
          event.preventDefault();
          void run(async () => {
            const { created } = await simulator.seed(Number(count));
            return "Created " + created + " shipments.";
          });
        }}>
          <label className="grid min-w-28 flex-1 gap-2 text-sm">
            Number of shipments
            <Input type="number" min={1} max={20} step={1} required value={count} onChange={e => setCount(e.target.value)} />
          </label>
          <Button type="submit" disabled={busy || automatic}><Plus size={16} /> Seed shipments</Button>
        </form>
      </section>
      <section className="min-w-0 space-y-4 rounded-lg border p-5">
        <h2 className="font-semibold">Advance routes</h2>
        <p className="text-sm text-muted-foreground">Move active shipments one step or run a tick every three seconds while this page is open.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy || automatic} onClick={() => void tick()}><StepForward /> One tick</Button>
          <Button aria-pressed={automatic} disabled={busy && !automatic} onClick={() => setAutomatic(value => !value)}>
            {automatic ? <Pause /> : <Play />} {automatic ? "Stop auto-run" : "Start auto-run"}
          </Button>
        </div>
      </section>
      <section className="min-w-0 space-y-4 rounded-lg border p-5">
        <h2 className="font-semibold">Inject a delay</h2>
        {shipmentsError ? <div role="alert" className="space-y-2 text-sm">
          <p>Could not load shipments for delays.</p>
          <Button variant="outline" onClick={() => void retryShipments()}>Retry shipments</Button>
        </div> : !shipments ? <p role="status" className="text-sm">Loading shipments…</p>
          : !eligible.length ? <p role="status" className="text-sm">No shipments are in transit or delayed. Seed shipments and run a tick to get started.</p> : null}
        <form className="grid gap-3" onSubmit={event => {
          event.preventDefault();
          if (!eligible.length || targetUnavailable || busy || automatic) return;
          void run(async () => {
            const shipment = await simulator.delay({ shipmentId: target || undefined, minutes: Number(minutes) });
            return shipment.reference + " is delayed by " + shipment.delayMinutes + " minutes in total.";
          });
        }}>
          <label className="grid gap-2 text-sm">Shipment
            <select value={target} disabled={!eligible.length} onChange={event => setTarget(event.target.value)} className="h-10 min-w-0 rounded-md border bg-background px-3">
              <option value="">Random active shipment</option>
              {targetUnavailable && <option value={target} disabled>Selected shipment unavailable</option>}
              {eligible.map(shipment => <option key={shipment.id} value={shipment.id}>{shipment.reference}</option>)}
            </select>
          </label>
          {targetUnavailable && eligible.length > 0 && <p role="status" className="text-sm">Choose another shipment to apply a delay.</p>}
          <label className="grid gap-2 text-sm">Delay (minutes)
            <Input type="number" value={minutes} min={15} max={480} step={1} required onChange={e => setMinutes(e.target.value)} />
          </label>
          <Button type="submit" variant="outline" disabled={busy || automatic || !eligible.length || targetUnavailable}><TriangleAlert /> Inject delay</Button>
        </form>
      </section>
      <section className="min-w-0 space-y-4 rounded-lg border p-5">
        <h2 className="font-semibold">Reset simulation</h2>
        <p className="text-sm text-muted-foreground">Delete all {liveShipmentData ? "connected" : "demo"} shipments and their tracking events, then seed new ones.</p>
        <Button variant="destructive" disabled={busy || automatic} onClick={() => setConfirmReset(true)}><RotateCcw /> Reset shipments</Button>
      </section>
    </div>
    <section className="space-y-2 rounded-lg border p-5">
      <h2 className="font-semibold">Last result</h2>
      <p role="status" className="text-sm">{busy ? "Updating shipments…" : result}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
    <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset all shipments?</DialogTitle>
          <DialogDescription>This deletes all shipment records and tracking events in the current data source.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button variant="destructive" onClick={() => {
            setConfirmReset(false);
            setTarget("");
            void run(async () => "Deleted " + (await simulator.reset()).deleted + " shipments.");
          }}>Confirm reset</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </main>;
}
