# Stripe Connect integration: what changed

Added on 23 December 2026, in commit `a248e4e`. Sellers can connect a Stripe account, buyers can pay by card, and the marketplace keeps 10% of each sale. There is still no login: sellers are identified by email.

For setup steps, see the [README](../README.md#setup). This page records what changed and why.

## Features

| Feature | Where |
| --- | --- |
| Seller onboarding and status | `/connect`, and **Connect with Stripe** in the header |
| **Buy Now** button | Listing page, when the seller is ready and the item can be sold |
| **Buy Now** and **Sold** badges | Listing cards and listing page |
| Order confirmation | `/checkout/success` |
| Webhook for payments and seller status | `POST /api/stripe/webhook` |
| Webhook registration script | `scripts/create-webhook.mjs` |

## Screenshots

Taken in a test environment with sample data and a simulated Stripe API. The code is the same as in this repository. Stripe's own pages are not shown.

**1. The seller enters their email on `/connect`**

![Connect page with an email filled in](screenshots/stripe-connect.png)

**2. After Stripe's form, the seller sees their status**

![Connect page with the Ready to sell badge](screenshots/stripe-ready.png)

**3. A listing whose seller has not connected Stripe has no Buy Now button**

![Listing with a note to message the seller](screenshots/stripe-not-ready.png)

**4. A listing whose seller is ready shows Buy Now**

![Listing with the Buy Now button](screenshots/stripe-buy-now.png)

**5. After payment, the buyer sees the order confirmation**

![Order confirmation with the Paid badge](screenshots/stripe-paid.png)

**6. The listing is marked as sold**

![Listing with the Sold badge and no Buy Now button](screenshots/stripe-sold.png)

**7. Cards on the home page show Buy Now and Sold badges**

![Home page with badges on the cards](screenshots/stripe-badges.png)

## Payment flow

1. The seller enters an email on `/connect`. The server creates a Stripe Standard account, or reuses the saved one, and opens Stripe's form.
2. Stripe sends the seller back. The server reads the account from Stripe and saves `charges_enabled` and `details_submitted`.
3. The buyer selects **Buy Now**. The server creates a Checkout Session on the seller's account (a direct charge) with a 10% application fee.
4. After payment, the webhook and the confirmation page both run `fulfillCheckout` in `src/lib/orders.ts`. It saves one order and marks the listing as sold. Running it again changes nothing.

## Database

`supabase-migration-stripe.sql` was run on the existing database. All 38 listings were kept, with the status `available`.

| Table | Change |
| --- | --- |
| `sellers` | New. Email, Stripe account and onboarding status. |
| `orders` | New. One row per paid checkout, with amounts in cents. |
| `listings` | New columns `status` (`available` or `sold`) and `sold_at` |

`sellers` and `orders` are closed to the public Supabase key. Only the server can use them. `supabase-schema.sql` has the same changes for new projects.

## Environment variables

| Variable | Needed for |
| --- | --- |
| `SUPABASE_SECRET_KEY` | All payment features |
| `STRIPE_SECRET_KEY` | All payment features |
| `STRIPE_WEBHOOK_SECRET` | The webhook |
| `NEXT_PUBLIC_APP_URL` | Optional. The address of the deployed site. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Not used by the code yet |

## Files

**New routes and pages**

| File | Purpose |
| --- | --- |
| `src/app/connect/page.tsx` | Onboarding page and status |
| `src/app/checkout/success/page.tsx` | Order confirmation page |
| `src/app/api/stripe/connect/route.ts` | Starts onboarding |
| `src/app/api/stripe/connect/return/route.ts` | Updates the status after onboarding |
| `src/app/api/stripe/connect/refresh/route.ts` | Replaces an expired onboarding link |
| `src/app/api/stripe/checkout/route.ts` | Starts checkout |
| `src/app/api/stripe/session/route.ts` | Reads a payment from Stripe for the confirmation page |
| `src/app/api/stripe/webhook/route.ts` | Verifies and handles Stripe events |

**New components**

| File | Purpose |
| --- | --- |
| `src/components/badge.tsx` | Badge used for sale and status labels |
| `src/components/buy-now.tsx` | **Buy Now** button |
| `src/components/connect-form.tsx` | Email form on `/connect` |
| `src/components/order-confirmation.tsx` | Order summary |

**New library files**

| File | Purpose |
| --- | --- |
| `src/lib/stripe.ts` | Stripe client |
| `src/lib/supabase-admin.ts` | Server-only Supabase client for payment data |
| `src/lib/sellers.ts` | Connected accounts |
| `src/lib/onboarding.ts` | Onboarding links |
| `src/lib/orders.ts` | Recording paid orders |
| `src/lib/payments.ts` | Fee, price limits and when **Buy Now** shows |
| `src/lib/app-url.ts` | Address used in Stripe redirects |
| `src/lib/config-error.ts` | Error for missing environment variables |
| `src/lib/use-leaving.ts` | Loading state for buttons that open Stripe |

**Changed files**

| File | Change |
| --- | --- |
| `src/app/item/[id]/page.tsx` | **Buy Now**, the **Sold** badge, or a note that explains why the item cannot be bought online |
| `src/components/listing-results.tsx` | Badges on cards |
| `src/components/header-actions.tsx` | **Connect with Stripe** button |
| `src/components/browse.tsx`, `src/lib/listings.ts` | Listings now say whether the seller accepts payments |
| `src/lib/supabase.ts` | Types for the new tables and columns |
| `src/lib/validation.ts` | Email check for `/connect` |
| `src/lib/api.ts` | Clear message when Stripe or the secret key is not configured |
| `package.json`, `package-lock.json` | `stripe` 23.4 |

The database scripts, `.env.example` and `README.md` were also updated.

## Decisions

- **Secret Supabase key.** The public key is visible in every browser. With write access to payment tables, anyone could redirect a seller's payments or read buyer emails.
- **Seller check on every payment.** Sellers control their own Stripe accounts, so a payment only counts for a listing owned by the seller whose account it came from.
- **Cards only.** Slower methods confirm days later, through events the webhook does not listen for.
- **Price limits.** **Buy Now** is hidden below $0.50 and above $999,999.99, which are Stripe's limits.
- **Two buyers at once.** The first keeps the item. The later order is marked `refund_needed`, and the seller must refund it in Stripe.

## Accounts v1 setting

The first onboarding attempt failed with "Stripe no longer recommends Accounts v1 for new Connect integrations". New Stripe accounts block `accounts.create`, which this app uses to create Standard accounts.

It was fixed in the Stripe Dashboard, without a code change, by turning on [Accounts v1 support](https://dashboard.stripe.com/settings/developers/api-policies/feat_accounts_v1_support). Every new sandbox or live account needs the same setting. Stripe recommends moving to Accounts v2 in the long term.

## Test status

| Check | Result |
| --- | --- |
| ESLint, TypeScript and production build | Passed |
| 34 automated checks of the full flow, with a simulated Stripe API and a real Postgres database | Passed. The test script is not part of this repository. |
| SQL migration on the real Supabase project | Passed |
| Onboarding form opens in the real Stripe sandbox | Passed |
| Seller status shows **Ready to sell** | To confirm |
| Purchase with `4242 4242 4242 4242` | To confirm |
| Webhook on the deployed site | To do |

## Before using live keys

Seller emails are not verified. Whoever connects an email first receives the payments for its listings. Add login or email verification before taking real payments.
