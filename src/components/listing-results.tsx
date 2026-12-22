import Link from "next/link";

import { ListingPhoto } from "@/components/listing-photo";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryName } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import type { Listing } from "@/lib/supabase";

export type View = "grid" | "list";

const gridClass =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5";
const listClass = "flex flex-col gap-4";
const linkClass =
  "group rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

type ItemProps = { listing: Listing; eager: boolean };

// The first row is visible on load, so its photos should not be lazy.
const EAGER_COUNT = 5;

function GridItem({ listing, eager }: ItemProps) {
  return (
    <Link href={`/item/${listing.id}`} className={`${linkClass} block`}>
      <ListingPhoto
        src={listing.image_url}
        alt={listing.title}
        eager={eager}
        sizes="(min-width: 1280px) 16vw, (min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
        className="aspect-square"
      />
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
      <ListingPhoto
        src={listing.image_url}
        alt={listing.title}
        eager={eager}
        sizes="160px"
        className="size-28 shrink-0 rounded-2xl sm:size-40"
      />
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
  listings: Listing[];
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
