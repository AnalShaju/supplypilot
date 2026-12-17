/**
 * Browser-side helper for calling our own /api routes. Unwraps `{ data }` and `{ data, meta }`
 * and turns every failure into an ApiClientError (code, message and field errors from the API).
 */
import { ApiClientError } from "@/lib/shipments/errors";
import type { ApiError, ListMeta } from "@/types/shipment";

interface Options {
  method?: "GET" | "POST";
  body?: unknown;
  headers?: Record<string, string>;
}

export async function apiRequest<T>(
  path: string,
  { method = "GET", body, headers = {} }: Options = {},
): Promise<{ data: T; meta?: ListMeta }> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      cache: "no-store",
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError("INTERNAL", "Could not reach the server. Check your connection.");
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new ApiClientError("INTERNAL", "The server sent an unexpected response.");
  }
  if (!response.ok) {
    const error = (json as Partial<ApiError>)?.error;
    if (error?.code && error.message) throw ApiClientError.fromBody(json as ApiError);
    throw new ApiClientError("INTERNAL", "Something went wrong. Try again.");
  }
  return json as { data: T; meta?: ListMeta };
}

/** `?a=1&b=x,y`: skips undefined and empty values, joins arrays with commas. */
export function toQuery(params: Record<string, string | number | string[] | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    const text = Array.isArray(value) ? value.join(",") : String(value);
    if (text !== "") search.set(key, text);
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
