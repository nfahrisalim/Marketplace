# Mini-Marketplace

Buy and sell items without an account. Built with Next.js (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Lucide and Supabase.

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of [`supabase-schema.sql`](supabase-schema.sql) and click **Run**. Run it once, on a new project: a second run stops with "already exists".
3. Check that **Table Editor** shows `listings` and `messages`, and **Storage** shows a public `listing-images` bucket.

## 2. Run locally

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local` with the values from **Project Settings > API** in Supabase:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

Use the anon (public) key, never the `service_role` key: `NEXT_PUBLIC_` values are sent to the browser.

```bash
npm run dev
```

Open http://localhost:3000.

## 3. Deploy to Vercel

1. Push this folder to its own GitHub repository.
2. In Vercel, choose **Add New > Project** and import the repository. The defaults are correct.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under **Environment Variables**.
4. Click **Deploy**.

The build also succeeds without these variables, but the site then shows a "Supabase is not configured" message. They are read at build time, so redeploy after changing them.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```

## API

| Route | Purpose |
| --- | --- |
| `GET /api/listings?category=&q=&offset=` | Newest listings, 30 at a time |
| `POST /api/listings` | Create a listing |
| `GET /api/listings/[id]` | One listing |
| `GET /api/messages?listing_id=` | Five latest messages, with buyer emails masked |
| `POST /api/messages` | Message a seller |
| `POST /api/upload` | Upload a photo (`file` field; JPEG, PNG, WebP or GIF, up to 4 MB) |

## Before using this with real people

There is no login, so the schema's policies let anyone with the anon key read and insert rows directly:

- **Buyer emails and messages are publicly readable.** The app masks buyer emails, but a direct Supabase query returns them in full.
- **Anyone can post listings, messages and images**, with no rate limit.
- **Messages are stored, not emailed.** Sellers see them on the listing page or in the Supabase Table Editor.

Add Supabase Auth and tighter policies before a real launch.
