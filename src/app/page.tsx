import { Suspense } from "react";

import { Browse } from "@/components/browse";
import { SiteHeader } from "@/components/site-header";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <Suspense>
        <Browse />
      </Suspense>
    </>
  );
}
