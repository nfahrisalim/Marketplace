# Mini-Marketplace

A web app for buying and selling items without an account. Sellers publish a listing with a photo, and buyers browse, search, message the seller, and pay by card with Stripe.

![Home page with a grid of listings](docs/screenshots/home.png)

**Built with:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide, Supabase (Postgres and Storage), and Stripe Connect.

## Contents

- [Using the site](#using-the-site)
- [Setup](#setup)
- [Deploy to Vercel](#deploy-to-vercel)
- [Test a payment](#test-a-payment)
- [How payments work](#how-payments-work)
- [Project structure](#project-structure)
- [Database](#database)
- [API reference](#api-reference)
- [Common changes](#common-changes)
- [Troubleshooting](#troubleshooting)
- [Security limits](#security-limits)

## Using the site

| Page | Address |
| --- | --- |
| Home, newest listings first | `/` |
| One category | `/category/[slug]`, for example `/category/electronics` |
| Choose a listing type | `/create` |
| Create a listing | `/create/item` |
| Listing details | `/item/[id]` |
| Connect a Stripe account | `/connect` |
| Order confirmation | `/checkout/success` |

### Browse and search

- Pick one of 19 categories in the sidebar. On small screens they become a scrolling row of tabs.
- Search matches the title, description and location. It updates as you type and stays on when you switch category.
- Switch between grid and list view with the buttons at the top right.
- Listings load 30 at a time. **Show more** loads the next set.

The search and view are kept in the address (`?q=bike&view=list`), so a results page can be bookmarked or shared.

![Electronics category in list view](docs/screenshots/category.png)

### Create a listing

1. Select **Create new listing**, then choose a type:

   | Type | What it does |
   | --- | --- |
   | Item for sale | Opens an empty form |
   | Create multiple listings | Returns to a cleared form after each publish, keeping your email and location |
   | Vehicle for sale | Selects the Vehicles category |
   | Home for sale or rent | Selects the Property Rentals category |

2. Fill in the form. The preview updates as you type.

   | Field | Rules |
   | --- | --- |
   | Photo | Optional. One JPEG, PNG, WebP or GIF, up to 4 MB. Drag it in or choose a file. |
   | Title | Required, up to 100 characters |
   | Price | Required, in US dollars. `0` is shown as "Free". |
   | Category | Required |
   | Location | Optional, defaults to `Palo Alto, CA` |
   | Email | Required, and shown publicly on the listing |
   | Description | Required, up to 5,000 characters |

3. Select **Next** to review, then **Publish**. The new listing opens when it is saved.

![Create listing form with live preview](docs/screenshots/create-item.png)

**Your listings** (the person icon, and on `/create`) shows items published from the same browser. The list is kept in that browser only, and listings cannot be edited or deleted from the site.

### Message a seller

Open a listing, enter your email and a message, then select **Send**. The page shows the five latest messages with buyer emails partly hidden.

Messages are saved in the database. They are not emailed to the seller.

![Listing page with photo, details and message form](docs/screenshots/item.png)

### Sell with online checkout

1. Select **Connect with Stripe** in the header (a card icon on phones).
2. Enter the same email that is on your listings, then complete Stripe's form.
3. Stripe returns you to `/connect`, which shows your status:

   | Status | Meaning |
   | --- | --- |
   | Ready to sell | Buyers can pay. Your listings show **Buy Now**. |
   | Under review | Stripe has your details but has not turned on payments yet |
   | Setup not finished | Stripe still needs details. Select **Continue setup**. |

Entering the same email again later shows the current status.

### Buy an item

Select **Buy Now** on a listing and pay on Stripe's page. The confirmation page shows the item, amount and seller, and the listing is marked **Sold**.

**Buy Now** appears only when the seller is ready, the item is not sold, and the price is from $0.50 to $999,999.99, which are Stripe's limits.

## Setup

You need Node.js 20.9 or later, a [Supabase](https://supabase.com) project, and a [Stripe](https://stripe.com) account for payments.

### 1. Prepare Supabase

Open **SQL Editor** in your project and run **one** of these files:

| Your database | File to run |
| --- | --- |
| Already has this app's `listings` table | [`supabase-migration-stripe.sql`](supabase-migration-stripe.sql). Existing listings are kept, and it is safe to run again. |
| New project | [`supabase-schema.sql`](supabase-schema.sql). Run it only once: a second run stops with an "already exists" error. |

Then check that **Table Editor** shows `listings`, `messages`, `sellers` and `orders`, and that **Storage** shows a public `listing-images` bucket.

If the project already holds another app, first make sure it has no tables named `listings`, `messages`, `sellers` or `orders`, no `listing-images` bucket, and no different function named `update_updated_at_column`. The script replaces that function if it exists.

### 2. Prepare Stripe

Use a free Stripe sandbox. You do not need to enter business or bank details.

1. Create an account at [dashboard.stripe.com/register](https://dashboard.stripe.com/register) and verify your email. Skip the welcome questions, then select **Go to sandbox**. Ignore the prompts to verify your account or switch to a live account.
2. Turn on Connect: open **More > Connect** in the sidebar and select **Get started**. Keep **Your merchants collect payments directly** selected, then select **Continue**. Creating seller accounts fails until this is done.
3. Turn on [Accounts v1 support](https://dashboard.stripe.com/settings/developers/api-policies/feat_accounts_v1_support): select **Edit**, then **Enable**, then **Save**. New Stripe accounts have it off, and this app needs it to create seller accounts.
4. Copy the keys that start with `pk_test_` and `sk_test_` from **Developers > API keys**. The Developers menu is at the bottom left.

### 3. Add the environment variables

```bash
npm install
cp .env.example .env.local
```

If you already have an `.env.local`, skip the `cp` command, which would overwrite it, and add the missing lines from `.env.example`.

Fill in `.env.local`. The Supabase values are under **Project Settings > API Keys** and **Data API**:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, such as `https://your-project-ref.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The anon (public) or publishable key |
| `SUPABASE_SECRET_KEY` | A secret key (`sb_secret_...`), or the older `service_role` key. The server uses it for payment data. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_...`. Not used yet, because buyers pay on Stripe's own page. Needed if you embed Stripe in the site later. |
| `STRIPE_SECRET_KEY` | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...`, from [the webhook step](#register-the-webhook) or from `stripe listen` |
| `NEXT_PUBLIC_APP_URL` | The deployed address, such as `https://your-app.vercel.app`. Optional: when empty, the site uses the address of each request. |

`NEXT_PUBLIC_` values are sent to the browser. **Never put a secret key in one.** Git ignores `.env.local`, so keep it that way.

You can put the deployed address in `NEXT_PUBLIC_APP_URL` on your computer too: requests to localhost always return to localhost.

### 4. Start the app

```bash
npm run dev
```

Open http://localhost:3000. If that port is taken, use `npm run dev -- -p 3107`.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint, failing on warnings |
| `npm run typecheck` | Generate route types and run TypeScript |
| `node --env-file=.env.local scripts/create-webhook.mjs` | Register the Stripe webhook, once per deployed site |

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New > Project** and import it. Keep the default settings.
3. Under **Environment Variables**, add the variables from `.env.local`. Leave out `STRIPE_WEBHOOK_SECRET` for now.
4. Select **Deploy**, then register the webhook below.

Redeploy after changing any variable. The build also succeeds without them, but the site then says what is not configured.

### Register the webhook

Stripe uses the webhook to report payments and seller status. Run this once, after the first deployment:

1. Set `NEXT_PUBLIC_APP_URL` in `.env.local` to the deployed address, then run:

   ```bash
   node --env-file=.env.local scripts/create-webhook.mjs
   ```

   You can pass the address instead: `node --env-file=.env.local scripts/create-webhook.mjs https://your-app.vercel.app`

2. Copy the printed `STRIPE_WEBHOOK_SECRET` into Vercel's environment variables. Stripe's API shows it only once.
3. Redeploy.

The script listens to **connected accounts** (`connect: true`) for `checkout.session.completed` and `account.updated`. An endpoint added by hand must do the same, or payments never reach the site.

Use the public production address, not a preview address. Previews are login-protected, so Stripe cannot reach them.

## Test a payment

Use sandbox keys throughout. No real money moves.

1. **Forward webhooks, if testing on your computer.** Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), then run:

   ```bash
   stripe listen --api-key YOUR_SECRET_KEY --forward-connect-to localhost:3000/api/stripe/webhook
   ```

   It prints a temporary `whsec_...`. Use it as `STRIPE_WEBHOOK_SECRET` in `.env.local` while the command runs, and restart `npm run dev`. It is not the secret that Vercel needs. Skip this step on a deployed site.

2. **Create a listing** with a price of at least $0.50. It shows "Seller hasn't enabled online checkout yet".
3. **Connect the seller.** Open `/connect`, enter the listing's email and complete the form with [Stripe's test values](https://docs.stripe.com/connect/testing), such as SMS code `000-000`. Use a different email on Stripe's form than your own Stripe login. `/connect` should show **Ready to sell**.
4. **Buy it.** Open the listing, select **Buy Now** and pay with:

   | Field | Value |
   | --- | --- |
   | Card number | `4242 4242 4242 4242` |
   | Expiry | Any future date, such as `12/34` |
   | CVC | Any three digits |
   | Name and postal code | Anything |

5. **Check the result:**
   - The confirmation page shows **Paid**.
   - The listing shows **Sold** and has no **Buy Now** button.
   - Supabase has one row in `orders`, with `platform_fee_amount` at 10% of `amount_total`.
   - Your Stripe dashboard shows the fee under **Connect > Collected fees**. The payment itself is on the seller's account.
   - `stripe listen`, or the webhook's page in Stripe, shows `200` for `checkout.session.completed`.

The confirmation page also records the order, so it and the listing are correct even before the webhook works. Check the last point to be sure the webhook does.

## How payments work

- **Accounts.** Each seller email gets one Stripe Standard account, saved in `sellers`.
- **Direct charges.** The payment is made on the seller's account. The seller pays Stripe's processing fee and handles refunds and disputes. The site receives a 10% application fee.
- **Recording orders.** The webhook and the confirmation page run the same code (`src/lib/orders.ts`). Repeating it never creates a second order.
- **Checks.** Webhook signatures are verified. A payment only counts for a listing owned by the seller whose Stripe account it came from.
- **Two buyers at once.** If two people pay for the same item, the first keeps it. The later order gets the status `refund_needed`, and **the seller must refund it in Stripe**. Checkout pages expire after 31 minutes to make this rare.
- **Cards only.** Slower methods, such as bank debits, confirm days later through events this site does not listen for.

## Project structure

```
src/
  app/
    page.tsx                  Home
    category/[slug]/page.tsx  Category
    create/page.tsx           Listing type
    create/item/page.tsx      Create form
    item/[id]/page.tsx        Listing details
    connect/page.tsx          Seller onboarding and status
    checkout/success/page.tsx Order confirmation
    api/                      Route handlers
    api/stripe/               Onboarding, checkout, webhook, order lookup
    layout.tsx, globals.css   Fonts, colors and hatching
  components/                 Page components
    ui/                       shadcn/ui components
  lib/
    supabase.ts               Client and database types
    supabase-admin.ts         Server-only client for payment data
    listings.ts               Listing queries
    stripe.ts                 Stripe client
    sellers.ts                Connected accounts
    orders.ts                 Recording paid orders
    payments.ts               Fee, price limits and when Buy Now shows
    app-url.ts                Address used in Stripe redirects
    validation.ts             Rules shared by the forms and the API
    categories.ts             Category list
docs/screenshots/             Images in this file
docs/stripe-integration.md    What the Stripe integration changed, and why
scripts/create-webhook.mjs    Registers the Stripe webhook
supabase-schema.sql           Tables, storage, policies and triggers
supabase-migration-stripe.sql Adds payments to an existing database
```

The browser never calls Supabase directly. Pages use the API routes, except the listing page, which reads its listing on the server. Forms and API routes share the same validation, so the server checks everything again.

## Database

**`listings`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `title` | varchar(255) | Required |
| `description` | text | |
| `price` | decimal(10,2) | Required |
| `category` | varchar(100) | Required, stores the slug, such as `home-goods` |
| `seller_email` | varchar(255) | Required |
| `image_url` | text | Public Storage URL |
| `location` | varchar(255) | Defaults to `Palo Alto, CA` |
| `status` | varchar(50) | `available` or `sold` |
| `sold_at` | timestamptz | Set when the item is paid for |
| `created_at`, `updated_at` | timestamptz | `updated_at` is set by a trigger |

**`messages`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `listing_id` | uuid | Deleting a listing deletes its messages |
| `buyer_email` | varchar(255) | Required |
| `seller_email` | varchar(255) | Required, copied from the listing |
| `message` | text | Required |
| `created_at` | timestamptz | |

**`sellers`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `email` | varchar(255) | Unique, stored in lowercase |
| `stripe_account_id` | varchar(255) | Unique |
| `charges_enabled` | boolean | True when the seller can take payments |
| `details_submitted` | boolean | True when Stripe's form is complete |
| `created_at`, `updated_at` | timestamptz | `updated_at` is set by a trigger |

**`orders`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | Primary key |
| `listing_id` | uuid | Becomes empty if the listing is deleted |
| `buyer_email` | varchar(255) | From Stripe |
| `seller_email`, `seller_stripe_account_id` | varchar(255) | Required |
| `amount_total`, `platform_fee_amount` | integer | In cents |
| `currency` | varchar(10) | `usd` |
| `stripe_checkout_session_id` | varchar(255) | Unique, which prevents duplicate orders |
| `stripe_payment_intent_id` | varchar(255) | |
| `status` | varchar(50) | `paid` or `refund_needed` |
| `created_at` | timestamptz | |

Row Level Security is on for every table. `sellers` and `orders` are closed to the public key and used only by the server, with `SUPABASE_SECRET_KEY`. Anyone can read and insert `listings` and `messages`. Only the server can mark a listing as sold. Otherwise, updating a listing requires a signed-in user whose email matches `seller_email`, which this app does not use yet. No policy allows deleting, so delete rows in the Supabase dashboard.

## API reference

| Method and path | Purpose | Success |
| --- | --- | --- |
| `GET /api/listings` | List and search | `200 { listings, hasMore }` |
| `POST /api/listings` | Create a listing | `201 { listing }` |
| `GET /api/listings/[id]` | Get one listing | `200 { listing }` |
| `GET /api/messages?listing_id=` | Five latest messages, emails masked | `200 { messages }` |
| `POST /api/messages` | Message the seller | `201 { message }` |
| `POST /api/upload` | Upload a photo | `201 { url }` |
| `POST /api/stripe/connect` | Start onboarding for `{ email }` | `200 { url }` |
| `GET /api/stripe/connect/return?account=` | Update the seller's status after onboarding | Redirect to `/connect` |
| `GET /api/stripe/connect/refresh?account=` | Replace an expired onboarding link | Redirect to Stripe |
| `POST /api/stripe/checkout` | Start checkout for `{ listing_id }` | `201 { url }` |
| `GET /api/stripe/session?session_id=&listing_id=` | Payment details from Stripe. `listing_id` is needed until the order is recorded. | `200` with status, amount, seller and item |
| `POST /api/stripe/webhook` | Receives Stripe events | `200 { received }` |

`GET /api/listings` accepts these optional parameters:

| Parameter | Meaning |
| --- | --- |
| `category` | Category slug |
| `q` | Search text, up to 100 characters |
| `offset` | Number of listings to skip, for paging |

Create a listing:

```bash
curl -X POST http://localhost:3000/api/listings \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Bike 24 inch",
    "price": "99",
    "category": "sporting-goods",
    "seller_email": "seller@example.com",
    "description": "One year old, in good condition."
  }'
```

`location` and `image_url` are optional. `image_url` must be a URL returned by `POST /api/upload`.

Message a seller:

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "listing_id": "LISTING_ID",
    "buyer_email": "buyer@example.com",
    "message": "Is this available?"
  }'
```

Upload a photo:

```bash
curl -X POST http://localhost:3000/api/upload -F "file=@photo.jpg"
```

Errors return a message, plus one message per field when validation fails:

```json
{
  "error": "Check the highlighted fields.",
  "fields": { "title": "Enter a title." }
}
```

| Status | Meaning |
| --- | --- |
| `400` | Invalid input |
| `404` | Listing or order not found |
| `409` | The item cannot be bought online, or the seller's Stripe account is not available |
| `500` | A Supabase or Stripe request failed. The cause is in the server log. |
| `503` | Environment variables are missing |

## Common changes

| To change | Edit |
| --- | --- |
| Categories | `src/lib/categories.ts`. Existing listings keep their old slug. |
| Default location | `DEFAULT_LOCATION` in `src/lib/validation.ts`, and the column default in the database |
| Field and photo size limits | `src/lib/validation.ts`. Vercel rejects requests over 4.5 MB. |
| Listings per page | `PAGE_SIZE` in `src/lib/listings.ts` |
| Platform fee | `PLATFORM_FEE_RATE` in `src/lib/payments.ts` |
| Colors | `src/app/globals.css` |
| Fonts | `src/app/layout.tsx` |

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Supabase is not configured" | Set both environment variables, then restart the server or redeploy. |
| "Could not load listings" | Check that the schema was run, the key is correct, and the Supabase project is not paused. |
| "Could not upload the photo" | Check that the `listing-images` bucket and its policies exist. |
| Listing shows blue hatching instead of a photo | It has no photo, or its `image_url` is not in this project's `listing-images` bucket. |
| `already exists` when running the schema | It was already run, or another app uses the same names. To add payments, run `supabase-migration-stripe.sql` instead. |
| "Payments are not configured" | Set `SUPABASE_SECRET_KEY`, then restart or redeploy. |
| "Could not start Stripe onboarding" | The cause is in the server log. "You can only create new accounts if you've signed up for Connect" means [Connect is not turned on](#2-prepare-stripe). "Stripe no longer recommends Accounts v1" means [Accounts v1 support is off](#2-prepare-stripe). An error about `sellers` means the SQL migration was not run. |
| "belongs to another Stripe platform or was disconnected" | The saved account does not match `STRIPE_SECRET_KEY`, usually after switching sandboxes. Delete that seller's row in `sellers`, then connect again. |
| No **Buy Now** on a listing | The seller's status must be "Ready to sell" on `/connect`, with the same email as the listing. Check `SUPABASE_SECRET_KEY` too. |
| Webhook returns `400` | `STRIPE_WEBHOOK_SECRET` is for a different endpoint. `stripe listen` and the deployed webhook have different secrets. |
| Webhook receives no payments | The endpoint must listen to connected accounts. Use the script, or `--forward-connect-to` locally. |

## Security limits

There is no login, so this project suits demos and learning. Before using it with real people, know that:

- **Buyer emails and messages are publicly readable.** The site hides part of each address, but anyone with the anon key can query Supabase directly and read everything.
- **Anyone can add listings, messages and images**, with no rate limit.
- **Seller emails are shown publicly** on every listing.
- **Seller emails are not verified.** Whoever connects an email first receives the payments for its listings, even if the email is not theirs.

For real use, add Supabase Auth, let only a verified owner connect an email to Stripe, restrict who can read `messages`, and add rate limiting. **Do not switch to live Stripe keys before that.**
