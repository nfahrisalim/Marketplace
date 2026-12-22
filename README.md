# Mini-Marketplace

A web app for buying and selling items without an account. Sellers publish a listing with a photo, and buyers browse, search and message the seller.

![Home page with a grid of listings](docs/screenshots/home.png)

**Built with:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide, and Supabase (Postgres and Storage).

## Contents

- [Using the site](#using-the-site)
- [Setup](#setup)
- [Deploy to Vercel](#deploy-to-vercel)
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

## Setup

You need Node.js 20.9 or later and a [Supabase](https://supabase.com) project.

### 1. Prepare Supabase

1. Open **SQL Editor** in your project.
2. Paste all of [`supabase-schema.sql`](supabase-schema.sql) and select **Run**. Run it only once: a second run stops with an "already exists" error.
3. Check that **Table Editor** shows `listings` and `messages`, and that **Storage** shows a public `listing-images` bucket.

If the project already holds another app, first make sure it has no tables named `listings` or `messages`, no `listing-images` bucket, and no different function named `update_updated_at_column`. The script replaces that function if it exists.

### 2. Add the environment variables

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local` with the values from **Project Settings > API**:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, such as `https://your-project-ref.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The anon (public) or publishable key |

Never use the `service_role` or secret key. `NEXT_PUBLIC_` values are sent to the browser. Git ignores `.env.local`, so keep it that way.

### 3. Start the app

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

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New > Project** and import it. Keep the default settings.
3. Under **Environment Variables**, add both variables from `.env.local`.
4. Select **Deploy**.

The variables are read at build time, so redeploy after changing them. The build also succeeds without them, but the site then shows "Supabase is not configured".

## Project structure

```
src/
  app/
    page.tsx                  Home
    category/[slug]/page.tsx  Category
    create/page.tsx           Listing type
    create/item/page.tsx      Create form
    item/[id]/page.tsx        Listing details
    api/                      Route handlers
    layout.tsx, globals.css   Fonts, colors and hatching
  components/                 Page components
    ui/                       shadcn/ui components
  lib/
    supabase.ts               Client and database types
    listings.ts               Listing queries
    validation.ts             Rules shared by the forms and the API
    categories.ts             Category list
docs/screenshots/             Images in this file
supabase-schema.sql           Tables, storage, policies and triggers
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

Row Level Security is on for both tables. Anyone can read and insert. Updating a listing requires a signed-in user whose email matches `seller_email`, which this app does not use yet. No policy allows deleting, so delete rows in the Supabase dashboard.

## API reference

| Method and path | Purpose | Success |
| --- | --- | --- |
| `GET /api/listings` | List and search | `200 { listings, hasMore }` |
| `POST /api/listings` | Create a listing | `201 { listing }` |
| `GET /api/listings/[id]` | Get one listing | `200 { listing }` |
| `GET /api/messages?listing_id=` | Five latest messages, emails masked | `200 { messages }` |
| `POST /api/messages` | Message the seller | `201 { message }` |
| `POST /api/upload` | Upload a photo | `201 { url }` |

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
| `404` | Listing not found |
| `500` | Supabase request failed. The cause is in the server log. |
| `503` | Environment variables are missing |

## Common changes

| To change | Edit |
| --- | --- |
| Categories | `src/lib/categories.ts`. Existing listings keep their old slug. |
| Default location | `DEFAULT_LOCATION` in `src/lib/validation.ts`, and the column default in the database |
| Field and photo size limits | `src/lib/validation.ts`. Vercel rejects requests over 4.5 MB. |
| Listings per page | `PAGE_SIZE` in `src/lib/listings.ts` |
| Colors | `src/app/globals.css` |
| Fonts | `src/app/layout.tsx` |

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Supabase is not configured" | Set both environment variables, then restart the server or redeploy. |
| "Could not load listings" | Check that the schema was run, the key is correct, and the Supabase project is not paused. |
| "Could not upload the photo" | Check that the `listing-images` bucket and its policies exist. |
| Listing shows blue hatching instead of a photo | It has no photo, or its `image_url` is not in this project's `listing-images` bucket. |
| `already exists` when running the schema | It was already run, or another app uses the same names. |

## Security limits

There is no login, so this project suits demos and learning. Before using it with real people, know that:

- **Buyer emails and messages are publicly readable.** The site hides part of each address, but anyone with the anon key can query Supabase directly and read everything.
- **Anyone can add listings, messages and images**, with no rate limit.
- **Seller emails are shown publicly** on every listing.

For real use, add Supabase Auth, restrict who can read `messages`, and add rate limiting.
