"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { InfoDialog } from "@/components/info-dialog";
import { DialogClose } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/format";
import { readMyListings } from "@/lib/my-listings";

// Mounted only while the dialog is open, so storage is read fresh each time.
function MyListings() {
  const [listings] = useState(readMyListings);

  if (listings.length === 0) {
    return <p>You have not published anything from this browser yet.</p>;
  }
  return (
    <ul className="max-h-80 overflow-y-auto">
      {listings.map((listing) => (
        <li key={listing.id}>
          <DialogClose asChild>
            <Link
              href={`/item/${listing.id}`}
              className="flex justify-between gap-4 rounded-lg px-2 py-2.5 hover:bg-accent"
            >
              <span className="truncate">{listing.title}</span>
              <span className="font-semibold">
                {formatPrice(listing.price)}
              </span>
            </Link>
          </DialogClose>
        </li>
      ))}
    </ul>
  );
}

export function MyListingsDialog({ trigger }: { trigger: ReactNode }) {
  return (
    <InfoDialog
      trigger={trigger}
      title="Your listings"
      description="There are no accounts here, so these are the listings published from this browser."
    >
      <MyListings />
    </InfoDialog>
  );
}
