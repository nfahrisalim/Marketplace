import { NextResponse, type NextRequest } from "next/server";

import { getAppUrl } from "@/lib/app-url";
import { createOnboardingUrl } from "@/lib/onboarding";
import { findSellerByAccount } from "@/lib/sellers";
import { isStripeAccountId } from "@/lib/stripe";

/** Onboarding links expire quickly and work once, so this issues a new one. */
export async function GET(request: NextRequest) {
  const account = request.nextUrl.searchParams.get("account");
  const appUrl = getAppUrl(request);
  const page = new URL("/connect", appUrl);
  if (!isStripeAccountId(account)) return NextResponse.redirect(page);

  try {
    if (!(await findSellerByAccount(account))) {
      return NextResponse.redirect(page);
    }
    return NextResponse.redirect(await createOnboardingUrl(account, appUrl));
  } catch (error) {
    console.error("Could not create a new onboarding link.", error);
    page.searchParams.set("account", account);
    page.searchParams.set("error", "link");
    return NextResponse.redirect(page);
  }
}
