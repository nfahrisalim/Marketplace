import { NextResponse, type NextRequest } from "next/server";

import { apiError, handleApiError, readJsonObject } from "@/lib/api";
import { getAppUrl } from "@/lib/app-url";
import { getListing } from "@/lib/listings";
import {
  CURRENCY,
  getCheckoutState,
  platformFee,
  toCents,
  UNAVAILABLE_MESSAGES,
} from "@/lib/payments";
import { findSellerByEmail } from "@/lib/sellers";
import { getStripe } from "@/lib/stripe";
import { isListingImageUrl } from "@/lib/supabase";
import { isUuid } from "@/lib/validation";

// Stripe allows 30 minutes at the least. A short life limits how long two
// buyers can both have checkout open for the same item.
const SESSION_SECONDS = 31 * 60;

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body) return apiError("Send a JSON object.", 400);
  if (!isUuid(body.listing_id)) {
    return apiError("Send a valid listing_id.", 400);
  }

  try {
    const listing = await getListing(body.listing_id);
    if (!listing) return apiError("This listing no longer exists.", 404);

    const seller = await findSellerByEmail(listing.seller_email);
    const state = getCheckoutState(listing, seller?.charges_enabled ?? false);
    if (state !== "available") return apiError(UNAVAILABLE_MESSAGES[state], 409);
    if (!seller) return apiError(UNAVAILABLE_MESSAGES.seller_not_ready, 409);

    const unitAmount = toCents(listing.price);
    const description = listing.description?.trim().slice(0, 500);
    // Stripe downloads the image, so a local Supabase URL would not work.
    const image =
      listing.image_url?.startsWith("https://") &&
      isListingImageUrl(listing.image_url)
        ? listing.image_url
        : null;
    const appUrl = getAppUrl(request);

    // A direct charge: the session lives on the seller's own account.
    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        // Cards confirm at once. Bank debits can take days, and the webhook
        // only listens for checkout.session.completed.
        allowed_payment_method_types: ["card"],
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: CURRENCY,
              unit_amount: unitAmount,
              product_data: {
                name: listing.title,
                ...(description && { description }),
                ...(image && { images: [image] }),
              },
            },
          },
        ],
        payment_intent_data: {
          application_fee_amount: platformFee(unitAmount),
        },
        metadata: {
          listing_id: listing.id,
          seller_email: seller.email,
          seller_stripe_account_id: seller.stripe_account_id,
        },
        expires_at: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
        // Stripe replaces {CHECKOUT_SESSION_ID}, so it must stay unencoded.
        success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}&listing_id=${listing.id}`,
        cancel_url: `${appUrl}/item/${listing.id}`,
      },
      { stripeAccount: seller.stripe_account_id },
    );
    if (!session.url) throw new Error("Stripe returned no checkout URL.");
    return NextResponse.json({ url: session.url }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Could not start checkout.");
  }
}
