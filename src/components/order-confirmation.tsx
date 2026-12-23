"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Clock } from "lucide-react";

import { Badge } from "@/components/badge";
import { ListingPhoto } from "@/components/listing-photo";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage, requestJson } from "@/lib/client-api";
import { formatPrice } from "@/lib/format";
import type { CheckoutSummary } from "@/lib/payments";

const RETRY_DELAY_MS = 2000;
const MAX_ATTEMPTS = 6;

const STATUS: Record<
  CheckoutSummary["status"],
  { heading: string; text: string; badge: ReactNode }
> = {
  paid: {
    heading: "Thanks for your order",
    text: "Your payment went through. Email the seller to arrange pickup or delivery.",
    badge: (
      <Badge tone="primary">
        <CircleCheck />
        Paid
      </Badge>
    ),
  },
  refund_needed: {
    heading: "Someone bought this first",
    text: "Your payment went through, but another buyer paid moments earlier. Email the seller to ask for your refund.",
    badge: (
      <Badge>
        <CircleAlert />
        Refund needed
      </Badge>
    ),
  },
  pending: {
    heading: "Waiting for your payment",
    text: "Stripe has not confirmed this payment yet. If you paid, reload this page in a minute.",
    badge: (
      <Badge>
        <Clock />
        Pending
      </Badge>
    ),
  },
  expired: {
    heading: "This checkout expired",
    text: "You were not charged. Open the listing to start again.",
    badge: (
      <Badge>
        <CircleAlert />
        Expired
      </Badge>
    ),
  },
};

type Loaded = { summary: CheckoutSummary } | { error: string };

function useCheckoutSummary(query: string) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;

    async function load(attempt: number) {
      try {
        const summary = await requestJson<CheckoutSummary>(
          `/api/stripe/session?${query}`,
          { signal: controller.signal },
        );
        setLoaded({ summary });
        if (summary.status === "pending" && attempt < MAX_ATTEMPTS) {
          timer = window.setTimeout(() => load(attempt + 1), RETRY_DELAY_MS);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoaded({ error: errorMessage(error) });
        }
      }
    }

    void load(1);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  return loaded;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-all">{children}</dd>
    </div>
  );
}

const backToMarketplace = (
  <Button asChild size="xl">
    <Link href="/">Back to marketplace</Link>
  </Button>
);

function Confirmation({ sessionId, query }: { sessionId: string; query: string }) {
  const loaded = useCheckoutSummary(query);

  if (!loaded) return <OrderConfirmationSkeleton />;
  if ("error" in loaded) {
    return (
      <Notice
        role="alert"
        title="Your order did not load"
        description={`${loaded.error} If you already paid, your payment is safe with Stripe. Reload this page to check again.`}
        action={backToMarketplace}
      />
    );
  }

  const { summary } = loaded;
  const { heading, text, badge } = STATUS[summary.status];
  const charged =
    summary.status === "paid" || summary.status === "refund_needed";

  return (
    <div className="space-y-6">
      <div role="status" className="space-y-2">
        <h1 className="font-heading text-4xl">{heading}</h1>
        <p className="text-lg">{text}</p>
      </div>

      <section
        aria-label="Order summary"
        className="rounded-3xl border-2 border-ink bg-white p-4 sm:p-6"
      >
        <div className="flex items-center gap-4 pb-4">
          <ListingPhoto
            src={summary.listing?.image_url ?? null}
            alt=""
            sizes="96px"
            className="size-24 shrink-0 rounded-2xl"
          />
          <p className="min-w-0 font-heading text-2xl leading-tight break-words">
            {summary.listing?.title ?? "This listing was removed"}
          </p>
        </div>
        <dl className="divide-y-2 border-t-2">
          <Row label={charged ? "Amount paid" : "Amount"}>
            <span className="font-heading text-xl">
              {formatPrice(summary.amount_total / 100)}
            </span>
          </Row>
          <Row label="Status">{badge}</Row>
          {summary.seller_email && (
            <Row label="Seller">
              <a
                href={`mailto:${summary.seller_email}`}
                className="text-[#1864ab] underline underline-offset-4"
              >
                {summary.seller_email}
              </a>
            </Row>
          )}
          <Row label="Reference">
            <span className="text-sm">
              {summary.payment_reference ?? sessionId}
            </span>
          </Row>
        </dl>
      </section>

      <div className="flex flex-wrap gap-3">
        {backToMarketplace}
        {summary.listing && (
          <Button
            asChild
            variant="outline"
            size="xl"
            className="border-2 border-ink bg-white"
          >
            <Link href={`/item/${summary.listing.id}`}>View listing</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

export function OrderConfirmationSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading your order</span>
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-80 rounded-3xl" />
    </div>
  );
}

export function OrderConfirmation() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? "";

  if (!sessionId) {
    return (
      <Notice
        title="No order to show"
        description="This page opens after a purchase. Browse the marketplace to find something you like."
        action={backToMarketplace}
      />
    );
  }

  const query = new URLSearchParams({ session_id: sessionId });
  const listingId = searchParams.get("listing_id");
  if (listingId) query.set("listing_id", listingId);
  return <Confirmation sessionId={sessionId} query={query.toString()} />;
}
