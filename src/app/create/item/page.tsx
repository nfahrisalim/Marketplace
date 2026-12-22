import type { Metadata } from "next";
import { Suspense } from "react";

import { CreateListing } from "@/components/create-listing";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Create new listing" };

export default function CreateItemPage() {
  return (
    <>
      <SiteHeader />
      <Suspense>
        <CreateListing />
      </Suspense>
    </>
  );
}
