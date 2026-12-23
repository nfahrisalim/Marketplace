import "server-only";

import { ConfigError } from "@/lib/config-error";
import { getStripe } from "@/lib/stripe";
import type { Seller } from "@/lib/supabase";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { normalizeEmail } from "@/lib/validation";

async function findSeller(
  column: "email" | "stripe_account_id",
  value: string,
): Promise<Seller | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("sellers")
    .select("*")
    .eq(column, value)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function findSellerByEmail(email: string) {
  return findSeller("email", normalizeEmail(email));
}

export function findSellerByAccount(accountId: string) {
  return findSeller("stripe_account_id", accountId);
}

/** Copies the account's current state from Stripe. Null if it is not ours. */
export async function syncSeller(accountId: string): Promise<Seller | null> {
  if (!(await findSellerByAccount(accountId))) return null;
  const account = await getStripe().accounts.retrieve(accountId);
  const { data, error } = await getSupabaseAdmin()
    .from("sellers")
    .update({
      charges_enabled: account.charges_enabled,
      details_submitted: account.details_submitted,
    })
    .eq("stripe_account_id", accountId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Reuses the seller's connected account, or creates one the first time. */
export async function connectSeller(email: string): Promise<Seller> {
  const existing = await findSellerByEmail(email);
  if (existing) {
    return (await syncSeller(existing.stripe_account_id)) ?? existing;
  }

  const account = await getStripe().accounts.create({
    // Express accounts fail in new sandboxes with a "losses collector" error.
    type: "standard",
    email,
  });
  const { error } = await getSupabaseAdmin().from("sellers").upsert(
    {
      email,
      stripe_account_id: account.id,
      charges_enabled: account.charges_enabled,
      details_submitted: account.details_submitted,
    },
    // Two requests at once must not replace the account that was saved first.
    { onConflict: "email", ignoreDuplicates: true },
  );
  if (error) throw error;

  const seller = await findSellerByEmail(email);
  if (!seller) throw new Error("The seller was not saved.");
  return seller;
}

/**
 * Finds which of these sellers can take payments. Browsing must keep working
 * when payments are not set up, so a failure only hides "Buy Now".
 */
export async function findSellersAcceptingPayments(
  emails: string[],
): Promise<Set<string>> {
  if (emails.length === 0) return new Set();
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("sellers")
      .select("email")
      .eq("charges_enabled", true)
      .in("email", [...new Set(emails.map(normalizeEmail))]);
    if (error) throw error;
    return new Set(data.map((seller) => seller.email));
  } catch (error) {
    if (!(error instanceof ConfigError)) {
      console.error("Could not check which sellers accept payments.", error);
    }
    return new Set();
  }
}
