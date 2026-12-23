import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { ConfigError } from "@/lib/config-error";
import type { Database } from "@/lib/supabase";

let client: SupabaseClient<Database> | null = null;

/**
 * Uses the secret key, which bypasses Row Level Security. Payment tables are
 * closed to the public key, so `sellers` and `orders` are only used through this.
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !secretKey) {
    throw new ConfigError(
      "Payments are not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.",
    );
  }
  client = createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
