import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CircleCheck } from "lucide-react";

import { Badge } from "@/components/badge";
import { BuyNow } from "@/components/buy-now";
import { ListingPhoto } from "@/components/listing-photo";
import { MessageSeller } from "@/components/message-seller";
import { Notice } from "@/components/notice";
import { SiteHeader } from "@/components/site-header";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryName } from "@/lib/categories";
import { formatPrice, formatTimeAgo } from "@/lib/format";
import { getListing } from "@/lib/listings";
import { getCheckoutState, UNAVAILABLE_MESSAGES } from "@/lib/payments";
import { findSellersAcceptingPayments } from "@/lib/sellers";
import { SupabaseConfigError, type Listing } from "@/lib/supabase";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string | string[] }>;
};

const layoutClass =
  "grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-12";
const photoClass =
  "aspect-square lg:aspect-auto lg:h-[calc(100dvh-11rem)] lg:min-h-[36rem]";

type LoadResult =
  | { listing: Listing | null; loadedAt: number }
  | { error: string };

async function loadListing(id: string): Promise<LoadResult> {
  try {
    const listing = await getListing(id);
    return { listing, loadedAt: Date.now() };
  } catch (error) {
    if (error instanceof SupabaseConfigError) return { error: error.message };
    console.error("Could not load the listing.", error);
    return { error: "Something went wrong on our side. Try again shortly." };
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await loadListing(id);
  const listing = "listing" in result ? result.listing : null;
  if (!listing) return { title: "Listing" };
  return {
    title: listing.title,
    description: listing.description?.slice(0, 160),
  };
}

async function ListingDetails({ params, searchParams }: Props) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const result = await loadListing(id);

  if ("error" in result) {
    return (
      <Notice
        role="alert"
        title="This listing did not load"
        description={result.error}
      />
    );
  }
  const { listing, loadedAt } = result;
  if (!listing) notFound();

  const sellers = await findSellersAcceptingPayments([listing.seller_email]);
  const checkout = getCheckoutState(listing, sellers.size > 0);

  return (
    <div className={layoutClass}>
      <ListingPhoto
        src={listing.image_url}
        alt={listing.title}
        sizes="(min-width: 1024px) 70vw, 100vw"
        contain
        preload
        className={photoClass}
      />

      <div className="min-w-0 space-y-8 break-words">
        {created && (
          <Alert role="status" className="rounded-2xl p-4 text-base">
            <CircleCheck className="text-primary" />
            <AlertTitle>Your listing is live</AlertTitle>
          </Alert>
        )}
        <div className="font-heading text-3xl leading-tight">
          <h1>{listing.title}</h1>
          <p>{formatPrice(listing.price)}</p>
          {checkout === "sold" && (
            <Badge tone="dark" className="mt-2">
              Sold
            </Badge>
          )}
        </div>
        {checkout === "available" ? (
          <BuyNow listingId={listing.id} />
        ) : (
          <p className="rounded-2xl bg-panel px-4 py-3 text-muted-foreground">
            {UNAVAILABLE_MESSAGES[checkout]}
          </p>
        )}
        <div className="text-lg">
          <p>Listed {formatTimeAgo(listing.created_at, loadedAt)}</p>
          {listing.location && <p>in {listing.location}</p>}
          <Link
            href={`/category/${listing.category}`}
            className="text-[#1864ab] underline underline-offset-4"
          >
            {categoryName(listing.category)}
          </Link>
        </div>
        {listing.description && (
          <p className="whitespace-pre-wrap">{listing.description}</p>
        )}
        <div className="text-lg">
          <h2>Seller information</h2>
          <a
            href={`mailto:${listing.seller_email}`}
            className="break-all text-[#1864ab] underline underline-offset-4"
          >
            {listing.seller_email}
          </a>
        </div>
        <MessageSeller listingId={listing.id} />
      </div>
    </div>
  );
}

function ListingDetailsSkeleton() {
  return (
    <div role="status" className={layoutClass}>
      <span className="sr-only">Loading listing</span>
      <Skeleton className={`${photoClass} rounded-3xl`} />
      <div className="space-y-4">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-16 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}

export default function ItemPage(props: Props) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 px-4 pt-3 pb-16 sm:px-8">
        <Button asChild variant="ghost" size="lg" className="mb-3 -ml-2.5 text-base">
          <Link href="/">
            <ArrowLeft />
            Back to listings
          </Link>
        </Button>
        <Suspense fallback={<ListingDetailsSkeleton />}>
          <ListingDetails {...props} />
        </Suspense>
      </main>
    </>
  );
}
