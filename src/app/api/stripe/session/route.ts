import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";

import { apiError, handleApiError } from "@/lib/api";
import { getListing } from "@/lib/listings";
import { findOrder, fulfillCheckout } from "@/lib/orders";
import type { CheckoutSummary } from "@/lib/payments";
import { findSellerByEmail } from "@/lib/sellers";
import { getStripe, hasStripeCode } from "@/lib/stripe";

const SESSION_ID_PATTERN = /^cs_\w{1,250}$/;

function sessionStatus(
  session: Stripe.Checkout.Session,
): CheckoutSummary["status"] {
  if (session.payment_status === "paid") return "paid";
  return session.status === "expired" ? "expired" : "pending";
}

/**
 * Reads the payment straight from Stripe, so the confirmation page is right
 * even when the webhook is late or not set up. It also records a paid order,
 * which is safe to repeat.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const sessionId = params.get("session_id") ?? "";
  if (!SESSION_ID_PATTERN.test(sessionId)) {
    return apiError("Send a valid session_id.", 400);
  }

  try {
    // The session lives on the seller's account. A recorded order names that
    // account; before that, it is found through the listing.
    const recorded = await findOrder(sessionId);
    let accountId = recorded?.seller_stripe_account_id;
    if (!accountId) {
      const listing = await getListing(params.get("listing_id") ?? "");
      const seller = listing && (await findSellerByEmail(listing.seller_email));
      accountId = seller?.stripe_account_id;
    }
    if (!accountId) return apiError("Order not found.", 404);

    const session = await getStripe().checkout.sessions.retrieve(
      sessionId,
      {},
      { stripeAccount: accountId },
    );
    const order = (await fulfillCheckout(session, accountId)) ?? recorded;
    const listing = await getListing(session.metadata?.listing_id ?? "");

    return NextResponse.json<CheckoutSummary>({
      status: order?.status ?? sessionStatus(session),
      amount_total: session.amount_total ?? 0,
      seller_email: order?.seller_email ?? session.metadata?.seller_email ?? "",
      payment_reference: order?.stripe_payment_intent_id ?? null,
      listing: listing && {
        id: listing.id,
        title: listing.title,
        image_url: listing.image_url,
      },
    });
  } catch (error) {
    if (hasStripeCode(error, "resource_missing")) {
      return apiError("Order not found.", 404);
    }
    return handleApiError(error, "Could not load the order.");
  }
}
