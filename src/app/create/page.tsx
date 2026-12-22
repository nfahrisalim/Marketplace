import type { Metadata } from "next";
import Link from "next/link";
import { Car, CircleHelp, Copy, House, Package, Tag } from "lucide-react";

import { HeaderActions } from "@/components/header-actions";
import { InfoDialog } from "@/components/info-dialog";
import { ListingTypeSelect } from "@/components/listing-type-select";
import { MyListingsDialog } from "@/components/my-listings-dialog";
import { CloseAndLogo } from "@/components/site-header";
import { LISTING_TYPES } from "@/lib/listing-types";

export const metadata: Metadata = { title: "Create new listing" };

const ICONS = { item: Package, multiple: Copy, vehicle: Car, home: House };

const menuButton =
  "flex w-full items-center gap-4 rounded-2xl p-2 text-left font-heading text-lg outline-none hover:bg-panel focus-visible:ring-3 focus-visible:ring-ring/50";
const iconCircle =
  "flex shrink-0 items-center justify-center rounded-full border-2 border-[#ced4da] bg-background text-[#495057]";

export default function CreatePage() {
  return (
    <div className="flex flex-1 flex-col bg-panel lg:flex-row">
      <aside className="bg-white p-4 sm:px-8 lg:w-[34%] lg:max-w-lg lg:rounded-r-3xl lg:p-6">
        <div className="flex items-center justify-between">
          <CloseAndLogo />
          <div className="lg:hidden">
            <HeaderActions />
          </div>
        </div>
        <p className="mt-6 mb-5 font-heading text-2xl">Create new listing</p>
        <ListingTypeSelect />
        <div className="mt-6 space-y-2">
          <MyListingsDialog
            trigger={
              <button type="button" className={menuButton}>
                <span className={`${iconCircle} size-12`}>
                  <Tag className="size-5" />
                </span>
                Your listings
              </button>
            }
          />
          <InfoDialog
            trigger={
              <button type="button" className={menuButton}>
                <span className={`${iconCircle} size-12`}>
                  <CircleHelp className="size-5" />
                </span>
                Seller help
              </button>
            }
            title="Seller help"
            description="A few things that help an item sell."
          >
            <ul className="list-disc space-y-2 pl-5">
              <li>Use a bright photo that shows the whole item.</li>
              <li>Mention the condition, size and any damage.</li>
              <li>
                Your email address and the messages you receive appear on the
                public listing page.
              </li>
            </ul>
          </InfoDialog>
        </div>
      </aside>

      <div className="flex flex-1 flex-col p-4 sm:p-8 lg:p-6">
        <div className="hidden justify-end lg:flex">
          <HeaderActions />
        </div>
        <main className="my-auto w-full max-w-5xl py-6 lg:px-6">
          <h1 className="mb-6 font-heading text-4xl">Choose listing type</h1>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
            {LISTING_TYPES.map((type) => {
              const Icon = ICONS[type.id];
              return (
                <li key={type.id}>
                  <Link
                    href={type.href}
                    className="flex h-full flex-col items-center gap-2 rounded-3xl border-2 border-transparent bg-white px-5 py-8 text-center transition-colors outline-none hover:border-ink focus-visible:ring-3 focus-visible:ring-ring/50 xl:min-h-64"
                  >
                    <span className={`${iconCircle} size-14`}>
                      <Icon className="size-6" />
                    </span>
                    <span className="font-heading text-lg text-balance">
                      {type.name}
                    </span>
                    <span className="text-muted-foreground">
                      {type.description}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </main>
      </div>
    </div>
  );
}
