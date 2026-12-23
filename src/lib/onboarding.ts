import "server-only";

import { getStripe } from "@/lib/stripe";

/** Creates a single-use link to Stripe's hosted onboarding. */
export async function createOnboardingUrl(
  accountId: string,
  appUrl: string,
): Promise<string> {
  const query = `account=${accountId}`;
  const link = await getStripe().accountLinks.create({
    account: accountId,
    refresh_url: `${appUrl}/api/stripe/connect/refresh?${query}`,
    return_url: `${appUrl}/api/stripe/connect/return?${query}`,
    type: "account_onboarding",
  });
  return link.url;
}
