import { NextResponse, type NextRequest } from "next/server";

import { apiError, handleApiError, readJsonObject } from "@/lib/api";
import { getAppUrl } from "@/lib/app-url";
import { createOnboardingUrl } from "@/lib/onboarding";
import { connectSeller } from "@/lib/sellers";
import { hasStripeCode } from "@/lib/stripe";
import { validateConnect } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body) return apiError("Send a JSON object.", 400);

  const result = validateConnect(body);
  if (!result.ok) {
    return apiError("Check the highlighted fields.", 400, result.errors);
  }

  try {
    const seller = await connectSeller(result.data.email);
    const appUrl = getAppUrl(request);
    const ready = seller.charges_enabled && seller.details_submitted;
    return NextResponse.json({
      // A finished seller only needs to see their status.
      url: ready
        ? `${appUrl}/connect?account=${seller.stripe_account_id}`
        : await createOnboardingUrl(seller.stripe_account_id, appUrl),
    });
  } catch (error) {
    if (hasStripeCode(error, "account_invalid")) {
      console.error("The saved Stripe account is not available.", error);
      return apiError(
        "The Stripe account saved for this email belongs to another Stripe platform or was disconnected.",
        409,
      );
    }
    return handleApiError(error, "Could not start Stripe onboarding.");
  }
}
