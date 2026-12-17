import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv, getServiceRoleKey } from "@/lib/env";

/**
 * SERVER ONLY. Uses the service role key, which bypasses RLS. Use it for
 * writes in route handlers; reads that the browser could also do use
 * createReadClient(). Never import this from a client component.
 */
export function createAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient() must not run in the browser.");
  }
  return createClient(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL, getServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Anon-key client with no session: sees exactly what the browser sees (RLS, read-only). */
export function createReadClient(): SupabaseClient {
  const env = getPublicEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
