import "server-only";

import Stripe from "stripe";

import { ConfigError } from "@/lib/config-error";

let client: Stripe | null = null;

/**
 * Creates the client on first use instead of at import time, so `next build`
 * succeeds even when the environment variables are not set.
 */
export function getStripe(): Stripe {
  if (client) return client;
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new ConfigError("Stripe is not configured. Set STRIPE_SECRET_KEY.");
  }
  client = new Stripe(secretKey);
  return client;
}

export function getWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new ConfigError(
      "The Stripe webhook is not configured. Set STRIPE_WEBHOOK_SECRET.",
    );
  }
  return secret;
}

export function isStripeAccountId(value: unknown): value is string {
  return typeof value === "string" && /^acct_\w{1,250}$/.test(value);
}

export function hasStripeCode(error: unknown, code: string): boolean {
  return error instanceof Stripe.errors.StripeError && error.code === code;
}
