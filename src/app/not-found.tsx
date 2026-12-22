import type { Metadata } from "next";
import Link from "next/link";

import { Notice } from "@/components/notice";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="px-4 py-10 sm:px-8">
        <Notice
          title="Page not found"
          description="This page does not exist, or the listing was removed."
          action={
            <Button asChild size="xl">
              <Link href="/">Browse listings</Link>
            </Button>
          }
        />
      </main>
    </>
  );
}
