import { ApiClientError } from "@/lib/shipments/errors";

/** Logs the real Supabase message on the server and hides it from the client. */
export function dbError(action: string, error: { message: string; code?: string }): never {
  // Upstream errors can be whole HTML pages (e.g. a WAF block): keep the log short.
  console.error(`[db] ${action} failed:`, error.code ?? "", error.message.slice(0, 200));
  throw new ApiClientError("INTERNAL", "Something went wrong. Try again.");
}
