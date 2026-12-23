import Link from "next/link";

import { Badge } from "@/components/badge";
import { ListingPhoto } from "@/components/listing-photo";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryName } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import type { BrowseListing } from "@/lib/listings";
import { getCheckoutState } from "@/lib/payments";

export type View = "grid" | "list";

const gridClass =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5";
const listClass = "flex flex-col gap-4";
const linkClass =
  "group rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

type ItemProps = { listing: BrowseListing; eager: boolean };

// The first row is visible on load, so its photos should not be lazy.
const EAGER_COUNT = 5;

function SaleBadge({ listing }: { listing: BrowseListing }) {
  const state = getCheckoutState(listing, listing.seller_accepts_payments);
  if (state !== "available" && state !== "sold") return null;
  return (
    <Badge
      tone={state === "sold" ? "dark" : "primary"}
      className="absolute top-2 left-2 px-2.5 text-sm"
    >
      {state === "sold" ? "Sold" : "Buy Now"}
    </Badge>
  );
}

function GridItem({ listing, eager }: ItemProps) {
  return (
    <Link href={`/item/${listing.id}`} className={`${linkClass} block`}>
      <div className="relative">
        <ListingPhoto
          src={listing.image_url}
          alt={listing.title}
          eager={eager}
          sizes="(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
          className="aspect-square"
        />
        <SaleBadge listing={listing} />
      </div>
      <div className="px-2 pt-3">
        <p className="text-2xl font-medium">{formatPrice(listing.price)}</p>
        <p className="line-clamp-2 break-words group-hover:underline">
          {listing.title}
        </p>
        <p className="truncate text-muted-foreground">{listing.location}</p>
      </div>
    </Link>
  );
}

function ListItem({ listing, eager }: ItemProps) {
  return (
    <Link
      href={`/item/${listing.id}`}
      className={`${linkClass} flex gap-4 bg-panel p-3 sm:gap-6`}
    >
      <div className="relative shrink-0">
        <ListingPhoto
          src={listing.image_url}
          alt={listing.title}
          eager={eager}
          sizes="160px"
          className="size-28 rounded-2xl sm:size-40"
        />
        <SaleBadge listing={listing} />
      </div>
      <div className="min-w-0 flex-1 py-1">
        <p className="text-2xl font-medium">{formatPrice(listing.price)}</p>
        <p className="line-clamp-2 text-lg break-words group-hover:underline">
          {listing.title}
        </p>
        <p className="text-muted-foreground">
          {listing.location} · {categoryName(listing.category)}
        </p>
        <p className="mt-2 hidden break-words text-muted-foreground sm:line-clamp-2">
          {listing.description}
        </p>
      </div>
    </Link>
  );
}

export function ListingResults({
  listings,
  view,
}: {
  listings: BrowseListing[];
  view: View;
}) {
  const Item = view === "list" ? ListItem : GridItem;
  return (
    <ul className={view === "list" ? listClass : gridClass}>
      {listings.map((listing, index) => (
        <li key={listing.id} className="min-w-0">
          <Item listing={listing} eager={index < EAGER_COUNT} />
        </li>
      ))}
    </ul>
  );
}

export function ListingResultsSkeleton({ view }: { view: View }) {
  const isList = view === "list";
  return (
    <div role="status" className={isList ? listClass : gridClass}>
      <span className="sr-only">Loading listings</span>
      {Array.from({ length: isList ? 5 : 10 }, (_, index) => (
        <div key={index} className={isList ? "flex gap-6 bg-panel p-3 rounded-3xl" : ""}>
          <Skeleton
            className={
              isList
                ? "size-28 shrink-0 rounded-2xl sm:size-40"
                : "aspect-square rounded-3xl"
            }
          />
          <div className="flex-1 space-y-2 px-2 pt-3">
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-5 w-full max-w-60" />
            <Skeleton className="h-5 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}
