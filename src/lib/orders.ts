import "server-only";

import type Stripe from "stripe";

import { CURRENCY, platformFee } from "@/lib/payments";
import { findSellerByAccount } from "@/lib/sellers";
import type { Order } from "@/lib/supabase";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { isUuid, normalizeEmail } from "@/lib/validation";

export async function findOrder(sessionId: string): Promise<Order | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .select("*")
    .eq("stripe_checkout_session_id", sessionId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Two buyers can pay for one item if both had checkout open. The first order
 * keeps it, and any later one is marked so the seller knows to refund it.
 */
async function flagIfAlreadySold(order: Order): Promise<Order> {
  if (!order.listing_id || order.status !== "paid") return order;
  const orders = getSupabaseAdmin().from("orders");
  const first = await orders
    .select("id")
    .eq("listing_id", order.listing_id)
    .eq("status", "paid")
    .order("created_at")
    .order("id")
    .limit(1)
    .single();
  if (first.error) throw first.error;
  if (first.data.id === order.id) return order;

  console.warn(`Order ${order.id} paid for an item that was already sold.`);
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .update({ status: "refund_needed" })
    .eq("id", order.id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Records a paid session and marks its listing as sold. The webhook and the
 * confirmation page both call this, in any order and any number of times.
 *
 * `accountId` must come from Stripe (the event's account, or the account the
 * session was read from). Sellers control their own Stripe accounts and can
 * put any metadata on a session, so a session only counts for a listing that
 * belongs to the seller who owns that account.
 */
export async function fulfillCheckout(
  session: Stripe.Checkout.Session,
  accountId: string,
): Promise<Order | null> {
  const listingId = session.metadata?.listing_id;
  if (session.payment_status !== "paid" || !isUuid(listingId)) return null;

  const supabase = getSupabaseAdmin();
  const [seller, listing] = await Promise.all([
    findSellerByAccount(accountId),
    supabase
      .from("listings")
      .select("id, seller_email")
      .eq("id", listingId)
      .maybeSingle(),
  ]);
  if (listing.error) throw listing.error;
  if (!seller) return null;
  if (
    listing.data &&
    normalizeEmail(listing.data.seller_email) !== seller.email
  ) {
    console.warn(`Ignored session ${session.id}: not this seller's listing.`);
    return null;
  }

  const amount = session.amount_total ?? 0;
  const { error: orderError } = await supabase.from("orders").upsert(
    {
      // The listing can be deleted while the buyer is paying.
      listing_id: listing.data?.id ?? null,
      buyer_email: session.customer_details?.email ?? null,
      seller_email: seller.email,
      seller_stripe_account_id: accountId,
      amount_total: amount,
      platform_fee_amount: platformFee(amount),
      currency: session.currency ?? CURRENCY,
      stripe_checkout_session_id: session.id,
      stripe_payment_intent_id:
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : (session.payment_intent?.id ?? null),
      status: "paid",
    },
    { onConflict: "stripe_checkout_session_id", ignoreDuplicates: true },
  );
  if (orderError) throw orderError;

  if (listing.data) {
    const { error } = await supabase
      .from("listings")
      .update({ status: "sold", sold_at: new Date().toISOString() })
      .eq("id", listing.data.id)
      // Keeps the original sale time when an event is delivered again.
      .neq("status", "sold");
    if (error) throw error;
  }

  const order = await findOrder(session.id);
  return order && flagIfAlreadySold(order);
}
