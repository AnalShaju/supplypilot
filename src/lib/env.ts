import { z } from "zod";

/**
 * Public env vars are validated lazily so that `next build` works without a
 * .env.local file. Call getPublicEnv() where Supabase is actually needed.
 * Note: NEXT_PUBLIC_* must be referenced literally so Next.js can inline them.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
});

export function getPublicEnv() {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!parsed.success) {
    throw new Error(
      "Missing or invalid Supabase env vars. Copy .env.example to .env.local and fill in the values.",
    );
  }
  return parsed.data;
}

/**
 * Server-only secret. Never prefix with NEXT_PUBLIC_ and never import this
 * from client code. The error message never includes the value.
 */
export function getServiceRoleKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY. Set it in .env.local (server only).");
  }
  return key;
}
