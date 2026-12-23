import type { Listing } from "@/lib/supabase";

export const CURRENCY = "usd";
export const PLATFORM_FEE_RATE = 0.1;

// Stripe's limits for a single charge in US dollars.
const MIN_CHARGE_CENTS = 50;
const MAX_CHARGE_CENTS = 99_999_999;

export function toCents(price: number): number {
  return Math.round(Number(price) * 100);
}

export function platformFee(amountInCents: number): number {
  return Math.round(amountInCents * PLATFORM_FEE_RATE);
}

export type CheckoutState =
  | "available"
  | "sold"
  | "seller_not_ready"
  | "price_unsupported";

/** Decides everywhere whether "Buy Now" is offered, including on the server. */
export function getCheckoutState(
  listing: Pick<Listing, "status" | "price">,
  sellerAcceptsPayments: boolean,
): CheckoutState {
  if (listing.status === "sold") return "sold";
  if (!sellerAcceptsPayments) return "seller_not_ready";
  const cents = toCents(listing.price);
  return cents >= MIN_CHARGE_CENTS && cents <= MAX_CHARGE_CENTS
    ? "available"
    : "price_unsupported";
}

export const UNAVAILABLE_MESSAGES: Record<
  Exclude<CheckoutState, "available">,
  string
> = {
  sold: "This item has been sold.",
  seller_not_ready:
    "Seller hasn't enabled online checkout yet — message seller to arrange.",
  price_unsupported:
    "Online checkout works for prices from $0.50 to $999,999.99. Message the seller to arrange.",
};

/** What GET /api/stripe/session returns to the confirmation page. */
export type CheckoutSummary = {
  status: "paid" | "refund_needed" | "pending" | "expired";
  amount_total: number;
  seller_email: string;
  payment_reference: string | null;
  listing: Pick<Listing, "id" | "title" | "image_url"> | null;
};
