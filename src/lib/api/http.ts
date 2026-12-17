import { connection } from "next/server";
import { ApiClientError } from "@/lib/shipments/errors";
import type { ApiError, ErrorCode, ListMeta } from "@/types/shipment";

/**
 * Response helpers for route handlers (TASKS.md section 5):
 * success `{ data }` (lists add `meta`), failure `{ error: { code, message, fields? } }`.
 */
const HEADERS = { "Cache-Control": "no-store" };

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL: 500,
};

export const ok = <T>(data: T, status = 200) =>
  Response.json({ data }, { status, headers: HEADERS });

export const okList = <T>(data: T[], meta: ListMeta) =>
  Response.json({ data, meta }, { headers: HEADERS });

export function fail(
  code: ErrorCode,
  message: string,
  fields?: Record<string, string>,
): Response {
  const body: ApiError = { error: { code, message, ...(fields ? { fields } : {}) } };
  return Response.json(body, { status: STATUS[code], headers: HEADERS });
}

/**
 * Wraps a handler: opts out of build-time prerendering (with cacheComponents a
 * GET that touches no request data would otherwise be frozen at build), and
 * turns thrown ApiClientErrors into the error envelope. Anything else becomes
 * a generic INTERNAL error; details go to the server log only.
 */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    await connection();
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiClientError) {
        return fail(error.code, error.message, error.fields);
      }
      console.error("[api] unhandled error:", error instanceof Error ? error.message : error);
      return fail("INTERNAL", "Something went wrong. Try again.");
    }
  };
}

/** Parses a JSON request body; a missing or malformed body is a validation error. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiClientError("VALIDATION_ERROR", "Request body must be valid JSON");
  }
}

/** Like readJson, but an empty body means `{}` (for endpoints whose body is optional). */
export async function readOptionalJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiClientError("VALIDATION_ERROR", "Request body must be valid JSON");
  }
}
