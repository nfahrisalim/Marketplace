import type { Metadata } from "next";
import { Suspense } from "react";

import {
  OrderConfirmation,
  OrderConfirmationSkeleton,
} from "@/components/order-confirmation";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false },
};

export default function CheckoutSuccessPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-8 pb-16 sm:px-8">
        <Suspense fallback={<OrderConfirmationSkeleton />}>
          <OrderConfirmation />
        </Suspense>
      </main>
    </>
  );
}
