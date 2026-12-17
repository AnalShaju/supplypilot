import { liveShipmentData } from "@/lib/shipments/mode";

/**
 * Where the data layer reads from. Default: the real API (Supabase through /api/*).
 * Fixtures (in-memory demo data, per browser tab, nothing saved) are used when
 * NEXT_PUBLIC_DATA_SOURCE=fixtures, or when Supabase is not configured (see shipments/mode.ts),
 * so teammates can run the UI without keys. Inlined at build time.
 */
export const USE_FIXTURES = process.env.NEXT_PUBLIC_DATA_SOURCE === "fixtures" || !liveShipmentData;
