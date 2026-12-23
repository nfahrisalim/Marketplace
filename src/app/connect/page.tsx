import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CircleAlert, CircleCheck, Clock } from "lucide-react";

import { Badge } from "@/components/badge";
import { ConnectForm } from "@/components/connect-form";
import { SiteHeader } from "@/components/site-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfigError } from "@/lib/config-error";
import { PLATFORM_FEE_RATE } from "@/lib/payments";
import { findSellerByAccount } from "@/lib/sellers";
import { isStripeAccountId } from "@/lib/stripe";
import type { Seller } from "@/lib/supabase";

export const metadata: Metadata = { title: "Connect with Stripe" };

type Props = {
  searchParams: Promise<{
    account?: string | string[];
    error?: string | string[];
  }>;
};

const ERRORS: Record<string, string> = {
  status: "Stripe could not be reached, so this status may be out of date.",
  link: "Stripe did not open a new setup link. Try again in a moment.",
};

function describe(seller: Seller) {
  if (seller.charges_enabled) {
    return {
      badge: (
        <Badge tone="primary">
          <CircleCheck />
          Ready to sell
        </Badge>
      ),
      text: "Buyers can now pay online. Every listing with this email shows a Buy Now button.",
      canContinue: false,
    };
  }
  if (seller.details_submitted) {
    return {
      badge: (
        <Badge>
          <Clock />
          Under review
        </Badge>
      ),
      text: "Stripe has your details but has not turned on payments yet. Check again soon, or continue setup if Stripe asked for more.",
      canContinue: true,
    };
  }
  return {
    badge: (
      <Badge>
        <CircleAlert />
        Setup not finished
      </Badge>
    ),
    text: "Stripe still needs some details before buyers can pay you online.",
    canContinue: true,
  };
}

async function loadSeller(
  account: string,
): Promise<{ seller: Seller | null } | { error: string }> {
  try {
    return { seller: await findSellerByAccount(account) };
  } catch (error) {
    if (error instanceof ConfigError) return { error: error.message };
    console.error("Could not load the seller.", error);
    return { error: "Your status did not load. Try again shortly." };
  }
}

async function ConnectStatus({ searchParams }: Props) {
  const { account, error } = await searchParams;
  if (!isStripeAccountId(account)) return null;
  const result = await loadSeller(account);
  const notice =
    "error" in result
      ? result.error
      : typeof error === "string"
        ? ERRORS[error]
        : undefined;
  const seller = "seller" in result ? result.seller : null;
  const status = seller && describe(seller);

  return (
    <div className="space-y-4">
      {notice && (
        <Alert variant="destructive" className="rounded-2xl p-4 text-base">
          <CircleAlert />
          <AlertTitle>Something needs another try</AlertTitle>
          <AlertDescription className="text-base">{notice}</AlertDescription>
        </Alert>
      )}
      {seller && status && (
        <section
          aria-labelledby="status-heading"
          className="space-y-4 rounded-3xl border-2 border-ink bg-white p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="status-heading" className="font-heading text-2xl">
              Your Stripe status
            </h2>
            {status.badge}
          </div>
          <p className="break-all text-muted-foreground">{seller.email}</p>
          <p>{status.text}</p>
          {/* Plain links: these routes redirect, and must not be prefetched. */}
          <div className="flex flex-wrap gap-3">
            {status.canContinue && (
              <Button asChild size="lg" className="text-base">
                <a href={`/api/stripe/connect/refresh?account=${account}`}>
                  Continue setup
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="lg" className="text-base">
              <a href={`/api/stripe/connect/return?account=${account}`}>
                Check status again
              </a>
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

export default function ConnectPage({ searchParams }: Props) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 px-4 pt-3 pb-16 sm:px-8">
        <Button
          asChild
          variant="ghost"
          size="lg"
          className="mb-3 -ml-2.5 text-base"
        >
          <Link href="/">
            <ArrowLeft />
            Back to listings
          </Link>
        </Button>
        <div className="grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
          <div className="space-y-8">
            <div className="space-y-2">
              <h1 className="font-heading text-4xl">Get paid online</h1>
              <p className="text-lg">
                Connect a Stripe account and buyers can pay for your items by
                card. The money goes straight to you.
              </p>
            </div>
            <Suspense fallback={<Skeleton className="h-48 rounded-3xl" />}>
              <ConnectStatus searchParams={searchParams} />
            </Suspense>
            <ConnectForm />
          </div>
          <aside className="h-fit rounded-3xl bg-panel p-6">
            <h2 className="mb-3 font-heading text-xl">How it works</h2>
            <ol className="list-decimal space-y-2 pl-5">
              <li>Enter the same email that is on your listings.</li>
              <li>Fill in your details on Stripe, then return here.</li>
              <li>Your listings show a Buy Now button.</li>
              <li>
                Marketplace keeps {PLATFORM_FEE_RATE * 100}% of each sale.
                Stripe&apos;s own processing fee also applies.
              </li>
            </ol>
          </aside>
        </div>
      </main>
    </>
  );
}
