"use client";

import { useState } from "react";
import { CircleAlert, Loader2, ShoppingBag } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorMessage, postJson } from "@/lib/client-api";
import { useLeaving } from "@/lib/use-leaving";

export function BuyNow({ listingId }: { listingId: string }) {
  const [leaving, setLeaving] = useLeaving();
  const [error, setError] = useState<string>();

  async function buy() {
    setLeaving(true);
    setError(undefined);
    try {
      const { url } = await postJson<{ url: string }>("/api/stripe/checkout", {
        listing_id: listingId,
      });
      window.location.assign(url);
    } catch (cause) {
      setError(errorMessage(cause));
      setLeaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button size="xl" className="w-full" onClick={buy} disabled={leaving}>
        {leaving ? <Loader2 className="animate-spin" /> : <ShoppingBag />}
        {leaving ? "Opening checkout" : "Buy Now"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Secure card payment with Stripe
      </p>
      {error && (
        <Alert variant="destructive" className="rounded-2xl p-4 text-base">
          <CircleAlert />
          <AlertTitle>Checkout did not open</AlertTitle>
          <AlertDescription className="text-base">{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
