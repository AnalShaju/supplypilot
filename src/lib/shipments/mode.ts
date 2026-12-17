/** Use the team API when Supabase is configured, otherwise use this tab's demo data. */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const liveShipmentData = Boolean(
  url && key && url !== "https://your-project-ref.supabase.co" && key !== "your-anon-key",
);

export const SHIPMENT_CHANGED = "supplypilot:shipments-changed";
