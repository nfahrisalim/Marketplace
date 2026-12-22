"use client";

import { Notice } from "@/components/notice";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <>
      <SiteHeader />
      <main className="px-4 py-10 sm:px-8">
        <Notice
          role="alert"
          title="Something went wrong"
          description="This page hit an unexpected error."
          action={
            <Button size="xl" onClick={reset}>
              Try again
            </Button>
          }
        />
      </main>
    </>
  );
}
