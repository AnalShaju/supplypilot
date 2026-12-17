import { HISTORY_DAYS, type ConsumptionDay } from "@/lib/inventory/forecast";

const DAY = 86_400_000;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Small deterministic random generator (mulberry32). */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Thirty days of daily consumption ending yesterday (UTC). Deterministic per branch and product:
 * a base of 20 to 80 cases a day, quieter weekends and about 15% noise.
 */
export function buildConsumption(branchId: string, productId: string, now: Date): ConsumptionDay[] {
  const seed = hash(`${branchId}:${productId}`);
  const random = rng(seed);
  const base = 20 + (seed % 61);
  const today = Math.floor(now.getTime() / DAY) * DAY;

  return Array.from({ length: HISTORY_DAYS }, (_, i) => {
    const t = today - (HISTORY_DAYS - i) * DAY;
    const weekday = new Date(t).getUTCDay();
    const factor = weekday === 0 ? 0.3 : weekday === 6 ? 0.6 : 1.1;
    const quantity = Math.max(0, Math.round(base * factor * (0.85 + random() * 0.3)));
    return { date: new Date(t).toISOString().slice(0, 10), quantity };
  });
}

/** Healthy baseline: 15 to 30 days of cover, so the pair is `ok`. */
export const baselineCoverDays = (branchId: string, productId: string) =>
  15 + (hash(`${branchId}:${productId}`) % 16);

/** Fixed demo scenario. Cover is in days of average demand. */
export const SCENARIO = {
  critical: { branchId: "buffalo", productId: "copy-a4", coverDays: 1.2 }, // about 29 h
  high: { branchId: "akron", productId: "cardstock", coverDays: 4 }, // 96 h
  watch: { branchId: "nashua", productId: "envelopes", coverDays: 10 }, // 240 h
  /** One restock in transit arrives about 2 h before stock would run out; a delay of 3 h or more causes a shortage. */
  delaySensitive: { branchId: "utica", productId: "copy-letter" },
} as const;

/** The scenario shipment arrives this many hours before stock would run out. */
export const SCENARIO_MARGIN_HOURS = 2;
