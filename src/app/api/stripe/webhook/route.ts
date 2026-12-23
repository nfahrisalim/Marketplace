import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";

import { apiError, handleApiError } from "@/lib/api";
import { fulfillCheckout } from "@/lib/orders";
import { syncSeller } from "@/lib/sellers";
import { getStripe, getWebhookSecret } from "@/lib/stripe";

async function handleEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
      // `account` is the connected account that the event happened on.
      if (event.account) {
        await fulfillCheckout(event.data.object, event.account);
      }
      break;
    case "account.updated":
      // Events can arrive out of order, so this reads the current state from
      // Stripe instead of saving the copy inside the event.
      await syncSeller(event.data.object.id);
      break;
  }
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return apiError("Missing stripe-signature header.", 400);
  // The signature covers the exact bytes, so the body must not be parsed first.
  const rawBody = await request.text();

  try {
    const stripe = getStripe();
    const secret = getWebhookSecret();
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, secret);
    } catch {
      // The error holds the whole payload, buyer details included: do not log it.
      console.error(
        "Rejected a webhook: its signature does not match STRIPE_WEBHOOK_SECRET.",
      );
      return apiError("Invalid signature.", 400);
    }
    await handleEvent(event);
    return NextResponse.json({ received: true });
  } catch (error) {
    // Any error status makes Stripe deliver the event again later.
    return handleApiError(error, "Could not process the webhook.");
  }
}
