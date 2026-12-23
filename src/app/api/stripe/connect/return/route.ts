import { NextResponse, type NextRequest } from "next/server";

import { getAppUrl } from "@/lib/app-url";
import { syncSeller } from "@/lib/sellers";
import { isStripeAccountId } from "@/lib/stripe";

/**
 * Stripe sends sellers here when they leave onboarding, finished or not, so
 * the real state is read from Stripe before the status is shown.
 */
export async function GET(request: NextRequest) {
  const account = request.nextUrl.searchParams.get("account");
  const page = new URL("/connect", getAppUrl(request));

  if (isStripeAccountId(account)) {
    page.searchParams.set("account", account);
    try {
      await syncSeller(account);
    } catch (error) {
      console.error("Could not read the seller's Stripe account.", error);
      page.searchParams.set("error", "status");
    }
  }
  return NextResponse.redirect(page);
}
