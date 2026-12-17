import { timingSafeEqual } from "node:crypto";
import { ApiClientError } from "@/lib/shipments/errors";

/** Header the simulator pages send; see `src/lib/simulator/access.ts`. */
export const SIMULATOR_KEY_HEADER = "x-simulator-key";

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Protects every simulator endpoint (seed, tick, delay, reset, inventory-seed, demand-spike):
 * they can wipe or rewrite demo data, so a request needs the access code in SIMULATOR_KEY.
 * Local development without a code stays open. In production an unset code closes the
 * simulator completely rather than leaving it open by mistake.
 * Ordinary user actions (creating a shipment, approving a restock) are not guarded.
 */
export function requireSimulatorAccess(request: Request): void {
  const expected = process.env.SIMULATOR_KEY;
  if (!expected) {
    if (process.env.NODE_ENV === "production") {
      console.error("[guard] SIMULATOR_KEY is not set: simulator endpoints are closed.");
      throw new ApiClientError("UNAUTHORIZED", "The simulator is not available on this server.");
    }
    return;
  }
  const given = request.headers.get(SIMULATOR_KEY_HEADER) ?? "";
  if (!same(given, expected)) {
    throw new ApiClientError("UNAUTHORIZED", "Enter the simulator access code to use this.");
  }
}
