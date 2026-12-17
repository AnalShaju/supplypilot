"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPinned, Pause, Play } from "lucide-react";
import { useAllShipments } from "@/hooks/shipments";
import { liveShipmentData } from "@/lib/shipments/mode";
import { simulator } from "@/lib/shipments/client";
import { Button } from "@/components/ui/button";
import { DataState } from "@/components/shared/data-state";
import ShipmentMap from "./shipment-map";

export default function DemoMap() {
  const shipments = useAllShipments();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const ticking = useRef(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(async () => {
      if (ticking.current) return;
      ticking.current = true;
      try {
        await simulator.tick();
      } catch (reason) {
          setError(reason instanceof Error ? reason.message : "Could not advance demo shipments.");
          setRunning(false);
      } finally {
        ticking.current = false;
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [running]);

  return <>
    <header data-toolbar="">
      <div data-title="">
        <MapPinned size={21} />
        <h1>Shipment map</h1>
        <span data-playback="">{liveShipmentData ? "Connected data" : "Demo data"}</span>
      </div>
      <div data-switch="">
        <Link href="/shipments/new">New shipment</Link>
        <Link href="/simulator" data-secondary="">Run simulator</Link>
        {!liveShipmentData && <Button variant="outline" aria-pressed={running} onClick={() => {
          setError("");
          setRunning(value => !value);
        }}>
          {running ? <Pause /> : <Play />}{running ? "Pause movement" : "Preview movement"}
        </Button>}
      </div>
    </header>
    {error && <div className="col-span-full text-sm text-destructive" role="alert">{error}</div>}
    {shipments.data ? <ShipmentMap shipments={shipments.data} />
      : <div className="col-span-full"><DataState {...shipments} /></div>}
  </>;
}
